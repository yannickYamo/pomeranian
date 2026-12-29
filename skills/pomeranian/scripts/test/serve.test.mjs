// The folder server: one address per folder, nothing served from outside it.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import http from "node:http";
import { builtOf, fileFor, homeOf, listen, located, onDisk, portOf, serveFolder } from "../measure/serve.mjs";

const folder = () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "serve-"));
  mkdirSync(path.join(root, "css"));
  writeFileSync(path.join(root, "index.html"), "<p>home</p>");
  writeFileSync(path.join(root, "css", "site.css"), "p{}");
  return root;
};

test("an address is not on disk; a folder and a page in it are, and name the same root", () => {
  const root = folder();
  assert.equal(onDisk("http://127.0.0.1:1/"), false);
  assert.equal(onDisk(path.join(root, "missing")), false);
  assert.deepEqual(located(root), { root, page: "index.html" });
  assert.deepEqual(located(path.join(root, "index.html")), { root, page: "index.html" });
});

test("a request never leaves the folder, and a folder path serves its index", () => {
  const root = folder();
  assert.equal(fileFor(root, "/"), path.join(root, "index.html"));
  assert.equal(fileFor(root, "/css/site.css?v=2"), path.join(root, "css", "site.css"));
  assert.equal(fileFor(root, "/../../etc/passwd"), null);
  assert.equal(fileFor(root, "/%2e%2e/%2e%2e/etc/passwd"), null);
  assert.equal(fileFor(root, "/css"), null);
  assert.equal(fileFor(root, "/%E0%A4%A"), null);
});

test("the same folder gets the same port, and a port in use is passed over", async () => {
  const root = folder();
  assert.equal(portOf(root), portOf(root));
  const first = await serveFolder(root);
  const second = await serveFolder(root);
  try {
    assert.equal(first.url, `http://127.0.0.1:${portOf(root)}/index.html`);
    assert.equal(second.url, `http://127.0.0.1:${portOf(root) + 1}/index.html`);
    const answer = await fetch(first.url);
    assert.equal(await answer.text(), "<p>home</p>");
    assert.equal(answer.headers.get("cache-control"), "no-store");
    assert.equal((await fetch(new URL("/nothing.js", first.url))).status, 404);
  } finally {
    await first.close();
    await second.close();
  }
});

test("a project a bundler builds is served from its build, never from its source", async () => {
  const root = folder();
  assert.equal(builtOf(root), null);
  writeFileSync(path.join(root, "vite.config.js"), "export default {}");
  // No build yet: the run is told what to do, and nothing is built for it.
  assert.throws(() => builtOf(root), /has no build yet/);
  mkdirSync(path.join(root, "dist"));
  writeFileSync(path.join(root, "dist", "index.html"), "<p>built</p>");
  assert.deepEqual(builtOf(root), { dir: path.join(root, "dist"), stale: false });
  const served = await serveFolder(root);
  try {
    assert.equal(served.root, root);
    assert.equal(await (await fetch(served.url)).text(), "<p>built</p>");
  } finally {
    await served.close();
  }
  // The source changed after the build was made.
  const later = new Date(Date.now() + 60000);
  utimesSync(path.join(root, "index.html"), later, later);
  assert.equal(builtOf(root).stale, true);
});

test("a port in use is skipped; a machine that refuses a server is said, not searched past", async () => {
  const taken = http.createServer();
  assert.equal(await listen(taken, 0), true);
  const port = taken.address().port;
  assert.equal(await listen(http.createServer(), port), false);
  taken.close();
  // A port below 1024 is refused to an ordinary user (EACCES), as a sandbox refuses any.
  if (process.getuid?.() !== 0) await assert.rejects(listen(http.createServer(), 1), (error) => error.code === "EACCES");
});

test("a folder with one page and no index.html is that page; with none, the measure says so and reads nothing", async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "serve-"));
  writeFileSync(path.join(root, "a.css"), "p{}");
  await assert.rejects(serveFolder(root), /no index\.html in .*: it has no page to read/);
  writeFileSync(path.join(root, "preview.html"), "<p>one</p>");
  assert.deepEqual(located(root), { root, page: "preview.html" });
  writeFileSync(path.join(root, "other.html"), "<p>two</p>");
  assert.equal(located(root).page, "index.html");
  await assert.rejects(serveFolder(root), /name the page to read \(other\.html, preview\.html\)/);
});

test("a page that reaches above its folder for its files is served from the folder it reaches", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "serve-"));
  mkdirSync(path.join(root, "pages"));
  writeFileSync(path.join(root, "style.css"), "p{}");
  writeFileSync(path.join(root, "pages", "about.html"), '<link rel="stylesheet" href="../style.css"><p>x</p>');
  writeFileSync(path.join(root, "pages", "plain.html"), '<link rel="stylesheet" href="own.css"><p>x</p>');
  assert.deepEqual(located(path.join(root, "pages", "about.html")), { root, page: "pages/about.html" });
  assert.deepEqual(located(path.join(root, "pages", "plain.html")), { root: path.join(root, "pages"), page: "plain.html" });
  // A link to another page is not a file the page loads, and nothing is served from above the project's top.
  writeFileSync(path.join(root, "pages", "linked.html"), '<a href="../../../docs/">docs</a><p>x</p>');
  assert.equal(located(path.join(root, "pages", "linked.html")).root, path.join(root, "pages"));
  mkdirSync(path.join(root, "pages", "deep"));
  writeFileSync(path.join(root, "package.json"), "{}");
  writeFileSync(path.join(root, "pages", "deep", "far.html"), '<script src="../../../../../x.js"></script>');
  assert.equal(located(path.join(root, "pages", "deep", "far.html")).root, root);
});

test("a run typed from the project around the page keeps its record there; from elsewhere, with the page", () => {
  const project = mkdtempSync(path.join(os.tmpdir(), "home-"));
  mkdirSync(path.join(project, "site"));
  assert.equal(homeOf(path.join(project, "site"), project), path.join(project, "site"));
  writeFileSync(path.join(project, "BRIEF.md"), "x");
  assert.equal(homeOf(path.join(project, "site"), project), project);
  // Typed from another project, which has a brief of its own, the record stays with the page.
  const other = mkdtempSync(path.join(os.tmpdir(), "other-"));
  writeFileSync(path.join(other, "BRIEF.md"), "y");
  assert.equal(homeOf(path.join(project, "site"), other), path.join(project, "site"));
});

test("a folder a bundler builds is never read as its one stray page", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "serve-"));
  writeFileSync(path.join(root, "webpack.config.js"), "");
  writeFileSync(path.join(root, "stats.html"), "<p>stats</p>");
  assert.equal(located(root).page, "index.html");
});
