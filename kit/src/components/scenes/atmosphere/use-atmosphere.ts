// Draws one atmosphere to a canvas with WebGL 2 and nothing else. It draws only while the
// canvas is on screen, the tab is in front and nobody paused it; it draws one frame and
// stops when motion is reduced; it draws smaller when frames run late; and it steps aside
// (`plain`) where WebGL is missing or the context is lost, leaving the ground behind it.
import { useEffect, useRef, useState, type RefObject } from "react";

import { type AtmosphereColors, type AtmosphereKind, fragmentOf, rgbOf, VERTEX } from "./shaders";

/** The time a still frame is drawn at, in seconds: far enough in for the noise to have shape. */
const STILL_AT = 24;
/** The most canvas pixels per CSS pixel, and the least once frames ran late. */
const SHARPEST = 1.5;
const SOFTEST = 0.5;
/** A frame is late past this many ms; after this many late frames in a row the canvas shrinks. */
const LATE_MS = 26;
const LATE_RUN = 20;

interface Program {
  gl: WebGL2RenderingContext;
  draw: (time: number, pointer: [number, number]) => void;
  /** Gives the program, its shaders and its buffer back to the GPU. */
  free: () => void;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) || gl.isContextLost()) return shader;
  // Said in the console, so a mistake in a shader fails the measure instead of passing as a plain ground.
  console.error(`atmosphere: a shader did not compile: ${gl.getShaderInfoLog(shader) ?? ""}`);
  gl.deleteShader(shader);
  return null;
}

/** The compiled atmosphere, or null where it cannot be made. */
function build(canvas: HTMLCanvasElement, kind: AtmosphereKind, colors: AtmosphereColors): Program | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl || gl.isContextLost()) return null;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentOf(kind));
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const free = () => {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteBuffer(buffer);
  };
  if (!vertex || !fragment || !program || !buffer) return free(), null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(`atmosphere: the shaders did not link: ${gl.getProgramInfoLog(program) ?? ""}`);
    return free(), null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  for (const name of ["ground", "a", "b", "c"] as const) gl.uniform3fv(uniform(`u_${name}`), rgbOf(colors[name]));
  const [res, time, pointer] = [uniform("u_res"), uniform("u_time"), uniform("u_pointer")];
  const draw: Program["draw"] = (seconds, lean) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(res, canvas.width, canvas.height);
    gl.uniform1f(time, seconds);
    gl.uniform2f(pointer, lean[0], lean[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { gl, draw, free };
}

/** Where the pointer leans, from -1 to 1 each way, eased; it stays in the middle on touch. */
function usePointerLean(root: RefObject<HTMLElement | null>, enabled: boolean) {
  const target = useRef<[number, number]>([0, 0]);
  useEffect(() => {
    if (!enabled || !window.matchMedia("(pointer: fine)").matches) return;
    const move = (event: PointerEvent) => {
      const box = root.current?.getBoundingClientRect();
      if (!box?.width) return;
      const clamp = (value: number) => Math.max(-1, Math.min(1, value));
      target.current = [clamp(((event.clientX - box.left) / box.width) * 2 - 1), clamp(1 - ((event.clientY - box.top) / box.height) * 2)];
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [root, enabled]);
  return target;
}

/** Whether the element is on screen and the tab in front. */
function useOnScreen(root: RefObject<HTMLElement | null>) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setShown(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [root]);
  const [front, setFront] = useState(true);
  useEffect(() => {
    const change = () => setFront(document.visibilityState === "visible");
    change();
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return shown && front;
}

/** Fits the canvas to its box at `sharpness` canvas pixels per CSS pixel; true when the size changed. */
function fit(canvas: HTMLCanvasElement, sharpness: number) {
  const scale = Math.min(window.devicePixelRatio || 1, SHARPEST) * sharpness;
  const width = Math.max(2, Math.round(canvas.clientWidth * scale));
  const height = Math.max(2, Math.round(canvas.clientHeight * scale));
  if (canvas.width === width && canvas.height === height) return false;
  canvas.width = width;
  canvas.height = height;
  return true;
}

export type AtmosphereState = "waiting" | "live" | "paused" | "still" | "plain";

interface AtmosphereOptions {
  kind: AtmosphereKind;
  colors: AtmosphereColors;
  /** One frame, then nothing: reduced motion, or asked for. */
  still: boolean;
  paused: boolean;
}

/** Runs the atmosphere on `canvas` inside `root`; returns what it is doing. */
export function useAtmosphere(root: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, options: AtmosphereOptions) {
  const { kind, colors, still, paused } = options;
  const [state, setState] = useState<AtmosphereState>("waiting");
  const onScreen = useOnScreen(root);
  const running = onScreen && !still && !paused;
  const lean = usePointerLean(root, running);
  const made = useRef<Program | null>(null);
  const clock = useRef(STILL_AT);
  const palette = JSON.stringify(colors);

  // Made once per atmosphere and palette, and only when it first comes on screen; made again
  // when a lost context comes back, and given back to the GPU when it changes or leaves.
  const wanted = onScreen || made.current !== null;
  const [restored, setRestored] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !wanted) return;
    let gone = false;
    const lost = (event: Event) => {
      event.preventDefault();
      gone = true;
      made.current = null;
      setState("plain");
    };
    const back = () => setRestored((count) => count + 1);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", back);
    const program = build(el, kind, JSON.parse(palette) as AtmosphereColors);
    made.current = program;
    if (program) {
      fit(el, 1);
      program.draw(clock.current, [0, 0]);
    }
    setState(program ? "still" : "plain");
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", back);
      // Objects from before a loss belong to no context: there is nothing to give back.
      if (program && !gone && !program.gl.isContextLost()) program.free();
      made.current = null;
    };
  }, [canvas, kind, palette, wanted, restored]);

  useEffect(() => {
    const el = canvas.current;
    const program = made.current;
    if (!el || !program) return;
    if (!running) {
      fit(el, 1);
      program.draw(clock.current, [0, 0]);
      return setState(still ? "still" : paused ? "paused" : "waiting");
    }
    setState("live");
    let frame = 0;
    let last = performance.now();
    let late = 0;
    let sharpness = 1;
    const eased: [number, number] = [0, 0];
    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 100);
      last = now;
      late = elapsed > LATE_MS ? late + 1 : 0;
      if (late > LATE_RUN && sharpness > SOFTEST) [sharpness, late] = [Math.max(SOFTEST, sharpness * 0.8), 0];
      clock.current += elapsed / 1000;
      eased[0] += (lean.current[0] - eased[0]) * 0.05;
      eased[1] += (lean.current[1] - eased[1]) * 0.05;
      fit(el, sharpness);
      program.draw(clock.current, eased);
      el.dataset.frames = String(Number(el.dataset.frames ?? 0) + 1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [canvas, running, still, paused, lean, state === "plain"]);

  return state;
}
