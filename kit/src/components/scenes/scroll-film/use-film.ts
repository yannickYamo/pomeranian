import { type RefObject, useEffect, useRef, useState } from "react";

interface FilmRefs {
  /** The tall element whose passage through the window is the film's length. */
  track: RefObject<HTMLDivElement | null>;
  /** The pinned frame the film is shown in. */
  stage: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Draws `image` to fill the canvas, cropped at the centre, as `object-fit: cover` would. */
function cover(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
}

/** How many stills are on their way at once: enough to fill the film soon on a slow line, few enough to leave the page its share. */
const AT_ONCE = 4;

/**
 * The frames as images, fetched a few at a time, in order, once `wanted`; `onFrame` is told as
 * each arrives. A new array of the same addresses is the same film: nothing is fetched again.
 */
function useFrames(urls: string[], wanted: boolean, onFrame: () => void) {
  const frames = useRef<(HTMLImageElement | undefined)[]>([]);
  const film = urls.join("\n");
  const told = useRef(onFrame);
  useEffect(() => {
    told.current = onFrame;
  });
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    frames.current = [];
    const list = film.split("\n");
    let next = 0;
    const fetchNext = () => {
      if (!live || next >= list.length) return;
      const index = next++;
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (!live) return;
        frames.current[index] = image;
        told.current();
        fetchNext();
      };
      image.onerror = fetchNext;
      image.src = list[index]!;
    };
    for (let lane = 0; lane < AT_ONCE; lane++) fetchNext();
    return () => {
      live = false;
    };
  }, [film, wanted]);
  return frames;
}

/**
 * A film that follows the scroll. How far the track has passed the top of the window picks
 * the frame; nothing is fetched until the track is within a screen of the window, and the
 * frame drawn is the nearest one that has arrived. Returns the progress from 0 to 1 and
 * whether a frame is on the canvas yet. The scroll is never held or changed.
 */
export function useFilm(urls: string[], { track, stage, canvas }: FilmRefs, enabled: boolean) {
  const [near, setNear] = useState(false);
  const [progress, setProgress] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const at = useRef(0);

  const draw = () => {
    const wanted = Math.round(at.current * (urls.length - 1));
    // The nearest frame that is here: the film is never blank while the rest arrive.
    for (let reach = 0; reach < urls.length; reach++) {
      const image = frames.current[wanted - reach] ?? frames.current[wanted + reach];
      if (!image || !canvas.current) continue;
      cover(canvas.current, image);
      return setDrawn(true);
    }
  };
  const frames = useFrames(urls, enabled && near, draw);

  useEffect(() => {
    const el = track.current;
    if (!enabled || !el) return;
    const watcher = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    watcher.observe(el);
    let queued = 0;
    const read = () => {
      queued = 0;
      const box = el.getBoundingClientRect();
      const span = box.height - (stage.current?.offsetHeight ?? 0);
      at.current = span > 0 ? clamp(-box.top / span) : 0;
      setProgress(at.current);
      draw();
    };
    const onScroll = () => (queued ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // `draw` reads refs only, so the listeners are set once per film.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, urls]);

  return { progress, drawn };
}
