import { LOCALE_REGISTRY } from "@/config/locales";
import { getPlacesCopy } from "@/lib/i18n/places";
import type { ActiveLocale } from "@/config/locales";
import { cn } from "@/lib/utils";
import type { Season } from "@/types/domain";

export const SEASON_MONTHS: Record<Season, number[]> = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  "peak-summer": [7, 8],
  autumn: [9, 10, 11],
  winter: [12, 1, 2],
};

/** Twelve months: which ones run, and which are the best. */
export function MonthStrip({
  months,
  bestSeasons,
  locale,
}: {
  months: number[];
  bestSeasons: Season[];
  locale: ActiveLocale;
}) {
  const copy = getPlacesCopy(locale).months;
  const best = bestSeasons.flatMap((season) => SEASON_MONTHS[season]);
  // Browsers disagree on the case of Polish initials (Node and Chrome write
  // "S", Safari "s"), so the letter is set here, or the page would differ
  // between server and Safari.
  const name = (month: number, style: "narrow" | "long") => {
    const text = new Date(Date.UTC(2026, month - 1, 15)).toLocaleDateString(
      LOCALE_REGISTRY[locale].intlLocale,
      { month: style, timeZone: "UTC" },
    );
    return style === "narrow" ? text.toLocaleUpperCase(locale) : text;
  };
  const legend = [
    ["bg-terracotta", copy.best],
    ["bg-aqua", copy.runs],
    ["border border-ink/20", copy.closed],
  ];
  const kinds: number[] = Array.from({ length: 12 }, (_, i) =>
    !months.includes(i + 1) ? 2 : best.includes(i + 1) ? 0 : 1,
  );

  return (
    <div>
      <ol className="grid grid-cols-12 gap-1">
        {kinds.map((kind, i) => (
          <li key={i} className="text-center">
            <span className={cn("block h-14 rounded-md", legend[kind][0])} />
            <span
              aria-hidden="true"
              className={cn(
                "mt-1.5 block text-[13px] uppercase",
                kind === 2 ? "text-slate" : "font-bold",
              )}
            >
              {name(i + 1, "narrow")}
            </span>
            <span className="sr-only">
              {name(i + 1, "long")}: {legend[kind][1]}
            </span>
          </li>
        ))}
      </ol>
      <p
        aria-hidden="true"
        className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px]"
      >
        {legend.map(
          ([tone, label], kind) =>
            kinds.includes(kind) && (
              <span key={label} className="flex items-center gap-2">
                <span className={cn("h-3.5 w-3.5 rounded-[3px]", tone)} />
                {label}
              </span>
            ),
        )}
      </p>
    </div>
  );
}
