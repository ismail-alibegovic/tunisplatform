"use client";

import { Minus, Plus } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";

/** How many people: minus, number, plus. */
export function Counter({
  id,
  label,
  value,
  min,
  max = 30,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).booking;
  const button =
    "grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-linen-deep/60 transition-colors hover:bg-linen-deep disabled:cursor-default disabled:opacity-35";
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          aria-label={fill(copy.less, { who: label })}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={button}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <output
          data-testid={id}
          className="w-8 text-center text-lg font-extrabold tabular-nums"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={fill(copy.more, { who: label })}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={button}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}
