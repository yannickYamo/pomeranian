import type { ReactNode } from "react";

/** One thing shown on the stage. */
export interface StageItem {
  id: string;
  /** The word set behind the object, as large as the stage allows: a flavour, a model, a colour. */
  word: string;
  name: string;
  /** One line under the name: what it is, in the customer's words. */
  line: string;
  /** A price or a figure, when there is one. */
  detail?: string;
  /** The stage's ground for this item, and the ink that is read on it. Any CSS colour; the pair must pass contrast. */
  ground: string;
  ink: string;
  /** The object: a cut-out picture or a drawing. It is decoration; the name says what it is. */
  picture: ReactNode;
}
