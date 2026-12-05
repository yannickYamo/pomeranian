import type { StageItem } from "./types";

interface BottleProps {
  /** The drink's colour, its darker side and its light. */
  body: string;
  shade: string;
  light: string;
  cap: string;
  /** The label's ground and what is written on it. */
  label: string;
  ink: string;
  name: string;
}

/** A bottle drawn in the page: a body with a lit side, a cap, a label and its own shadow. */
function Bottle({ body, shade, light, cap, label, ink, name }: BottleProps) {
  const id = name.replace(/\W/g, "");
  return (
    <svg viewBox="0 0 200 420" role="presentation" className="-rotate-6 drop-shadow-[0_18px_24px_rgb(0_0_0/0.22)]">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2="1">
          <stop offset="0" stopColor={shade} />
          <stop offset="0.35" stopColor={body} />
          <stop offset="0.7" stopColor={body} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={`${id}-cap`} x1="0" x2="1">
          <stop offset="0" stopColor={cap} />
          <stop offset="0.5" stopColor={light} stopOpacity="0.9" />
          <stop offset="1" stopColor={cap} />
        </linearGradient>
      </defs>
      <rect x="68" y="8" width="64" height="44" rx="10" fill={`url(#${id}-cap)`} />
      <rect x="68" y="20" width="64" height="4" fill="#000" opacity="0.12" />
      <path d="M72 50h56v22c0 12 34 22 34 62v236c0 22-18 40-40 40H78c-22 0-40-18-40-40V134c0-40 34-50 34-62z" fill={`url(#${id}-body)`} />
      <path d="M52 140c0-26 22-36 26-56v300c-14 0-26-12-26-26z" fill={light} opacity="0.35" />
      <rect x="38" y="190" width="124" height="130" fill={label} />
      <text x="100" y="246" textAnchor="middle" fontSize="28" fontWeight="800" fill={ink} style={{ letterSpacing: "-0.04em" }}>
        {name}
      </text>
      <text x="100" y="274" textAnchor="middle" fontSize="13" fill={ink} opacity="0.75">
        cold pressed
      </text>
      <circle cx="100" cy="298" r="7" fill={body} />
    </svg>
  );
}

/** Three drinks for the kit page: each brings its own ground, ink and word. */
export const DRINKS: StageItem[] = [
  {
    id: "berry",
    word: "Berry",
    name: "Berry smoothie",
    line: "Raspberry, blueberry and oat. Nothing else.",
    detail: "$4.50",
    ground: "oklch(0.88 0.07 305)",
    ink: "oklch(0.25 0.09 305)",
    picture: <Bottle body="#a2418f" shade="#6f2463" light="#f5c9ec" cap="#3c1a4a" label="#fbf3fa" ink="#4a1d52" name="Berry" />,
  },
  {
    id: "mango",
    word: "Mango",
    name: "Mango smoothie",
    line: "Alphonso mango, lime and a pinch of salt.",
    detail: "$4.50",
    ground: "oklch(0.9 0.11 85)",
    ink: "oklch(0.3 0.08 60)",
    picture: <Bottle body="#f0a11c" shade="#c2740a" light="#ffe9b0" cap="#5a3206" label="#fff8e6" ink="#5a3206" name="Mango" />,
  },
  {
    id: "greens",
    word: "Greens",
    name: "Greens smoothie",
    line: "Spinach, apple, ginger and a long squeeze of lemon.",
    detail: "$4.90",
    ground: "oklch(0.3 0.06 155)",
    ink: "oklch(0.95 0.05 140)",
    picture: <Bottle body="#5c9a3a" shade="#356a22" light="#d9f2c4" cap="#12301a" label="#f3faea" ink="#1f4a22" name="Greens" />,
  },
];

/** The same stage with words at their worst length. */
export const LONG_DRINKS: StageItem[] = DRINKS.map((drink, i) =>
  i === 0
    ? { ...drink, word: "Elderflower", name: "Elderflower, blackcurrant and wild blueberry smoothie", line: "Pressed this morning from fruit picked on the north slope, with oat milk from the farm next door and nothing added." }
    : drink,
);
