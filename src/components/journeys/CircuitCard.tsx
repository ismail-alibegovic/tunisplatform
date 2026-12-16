import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CompareButton } from "@/components/compare/CompareButton";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import type { ActiveLocale } from "@/config/locales";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import type { CircuitTheme } from "@/lib/circuitView";
import type { Season } from "@/types/domain";

/** The few facts a card shows, so lists do not carry whole itineraries. */
export interface CircuitSummary {
  slug: string;
  path: string;
  title: string;
  subtitle: string;
  days: number;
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

export function CircuitCard({
  circuit,
  locale,
  wide = false,
  note,
}: {
  circuit: CircuitSummary;
  locale: ActiveLocale;
  /** One route set across the full width, photo beside the facts. */
  wide?: boolean;
  /** A line about the chosen season or date. */
  note?: string;
}) {
  const copy = getJourneysCopy(locale).circuits;
  const price = circuit.standard ?? circuit.vip;
  return (
    <article
      data-testid={`circuit-card-${circuit.slug}`}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-paper",
        wide && "lg:flex-row",
      )}
    >
      <div
        className={cn(
          "relative aspect-[16/10] overflow-hidden bg-petrol",
          wide && "lg:aspect-auto lg:min-h-[26rem] lg:flex-[1.5]",
        )}
      >
        <Image
          src={circuit.photo.src}
          alt={circuit.photo.alt}
          fill
          sizes={
            wide
              ? "(max-width: 1023px) 100vw, 62vw"
              : "(max-width: 767px) 100vw, 50vw"
          }
          className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
        />
        {/* Above the card's link, so saving or comparing does not open it. */}
        <div className="absolute right-3 top-3 z-10 flex items-start gap-2">
          <CompareButton
            slug={circuit.slug}
            title={circuit.title}
            kind="circuits"
            icon
          />
          <SaveButton
            slug={circuit.slug}
            itemType="circuit"
            itemTitle={circuit.title}
            variant="overlay"
          />
        </div>
        <p className="absolute bottom-0 left-0 rounded-tr-[1.5rem] bg-paper px-5 pb-1 pt-3 text-[15px] font-bold">
          <span className="text-[2.6rem] font-extrabold leading-none tracking-[-0.06em] tabular-nums">
            {circuit.days}
          </span>{" "}
          {copy.days}
        </p>
      </div>
      <div className={cn("flex flex-1 flex-col p-5 sm:p-6", wide && "lg:justify-end lg:p-9")}>
        <h3
          className={cn(
            "text-[1.4rem] leading-[1.1] sm:text-[1.6rem]",
            wide && "lg:text-[2.3rem]",
          )}
        >
          <LocaleLink
            href={circuit.path}
            className="after:absolute after:inset-0 hover:text-accent"
          >
            {circuit.title}
          </LocaleLink>
        </h3>
        <p className="mt-2 leading-snug text-slate">{circuit.route}</p>
        {(circuit.proposed || note) && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-semibold">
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
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-3 pt-5">
          <p className="leading-tight">
            {price === null || circuit.standard === null ? (
              <span className="text-xl font-extrabold tracking-[-0.03em]">
                {price === null
                  ? getJourneysCopy(locale).booking.onRequest
                  : fill(copy.vipFrom, { price: formatPriceEur(price, locale) })}
              </span>
            ) : (
              <>
                <span className="text-sm text-slate">{copy.from} </span>
                <span className="text-[1.9rem] font-extrabold tracking-[-0.05em] tabular-nums">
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
