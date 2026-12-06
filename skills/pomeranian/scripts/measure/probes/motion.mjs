// Laws of motion: loops off screen or with no pause, and the motion craft written in the
// stylesheets (named properties, short ease-out transitions, no scale(0), a reduced-motion
// rule, press feedback, no weight change on hover). `motionProbe` reads what still moves
// under reduced motion. All run inside the page and refer to nothing outside themselves.

// Loops off screen spend the battery on nothing; motion that plays on its own for longer
// than 5 s needs a way to pause it (WCAG 2.2.2). A small loop (a spinner) or one in a
// busy region is a loading sign, not autoplay. Whether a loop pauses when scrolled out
// of view cannot be read from one state, so both are warnings.
export function loopLaws({ add, h, targets }) {
  const pauseControl = targets.some((el) => /\b(pause|stop|play)\b/i.test(`${el.getAttribute("aria-label") || ""} ${el.textContent}`));
  const offLoops = new Set();
  const autoplay = new Set();
  const looping = (el, long) => {
    const r = el.getBoundingClientRect();
    if (!h.onScreen(r)) offLoops.add(h.label(el));
    else if (long && !pauseControl && r.width > 48 && r.height > 48 && !el.closest("[aria-busy=true],[role=progressbar],progress"))
      autoplay.add(h.label(el));
  };
  for (const animation of document.getAnimations()) {
    const el = animation.effect?.target;
    if (animation.playState !== "running" || animation.effect?.getComputedTiming?.().iterations !== Infinity) continue;
    if (el?.nodeType === 1 && h.visible(el)) looping(el, true);
  }
  for (const video of document.querySelectorAll("video")) {
    if (!video.paused && !video.ended && h.visible(video)) looping(video, !video.controls && (video.loop || !(video.duration <= 5)));
  }
  for (const item of offLoops) add("warn", "a loop plays off screen (pause it when out of view)", item);
  for (const item of autoplay) add("warn", "motion plays on its own with no pause control", item);
}

// A video used as the picture (no controls of its own). On a phone it plays only when muted
// and inline; until its file arrives the page paints its poster, or nothing; and one far
// below the first screen has no reason to load with the page.
export function mediaLaws({ add, h }) {
  for (const video of document.querySelectorAll("video")) {
    if (video.controls || !h.visible(video)) continue;
    const r = video.getBoundingClientRect();
    if (r.width < 48 || r.height < 48) continue;
    const name = h.label(video);
    if (video.autoplay && !(video.muted && video.playsInline))
      add("fail", "a video that plays on its own is not muted and inline (a phone leaves it blank or opens it full screen)", name);
    if (!video.poster) add("fail", "a video used as the picture has no poster (nothing is painted until its file arrives)", name);
    const far = r.top + scrollY > innerHeight * 3;
    if (far && (video.autoplay || video.preload === "auto" || video.readyState > 1))
      add("warn", "a video far below the first screen loads with the page (preload=none, and play it near the viewport)", name);
  }
}

// A value with its var() tokens replaced by what the root defines.
export function resolveVars(text, depth = 0) {
  if (depth > 5) return text;
  const rootStyle = getComputedStyle(document.documentElement);
  return text.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_match, name, fallback) =>
    resolveVars((rootStyle.getPropertyValue(name) || fallback || "").trim(), depth + 1),
  );
}

