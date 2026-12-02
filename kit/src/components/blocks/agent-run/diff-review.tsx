// From better-design (MIT), adapted: theme inks for added and removed lines, a focusable
// scroll frame for long lines, and no undefined scroll-fade utilities.
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { count, type DiffFile, type DiffLine } from "./data";

const LINE_SURFACE = { add: "bg-success/10", del: "bg-destructive/10", same: "" } satisfies Record<DiffLine["kind"], string>;
const LINE_SIGN = { add: "+", del: "-", same: " " } satisfies Record<DiffLine["kind"], string>;
const LINE_WORD = { add: "Added", del: "Removed", same: "" } satisfies Record<DiffLine["kind"], string>;

export interface DiffReviewProps {
  files: DiffFile[];
  onApprove: () => void;
  onReject: () => void;
}

/**
 * The agent's proposed change: one tab per file with its added and removed lines, then
 * Reject and Approve. Nothing is written until a person approves.
 */
export function DiffReview({ files, onApprove, onReject }: DiffReviewProps) {
  const first = files[0];
  if (!first) return null;
  return (
    <section aria-label="Change waiting for approval" className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <p className="text-sm">
        <span className="font-medium">The agent wants to write {files.length} files.</span>{" "}
        <span className="text-muted-foreground">Review the change before it is saved.</span>
      </p>
      <Tabs defaultValue={first.path} className="min-w-0">
        <div className="max-w-full overflow-x-auto">
          <TabsList>
            {files.map((file) => (
              <TabsTrigger key={file.path} value={file.path} className="pointer-coarse:min-h-11">
                <span className="flex items-center gap-1.5 font-mono text-xs">
                  {file.path.split("/").pop()}
                  <span className="sr-only">,</span>
                  <span>+{count(file, "add")}</span>
                  <span>-{count(file, "del")}</span>
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {files.map((file) => (
          <TabsContent key={file.path} value={file.path} className="min-w-0">
            <div className="overflow-hidden rounded-lg bg-muted">
              <p className="border-b border-border px-3 py-1.5 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">{file.path}</p>
              {/* Code does not wrap: a long line scrolls in its own frame, which the keyboard can reach. */}
              <div tabIndex={0} role="region" aria-label={`Changes to ${file.path}`} className="overflow-x-auto outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <ol className="py-1 font-mono text-xs">
                  {file.lines.map((line, index) => (
                    <li key={index} className={cn("flex min-w-max", LINE_SURFACE[line.kind])}>
                      <span aria-hidden="true" className="w-10 shrink-0 pr-2 text-right text-muted-foreground tabular-nums">
                        {line.line}
                      </span>
                      <span aria-hidden="true" className="w-4 shrink-0 text-foreground">
                        {LINE_SIGN[line.kind]}
                      </span>
                      {LINE_WORD[line.kind] ? <span className="sr-only">{LINE_WORD[line.kind]}: </span> : null}
                      <span className={cn("pr-3 whitespace-pre", line.kind === "same" ? "text-muted-foreground" : "text-foreground")}>{line.text || " "}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onReject} className="pointer-coarse:h-11">
          Reject
        </Button>
        <Button onClick={onApprove} className="pointer-coarse:h-11">
          Approve and write
        </Button>
      </div>
    </section>
  );
}
