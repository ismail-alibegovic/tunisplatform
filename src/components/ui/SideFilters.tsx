"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The filters beside a list on wide screens. They stay in view while it scrolls. */
export function SideFilters({
  title,
  onClear,
  clearLabel,
  testId,
  children,
}: {
  title: string;
  /** Left out while nothing is chosen. */
  onClear?: () => void;
  clearLabel: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <div
      role="search"
      aria-label={title}
      data-testid={testId}
      className="side-filters hidden rounded-[1.5rem] bg-paper lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain"
    >
      <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-3 bg-paper px-5 pt-2">
        <p className="text-lg font-extrabold tracking-[-0.03em]">{title}</p>
        {onClear && (
          <button
            type="button"
            data-testid={`${testId}-clear`}
            onClick={onClear}
            className="min-h-9 cursor-pointer text-[13px] font-bold text-accent underline underline-offset-4"
          >
            {clearLabel}
          </button>
        )}
      </div>
      <div className="divide-y divide-ink/10 px-5 pb-4">{children}</div>
    </div>
  );
}

export function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="py-3.5 first:pt-1.5">
      <p aria-hidden="true" className="mb-2 text-[13px] font-semibold text-slate">
        {label}
      </p>
      {children}
    </div>
  );
}

export interface Choice<T> {
  value: T;
  label: string;
  /** Matching trips, shown quietly after the label. */
  count?: number;
  testId: string;
}

/** Short answers side by side. Tapping the chosen one again clears it. */
export function ChoicePills<T extends string | number>({
  choices,
  value,
  none,
  onChange,
}: {
  choices: Choice<T>[];
  value: T | null;
  none: T | null;
  onChange: (value: T | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {choices.map((choice) => {
        const active = value === choice.value;
        return (
          <button
            key={choice.value}
            type="button"
            data-testid={choice.testId}
            aria-pressed={active}
            onClick={() => onChange(active ? none : choice.value)}
            className={cn(
              "min-h-9 cursor-pointer rounded-full border px-3 text-[13px] font-bold leading-tight transition-colors",
              active
                ? "border-petrol bg-petrol text-ivory"
                : "border-ink/15 hover:border-petrol",
            )}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}

/** Longer answers, one a line, with how many trips each would leave. */
export function ChoiceRows<T extends string>({
  choices,
  value,
  none,
  onChange,
}: {
  choices: Choice<T>[];
  value: T;
  none: T;
  onChange: (value: T) => void;
}) {
  return (
    <ul className="-mx-2">
      {choices.map((choice) => {
        const active = value === choice.value;
        return (
          <li key={choice.value}>
            <button
              type="button"
              data-testid={choice.testId}
              aria-pressed={active}
              onClick={() => onChange(active ? none : choice.value)}
              className={cn(
                "flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 text-left text-[15px] leading-tight transition-colors",
                active ? "bg-petrol font-bold text-ivory" : "font-medium hover:bg-linen",
              )}
            >
              {choice.label}
              {choice.count !== undefined && (
                <span className={cn("text-[13px] tabular-nums", active ? "text-ivory/80" : "text-slate")}>
                  {choice.count}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