// A rule's transition: what it names, its longest time in ms, and its easing. A shorthand
// written with var() leaves the longhands empty, so the raw text is read then.
export function transitionOf(style) {
  const longest = (value) =>
    Math.max(
      0,
      ...String(value || "")
        .split(",")
        .map((part) => part.trim())
        .map((part) => (part.endsWith("ms") ? parseFloat(part) : part.endsWith("s") ? parseFloat(part) * 1000 : 0)),
    );
  const raw = style.getPropertyValue("transition");
  if (style.transitionDuration || !raw.includes("var(")) {
    // A longhand may itself be a token, as utility classes write it.
    const easing = resolveVars(style.transitionTimingFunction);
    return { property: resolveVars(style.transitionProperty), ms: longest(resolveVars(style.transitionDuration)), easing };
  }
  const EASINGS = /^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|allow-discrete|normal)$/;
  const parts = resolveVars(raw)
    .split(/,(?![^(]*\))/)
    .map((part) => part.trim());
  const times = parts.map((part) => part.match(/(?:^|\s)(\d*\.?\d+m?s)(?=\s|$)/)?.[1]).filter(Boolean);
  const named = parts.map((part) => part.split(/\s+/).find((word) => /^[a-z-]+$/.test(word) && !EASINGS.test(word)));
  const easings = parts.map((part) => part.match(/(?:^|\s)(ease-in-out|ease-out|ease-in|ease|linear)(?=\s|$)/)?.[1] ?? "ease");
  return {
    property: named.some((name) => !name || name === "all") ? "all" : named.join(", "),
    ms: longest(times.join(",")),
    easing: easings.join(", "),
  };
}

