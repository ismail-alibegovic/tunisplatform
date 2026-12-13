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
  if (days > 1) {
    return locale === "pl"
      ? `Wyjazd ${span.out}, powrót następnego dnia o ${span.back}`
      : `Out at ${span.out}, back the next day at ${span.back}`;
  }
  return locale === "pl"
    ? `Wyjazd ${span.out}, powrót ${span.back}`
    : `Out at ${span.out}, back by ${span.back}`;
}

/** One hotel day from 6:00 to 22:00, with the part spent on the excursion. */
export function DayLine({
  departure,
  back,
  days = 1,
  locale,
  showTimes = true,
  tone = "light",
  className,
}: DayLineProps) {
  const span = getDaySpan(departure, back);
  if (!span) return null;
  const dark = tone === "dark";
  const twoDays = days > 1;

  return (
    <div className={cn("w-full", className)}>
      <div
        aria-hidden="true"
        className={cn(twoDays && "grid grid-cols-2 gap-1")}
      >
        <div
          className={cn(
            "relative h-[5px] rounded-full",
            dark ? "bg-ivory/25" : "bg-ink/12",
          )}
        >
          <span
            className="absolute inset-y-0 rounded-full bg-terracotta"
            style={
              twoDays
                ? { left: `${span.left}%`, right: 0 }
                : { left: `${span.left}%`, width: `${span.width}%` }
            }
          />
        </div>
        {twoDays && (
          <div
            className={cn(
              "relative h-[5px] rounded-full",
              dark ? "bg-ivory/25" : "bg-ink/12",
            )}
          >
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-terracotta"
              style={{ width: `${span.left + span.width}%` }}
            />
          </div>
        )}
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
      </p>
    </div>
  );
}
