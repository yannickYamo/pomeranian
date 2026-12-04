// Sample data for the agent run: a coding agent adding due dates to a task list.
// Rewritten from better-design's sample (MIT) to neutral content.

/** The kind of work a step does. It picks the step's icon. */
export type StepKind = "plan" | "read" | "search" | "edit" | "run";

/** One step of the agent's run. */
export interface RunStep {
  id: string;
  kind: StepKind;
  /** The verb while the step runs, such as "Reading". */
  live: string;
  /** The verb once it ends, such as "Read". */
  past: string;
  /** What the step works on, such as a file path. Shown as code. */
  target: string;
  /** How long the step takes, in milliseconds of the simulation. */
  duration: number;
  input: string;
  output: string;
}

/** One line of a file diff. */
export interface DiffLine {
  kind: "add" | "del" | "same";
  /** The line number in the new file, or in the old file for a removed line. */
  line: number;
  text: string;
}

/** One file the agent wants to change. */
export interface DiffFile {
  path: string;
  lines: DiffLine[];
}

export interface RunTask {
  title: string;
  repo: string;
}

export const TASK: RunTask = {
  title: "Show a due date on each task in the project list",
  repo: "workspace/web-app",
};

/** The same task with every field at its worst length, for the long-content state. */
export const LONG_TASK: RunTask = {
  title:
    "Show a due date on each task in the project list, mark the overdue ones, sort them first in every view that lists tasks, and keep the order when the list is filtered",
  repo: "workspace/a-repository-name-long-enough-to-wrap-in-the-header",
};

/** The steps before the agent asks to write. The rest run after approval. */
export const PLAN_STEPS = 5;
/** The index of the step that runs the tests, where the failed state stops. */
export const TEST_STEP = 6;

export const STEPS: RunStep[] = [
  {
    id: "plan",
    kind: "plan",
    live: "Planning",
    past: "Planned",
    target: "the change",
    duration: 500,
    input: "Show a due date on each task in the project list.",
    output: "1. Find where a task row is drawn.\n2. Make the due date a date, not text.\n3. Show it in the row, marked when overdue.",
  },
  {
    id: "read-row",
    kind: "read",
    live: "Reading",
    past: "Read",
    target: "src/tasks/task-row.tsx",
    duration: 400,
    input: "read src/tasks/task-row.tsx",
    output: "88 lines. The row shows the title and the assignee only.",
  },
  {
    id: "search",
    kind: "search",
    live: "Searching for",
    past: "Searched for",
    target: "dueDate",
    duration: 400,
    input: 'search "dueDate" src',
    output: "2 matches, in src/tasks/types.ts and src/tasks/task-row.test.ts.",
  },
  {
    id: "read-types",
    kind: "read",
    live: "Reading",
    past: "Read",
    target: "src/tasks/types.ts",
    duration: 400,
    input: "read src/tasks/types.ts",
    output: "34 lines. A task has an optional due date, stored as text.",
  },
  {
    id: "draft",
    kind: "edit",
    live: "Drafting",
    past: "Drafted",
    target: "2 file changes",
    duration: 500,
    input: "Draft edits to types.ts and task-row.tsx.",
    output: "+7 lines, -1 line across 2 files. Waiting for approval before writing.",
  },
  {
    id: "write",
    kind: "edit",
    live: "Writing",
    past: "Wrote",
    target: "2 files",
    duration: 400,
    input: "write src/tasks/types.ts\nwrite src/tasks/task-row.tsx",
    output: "Both files saved.",
  },
  {
    id: "test",
    kind: "run",
    live: "Running",
    past: "Ran",
    target: "the task tests",
    duration: 600,
    input: "npm test src/tasks",
    output: "18 tests passed in 2.4 s.",
  },
  {
    id: "lint",
    kind: "run",
    live: "Checking",
    past: "Checked",
    target: "types and lint",
    duration: 400,
    input: "npm run typecheck && npm run lint",
    output: "No errors. No warnings.",
  },
];

/** What the failed state reports for the test step. */
export const TEST_FAILURE = "16 of 18 tests passed. 2 failed in src/tasks/task-row.test.ts: the row expects a due date written as text.";

export const DIFF: DiffFile[] = [
  {
    path: "src/tasks/types.ts",
    lines: [
      { kind: "same", line: 8, text: "export interface Task {" },
      { kind: "same", line: 9, text: "  id: string;" },
      { kind: "same", line: 10, text: "  title: string;" },
      { kind: "del", line: 11, text: "  dueDate?: string;" },
      { kind: "add", line: 11, text: "  dueDate?: Date;" },
      { kind: "same", line: 12, text: "}" },
      { kind: "add", line: 13, text: "" },
      { kind: "add", line: 14, text: "export function isOverdue(task: Task, today: Date) {" },
      { kind: "add", line: 15, text: "  return task.dueDate !== undefined && task.dueDate < today;" },
      { kind: "add", line: 16, text: "}" },
    ],
  },
  {
    path: "src/tasks/task-row.tsx",
    lines: [
      { kind: "same", line: 21, text: "  return (" },
      { kind: "same", line: 22, text: "    <Row>" },
      { kind: "same", line: 23, text: "      <Title>{task.title}</Title>" },
      { kind: "add", line: 24, text: "      {task.dueDate && <DueDate date={task.dueDate} overdue={isOverdue(task, today)} />}" },
      { kind: "same", line: 25, text: "      <Assignee person={task.assignee} />" },
      { kind: "same", line: 26, text: "    </Row>" },
    ],
  },
];

export const count = (file: DiffFile, kind: DiffLine["kind"]) => file.lines.filter((line) => line.kind === kind).length;
