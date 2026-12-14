import { getSiteCopy } from "@/lib/i18n/site";
import type { ActiveLocale } from "@/config/locales";
import { getDaySpan } from "@/lib/dayline";
import { cn } from "@/lib/utils";

export interface DayLineProps {
  departure: string;
  back: string;
  days?: number;
  locale: ActiveLocale;
  /** Hide the text when the times are already written next to the line. */
  showTimes?: boolean;
  /** Turn off when the section already says that times are illustrative. */
  note?: boolean;
  tone?: "light" | "dark";
  className?: string;
}

export function describeDay(
  departure: string,
  back: string,
  days: number,
  locale: ActiveLocale,
): string {
  const span = getDaySpan(departure, back);
  if (!span) return `${departure} – ${back}`;
  if (days > 2) {
    return locale === "pl"
      ? `Wyjazd ${span.out}, powrót ${days}. dnia o ${span.back}`
      : `Out at ${span.out}, back on day ${days} at ${span.back}`;
  }
  if (days > 1) {
    return locale === "pl"
      ? `Wyjazd ${span.out}, powrót następnego dnia o ${span.back}`
      : `Out at ${span.out}, back the next day at ${span.back}`;
  }
  return locale === "pl"
    ? `Wyjazd ${span.out}, powrót ${span.back}`
    : `Out at ${span.out}, back by ${span.back}`;
}

/** Each hotel day from 6:00 to 22:00, with the part spent on the excursion. */
export function DayLine({
  departure,
  back,
  days = 1,
  locale,
  showTimes = true,
  note = true,
  tone = "light",
  className,
}: DayLineProps) {
  const span = getDaySpan(departure, back, days);
  if (!span) return null;
  const dark = tone === "dark";
  const trackClass = cn(
    "relative h-[5px] rounded-full",
    dark ? "bg-ivory/25" : "bg-ink/12",
  );

  return (
    <div className={cn("w-full", className)}>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: days }, (_, i) => {
          const left = i === 0 ? span.left : 0;
          const right = i === days - 1 ? 100 - span.left - span.width : 0;
          return (
            <div key={i} className={cn(trackClass, "flex-1")}>
              <span
                className="absolute inset-y-0 rounded-full bg-terracotta"
                style={{ left: `${left}%`, right: `${right}%` }}
              />
            </div>
          );
        })}
      </div>
      <p
        className={cn(
          showTimes
            ? "mt-2 text-[13px] font-medium tabular-nums"
            : "sr-only",
          dark ? "text-ivory/85" : "text-slate",
        )}
      >
        {describeDay(departure, back, days, locale)}
        {note && <> · {getSiteCopy(locale).demo.times}</>}
      </p>
    </div>
  );
}
