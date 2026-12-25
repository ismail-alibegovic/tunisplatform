import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CompareButton } from "@/components/compare/CompareButton";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import type { ActiveLocale } from "@/config/locales";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getVipPath, vipExtraLabel } from "@/lib/inclusions";
import { cn } from "@/lib/utils";
import type { CircuitTheme } from "@/lib/circuitView";
import { quoteUnitLabel } from "@/lib/quotePrice";
import type { QuotePrice, Season } from "@/types/domain";

/** The few facts a card shows, so lists do not carry whole itineraries. */
export interface CircuitSummary {
  slug: string;
  path: string;
  title: string;
  /** The name without the places after the colon. */
  shortTitle: string;
  subtitle: string;
  days: number;
  nights: number;
  /** The experience that sets this route apart from the others. */
  signature: string;
  route: string;
  standard: number | null;
  vip: number | null;
  quotePrice?: QuotePrice;
  photo: { src: string; alt: string };
  recommendedSeasons: Season[];
  operatingMonths: number[];
  /** Includes a night in a desert camp: December to March only. */
  campNight: boolean;
  themes: CircuitTheme[];
  hasStandard: boolean;
  hasVip: boolean;
  /** Drafted for review; the operator has not agreed to run it yet. */
  proposed: boolean;
  /** Towns and airports the journey can start from. */
  starts: string[];
  /** Kinds of night on the route. */
  stays: ("hotel" | "guesthouse" | "camp")[];
  /** Beach nights can be added after it. */
  beach: boolean;
  /** VIP sleeps in a higher category than Standard somewhere on the route. */
  vipStays: boolean;
}

function nightsLabel(copy: ReturnType<typeof getJourneysCopy>["circuits"], count: number, locale: ActiveLocale) {
  if (count === 1) return copy.nightOne;
  // Polish: 2–4 noce (but 12–14 nocy), otherwise nocy.
  const few = locale === "pl" && [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100);
  return fill(few ? copy.nightsFew : copy.nights, { count });
}

export function CircuitCard({
  circuit,
  locale,
  note,
  vip = false,
}: {
  circuit: CircuitSummary;
  locale: ActiveLocale;
  /** A line about the chosen season or date. */
  note?: string;
  /** In the VIP section: opens the VIP page and shows the VIP price only. */
  vip?: boolean;
}) {
  const copy = getJourneysCopy(locale).circuits;
  const standard = vip ? null : circuit.standard;
  const price = standard ?? circuit.vip;
  // Some circuits are priced as a quote, so the package decides, not the price.
  const tier = vip || !circuit.hasStandard ? "vip" : "standard";
  const vipExtra = tier === "standard" && circuit.hasVip ? vipExtraLabel(circuit.slug, locale) : null;
  return (
    <article
      data-testid={`circuit-card-${circuit.slug}`}
      className={cn(
        "group relative grid h-full grid-cols-[7rem_minmax(0,1fr)] overflow-hidden rounded-[1.25rem] bg-paper sm:flex sm:flex-col",
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden bg-petrol sm:aspect-[16/9] sm:shrink-0",
        )}
      >
        <Image
          src={circuit.photo.src}
          alt={circuit.photo.alt}
          fill
          sizes="(max-width: 639px) 224px, (max-width: 1023px) 50vw, 26vw"
          className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
        />
        {/* Above the card's link, so saving or comparing does not open it. */}
        <div className="absolute right-1.5 top-1.5 z-10 flex items-start gap-1.5 sm:right-2.5 sm:top-2.5">
          {!vip && (
            <CompareButton
              slug={circuit.slug}
              title={circuit.title}
              kind="circuits"
              icon
              className="max-sm:hidden"
            />
          )}
          <SaveButton
            slug={circuit.slug}
            itemType="circuit"
            itemTitle={circuit.title}
            variant="overlay"
          />
        </div>
        <p className="absolute bottom-0 left-0 rounded-tr-[1rem] bg-paper px-3 pt-2 text-[13px] font-bold sm:px-4">
          <span className="text-[1.5rem] font-extrabold leading-none tracking-[-0.06em] tabular-nums sm:text-[1.8rem]">
            {circuit.days}
          </span>{" "}
          {copy.days}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 pl-3.5 sm:p-3.5">
        <p
          data-testid="circuit-length"
          className="text-[12px] font-semibold text-slate sm:text-[13px]"
        >
          {nightsLabel(copy, circuit.nights, locale)}
          {circuit.stays.length > 0 && (
            <span>
              {" · "}
              {circuit.stays.map((stay) => copy.staysShort[stay]).join(" & ")}
            </span>
          )}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-[1.05rem] leading-[1.16] sm:text-[1.15rem]">
          <LocaleLink
            href={vip ? getVipPath(circuit.slug) : circuit.path}
            title={circuit.title}
            className="after:absolute after:inset-0 hover:text-accent"
          >
            {circuit.shortTitle}
          </LocaleLink>
        </h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-slate sm:text-[14px]">
          {circuit.route}
        </p>
        {circuit.signature && (
          <p
            data-testid="circuit-signature"
            title={circuit.signature}
            className="mt-1.5 line-clamp-1 border-l-2 border-terracotta pl-2 text-[13px] font-medium leading-snug text-ink max-sm:hidden"
          >
            {circuit.signature}
          </p>
        )}
        <InclusionList slug={circuit.slug} tier={tier} locale={locale} line className="mt-1.5" />
        {vipExtra && (
          <p className="mt-1 text-[13px] font-semibold leading-snug text-petrol max-sm:hidden">{vipExtra}</p>
        )}
        {(circuit.proposed || note) && (
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold">
            {circuit.proposed && (
              <span
                data-testid="circuit-proposed"
                title={copy.proposedTitle}
                className="rounded-full bg-sand/70 px-2.5 py-0.5 text-ink"
              >
                {copy.proposed}
              </span>
            )}
            {note && <span className="text-accent">{note}</span>}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1 pt-2 sm:pt-3">
          <p className="leading-tight">
            {price === null && circuit.quotePrice ? (
              <>
                <span className="text-lg font-extrabold">{formatPriceEur(circuit.quotePrice.amount, locale)}</span>
                <span className="block text-[13px] text-slate">{quoteUnitLabel(circuit.quotePrice, locale)}</span>
              </>
            ) : price === null || standard === null ? (
              <span className="font-extrabold tracking-[-0.03em]">
                {price === null
                  ? getJourneysCopy(locale).booking.onRequest
                  : fill(copy.vipFrom, { price: formatPriceEur(price, locale) })}
              </span>
            ) : (
              <>
                <span className="text-sm text-slate">{copy.from} </span>
                <span className="text-[1.35rem] font-extrabold tracking-[-0.05em] tabular-nums">
                  {formatPriceEur(price, locale)}
                </span>
                <span className="block text-[13px] text-slate">
                  {copy.perPerson}
                  {circuit.vip !== null && (
                    <span className="block">
                      {fill(copy.vipFrom, {
                        price: formatPriceEur(circuit.vip, locale),
                      })}
                    </span>
                  )}
                </span>
              </>
            )}
          </p>
          {/* The whole card is the link; this shows where it leads. */}
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-linen transition-colors group-hover:bg-terracotta max-sm:hidden"
          >
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
