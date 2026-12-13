import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LinkIcon, Loader2Icon, MoreHorizontalIcon } from "lucide-react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { AgentRunPart, DataTablePart, MetricsPart, SettingsPart } from "./demos/blocks";
import { AssistantPart, ToolApprovalPart } from "./demos/ai";
import { HoldPart, NumberTickerPart, SegmentedPart, StatusBadgePart, SubmitPart, UndoPart } from "./demos/micro";
import { IsoLinePart } from "./demos/scenes";
import { LayerStackPart } from "./demos/scenes-stack";
import { DioramaPart } from "./demos/scenes-diorama";
import { ShapesPart } from "./demos/scenes-shapes";
import { AtmospherePart } from "./demos/scenes-atmosphere";
import { ProductStagePart, ScrollFilmPart } from "./demos/scenes-stage";
import { Part } from "./part";


function Buttons() {
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = () => {
    setPending(true);
    setSaved(false);
    window.setTimeout(() => {
      setPending(false);
      setSaved(true);
    }, 1200);
  };
  return (
    <Part id="buttons" title="Button">
      <div className="flex flex-wrap items-center gap-2">
        <Button id="save" className="min-w-24" onClick={save} disabled={pending} focusableWhenDisabled aria-busy={pending || undefined}>
          {pending && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {pending ? "Saving" : "Save"}
        </Button>
        <Button variant="outline">Cancel</Button>
        <Button variant="destructive">Delete</Button>
        <Button disabled>Unavailable</Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {saved ? "Saved." : ""}
      </p>
    </Part>
  );
}

function TextField() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = input.current?.value.trim() ?? "";
    if (!/^[^@\s]+@[^@\s]+$/.test(value)) {
      setSent(false);
      setError(value ? "An email address needs an @ and a domain." : "Enter an email address.");
      input.current?.focus();
      return;
    }
    setError("");
    setSent(true);
  };
  return (
    <Part id="field" title="Text field">
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            ref={input}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "email-hint email-error" : "email-hint"}
            onChange={() => setSent(false)}
          />
          <FieldDescription id="email-hint">Used only to sign in.</FieldDescription>
          {error && <FieldError id="email-error">{error}</FieldError>}
        </Field>
        <div className="flex items-center gap-3">
          <Button id="email-submit" type="submit">
            Continue
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {sent ? "Address accepted." : ""}
          </p>
        </div>
      </form>
    </Part>
  );
}

const repeatItems = [
  { label: "Never", value: "never" },
  { label: "Every day", value: "daily" },
  { label: "Every week", value: "weekly" },
  { label: "Every month", value: "monthly" },
];

