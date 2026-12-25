import { z } from "zod";
import rawRules from "../../data/package-inclusions.json";
import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import { InclusionsSchema, type Tour, type TourType } from "@/types/domain";

/**
 * What each package includes. The rule and its exceptions live in
 * data/package-inclusions.json; pages, checkout, voucher and guide screens all
 * read them from here, so one edit reaches every place.
 */
const Pair = z.object({ lunch: z.boolean(), tickets: z.boolean() });
const Slugs = z.object({ lunch: z.array(z.string()), tickets: z.array(z.string()) });
export const InclusionRulesSchema = z.object({
  about: z.string(),
  standard: Pair,
  vip: Pair,
  /** Excursions where Standard includes it anyway. */
  standardKeeps: Slugs,
  /** Excursions with nothing on the programme that sells an entrance ticket. */
  noTicketedSites: z.array(z.string()),
  /** Excursions whose own list already names it, so no line is added. */
  namedInText: Slugs,
  /**
   * Ready-made offers of the supplier, sold as one package each. They show what
   * the supplier states; what it leaves open is confirmed with the quote. Their
   * own lists already say it, so no line is added. Offers sold as VIP follow the
   * VIP rule and are not named here, except the airport transfer.
   */
  supplierOffers: z.record(z.string(), InclusionsSchema),
});
export const INCLUSION_RULES = InclusionRulesSchema.parse(rawRules);

export type PackageTier = "standard" | "vip";
export type Inclusions = z.infer<typeof InclusionsSchema>;
export type InclusionStatus = Inclusions["lunch"];

export const tierOf = (tourType: TourType): PackageTier =>
  tourType === "private" ? "vip" : "standard";

export function inclusionsFor(slug: string, tier: PackageTier): Inclusions {
  const offer = INCLUSION_RULES.supplierOffers[slug];
  if (offer) return offer;
  const base = INCLUSION_RULES[tier];
  const kept = (what: "lunch" | "tickets") =>
    tier === "standard" && INCLUSION_RULES.standardKeeps[what].includes(slug);
  const status = (included: boolean): InclusionStatus => (included ? "included" : "not-included");
  return {
    lunch: status(base.lunch || kept("lunch")),
    tickets: INCLUSION_RULES.noTicketedSites.includes(slug)
      ? "not-needed"
      : status(base.tickets || kept("tickets")),
  };
}

/** The rows to print: a trip without a meal, such as a transfer, has no lunch row. */
export const inclusionRows = (value: Inclusions): (keyof Inclusions)[] =>
  value.lunch === "not-needed"
    ? value.tickets === "not-needed" ? [] : ["tickets"]
    : ["lunch", "tickets"];

/** Short labels for cards, summaries and the voucher. */
export function inclusionLabel(
  what: keyof Inclusions,
  status: InclusionStatus,
  locale: ActiveLocale,
): string {
  if (status === "to-confirm") {
    return what === "lunch"
      ? tx(locale, "Lunch: confirmed in your quote", "Obiad: potwierdzimy w wycenie")
      : tx(locale, "Entrance tickets: confirmed in your quote", "Bilety wstępu: potwierdzimy w wycenie");
  }
  if (what === "lunch") {
    return status === "included"
      ? tx(locale, "Lunch included", "Obiad w cenie")
      : tx(locale, "Lunch not included", "Obiad nie jest w cenie");
  }
  if (status === "not-needed") {
    return tx(locale, "No entrance tickets needed", "Bilety wstępu nie są potrzebne");
  }
  return status === "included"
    ? tx(locale, "Entrance tickets included", "Bilety wstępu w cenie")
    : tx(locale, "Entrance tickets not included", "Bilety wstępu nie są w cenie");
}

