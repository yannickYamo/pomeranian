// Ready scenes for the stack: a generic product story, neutral words only. Each is plain
// data, layers from the bottom up and the connectors between adjacent ones.
import { RecordsPlane, STEP_POINTS, StepCards, ToolsScreen } from "./content";
import type { StackConnector, StackLayer } from "./types";

const TOOLS: StackLayer = {
  id: "tools",
  label: "Your tools",
  description: "the apps your team already works in.",
  content: <ToolsScreen />,
  tone: "solid",
};

const DATA: StackLayer = {
  id: "data",
  label: "Your data",
  description: "what those tools hold: records, files and their history.",
  content: <RecordsPlane />,
  tone: "faint",
};

const ASSISTANT: StackLayer = {
  id: "assistant",
  label: "The assistant",
  description: "reads, weighs, decides and checks, inside the tools you have.",
  content: <StepCards />,
  tone: "accent",
};

/** Each step card on layer `from + 1` takes a connector from the layer below. */
const intoSteps = (from: number): StackConnector[] => STEP_POINTS.map((point) => ({ from, ...point }));

/** Points on the tools screen: its mark, a week's bar, and this week's bar. */
const FROM_TOOLS: StackConnector[] = [
  { from: 0, x: 0.07, y: 0.1 },
  { from: 0, x: 0.45, y: 0.36 },
  { from: 0, x: 0.93, y: 0.3 },
];

export const DEFAULT_SCENE = {
  layers: [TOOLS, DATA, ASSISTANT],
  connectors: [
    ...FROM_TOOLS,
    ...intoSteps(1),
  ],
};

export const TWO_SCENE = {
  layers: [TOOLS, ASSISTANT],
  connectors: intoSteps(0),
};

export const FIVE_SCENE = {
  layers: [
    TOOLS,
    { id: "files", label: "Your files", description: "documents and notes.", content: <RecordsPlane sets={[2, 4]} />, tone: "faint" },
    DATA,
    { id: "rules", label: "Your rules", description: "what must always hold.", content: <RecordsPlane sets={[3, 3, 3, 3]} />, tone: "faint" },
    ASSISTANT,
  ] satisfies StackLayer[],
  connectors: [
    ...FROM_TOOLS.slice(1),
    { from: 1, x: 0.62, y: 0.3 },
    { from: 2, x: 0.86, y: 0.78 },
    { from: 2, x: 0.2, y: 0.25 },
    ...intoSteps(3),
  ],
};

export const LONG_SCENE = {
  layers: [
    { ...TOOLS, label: "Every tool your team already opens each morning, from mail to the shared drive" },
    DATA,
    { ...ASSISTANT, label: "The assistant that reads everything your team has written so far" },
  ],
  connectors: DEFAULT_SCENE.connectors,
};
