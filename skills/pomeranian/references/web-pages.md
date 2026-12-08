# Public pages: landing, marketing, pricing, first run

For a page whose reader has not chosen the product yet, and for the first minutes after
they have. `screens.md` is for the tool itself. The look comes from the
project's brand, else from `look.md`; this file is what the page must say and
do, whatever it looks like.

A company in brackets is where a figure comes from; it is a reason to try the rule,
never a promise of the same lift.

## 1. The first screen
- The headline answers three things: what it is, who it is for, to what end. Those and
  one call to action sit above the fold.
- The clearest clue to what the product is sits above the fold too: the product itself,
  a real screenshot, a short demo. Never a stock photo, never an invented dashboard.
  Where the product turns input into a result, the first screen holds the real field:
  typing works there, with no click-through, and the result shows before any sign-up. A
  box drawn like a field that cannot be typed in is a broken promise.

- No label, pill or kicker above the headline. Say it in the sentence or delete it.
- The hero is not exactly one viewport tall, and never says "scroll down". Let a strip
  of the next section show at the bottom of the first screen.
- Headline one or two lines. Button copy is a verb and an object, three to six words;
  never "Learn more", "Get started" alone, "Discover", "Explore". Two actions in the
  hero at most, one of them quiet.
- Proof above the fold is one of: real customer logos, one number, one quote. Only what
  is true and can be shown. Never an invented figure, customer or review.

## 2. Order of the page
The order is the order of the argument for this product, set in the brief's shape. An
instrument's blueprint is raw material, never the order. The list below is what a page must
have answered by its end, in the sequence that most often works. Used unchanged on
every page it becomes a tell itself, so drop what this product has nothing true to say
about:

1. Hero: what, who, to what end, one action, the product.
2. Proof: logos, or the testimonials if they are strong.
3. The problem, in the reader's words.
4. Three or four benefits. Feature rows work best at three; five is the ceiling. Each
   has a title, two sentences, two or three points and a picture of the real thing.
5. How it works, in three steps, only if the steps are real.
6. Pricing, or the route to it.
7. Questions: five to seven real objections.
8. The same call to action again.

- One action, repeated. A page may show its primary button several times; it may not
  show several different primary actions. This is how "one primary action per screen"
  reads on a long page.
- Key messages are never behind a tab or an accordion: readers do not open them.
  Stripe's accordion failed in research; a visible grid with detail in place won.
- Prefer proof only this product can show (a live figure, the real interface working)
  to proof every product can claim.
- One visual language from top to bottom. A section that looks made separately breaks
  trust.
- Offer the page to machines as well: a plain markdown version an agent can read.
- The language comes from the browser's `Accept-Language`, never the IP; brand and
  product names carry `translate="no"`. [Vercel]

## 3. Pages for one offer (ads, sign-up, a newsletter)
- No navigation, no footer links, no social buttons: one way forward.
- The headline repeats the promise that brought the reader there.
- The form is visible without scrolling. Cold traffic: four fields at most.
- Three to five value points, then the action.

## 4. Pricing
- Tiers are named for who they are for. A new consumer product starts with one tier,
  monthly and yearly; with several, the highest is shown first, as the anchor.
- Four to six points and one action per tier. The annual saving is stated (15 to 20% is
  usual).
- Show the monthly figure for an annual price, worked out. For a trial, show the
  timeline and the date of the first charge.
- Mark a plan as recommended only when it is, and say why in a few words. A "Most
  popular" tag on the middle plan by reflex is a tell.
- The whole price, the next charge and the way out: `customer.md` section 11.

## 5. First run and empty states
The first mile (no blank start, no tour) is in `customer.md` section 5, value before
sign-up in section 6; empty states and wayfinding are in `screens.md`
sections 8 and 5. On top of those:
- A ready example, a template or the user's own imported thing fills the first screen
  after sign-up.
- Registration last; single sign-on offered.
- Tap, not type. Edit a filled example, not a blank form.
- The unfamiliar step is never step one: put it inside a task the user already knows.

