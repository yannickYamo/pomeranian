// The assistant pieces on the kit page: a prompt box, a thinking indicator and a streaming
// reply working together, and an approval card, each in every state it can be in.
import { useEffect, useRef, useState } from "react";

import { PromptBox } from "@/components/motion/prompt-box";
import { StreamingReply } from "@/components/motion/streaming-reply";
import { ThinkingIndicator } from "@/components/motion/thinking-indicator";
import { ToolApproval } from "@/components/motion/tool-approval";
import { Button } from "@/components/ui/button";

import { Part, SampleStates } from "../part";

type Phase = "empty" | "thinking" | "streaming" | "answered" | "stopped" | "error" | "disabled" | "long";

const QUESTION = "What is due this week?";
const ANSWER =
  "Four tasks are due this week. Two are in Website refresh: the new home page copy, due Tuesday, and the image review, due Thursday. The onboarding checklist is due Wednesday, and the quarterly plan draft is due Friday. Nothing is overdue.";
const LONG_QUESTION =
  "Can you go through every project in the workspace, list each task that is due in the next two weeks with its owner and its date, and point out any that look blocked or have had no activity for more than five days?";
const LONG_ANSWER = `${ANSWER} ${ANSWER} Averyverylongwordwithnospacesthatcannotwrapatawordboundaryandmustbreakanywhere. ${ANSWER}`;

const SAMPLES: { value: Phase; label: string }[] = [
  { value: "empty", label: "Empty" },
  { value: "thinking", label: "Thinking" },
  { value: "streaming", label: "Streaming" },
  { value: "answered", label: "Answered" },
  { value: "stopped", label: "Stopped" },
  { value: "error", label: "Error" },
  { value: "disabled", label: "Disabled" },
  { value: "long", label: "Long content" },
];

/** What a sample state starts from: the question asked, the words of the answer shown, the draft. */
function sampleFor(next: Phase, answerWords: number): { question: string; shown: number; draft: string } {
  if (next === "empty" || next === "disabled") return { question: "", shown: 0, draft: "" };
  if (next === "thinking" || next === "streaming") return { question: QUESTION, shown: next === "streaming" ? 9 : 0, draft: "" };
  if (next === "stopped") return { question: QUESTION, shown: 18, draft: "" };
  if (next === "error") return { question: "", shown: 0, draft: QUESTION };
  if (next === "long") return { question: LONG_QUESTION, shown: LONG_ANSWER.split(" ").length, draft: LONG_QUESTION };
  return { question: QUESTION, shown: answerWords, draft: "" };
}

interface ConversationProps {
  phase: Phase;
  question: string;
  shown: number;
  text: string;
  answerKey: number;
  streaming: boolean;
}

function Conversation({ phase, question, shown, text, answerKey, streaming }: ConversationProps) {
  return (
    <div aria-busy={streaming || undefined} aria-label="Conversation" role="log" className="flex min-h-40 flex-col gap-4 rounded-lg border border-border p-4">
      {question ? (
        <p className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2 text-sm [overflow-wrap:anywhere]">{question}</p>
      ) : phase === "empty" ? (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Ask about this workspace</p>
          <p className="text-sm text-muted-foreground">What is due, who is on what, what changed since yesterday.</p>
        </div>
      ) : null}
      {phase === "thinking" ? <ThinkingIndicator label="Reading 4 projects" delay={150} /> : null}
      {shown > 0 && phase !== "error" ? <StreamingReply key={answerKey} text={text} streaming={phase === "streaming"} className="[overflow-wrap:anywhere]" /> : null}
      {phase === "stopped" ? <p className="text-sm text-muted-foreground">Stopped. What arrived is kept.</p> : null}
    </div>
  );
}

export function AssistantPart() {
  const [phase, setPhase] = useState<Phase>("empty");
  const [question, setQuestion] = useState("");
  const [shown, setShown] = useState(0);
  const [draft, setDraft] = useState("");
  const [answerKey, setAnswerKey] = useState(0);
  const timer = useRef<number | null>(null);
  const answer = phase === "long" ? LONG_ANSWER : ANSWER;
  const words = answer.split(" ");

  // Thinking lasts a moment, then the answer streams in a word at a time, at a model's reading pace.
  useEffect(() => {
    if (phase === "thinking") {
      timer.current = window.setTimeout(() => setPhase("streaming"), 1500);
    } else if (phase === "streaming") {
      if (shown >= words.length) {
        setPhase("answered");
        return;
      }
      timer.current = window.setTimeout(() => setShown((count) => count + 1), 200);
    }
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [phase, shown, words.length]);

  const ask = (message: string) => {
    setQuestion(message);
    setShown(0);
    setAnswerKey((key) => key + 1);
    setPhase("thinking");
  };

  const show = (next: Phase) => {
    const sample = sampleFor(next, words.length);
    setAnswerKey((key) => key + 1);
    setDraft(sample.draft);
    setQuestion(sample.question);
    setShown(sample.shown);
    setPhase(next);
  };

  const streaming = phase === "thinking" || phase === "streaming";
  const text = words.slice(0, shown).join(" ");

  return (
    <Part id="assistant" title="Prompt box, thinking indicator and streaming reply">
      <SampleStates id="ai" states={SAMPLES} value={phase} onChange={show} />
      <Conversation phase={phase} question={question} shown={shown} text={text} answerKey={answerKey} streaming={streaming} />
      <PromptBox
        fieldId="ai-field"
        value={draft}
        onValueChange={setDraft}
        onSend={ask}
        onStop={() => setPhase("stopped")}
        streaming={streaming}
        status={phase === "thinking" ? "Reading 4 projects" : "Writing the answer"}
        disabledReason={phase === "disabled" ? "The assistant is off for this workspace. An owner can turn it on in Settings." : undefined}
        error={phase === "error" ? "No answer came. Your message is kept; send it again." : undefined}
        placeholder="Ask about this workspace"
      />
    </Part>
  );
}

export function ToolApprovalPart() {
  const [round, setRound] = useState(0);
  const [note, setNote] = useState("");
  return (
    <Part id="approval" title="Tool approval">
      <div id="approval-card" className="flex flex-col gap-3">
        <ToolApproval
          key={round}
          action="Move 3 finished tasks to the archive"
          details="Website refresh: home page copy, image review, footer links. They stay searchable in the archive."
          undoSeconds={3}
          onAllow={() => setNote("The 3 tasks were moved to the archive.")}
          onDeny={() => setNote("Nothing was moved.")}
        />
        <ToolApproval
          action="Rename every task in the Onboarding guide project so each title starts with the step number it belongs to, and reorder them to match"
          details="Averyverylongtasknamewithnospacesthatcannotwrapatawordboundary, and 23 more tasks across 4 sections of the project."
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          id="approval-reset"
          variant="outline"
          onClick={() => {
            setRound((value) => value + 1);
            // The request comes back on screen: said, since nothing else tells a screen reader.
            setNote("The request is asked again.");
          }}
        >
          Ask again
        </Button>
        <p role="status" className="min-h-5 text-sm text-muted-foreground">
          {note}
        </p>
      </div>
    </Part>
  );
}
