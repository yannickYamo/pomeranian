# Forms, tables and failed saves

For a screen people work in, on top of `screens.md`. The kit has a proven
table (`blocks/data-table`) and a settings page with every failed save
(`blocks/settings-page`): start from them.

## 1. Conventional first
- On a screen used all day the familiar pattern is the delight: the table, the form
  and the keys people already know. Invention is kept for the
  one thing this product does that no other does.
- Density follows `screens.md` section 4, and the look is the quiet register in `look.md`.

## 2. Forms
- One column, in the order the person thinks. A label above each field, always in view;
  a placeholder is never the label. Help sits between the label and the field, only where
  it changes what is typed or decided (a format, a limit, what happens next).
- Ask only what the job needs now. Mark the optional field, not the required one. What
  the product can work out is not a field.
- A field's width, keyboard and `autocomplete` say what goes in it: a short box for a
  postcode, the number pad for an amount, the browser filling a name or an address.
- A name is one field that takes any name: one letter, an apostrophe, a hyphen, a
  space, any script, no forced capitals. An address takes what the country uses, and a
  phone number takes spaces and a country code.
- Validation runs when the person leaves a field, never on the first keystrokes. Once it is
  marked wrong, clear the mark the moment it is right.
- On a submit with errors, each error is at its field in words that say the fix, and
  focus goes to the first one. A long form adds a summary on top, each line a link to
  its field. Nothing entered is lost.
- The button names what it does and stays pressable: pressing it shows what is missing.
- A safe setting saves as it changes and says "Saved". Anything with a consequence takes
  a Save press, and the page says while changes are unsaved. One screen uses one of the
  two, or says which part does which. Unsaved changes are kept as a draft on leaving; where
  they cannot be kept, the page asks once.
- A draft holds only the fields the person changed. Opened again, every other field shows
  what is saved now, and a drafted field someone else saved since is asked about (section 4).
  It is kept under the signed-in person's id and forgotten after a set time (a week): a
  shared computer never shows one person's edits to the next.
- Every way to save takes one path: the button, the shortcut and a save that resumes meet
  the same checks and the same recovery.
- A long form with many fields is split by topic (a wizard). Each step is saved, Back keeps everything, and a draft
  survives a closed tab.

## 3. Tables
- A table is for comparing rows. Under about five rows, or with one column that
  matters, use a list.
- Columns follow the job: what names the row first, what the person acts on next. The
  rest can be hidden, and the choice is remembered.
- Words left, figures right in tabular digits, one date format, an en dash in an empty
  cell. A time read across time zones names its zone. A unit every row shares goes in the header.
- A column that sorts has a button in its header, and the header cell says the direction
  (`aria-sort`). One sort at a time, kept in the URL. A new sort or filter starts at the
  first page.
- The filter sits above the table and the count that matched is said ("12 of 48"). No
  results: the way back is one press.
- Rows are selected by a checkbox on each and one for all. The bulk actions appear with the
  count. A bulk action is undone, not confirmed, unless it cannot be undone.
- A bulk action or an import that fails in part says which rows failed and why, keeps
  them selected, and leaves the rest done.
- One action per row in view, the others in a menu at the row's end. The whole row is
  pressable only when pressing opens it, shown before hover (a chevron).
- Loading holds the rows' final height. Empty says what belongs here. An error keeps the
  rows already on screen.
- Pagination when the total is known ("1–10 of 48"), "Show more" for a feed, and never an
  infinite scroll above a footer.
- Narrow: each row restacks as a labelled card, or the table scrolls in its own frame
  with the first column held.
- A table of hundreds or thousands of rows draws only the rows in view (virtualised);
  search and filter still cover all.
- Long text is cut in the cell with the whole text reachable, and the header stays in
  view while the rows scroll.

## 4. When a save cannot save
- **Signed out mid-work.** What was typed stays on screen. The message says so and
  offers the sign-in at the place, and the save resumes after it. Never a redirect that
  drops the work.
- **Someone else changed it (a conflict).** Their value is shown beside the person's own, and the
  person chooses, field by field when several differ. Neither side is overwritten
  silently.
- **Offline.** Said once, in words, where the save is. The changes are kept on the
  device, retried when the connection returns, and the page says when they are saved.
  What cannot work offline is disabled with the reason.
- **Timed out or failed.** The control returns to what it was, with the reason and a
  retry. A retry never sends twice: not a payment, not a message.
- **Said aloud.** The reason is put into an alert that was on the page, empty, before the
  save: a role added together with its words is often not spoken. The "Saving" message
  does not outlive the failure.
- A session about to end warns in time and is extended in one press (`screens.md`
  section 16).
