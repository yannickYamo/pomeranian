// A dawn over a valley, drawn frame by frame for the kit page: 48 stills at 960 by 540.
const files = import.meta.glob<string>("./*.webp", { eager: true, query: "?url", import: "default" });

export const DAWN_FRAMES = Object.keys(files)
  .sort()
  .map((name) => files[name]!);
/** The still shown first, and whenever the film does not run. */
export const DAWN_POSTER = DAWN_FRAMES[30]!;

export const DAWN_CHAPTERS = [
  { at: 0, title: "Before anyone is up", body: "The valley holds last night's cold. One window is lit." },
  { at: 0.4, title: "First light", body: "The sun clears the far ridge and the mist starts to lift." },
  { at: 0.8, title: "Open for the day", body: "By eight the path is dry and the cabin door is open." },
];

export const LONG_CHAPTERS = [
  { at: 0, title: "Before anyone in the valley or on the long ridge road above it is up", body: "The valley holds last night's cold, the stream is loud under the footbridge, and one window is lit in the cabin on the fourth ridge." },
  ...DAWN_CHAPTERS.slice(1),
];
