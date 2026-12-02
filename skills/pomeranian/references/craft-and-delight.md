# Craft and delight: what makes a product feel made with care

The tools make the art. This file is what Pomeranian asks of every part of it, and what
it checks before anything ships. The people named in brackets are the source of each
rule, from their public talks and interviews; quoted words are theirs as spoken, and the
rest is paraphrase.

## 1. Motivators first

Before any delight is planned, write what the customer wants from the product in three
lines [Nesrine Changuel]:
- **Functional:** what they need done ("know what I can still spend this week").
- **Personal emotional:** how they want to feel ("in control, not judged").
- **Social emotional:** how they want others to see them ("a good host", "on top of it").

When the emotional ones are hard to find, list what frustrates them today instead: "it's
easier to let you know what frustrates me." These lines go in the context pack, and
every delight below must trace back to one of them.

## 2. The delight plan

Delight is joy plus surprise, and it comes three ways: **remove friction**, **anticipate
a need**, **exceed an expectation** [Changuel]. Sort every planned moment on her grid:

| Kind | Serves | Example | Share of the plan |
|---|---|---|---|
| **Low** | a functional need only | a refund in two clicks instead of a form | about half |
| **Deep** | a functional and an emotional need at once | a playlist that knows you; tabs moved aside, never closed | about two fifths |
| **Surface** | an emotional need only | a birthday balloon, a year-end recap | about one tenth: one or two moments a product |

Rules for the plan:
- **Start at the low moments.** Find where the customer feels worst (an error, a wait,
  an empty start, a refund) and remove the friction there first. "Feel bad in the same
  way that customers feel bad." [Nan Yu]
- **Ask what a person would do.** "If my product was a human, how would the experience
  be better?" A good host would have remembered, warned, or done it already. [Changuel]
- **Anticipate, then hand control back.** Apply the coupon, fill the date, carry the
  metadata, and show that it was done so it can be undone. "You don't have to do anything,
  but you will know." [Nan Yu]
- **Celebrate only what was earned.** Confetti for a status reached, a goal met, a first
  success; never for a routine save. "If it doesn't bring any value, then don't do it."
  [Changuel] Points, badges and streaks only when the user wants a habit and the score
  is earned only by the core use (a lesson done, not a visit); never bolted on: delight
  comes from a good tool, not a reward [Rahul Vohra; Duolingo].
- **Copy the proven version of a known mechanic first,** then make it this product's
  own. [Colombo]
- **Make the moments worth sharing easy to screenshot:** the result whole on one phone
  screen, the product recognisable in it. [Josh Miller]
- **Check it is welcome in every situation.** A cheerful moment that lands on someone
  grieving, failing or in a serious meeting is a harm. Test each surface delight against
  the worst situation the customer could be in. [Changuel]
- **Keep something familiar.** A new thing with nothing known in it unsettles people
  rather than delighting them. [Changuel]
- **Plan for it wearing off.** The second surprise is smaller than the first. A surface
  delight either changes over time or appears rarely. [Changuel]
- **Fit play to the tool.** Play belongs in tools for making and exploring. In tools
  where precision matters, a quirk gets in people's way. [Dylan Field] The register in
  the context pack decides.
- **Delight is part of the function, not decoration on top.** [Changuel]

## 3. Micro-interactions and craft

Ask these of every interactive part, and check them in the judging pass.

- **Name the feeling of each moment** ("light and airy") before designing it. [Miller]
- **Nail the quality the category cannot do without** (for a browser, speed) before any
  polish. [Miller]

**Input and control**
- **Forgive near-misses.** A pointer moving diagonally towards a submenu keeps it open.
  A tap just outside a small target still lands. A typo in a search still finds the
  thing. "These kinds of details are almost impossible to spec or plan for if you're not
  there building it." [Karri Saarinen, on Linear's adaptive menu safe zones]
- **Accept loose input.** "2d", "next fri", "8am in Tokyo" all mean a time. Let people
  give a month or a quarter when that is all they know: never ask for false precision.
  [Vohra; Nan Yu]
- **Ask only when something would be lost.** Edits to an existing thing save themselves;
  closing a new, unsaved thing asks. A path with no checks at all felt "super unsafe".
  [Nan Yu]
- **No required field that helps reporting but slows the person doing the work.** Carry
  it from context instead. [Nan Yu]
