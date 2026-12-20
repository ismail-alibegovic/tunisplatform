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
  const names = new Intl.DisplayNames([LOCALE_REGISTRY[locale].intlLocale], { type: "language" });
  return codes.map((code) => names.of(code) ?? code).join(", ");
}

/**
 * A guide, with a monogram where the portrait will go. Portraits are supplied
 * by the team; nothing here stands in for a real face.
 */
export function GuideCard({
  guide,
  locale,
  size = "sm",
}: {
  guide: Guide;
  locale: ActiveLocale;
  size?: "sm" | "lg";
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
          "arch flex aspect-[3/4] flex-col items-center justify-center self-start bg-aqua text-petrol-deep",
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
