import Image from "next/image";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { THEMES } from "@/lib/themes";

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
      className="page-shell pt-6 sm:pt-9"
    >
      <h2 id="theme-rail" className="text-xl sm:text-2xl">
        {copy.title}
      </h2>
      <ul className="rail-bleed mt-3 flex snap-x gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-8 lg:gap-4">
        {THEMES.map((theme) => (
          <li key={theme.key} className="w-[5.6rem] shrink-0 snap-start sm:w-28 lg:w-auto">
            <LocaleLink
              href={theme.href}
              data-testid={`theme-${theme.key}`}
              className="group block text-center"
            >
              <span className="arch relative block aspect-[4/5] bg-aqua">
                <Image
                  src={photo(theme.photo).src}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 112px, 150px"
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
              </span>
              <span className="mt-2 block text-[13px] font-bold leading-tight transition-colors group-hover:text-accent sm:text-[15px]">
                {copy.items[theme.key]}
              </span>
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
