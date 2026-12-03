// What the workshop shows, as data: the stations along the belt and the items that ride it.
// The scene, its still image and the screen-reader list are all drawn from these.

/** The look of a station. A gate hides an item inside it; the others stand beside or over the belt. */
export type StationKind = "gate" | "bowl" | "ring" | "stack";

export type Station = {
  /** The words on its floating label, and in the list read aloud. */
  label: string;
  kind: StationKind;
  /** What the station is read aloud as, in the product's words (say "the fraud check"); by default its kind's words. */
  spoken?: string;
  /** A figure from the product (say "12 checked"), on a second line of its label and read after it. */
  figure?: string;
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

/** The shapes a secondary object can take: two spools stacked, one spool, a tray of parcels, a potted plant, a block. */
export type DecorShape = "stack" | "parcel" | "plant" | "block" | "disc";

/**
 * A secondary object on the board, there to show what the product handles. `at` is its
 * place on the board in world units: x from -6 (left) to 6, z from -3.3 (back) to 3.3; the
 * belt runs along z = 0. `tone` is a station tone's index, or a colour (hex or rgb).
 */
export type DecorPiece = { shape: DecorShape; at: [x: number, z: number]; tone?: number | string };

/** The board's own objects: a potted shrub at the back, spools by the entrance, finished parcels by the exit. */
export const DEFAULT_DECOR: DecorPiece[] = [
  { shape: "plant", at: [5.05, -2.35] },
  { shape: "stack", at: [-5.0, 2.25] },
  { shape: "disc", at: [-4.3, 2.45] },
  { shape: "parcel", at: [4.65, 2.3] },
];
