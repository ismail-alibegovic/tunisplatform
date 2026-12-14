"use client";

import { Clock3 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { RETURN_BY_VALUES, type ReturnBy } from "@/lib/dayline";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { cn } from "@/lib/utils";

/** "Back at your hotel by": one tap, always next to the note on demo times. */
export function ReturnByPills({
  value,
  onChange,
  note = true,
  testId = "return-by",
  className,
}: {
  value: ReturnBy;
  onChange: (value: ReturnBy) => void;
  note?: boolean;
  testId?: string;
  className?: string;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).returnBy;

  return (
    <div className={className}>
      <p
        id={`${testId}-label`}
        className="flex items-center gap-1.5 text-sm font-semibold text-slate"
      >
        <Clock3 className="h-4 w-4 text-accent" aria-hidden="true" />
        {copy.title}
      </p>
      <div
        role="group"
        aria-labelledby={`${testId}-label`}
        data-testid={testId}
        className="rail-bleed mt-1.5 flex gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible"
      >
        {RETURN_BY_VALUES.map((option) => (
          <button
            key={option}
            type="button"
            data-testid={`${testId}-${option}`}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={cn(
              "min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 text-[15px] font-bold transition-colors max-sm:px-3.5 max-sm:text-sm",
              value === option
                ? "border-petrol bg-petrol text-ivory"
                : "border-sand bg-[#fffcf7] hover:border-petrol",
            )}
          >
            {copy.options[option]}
          </button>
        ))}
      </div>
      {note && value !== "any" && (
        <p
          data-testid={`${testId}-note`}
          className="mt-2 max-w-2xl text-[13px] leading-snug text-slate"
        >
          {copy.note} {copy.sahara}
        </p>
      )}
    </div>
  );
}