/** The excursion's own lists plus the lunch and ticket lines of one package. */
export function withInclusions(
  tour: Pick<Tour, "slug" | "included" | "excluded" | "durationDays">,
  tier: PackageTier,
  locale: ActiveLocale,
  /** What a booking was sold with; otherwise the current rule applies. */
  value: Inclusions = inclusionsFor(tour.slug, tier),
): { included: string[]; excluded: string[] } {
  const { lunch, tickets } = value;
  const named = (what: "lunch" | "tickets") =>
    tour.slug in INCLUSION_RULES.supplierOffers ||
    INCLUSION_RULES.namedInText[what].includes(tour.slug);
  const included: string[] = [];
  const excluded: string[] = [];
  if (!named("lunch")) {
    if (lunch === "included") {
      included.push(
        tour.durationDays > 1
          ? tx(locale, "Lunch on the touring days", "Obiad w dni zwiedzania")
          : tx(locale, "Lunch", "Obiad"),
      );
    } else {
      excluded.push(
        tour.durationDays > 1
          ? tx(locale, "Lunches (paid on site)", "Obiady (płatne na miejscu)")
          : tx(locale, "Lunch (paid on site)", "Obiad (płatny na miejscu)"),
      );
    }
  }
  if (!named("tickets")) {
    if (tickets === "included") {
      included.push(
        tx(locale, "Entrance tickets to the sites in the programme", "Bilety wstępu do miejsc z programu"),
      );
    } else if (tickets === "not-included") {
      excluded.push(
        tx(locale, "Entrance tickets (paid on site)", "Bilety wstępu (płatne na miejscu)"),
      );
    }
  }
  const own = (lines: string[]) =>
    tier === "vip" ? lines.map(withoutStandard).filter(Boolean) : lines;
  return {
    included: [...included, ...own(tour.included)],
    excluded: [...excluded, ...own(tour.excluded)],
  };
}

/**
 * Text for the VIP section: sentences about the Standard package are left out.
 * The package has the same name, or a word from it, in all six languages.
 */
export const withoutStandard = (text = ""): string =>
  text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/standard/i.test(sentence))
    .join(" ");

/** Questions for the VIP section; one that only concerns Standard is dropped. */
export const toVipFaqs = <T extends { question: string; answer: string }>(faqs: T[]): T[] =>
  faqs
    .map((faq) => ({ ...faq, answer: withoutStandard(faq.answer) }))
    .filter(({ question, answer }) => answer && !/standard/i.test(question));

/**
 * The same excursion as the VIP section sells it: only VIP variants, so no
 * page or booking step built on it can offer Standard. Null when there is no
 * VIP package.
 */
export function toVipTour(tour: Tour): Tour | null {
  const departureOptions = tour.departureOptions
    .map((option) => ({
      ...option,
      variants: option.variants
        .filter(({ tourType }) => tourType === "private")
        .map((variant) => ({
          ...variant,
          priceRule: {
            ...variant.priceRule,
            priceNote: withoutStandard(variant.priceRule.priceNote) || undefined,
          },
        })),
    }))
    .filter(({ variants }) => variants.length > 0);
  const open = departureOptions.filter(({ isAvailable }) => isAvailable);
  if (open.length === 0) return null;
  return {
    ...tour,
    tourTypes: ["private"],
    goodToKnow: tour.goodToKnow.map(withoutStandard).filter(Boolean),
    departureOptions,
    departureCitySlugs: tour.departureCitySlugs.filter((slug) =>
      departureOptions.some(({ citySlug }) => citySlug === slug),
    ),
    primaryDepartureCity: departureOptions.some(({ citySlug }) => citySlug === tour.primaryDepartureCity)
      ? tour.primaryDepartureCity
      : open[0].citySlug,
  };
}

export const toVipTours = (tours: Tour[]): Tour[] =>
  tours.flatMap((tour) => toVipTour(tour) ?? []);

/** Address of an excursion or circuit inside the VIP section. */
export const getVipPath = (slug: string): string => `/vip/${slug}`;

/** What VIP adds to Standard on this excursion, in one line; null when nothing. */
export function vipExtraLabel(slug: string, locale: ActiveLocale): string | null {
  const standard = inclusionsFor(slug, "standard");
  const vip = inclusionsFor(slug, "vip");
  const lunch = vip.lunch === "included" && standard.lunch !== "included";
  const tickets = vip.tickets === "included" && standard.tickets !== "included";
  if (lunch && tickets) {
    return tx(locale, "VIP: lunch and entrance tickets included", "VIP: obiad i bilety wstępu w cenie");
  }
  if (lunch) return tx(locale, "VIP: lunch included", "VIP: obiad w cenie");
  if (tickets) return tx(locale, "VIP: entrance tickets included", "VIP: bilety wstępu w cenie");
  return null;
}