// One style rule's motion craft.
export function styleRuleLaws({ add, opts }, rule, context, sheets) {
  const selector = rule.selectorText || "";
  if (/:active/.test(selector)) sheets.hasActive = true;
  if (/:hover/.test(selector) && !context.hover) sheets.hoverUngated++;
  if (/:hover/.test(selector) && rule.style.fontWeight) sheets.hoverWeights.push([selector, rule.style.fontWeight]);
  const transition = transitionOf(rule.style);
  if (transition.ms > 0) {
    sheets.hasMotion = true;
    const where = selector.slice(0, 70);
    if (transition.property === "all" && !context.reduced) add("warn", "transition on all properties: name them", where);
    // A public page may take its time on an entrance; a tool answers inside 500 ms.
    if (transition.ms > 500 && !context.reduced)
      add(opts.publicPage ? "info" : "warn", "transition longer than 500 ms", `${selector.slice(0, 60)} (${transition.ms} ms)`);
    if (/(^|,\s*)ease-in(\s*,|$)/.test(transition.easing)) add("warn", "ease-in on an interface transition: use ease-out", where);
  }
  const hiddenState = /:not\(|\[data-(starting|state|closed)|\.(enter|exit|closed|hidden)/.test(selector);
  if (hiddenState && /scale\(\s*0(\.0+)?\s*\)/.test(rule.style.transform))
    add("warn", "enters or leaves through scale(0)", selector.slice(0, 70));
}

export function walkRules(c, rules, context, sheets) {
  for (const rule of rules) {
    if (rule instanceof CSSMediaRule) {
      const query = rule.conditionText || rule.media.mediaText;
      // Either branch of the query shows the page has decided what reduced motion gets;
      // only the reduce branch is excused from the motion rules.
      if (/prefers-reduced-motion/.test(query)) sheets.hasReduced = true;
      const reduced = context.reduced || /prefers-reduced-motion:\s*reduce/.test(query);
      walkRules(c, rule.cssRules, { hover: context.hover || /hover:\s*hover/.test(query), reduced }, sheets);
    } else if (rule instanceof CSSImportRule) {
      if (rule.styleSheet) walkRules(c, rule.styleSheet.cssRules, context, sheets);
    } else if (rule instanceof CSSKeyframesRule) {
      sheets.hasMotion = true;
      for (const frame of rule.cssRules) {
        if (!/^(0%|from)$/.test(frame.keyText.trim())) continue;
        const start = `${frame.style.transform} ${frame.style.scale ? `scale:${frame.style.scale}` : ""}`;
        if (/scale(3d|X|Y)?\(\s*0(\.0+)?\s*[,)]/.test(start) || /scale:\s*0(\.0+)?(\s|$)/.test(start))
          c.add("warn", "animates from scale(0): start near 0.95 with opacity", `@keyframes ${rule.name}`);
      }
    } else if (rule instanceof CSSStyleRule) {
      styleRuleLaws(c, rule, context, sheets);
      if (rule.cssRules?.length) walkRules(c, rule.cssRules, context, sheets);
    } else if (rule.cssRules) {
      walkRules(c, rule.cssRules, context, sheets);
    }
  }
}

export function sheetLaws(c) {
  const { add, targets } = c;
  const sheets = { unreadable: 0, hoverUngated: 0, hoverWeights: [], hasActive: false, hasReduced: false, hasMotion: false };
  for (const sheet of document.styleSheets) {
    try {
      walkRules(c, sheet.cssRules, { hover: false, reduced: false }, sheets);
    } catch {
      sheets.unreadable++; // a stylesheet from another origin cannot be read
    }
  }
  if (sheets.unreadable) add("info", "stylesheets from another origin that could not be read", String(sheets.unreadable));
  if (sheets.hasMotion && !sheets.hasReduced) add("warn", "page animates but has no prefers-reduced-motion rule", "stylesheets");
  if (!sheets.hasActive && targets.some((el) => el.matches("button,[role=button]")))
    add("warn", "no :active style anywhere: buttons give no press feedback", "stylesheets");
  if (sheets.hoverUngated) add("info", ":hover rules not inside @media (hover: hover)", String(sheets.hoverUngated));
  c.hoverWeights = sheets.hoverWeights;
}

// A weight that changes on hover widens the words and moves what is next to them: a
// jump under the pointer, so it fails. Compared with the weight the control has at rest.
export function hoverWeightLaw({ add, h, hoverWeights }) {
  const weight = (value) => ({ normal: 400, bold: 700 })[value] ?? (Number(value) || value);
  for (const [selector, written] of hoverWeights) {
    const hovered = resolveVars(written).trim();
    if (!hovered) continue; // a token this page never defines
    const rest = selector
      .split(/,(?![^(]*\))/)
      .filter((part) => part.includes(":hover"))
      .map((part) => part.replace(/:hover/g, "").trim())
      .filter((part) => part && !/[>+~]$/.test(part));
    let shifts = false;
    try {
      shifts = [...document.querySelectorAll(rest.join(","))].some(
        (el) => el.closest(h.CONTROL) && h.visible(el) && weight(getComputedStyle(el).fontWeight) !== weight(hovered),
      );
    } catch {
      // a selector this browser cannot read without its :hover is left alone
    }
    if (shifts) add("fail", "font weight changes on hover (the words jump)", `${selector.slice(0, 70)} → ${hovered}`);
  }
}

// Running animations that move something or never end, read under reduced motion.
export function motionProbe(h) {
  const moving = /^(transform|translate|rotate|scale|top|left|right|bottom|width|height|inset.*|margin.*|offsetDistance|offsetPath)$/;
  const ignored = new Set(["offset", "easing", "composite", "computedOffset"]);
  const found = [];
  for (const animation of document.getAnimations()) {
    if (animation.playState !== "running") continue;
    const el = animation.effect?.target;
    const properties = new Set();
    for (const frame of animation.effect?.getKeyframes?.() ?? []) {
      for (const property of Object.keys(frame)) if (!ignored.has(property)) properties.add(property);
    }
    const moved = [...properties].filter((property) => moving.test(property));
    const endless = (animation.effect?.getComputedTiming?.() ?? {}).iterations === Infinity;
    if (!moved.length && !endless) continue;
    const name = animation.animationName || animation.transitionProperty || "animation";
    found.push(`${el ? h.tag(el, 1) : "?"}: ${name}${endless ? " (endless)" : ""}${moved.length ? ` moves ${moved.join(",")}` : ""}`);
  }
  // A film that is part of the picture is motion too: under reduced motion it rests on its poster.
  for (const video of document.querySelectorAll("video")) {
    if (!video.paused && !video.ended && !video.controls && h.visible(video)) found.push(`${h.tag(video, 1)}: a video plays on its own`);
  }
  return found;
}
