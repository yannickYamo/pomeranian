import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** One part of the kit page: a titled card that names itself. */
export function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground">
      <h2 id={`${id}-title`} className="text-base font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A row of pressed-or-not buttons that puts a part in one of its sample states. Each button's id is `${id}-${value}`. */
export function SampleStates<T extends string>({
  id,
  states,
  value,
  onChange,
}: {
  id: string;
  states: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label="Sample state" className="flex flex-wrap gap-2">
      {states.map((item) => (
        <Button
          key={item.value}
          id={`${id}-${item.value}`}
          size="sm"
          variant={value === item.value ? "secondary" : "outline"}
          aria-pressed={value === item.value}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}
