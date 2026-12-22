import Image from "next/image";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { SeasonalRail } from "@/components/discover/SeasonalRail";
import { THEMES } from "@/lib/themes";

/** Doorways that lead in autumn and winter. */
const COOL_FIRST = new Set(["culture", "sahara", "hidden-gems"]);

/** Eight doorways into the catalogue, all in sight: two rows on a phone, one on a desk. */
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
      className="page-shell pt-9 sm:pt-11"
    >
      <h2 id="theme-rail" className="type-display-section">
        {copy.title}
      </h2>
      <SeasonalRail className="mt-3 grid grid-cols-4 gap-x-2.5 gap-y-3 sm:mt-8 sm:gap-4 lg:grid-cols-8 lg:items-end">
        {THEMES.map((theme) => (
          <li
            key={theme.key}
            data-cool-first={COOL_FIRST.has(theme.key) || undefined}
            className="min-w-0"
          >
            <LocaleLink
              href={theme.href}
              data-testid={`theme-${theme.key}`}
              className="group block"
            >
              <span
                className="relative block aspect-square overflow-hidden rounded-2xl bg-aqua sm:aspect-[5/4] sm:rounded-[1.25rem] lg:aspect-[4/5]"
              >
                <Image
                  src={photo(theme.photo).src}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 120px, 160px"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
                />
              </span>
              <span className="mt-1.5 block hyphens-auto text-[13px] font-bold leading-[1.15] sm:min-h-[2.4em] sm:text-[15px] tracking-[-0.015em] transition-colors group-hover:text-accent lg:text-[17px]">
                {copy.items[theme.key]}
              </span>
            </LocaleLink>
          </li>
        ))}
      </SeasonalRail>
    </nav>
  );
}
