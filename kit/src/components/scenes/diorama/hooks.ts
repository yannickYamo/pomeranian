// What the shell needs to know about the page: the reader's settings, whether the stage is
// on screen, how big it is, and whether this browser can draw WebGL at all.
import { useEffect, useMemo, useState, useSyncExternalStore, type RefObject } from "react";

import { readPalette, type Palette } from "./palette";

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const usePrefersReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

/** The palette, read again when the colour scheme changes. */
export function usePalette(): Palette {
  const dark = useMedia("(prefers-color-scheme: dark)");
  return useMemo(() => {
    void dark;
    return readPalette();
  }, [dark]);
}

/** True while the element is on screen and the tab is showing: anything that moves stops otherwise. */
export function useInView(ref: RefObject<HTMLElement | null>): boolean {
  const [onScreen, setOnScreen] = useState(false);
  const [shown, setShown] = useState(() => typeof document === "undefined" || !document.hidden);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    const onVisibility = () => setShown(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref]);
  return onScreen && shown;
}

export function useSize(ref: RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

let webglKnown: boolean | null = null;

/** Whether this browser gives a WebGL context; asked once, and the test context given back. */
export function hasWebGL(): boolean {
  if (webglKnown !== null) return webglKnown;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    webglKnown = Boolean(gl);
  } catch {
    webglKnown = false;
  }
  return webglKnown;
}
