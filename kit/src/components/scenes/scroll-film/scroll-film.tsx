import { useReducedMotion } from "motion/react";
import { useRef } from "react";

import { cn } from "@/lib/utils";

import { useFilm } from "./use-film";

export interface FilmChapter {
  /** Where in the film the chapter begins, from 0 to 1. The first is 0. */
  at: number;
  title: string;
  body: string;
}

export interface ScrollFilmProps {
  /** What the film is, for a screen reader: "A morning at the cabin". */
  title: string;
  /** What the footage shows, as the still's text alternative. */
  alt: string;
  /** The film as stills, in order, at the size they are shown: compressed images, not a video. */
  frames: string[];
  /** The still painted first, and shown whenever the film does not run. */
  poster: string;
  chapters: FilmChapter[];
  /** The frames' own size in px, so the canvas matches them. */
  size?: { width: number; height: number };
  /** No scrubbing: the still, with every chapter set out under it. Reduced motion sets this by itself. */
  still?: boolean;
  className?: string;
}

function Chapter({ chapter, index, count, shown }: { chapter: FilmChapter; index: number; count: number; shown: boolean }) {
  return (
    <li
      data-film-chapter={shown ? "shown" : "waiting"}
      className={cn(
        "col-start-1 row-start-1 flex max-w-sm flex-col gap-1 self-end rounded-lg bg-popover p-4 text-popover-foreground shadow-(--shadow-float) transition-opacity ease-(--ease-out)",
        // One leaves before the next arrives, so two chapters are never read through each other.
        shown ? "delay-(--dur-fast) duration-(--dur-base)" : "opacity-0 duration-(--dur-fast)",
      )}
    >
      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        {index + 1} of {count}
      </p>
      <h3 className="text-base font-medium [overflow-wrap:anywhere]">{chapter.title}</h3>
      <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{chapter.body}</p>
    </li>
  );
}

/** The film at rest: the still, and every chapter under it as plain text. */
function StillFilm({ title, alt, poster, chapters, size, className }: Pick<ScrollFilmProps, "title" | "alt" | "poster" | "chapters" | "className"> & { size: { width: number; height: number } }) {
  return (
    <section aria-label={title} data-scroll-film="still" className={cn("flex flex-col gap-4", className)}>
      <img src={poster} alt={alt} width={size.width} height={size.height} className="aspect-[4/5] w-full rounded-xl object-cover sm:aspect-video" />
      <ol className="grid gap-3 sm:grid-cols-3">
        {chapters.map((chapter, i) => (
          <Chapter key={chapter.title} chapter={chapter} index={i} count={chapters.length} shown />
        ))}
      </ol>
    </section>
  );
}

/**
 * A film scrubbed by the scroll: stills drawn to a canvas as the section passes, with a
 * chapter of words for each part. The first paint is the poster; the frames are fetched
 * only when the film is near, one after another. The stage stays put for one screen of
 * scrolling and no more, and the scroll itself is never taken over. Every chapter's words
 * are in the page from the start. With reduced motion, or `still`, it is the poster and
 * the chapters as text.
 */
export function ScrollFilm({ title, alt, frames, poster, chapters, size = { width: 960, height: 540 }, still = false, className }: ScrollFilmProps) {
  const reduced = useReducedMotion();
  const calm = still || Boolean(reduced) || frames.length === 0;
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { progress, drawn } = useFilm(frames, { track, stage, canvas }, !calm);
  if (calm) return <StillFilm title={title} alt={alt} poster={poster} chapters={chapters} size={size} className={className} />;

  const current = chapters.reduce((found, chapter, i) => (progress >= chapter.at ? i : found), 0);
  return (
    <section aria-label={title} data-scroll-film="live" data-film-progress={progress.toFixed(2)} className={cn("@container", className)}>
      {/* Twice the stage: it stays put for one screen of scrolling, then moves on with the page. */}
      <div ref={track} className="h-[calc(var(--film)*2)] [--film:min(100svh,125cqw)] @2xl:[--film:min(100svh,56.25cqw)]">
        <div ref={stage} className="sticky top-0 grid h-(--film) overflow-hidden rounded-xl *:col-start-1 *:row-start-1">
          <img src={poster} alt={alt} width={size.width} height={size.height} className="size-full object-cover" />
          <canvas ref={canvas} aria-hidden="true" width={size.width} height={size.height} className={cn("size-full object-cover", !drawn && "invisible")} />
          <ol className="z-10 grid self-end p-4 @2xl:p-6">
            {chapters.map((chapter, i) => (
              <Chapter key={chapter.title} chapter={chapter} index={i} count={chapters.length} shown={i === current} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
