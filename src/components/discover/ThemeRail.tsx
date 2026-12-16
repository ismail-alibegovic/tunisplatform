import Image from "next/image";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { SeasonalRail } from "@/components/discover/SeasonalRail";
import { THEMES } from "@/lib/themes";

/** Doorways that lead in autumn and winter. */
const COOL_FIRST = new Set(["culture", "sahara", "hidden-gems"]);
import { cn } from "@/lib/utils";

/** Eight doorways into the catalogue: one swipe on a phone, one row on a desk. */
export function ThemeRail({
  locale,
  photo,
}: {
  locale: ActiveLocale;
  photo: (id: string) => { src: string };
}) {
  const copy = getDiscoverCopy(locale).themes;
  return (
    <nav
      aria-labelledby="theme-rail"
      data-testid="theme-rail"
      className="page-shell pt-9 sm:pt-16"
    >
      <h2 id="theme-rail" className="type-display-section max-sm:text-[1.9rem]">
        {copy.title}
      </h2>
      {/* Doorways of different heights, as along an old street */}
      <SeasonalRail className="rail-bleed mt-5 flex snap-x gap-3 overflow-x-auto pb-1 sm:mt-8 lg:grid lg:grid-cols-8 lg:items-end lg:gap-4">
        {THEMES.map((theme, i) => (
          <li
            key={theme.key}
            data-cool-first={COOL_FIRST.has(theme.key) || undefined}
            className="w-[7.4rem] shrink-0 snap-start self-end sm:w-36 lg:w-auto"
          >
            <LocaleLink
              href={theme.href}
              data-testid={`theme-${theme.key}`}
              className="group block"
            >
              <span
                className={cn(
                  "arch relative block bg-aqua",
                  i % 3 === 1 ? "aspect-[4/7]" : i % 3 === 2 ? "aspect-[4/5]" : "aspect-[4/6]",
                )}
              >
                <Image
                  src={photo(theme.photo).src}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 120px, 160px"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
                />
              </span>
              <span className="mt-3 block min-h-[2.4em] text-[15px] font-bold leading-[1.15] tracking-[-0.015em] transition-colors group-hover:text-accent lg:text-[17px]">
                {copy.items[theme.key]}
              </span>
            </LocaleLink>
          </li>
        ))}
      </SeasonalRail>
    </nav>
  );
}
