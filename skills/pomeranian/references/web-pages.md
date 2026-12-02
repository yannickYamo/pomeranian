# Public pages: landing, marketing, pricing, first run

For a page whose reader has not chosen the product yet, and for the first minutes after
they have. `outcome-first-rules.md` is for the tool itself. The look comes from the
project's brand, else from `art-direction.md`; this file is what the page must say and
do, whatever it looks like.

A name in brackets is who said it, in a public talk, post or interview; the figures are theirs, from their product, and are a reason to
try the rule, never a promise of the same lift.

## 1. The first screen
- The headline answers three things: what it is, who it is for, to what end. Those and
  one call to action sit above the fold. [Schaad, YC design review]
- The clearest clue to what the product is sits above the fold too: the product itself,
  a real screenshot, a short demo. Never a stock photo, never an invented dashboard.
  [Epstein, Haney; Voje]
- No label, pill or kicker above the headline. Say it in the sentence or delete it.
- The hero is not exactly one viewport tall, and never says "scroll down". Let a strip
  of the next section show at the bottom of the first screen. [Schaad]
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
  Stripe's accordion failed in research; a visible grid with detail in place won. [Dill]
- Prefer proof only this product can show (a live figure, the real interface working)
  to proof every product can claim. [Dill]
- One visual language from top to bottom. A section that looks made separately breaks
  trust. [Schaad]
- Offer the page to machines as well: a plain markdown version an agent can read.
- The language comes from the browser's `Accept-Language`, never the IP; brand and
  product names carry `translate="no"`. [Vercel]

## 3. Pages for one offer (ads, sign-up, a newsletter)
- No navigation, no footer links, no social buttons: one way forward.
- The headline repeats the promise that brought the reader there.
- The form is visible without scrolling. Cold traffic: four fields at most.
- Three to five value points, then the action.

## 4. Pricing
- Tiers are named for who they are for. The highest is shown first, as the anchor.
- Four to six points and one action per tier. The annual saving is stated (15 to 20% is
  usual).
- Show the monthly figure for an annual price, worked out. For a trial, show the
  timeline and the date of the first charge.
- Mark a plan as recommended only when it is, and say why in a few words. A "Most
  popular" tag on the middle plan by reflex is a tell.

## 5. First run and empty states
- Never a blank slate. The first screen after sign-up holds a ready example, a template
  or the user's own imported thing. [Field, Poyar]
- An empty state explains the feature in a line, says what the user gets, and offers one
  action. [Rudin]
- Value before registration where the product allows it; registration last; single
  sign-on offered.
- Tap, not type. Edit a filled example, not a blank form. [Rudin]
- The unfamiliar step is never step one: put it inside a task the user already knows.
  [Schaffer]
- No intro carousel, no tour, no pulsing hotspots, no "What's new" modal. Teach in
  place, with the product's own content, when the feature is reached. [Grace, Rudin]
- In the first thirty seconds the user reads nothing. Every screen answers: how did I
  get here, what do I do now, what comes next. [Belsky]
- Replace a step with a default the product presumes, and let the user change it. A few
  confused users are a fair price for the rest arriving sooner. [Belsky] This is "assume
  and say so" from the outcome-first rules.
- A checklist of three or four real steps, with competing actions removed until the
  user has reached the first real result.
- A complex product: questions answered by large presses on one side, the user's own
  workspace building live on the other. [Isford, Airtable]
- A tooltip states the outcome, not the feature's name. No upsell during onboarding.

### Friction that earns its place
The laws say remove friction. The sources have three measured exceptions; use them on
purpose, never by accident:
- A few questions about the user's goal, answered by a press, raised sign-ups even with
  no personalisation behind them, because they made the product feel made for them.
  [Schaffer, Twilio]
- A choice put as accept or decline converts better than one with "skip" or "maybe
  later". [Berman]
- If set-up is what makes the product work, do not offer a way round it. [Pinero]

### Delight and reward
- Most delight is the function done well. Half of the effort goes to function, most of
  the rest to function with feeling, a tenth at most to surface delight. [Changuel]
- Celebration (confetti, a flourish) is for real effort by the user, once.
- Points, badges and streaks only when the user wants a habit and the score is earned
  only by the core use; never bolted on (`craft-and-delight.md` section 2). [Vohra;
  Duolingo] Real progress toward the user's own goal is shown (goal-gradient); invented
  progress is not.

## 6. Forms and sign-up
- One column. A label above each box, always visible; a placeholder is never the label.
- Ask only for what the next step needs. Every box has its `autocomplete`, `type` and
  `inputmode`, so the browser and the phone keyboard do the work; spellcheck is off for
  emails, codes and usernames, and a one-time code can be pasted whole.
- Check a box when the user leaves it, never while they type; once it has shown an
  error, re-check as they correct it. The message sits at the box, says what is wrong
  and what is accepted, and stays until fixed.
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
  says otherwise. [Haney] The design is mostly deleting: build, then remove what does
  not carry meaning.
- Hover makes a thing clearer (a tone step). It never dims it, moves the layout, hides
  what is needed, or chases the pointer. [Schaad]
- Scrolling is already the motion. No scroll-jacking, no pinned build-ups, no fade-in
  of every section on scroll, no auto-rotating carousel, no pointer-following button.
  An animation stays only if it carries the message of its own card or figure.
  [Schaad, Epstein, Dill] A scroll film is a decision of the art direction (`epic-design`,
  `gsap-scrolltrigger`), made once for a page that is one, never a default.
- A submenu has a safe zone on the diagonal so it does not close on a near miss.
  [Saarinen]
- Icons: one or two telling details, a metaphor and not a product, no text inside.
  A logo reads at a glance at its smallest real size (the avatar). [Kare, Hische]
- Light and dark: build the one the brand is. A toggle is a feature with a cost; add it
  when the product is used for hours or the owner asks. A pure-black inverted page is
  not a dark theme. [Haney]
- Line length: 45 to 75 characters for reading prose. Dense product text read in
  scanning, such as mail, can run wider (Superhuman fixes its own measure). Set it on
  purpose.
- Smoothness is a reason to hold a launch. [Dill: Stripe held its site for four
  animations that were not smooth]

## 7. What reads as generated
The tells and their fixes are in `art-direction.md` section 10. Read the dated
registries too when they are installed, and check the result against them: `design-taste-frontend/references/tells.md` and `impeccable/reference/craft-floor.md`.
The short list, agreed by every source behind this skill:

- Violet or indigo gradients, glows, gradient text, glass cards.
- A tiny tracked uppercase label over every heading; a pill above the headline; one
  word of the headline in its own colour (unless it is the world's device).
- Three identical cards, each an icon in a rounded square; a bento by reflex; a card
  inside a card; a coloured stripe down the side of a card.
- Emoji or stock icons as feature icons. Decorative 01 / 02 / 03.
- A fake dashboard with red, amber and green tiles. A wall of big invented numbers.
- Cream ground with a terracotta accent and an italic serif headline: the "fix" for the
  first wave, now the most recognisable generated look.
- Copy: "seamless", "effortless", "unlock", "elevate", "powerful"; "X. Y." fragment
  headings; "not X but Y"; em dashes everywhere; an arrow after every link; invented
  people and companies (Acme, a default cast of names).

Two cautions from the people who maintain those lists. A ban moves the model to the next
cliché: name your first three choices, discard them, and take the fourth, or draw from a
curated set. [Bakaus] And the list is dated: it moves, so re-read the registries; do not
trust this summary a year from now.
