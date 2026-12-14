"use client";

import { useState } from "react";
import {
  CircuitCard,
  type CircuitSummary,
} from "@/components/journeys/CircuitCard";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";

const LENGTHS = [2, 3, 4, 5, 6, 7];

/** Every multi-day route, chosen by the number of days someone has. */
export function CircuitsBrowser({ circuits }: { circuits: CircuitSummary[] }) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).circuits;
  const [days, setDays] = useState<number | null>(null);
  const shown = circuits.filter((c) => days === null || c.days === days);
  // With every length on show, the longest route opens the list.
  const [lead, ...rest] =
    days === null ? [shown.at(-1)!, ...shown.slice(0, -1)] : shown;

  return (
    <div>
      <div
        role="group"
        aria-label={copy.filterLabel}
        className="rail-bleed flex gap-2 overflow-x-auto"
      >
        {[null, ...LENGTHS].map((length) => {
          const count = circuits.filter((c) => c.days === length).length;
          const active = length === days;
          return (
            <button
              key={length ?? "all"}
              type="button"
              data-testid={`circuit-days-${length ?? "all"}`}
              aria-pressed={active}
              onClick={() => setDays(length)}
              className={cn(
                "flex h-[4.75rem] min-w-[4.75rem] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[1.25rem] px-4 transition-colors",
                active
                  ? "bg-petrol text-ivory"
                  : "bg-linen hover:bg-linen-deep",
                count === 0 && length !== null && !active && "text-slate",
              )}
            >
              {length === null ? (
                <span className="text-lg font-extrabold tracking-[-0.03em]">
                  {copy.all}
                </span>
              ) : (
                <>
                  <span className="text-[1.9rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
                    {length}
                  </span>
                  <span className="text-[13px] font-semibold leading-tight">
                    {copy.days}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-4 text-[15px] text-slate">
        {shown.length === 1
          ? copy.resultOne
          : fill(copy.results, { count: shown.length })}
      </p>

      {shown.length === 0 ? (
        <div
          data-testid="circuits-none"
          className="mt-5 rounded-[1.75rem] bg-aqua p-7 sm:p-10"
        >
          <p className="max-w-xl text-xl font-semibold leading-snug">
            {fill(copy.none, { days: days ?? "" })}
          </p>
          <LocaleLink
            href={`/tailor-made?days=${days}#request`}
            className={buttonVariants({ size: "lg", className: "mt-6" })}
          >
            {fill(copy.noneCta, { days: days ?? "" })}
          </LocaleLink>
        </div>
      ) : (
        <ul
          data-testid="circuits-list"
          className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6"
        >
          <li className="min-w-0 md:col-span-2">
            <CircuitCard circuit={lead} locale={locale} wide />
          </li>
          {rest.map((circuit, i) => (
            <li
              key={circuit.slug}
              className={cn(
                "min-w-0",
                // A last card on its own takes the row instead of half of it.
                i === rest.length - 1 && i % 2 === 0 && "md:col-span-2",
              )}
            >
              <CircuitCard
                circuit={circuit}
                locale={locale}
                wide={i === rest.length - 1 && i % 2 === 0}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
