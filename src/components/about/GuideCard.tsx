import { LOCALE_REGISTRY } from "@/config/locales";
import type { ActiveLocale } from "@/config/locales";
import { getSiteCopy } from "@/lib/i18n/site";
import { cn } from "@/lib/utils";
import type { Guide } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

/** Names of languages in the reader's language, e.g. "Polish, German". */
export function formatGuideLanguages(
  codes: readonly string[],
  locale: ActiveLocale,
): string {
  const tag = LOCALE_REGISTRY[locale].intlLocale;
  const names = new Intl.DisplayNames([tag], { type: "language" });
  // Engines disagree on case (Safari: "Polacco", Node and Chrome: "polacco"),
  // which broke hydration; one capitalised form everywhere.
  return codes
    .map((code) => {
      const name = names.of(code) ?? code;
      return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
    })
    .join(", ");
}

/**
 * A guide, with a monogram where the portrait will go. Portraits are supplied
 * by the team; nothing here stands in for a real face.
 */
export function GuideCard({
  guide,
  locale,
  size = "sm",
  bioClassName,
}: {
  guide: Guide;
  locale: ActiveLocale;
  size?: "sm" | "lg";
  /** The homepage leaves the story to the team page on a phone. */
  bioClassName?: string;
}) {
  const copy = getSiteCopy(locale).team;
  const text = pickLocalized(guide, locale);
  const large = size === "lg";
  return (
    <article
      data-testid={`guide-${guide.id}`}
      className={cn(
        "grid gap-5",
        large
          ? "sm:grid-cols-[14rem_1fr] sm:gap-8"
          : "grid-cols-[4rem_1fr] sm:grid-cols-[5rem_1fr]",
      )}
    >
      <div
        className={cn(
          "overflow-hidden rounded-[1.5rem] flex aspect-[3/4] flex-col items-center justify-center self-start bg-aqua text-petrol-deep",
          large ? "max-w-56 pt-5" : "pt-2",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "font-extrabold tracking-[-0.06em]",
            large ? "text-[6.5rem]" : "text-[2.1rem]",
            "leading-none",
          )}
        >
          {guide.name.charAt(0)}
        </span>
        {large && (
          <span className="mt-3 px-2 text-center text-[12px] font-semibold leading-tight">
            {copy.photoSoon}
          </span>
        )}
      </div>
      <div className={cn(large && "self-end")}>
        <h4
          className={cn(
            large ? "text-[clamp(2rem,4vw,3.25rem)]" : "text-2xl",
            "leading-none",
          )}
        >
          {guide.name}
        </h4>
        <p className="mt-1.5 text-[15px] font-semibold text-accent">
          {text.role}
        </p>
        <p
          className={cn(
            "mt-2 leading-relaxed",
            large ? "max-w-xl text-lg" : "text-[15px]",
            bioClassName,
          )}
        >
          {text.bio}
        </p>
        <p className="mt-3 text-[15px]">
          <span className="opacity-75">{copy.speaks}: </span>
          <span className="font-semibold">
            {formatGuideLanguages(guide.languages, locale)}
          </span>
        </p>
      </div>
    </article>
  );
}
