import { circuitSeasonLabel } from "@/lib/i18n/formatting";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CompareButton } from "@/components/compare/CompareButton";
import { buttonVariants } from "@/components/ui/Button";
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
import type { Season } from "@/types/domain";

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
  photo: { src: string; alt: string };
  recommendedSeasons: Season[];
  operatingMonths: number[];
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
  row = false,
  note,
  vip = false,
}: {
  circuit: CircuitSummary;
  locale: ActiveLocale;
  /** On wide screens, the photo beside the facts so two cards share a row. */
  row?: boolean;
  /** A line about the chosen season or date. */
  note?: string;
  /** In the VIP section: opens the VIP page and shows the VIP price only. */
  vip?: boolean;
}) {
  const copy = getJourneysCopy(locale).circuits;
  const standard = vip ? null : circuit.standard;
  const price = standard ?? circuit.vip;
  const tier = standard === null ? "vip" : "standard";
  const vipExtra = tier === "standard" && circuit.vip !== null ? vipExtraLabel(circuit.slug, locale) : null;
  return (
    <article
      data-testid={`circuit-card-${circuit.slug}`}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-paper",
        row && "xl:flex-row",
      )}
    >
      <div
        className={cn(
          "relative aspect-[16/9] shrink-0 overflow-hidden bg-petrol",
          row && "xl:aspect-auto xl:w-[42%]",
        )}
      >
        <Image
          src={circuit.photo.src}
          alt={circuit.photo.alt}
          fill
          sizes={
            row
              ? "(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 26vw"
              : "(max-width: 767px) 100vw, 50vw"
          }
          className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
        />
        {/* Above the card's link, so saving or comparing does not open it. */}
        <div className="absolute right-3 top-3 z-10 flex items-start gap-2">
          {!vip && (
            <CompareButton
              slug={circuit.slug}
              title={circuit.title}
              kind="circuits"
              icon
            />
          )}
          <SaveButton
            slug={circuit.slug}
            itemType="circuit"
            itemTitle={circuit.title}
            variant="overlay"
          />
        </div>
        <p className="absolute bottom-0 left-0 rounded-tr-[1.25rem] bg-paper px-4 pb-0.5 pt-2.5 text-[14px] font-bold">
          <span className="text-[2rem] font-extrabold leading-none tracking-[-0.06em] tabular-nums">
            {circuit.days}
          </span>{" "}
          {copy.days}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <p
          data-testid="circuit-length"
          className="text-[13px] font-semibold uppercase tracking-[0.06em] text-slate"
        >
          {nightsLabel(copy, circuit.nights, locale)}
          {circuit.stays.length > 0 && (
            <span>
              {" · "}
              {circuit.stays.map((stay) => copy.staysShort[stay]).join(" & ")}
            </span>
          )}
        </p>
        <h3 className="mt-1 line-clamp-2 text-[1.3rem] leading-[1.12] sm:text-[1.4rem]">
          <LocaleLink
            href={vip ? getVipPath(circuit.slug) : circuit.path}
            title={circuit.title}
            className="after:absolute after:inset-0 hover:text-accent"
          >
            {circuit.shortTitle}
          </LocaleLink>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-slate">
          {circuit.route}
        </p>
        {circuit.signature && (
          <p
            data-testid="circuit-signature"
            className="mt-2.5 line-clamp-2 border-l-2 border-terracotta pl-2.5 text-[15px] font-medium leading-snug text-ink"
          >
            {circuit.signature}
          </p>
        )}
        <p data-testid="circuit-best" className="mt-2 text-[13px] text-slate">
          <span data-testid="circuit-season-label" className="font-semibold text-ink">
            {circuitSeasonLabel(locale)}
          </span>
          {" · "}
          {copy.bestIn}{" "}
          {[...new Set(circuit.recommendedSeasons.map((season) => (season === "peak-summer" ? "summer" : season)))]
            .map((season) => copy.seasons[season as keyof typeof copy.seasons].toLowerCase())
            .join(", ")}
        </p>
        <InclusionList slug={circuit.slug} tier={tier} locale={locale} size="sm" className="mt-2.5" />
        {vipExtra && (
          <p className="mt-1 text-[13px] font-semibold leading-snug text-petrol">{vipExtra}</p>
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
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-3 pt-4">
          <p className="leading-tight">
            {price === null || standard === null ? (
              <span className="text-lg font-extrabold tracking-[-0.03em]">
                {price === null
                  ? getJourneysCopy(locale).booking.onRequest
                  : fill(copy.vipFrom, { price: formatPriceEur(price, locale) })}
              </span>
            ) : (
              <>
                <span className="text-sm text-slate">{copy.from} </span>
                <span className="text-[1.6rem] font-extrabold tracking-[-0.05em] tabular-nums">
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
            className={buttonVariants({
              size: "md",
              className: "min-h-11 px-4 group-hover:bg-terracotta-hover",
            })}
          >
            {circuit.days > 2 ? copy.open : copy.openTwoDay}
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