function SelectPart() {
  return (
    <Part id="select" title="Select">
      <div className="flex flex-col gap-2">
        <Label id="repeat-label">Repeat</Label>
        <Select items={repeatItems} defaultValue="never">
          <SelectTrigger id="repeat" aria-labelledby="repeat-label" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {repeatItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </Part>
  );
}

function Choices() {
  return (
    <Part id="choices" title="Checkbox and switch">
      <Field orientation="horizontal">
        <Checkbox id="summary" />
        <FieldLabel htmlFor="summary">Send me a weekly summary</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Switch id="compact" />
        <FieldLabel htmlFor="compact">Compact view</FieldLabel>
      </Field>
    </Part>
  );
}

function TabsPart() {
  return (
    <Part id="tabs" title="Tabs">
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">A short summary of what is here.</TabsContent>
        <TabsContent value="activity">Nothing has changed this week.</TabsContent>
        <TabsContent value="settings">Choices that apply to this page only.</TabsContent>
      </Tabs>
    </Part>
  );
}

function Overlays() {
  return (
    <Part id="overlays" title="Dialog, drawer and menu">
      <div className="flex flex-wrap gap-2">
        <Dialog>
          <DialogTrigger id="open-dialog" render={<Button variant="outline" />}>
            Rename
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename this item</DialogTitle>
              <DialogDescription>The new name shows everywhere the item appears.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="new-name">Name</FieldLabel>
              <Input id="new-name" defaultValue="Draft outline" />
            </Field>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <DialogClose render={<Button />}>Rename</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Drawer>
          <DrawerTrigger id="open-drawer" render={<Button variant="outline" />}>
            Filters
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>Narrow the list to what you need.</DrawerDescription>
            </DrawerHeader>
            <div className="flex flex-col gap-3 p-4">
              <Field orientation="horizontal">
                <Checkbox id="filter-mine" />
                <FieldLabel htmlFor="filter-mine">Only mine</FieldLabel>
              </Field>
              <Field orientation="horizontal">
                <Checkbox id="filter-recent" />
                <FieldLabel htmlFor="filter-recent">Changed this week</FieldLabel>
              </Field>
            </div>
            <DrawerFooter>
              <DrawerClose render={<Button />}>Apply</DrawerClose>
              <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <DropdownMenu>
          <DropdownMenuTrigger id="open-menu" render={<Button variant="outline" />}>
            <MoreHorizontalIcon aria-hidden="true" />
            More
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-40">
            <DropdownMenuItem>Duplicate</DropdownMenuItem>
            <DropdownMenuItem>Archive</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Part>
  );
}

function TooltipAndToast() {
  return (
    <Part id="hints" title="Tooltip and toast">
      <div className="flex flex-wrap items-center gap-2">
        <Tooltip>
          <TooltipTrigger id="copy-link" render={<Button variant="outline" size="icon" aria-label="Copy link" />}>
            <LinkIcon aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="bottom">Copy link</TooltipContent>
        </Tooltip>
        <Button
          id="show-toast"
          variant="outline"
          onClick={() =>
            toast("Changes saved", {
              description: "You can undo this for a short while.",
              action: {
                label: "Undo",
                onClick: () => {
                  // The toast leaves with its button; focus goes back to where the person was.
                  document.getElementById("show-toast")?.focus();
                  toast("Change undone");
                },
              },
            })
          }
        >
          Show a toast
        </Button>
      </div>
    </Part>
  );
}

function AccordionPart() {
  return (
    <Part id="accordion" title="Accordion">
      <Accordion>
        <AccordionItem value="one">
          <AccordionTrigger>What is kept?</AccordionTrigger>
          <AccordionContent>Everything you save stays until you delete it.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionTrigger>Who can see it?</AccordionTrigger>
          <AccordionContent>Only the people you share it with.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="three">
          <AccordionTrigger>Can I undo a change?</AccordionTrigger>
          <AccordionContent>Yes, for a short while after you make it.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </Part>
  );
}

type ListState = "loaded" | "loading" | "empty" | "error" | "long";

const rows = [
  { name: "Draft outline", updated: "2 days ago" },
  { name: "Shared folder", updated: "Last week" },
  { name: "Meeting notes", updated: "3 weeks ago" },
];

const longRows = [
  {
    name: "A name that keeps going well past the width anyone planned for, so it has to wrap onto several lines",
    updated: "2 days ago",
  },
  { name: "Averyveryverylongnamewithnospacesatallthatcannotwrapatawordboundary", updated: "Last week" },
  { name: "Short", updated: "A date written out in full, longer than the column" },
];

function ListPart() {
  const [state, setState] = useState<ListState>("loaded");
  const [next, setNext] = useState<ListState | null>(null);
  const results = useRef<HTMLDivElement>(null);

  // Loading lasts a moment, then lands on the state it was heading for.
  useEffect(() => {
    if (state !== "loading" || !next) return;
    const timer = window.setTimeout(() => {
      setState(next);
      setNext(null);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [state, next]);

  const show = (target: ListState) => {
    if (target === "loading") {
      setNext(null);
      setState("loading");
    } else {
      setState(target);
    }
  };
  const reload = () => {
    setNext("loaded");
    setState("loading");
    // The retry button goes away with the error: focus stays in the list, not on the page.
    results.current?.focus();
  };

  const states: { value: ListState; label: string }[] = [
    { value: "loaded", label: "Loaded" },
    { value: "loading", label: "Loading" },
    { value: "empty", label: "Empty" },
    { value: "error", label: "Error" },
    { value: "long", label: "Long content" },
  ];

  return (
    <Part id="list" title="List">
      <div role="group" aria-label="Sample state" className="flex flex-wrap gap-2">
        {states.map((item) => (
          <Button
            key={item.value}
            id={`list-${item.value}`}
            size="sm"
            variant={state === item.value ? "secondary" : "outline"}
            aria-pressed={state === item.value}
            onClick={() => show(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <div ref={results} tabIndex={-1} aria-live="polite" aria-busy={state === "loading"} className="outline-none">
        <ListResults state={state} onRetry={reload} />
      </div>
    </Part>
  );
}

function ListResults({ state, onRetry }: { state: ListState; onRetry: () => void }) {
  return (
    <>
      {state === "loading" && (
        <div className="flex flex-col gap-3" aria-label="Loading items">
          {[0, 1, 2].map((n) => (
            <div key={n} className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      )}
      {state === "empty" && (
        <div className="flex flex-col items-start gap-2 py-4">
          <p className="text-sm font-medium">Nothing here yet</p>
          <p className="text-sm text-muted-foreground">Items you create show up in this list.</p>
        </div>
      )}
      {state === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3 py-4">
          <p className="text-sm">The list could not be loaded. Check the connection and try again.</p>
          <Button id="list-retry" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {(state === "loaded" || state === "long") && (
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-2/5">Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(state === "long" ? longRows : rows).map((row) => (
              <TableRow key={row.name}>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">{row.name}</TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere] text-muted-foreground">
                  {row.updated}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-xl font-medium">Floor kit</h1>
          <p className="text-muted-foreground">Every part a page starts from, in every state it can be in.</p>
        </header>
        <Buttons />
        <TextField />
        <SelectPart />
        <Choices />
        <TabsPart />
        <Overlays />
        <TooltipAndToast />
        <AccordionPart />
        <ListPart />
        <h2 className="pt-4 text-lg font-medium">Micro-interactions</h2>
        <NumberTickerPart />
        <SubmitPart />
        <UndoPart />
        <HoldPart />
        <StatusBadgePart />
        <SegmentedPart />
        <h2 className="pt-4 text-lg font-medium">Assistant and agent</h2>
        <AssistantPart />
        <ToolApprovalPart />
        <h2 className="pt-4 text-lg font-medium">Blocks</h2>
        <AgentRunPart />
        <MetricsPart />
        <SettingsPart />
        <DataTablePart />
        <h2 className="pt-4 text-lg font-medium">Scenes</h2>
        <AtmospherePart />
        <ProductStagePart />
        <ScrollFilmPart />
        <IsoLinePart />
        <LayerStackPart />
        <DioramaPart />
        <ShapesPart />
      </main>
      <Toaster />
    </TooltipProvider>
  );
}