- No intro carousel, no pulsing hotspots, no "What's new" modal. Teach in place, with
  the product's own content, when the feature is reached.
- In the first thirty seconds the user reads nothing.
- Replace a step with a default the product presumes, and let the user change it. A few
  confused users are a fair price for the rest arriving sooner. This is "assume
  and say so" from `screens.md` section 1.
- A checklist of three or four real steps, with competing actions removed until the
  user has reached the first real result.
- A tooltip states the outcome, not the feature's name. No upsell during onboarding.

### Friction that earns its place
The laws say remove friction. The sources have three measured exceptions; use them on
purpose, never by accident:
- A few questions about the user's goal, answered by a press, raised sign-ups even with
  no personalisation behind them, because they made the product feel made for them.
  [Twilio]
- A choice put as accept or decline converts better than one with "skip" or "maybe
  later". This is for a step of set-up. A purchase, a consent or a permission prompt
  follows `customer.md` section 11.
- If set-up is what makes the product work, do not offer a way round it.

### Delight and reward
- Most delight is the function done well. Half of the effort goes to function, most of
  the rest to function with feeling, a tenth at most to surface delight.
- Celebration (confetti, a flourish) is for real effort by the user, once.
- Points, badges and streaks: `delight.md` section 2. Real progress toward the user's own goal is shown (goal-gradient); invented
  progress is not.

## 6. Forms and sign-up
- One column. A label above each box, always visible; a placeholder is never the label.
- Ask only for what the next step needs. Every box has its `autocomplete`, `type` and
  `inputmode`, so the browser and the phone keyboard do the work; spellcheck is off for
  emails, codes and usernames, and a one-time code can be pasted whole.
- Check a box when the user leaves it, never while they type; once it has shown an
  error, re-check as they correct it. The message itself follows `screens.md` section 7.
- Accept what people type (spaces in a card number, a pasted code, any case in an
  email) and tidy it for them.
- A password: show and hide, the rules stated before the first mistake, paste allowed.
- The button says what happens ("Create account"). It stays enabled until the submit
  starts, and the request carries an idempotency key so a double press sends once. On
  submit it shows progress, keeps everything entered if the server refuses, and puts
  focus on the first problem. [Vercel]
- Text in a box is 16 px or larger on a phone.

## 6b. Craft that readers notice on public pages
- Three type sizes per section at most; weights at regular or below unless the brand
  says otherwise. The design is mostly deleting: build, then remove what does
  not carry meaning.
- Hover makes a thing clearer (a tone step). It never dims it, moves the layout, hides
  what is needed, or chases the pointer.
- On a page that converts, scrolling is already the motion: no scroll-jacking, no pinned
  build-ups, no fade-in of every section, no auto-rotating carousel, no pointer-following
  button; an animation stays only if it carries its own card's message.
- **A showcase** (the brief's Register) is the opposite: the experience is the argument.
  Expected, each from `.pomeranian/effects.md`: smooth scroll, pinned and scrubbed scenes,
  parallax layers, an entrance per act, display type, a 3D or bent-image signature
  (`epic-design`, `gsap-scrolltrigger`, React Three Fiber). Write `effects.md` first: each
  Bar site's effects section by section, each routed (`route.mjs --ask`) and marked built
  or why not. Kept: reduced motion stills every scene, the action reachable at every
  point, the largest paint under 2.5 s.
- A submenu's safe zone on the diagonal: `screens.md` section 14.
- Icons: one or two telling details, a metaphor and not a product, no text inside.
  A logo reads at a glance at its smallest real size (the avatar).
- Light and dark: build the one the brand is. A toggle is a feature with a cost; add it
  when the product is used for hours or the owner asks. A pure-black inverted page is
  not a dark theme.
- Line length: 45 to 75 characters for reading prose. Dense product text read in
  scanning, such as mail, can run wider (Superhuman fixes its own measure). Set it on
  purpose.
- Smoothness is a reason to hold a launch. (Stripe held its site for four animations that were not smooth.)

## 7. What reads as generated
The tells and their fixes are in `look.md` section 9.