- **The control's shape says its action** (a push door has no pull handle). [Nan Yu]
- **A peek over the page beats a new page or tab.** [Miller]
- **Never a plain A to Z picker:** rank by likely relevance, the likeliest first. [Bier]
- **Keyboard for the power user.** Every frequent action in a work-in tool has a key, and
  the key is shown where the action is. [Vohra]

**Speed as a feeling**
- **Precompute what people will open next** so it appears at once: summaries, the next
  item, the likely search. [Vohra]
- **Shorten the time to the best moment.** Count the steps from an empty start to the
  moment the product shows what it is for, and remove what stands between. [Field]
- **Optimistic where it is safe:** show the result of a press at once and reconcile
  after. Never optimistic for money, sending or deleting.

**Type and density**
- **Judge a typeface on the real screens.** It must be beautiful on its own, work for
  happy and grave messages alike, read fast, and set the product's own key strings well
  (an @, a currency, a code). [Vohra] Look again a day later before calling it final.
- **Hold the reading measure** for running text (`laws.md`). **Pull back on bold**:
  models reach for it, and most weight should be regular [Stephen Haney].
- **Density follows the job.** Dense and still reachable for power tools; sparse for
  consumer tools. [Katie Dill]

**Coherence**
- **Keep simple things simple; make complex things possible.** [Field]
- **Review the whole, not the latest change.** "We made all the right local decisions and
  yet together they're too complex." [Field]
- **Build from the product's general blocks, not a special case** that will not combine
  with the rest. [Ivan Zhao]
- **One voice** in the app, its emails and its page. [Brian Chesky]
- **Never a tab per form factor** (phone, desktop, web): one view that adapts. [Ugarte]
- **Words in the customer's own language.** [Nan Yu]

**Before it ships**
- **Click through every state with real data:** long and short content, scrolling, every
  animation path, interrupted. Saarinen held a feature back for janky motion found this
  way. [Saarinen]
- **Walk each key journey end to end, from where the customer starts** (a search, a link,
  an email), and log each moment: blocker, friction, or nice touch. Judge the whole
  journey, not one screen. "The user very, very rarely just deals with any aspect of what
  you build in isolation." [Dill, on Stripe's quarterly journey walks]
- **Good enough is not the bar.** "Good enough is not enough. It's mediocre." [Field] Say
  "almost, but no" when it is almost [Dill]. Raise the bar with the stakes: money, mail
  and health ship nothing half-built [Vohra].
- **Beauty earns trust.** "Things that are more beautiful increase trust." [Dill] A screen
  that works and looks careless loses the trust the work earned.

## 4. What reads as AI-made, and the fix

Most of the fix is taking things away. "A lot of avoiding the agent look is pulling
back." [Haney] These are checked in clusters, alongside `art-direction.md` section 10:
- Too much bold; more than three type sizes in one view.
- A coloured stripe down the side of cards; too many cards; too many icons.
- Tiny letter-spaced capitals as labels on everything; rows of pills and badges.
- Filler numbers nobody asked for.
- A light and dark switch added because it came free.
- Purple gradients; beige grounds with a fancy face chosen at random.
- In a demo or film: tiny corner labels, fake timecodes.
- An animation repeated down a page until it means nothing.

Counted, not judged (after better-design's design-system rules, MIT):
- **The first view carries at most about 60 words in 25 separate fragments**, one headline
  of about six words, and at most one supporting line of about fifteen words per section.
  Over that, delete copy; never shrink the type or move the words into a tooltip.
- **The competitor test.** Put a competitor's name in the headline. If it still reads
  true, it says nothing; the fix is the positioning, not the wording.
- **Labels in sentence case** at the system's label size, never tiny spaced capitals; no
  small label sitting directly above a heading.
- **One fact leads.** Never join two facts with a middot as equals; the one a person acts
  on leads, the rest recede by size or colour.
- **A nested corner's radius is the outer radius minus the gap**, never the next token.
- **A selected state is a fill, a weight or a colour**, never a bar down the left edge.
- **The first view has one main task and at most one summary**; on a consumer or public
  surface, more than three major regions or five visible actions is simplified. The
  main figure is at least 1.5 times the body text.

Banning one tell is not enough: the model "switches to the next usual look". Judge the
cluster, and replace what is taken away with the world's own idea, not with the next
default.
