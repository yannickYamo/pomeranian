// What the workshop shows, as data: the stations along the belt and the items that ride it.
// The scene, its still image and the screen-reader list are all drawn from these.

/** The look of a station. A gate hides an item inside it; the others stand beside or over the belt. */
export type StationKind = "gate" | "bowl" | "ring" | "stack";

export type Station = {
  /** The words on its floating label, and in the list read aloud. */
  label: string;
  kind: StationKind;
};

/** The raw form of an item; every item leaves wrapped with a band, whatever it came in as. */
export type ItemShape = "ball" | "box" | "disc";

export type Item = { shape: ItemShape };

export const DEFAULT_STATIONS: Station[] = [
  { label: "In", kind: "gate" },
  { label: "Sort", kind: "bowl" },
  { label: "Check", kind: "ring" },
  { label: "Done", kind: "gate" },
];

export const DEFAULT_ITEMS: Item[] = [{ shape: "ball" }, { shape: "box" }, { shape: "disc" }, { shape: "ball" }];

/** What a station of each kind is described as, in the list a screen reader reads. */
export const KIND_WORDS: Record<StationKind, string> = {
  gate: "a gate",
  bowl: "a sorting bowl",
  ring: "a checking ring",
  stack: "a stacking post",
};
