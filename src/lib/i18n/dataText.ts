/**
 * The customer-facing text fields of the catalogue data, in one place. The same
 * walkers translate the data at runtime (languages with a catalogue) and list the
 * source texts for translators (scripts/i18n/extract.mjs), so the two can never
 * disagree about which fields are translated.
 */
import type { Tour } from "@/types/domain";

export type TextFn = (english: string) => string;

const list = (items: readonly string[] | undefined, t: TextFn) => items?.map((s) => t(s));
const opt = (value: string | undefined, t: TextFn) => (value === undefined ? undefined : t(value));

export function translateTour(tour: Tour, t: TextFn): Tour {
  return {
    ...tour,
    title: t(tour.title),
    subtitle: opt(tour.subtitle, t) as Tour["subtitle"],
    destinationRegion: t(tour.destinationRegion),
    durationLabel: opt(tour.durationLabel, t) as Tour["durationLabel"],
    summary: t(tour.summary),
    editorialDescription: opt(tour.editorialDescription, t) as Tour["editorialDescription"],
    highlights: list(tour.highlights, t) ?? tour.highlights,
    included: list(tour.included, t) ?? tour.included,
    excluded: list(tour.excluded, t) ?? tour.excluded,
    goodToKnow: list(tour.goodToKnow, t) ?? tour.goodToKnow,
    cancellationPolicy: opt(tour.cancellationPolicy, t) as Tour["cancellationPolicy"],
    seasonalNote: opt(tour.seasonalNote, t) as Tour["seasonalNote"],
    weatherDependency: { ...tour.weatherDependency, note: opt(tour.weatherDependency.note, t) as string },
    images: tour.images.map((img) => ({ ...img, alt: t(img.alt), caption: opt(img.caption, t) as typeof img.caption })),
    checkpoints: tour.checkpoints.map((cp) => ({
      ...cp,
      title: t(cp.title),
      locationName: opt(cp.locationName, t) as typeof cp.locationName,
      summary: opt(cp.summary, t) as typeof cp.summary,
      expandableNotes: opt(cp.expandableNotes, t) as typeof cp.expandableNotes,
      illustrativeTime: opt(cp.illustrativeTime, t) as typeof cp.illustrativeTime,
    })),
    optionalExtras: tour.optionalExtras.map((extra) => ({
      ...extra,
      title: t(extra.title),
      description: opt(extra.description, t) as typeof extra.description,
    })),
    departureOptions: tour.departureOptions.map((opt_) => ({
      ...opt_,
      cityName: t(opt_.cityName),
      transferNote: opt(opt_.transferNote, t) as typeof opt_.transferNote,
      schedule: { ...opt_.schedule, scheduleNote: opt(opt_.schedule.scheduleNote, t) as typeof opt_.schedule.scheduleNote },
      availability: {
        ...opt_.availability,
        availabilityNote: opt(opt_.availability.availabilityNote, t) as typeof opt_.availability.availabilityNote,
      },
      variants: opt_.variants.map((variant) => ({
        ...variant,
        title: t(variant.title),
        description: opt(variant.description, t) as typeof variant.description,
        vehicleLabel: opt(variant.vehicleLabel, t) as typeof variant.vehicleLabel,
        priceRule: { ...variant.priceRule, priceNote: opt(variant.priceRule.priceNote, t) as typeof variant.priceRule.priceNote },
      })),
    })),
  };
}

export function translateFaqs<T extends { question: string; answer: string }>(faqs: T[], t: TextFn): T[] {
  return faqs.map((faq) => ({ ...faq, question: t(faq.question), answer: t(faq.answer) }));
}

interface DestinationLike {
  name: string;
  region: string;
  description: string;
  pickupNotes?: string;
  editorialIntro: string;
  pickupZones: { name: string; zone: string; pickupWindow: string; notes?: string }[];
  nearbyAttractions: { name: string; distanceLabel: string; summary: string }[];
  faqs: { question: string; answer: string }[];
}

export function translateDestination<T extends DestinationLike>(d: T, t: TextFn): T {
  return {
    ...d,
    name: t(d.name),
    region: t(d.region),
    description: t(d.description),
    pickupNotes: opt(d.pickupNotes, t),
    editorialIntro: t(d.editorialIntro),
    pickupZones: d.pickupZones.map((zone) => ({
      ...zone,
      name: t(zone.name),
      zone: t(zone.zone),
      pickupWindow: t(zone.pickupWindow),
      notes: opt(zone.notes, t),
    })),
    nearbyAttractions: d.nearbyAttractions.map((a) => ({
      ...a,
      name: t(a.name),
      distanceLabel: t(a.distanceLabel),
      summary: t(a.summary),
    })),
    faqs: translateFaqs(d.faqs, t),
  };
}

interface CollectionLike {
  title: string;
  subtitle?: string;
  description: string;
  idealFor?: string;
  durationBadge?: string;
  items: { editorialNote?: string }[];
}

export function translateCollection<T extends CollectionLike>(c: T, t: TextFn): T {
  return {
    ...c,
    title: t(c.title),
    subtitle: opt(c.subtitle, t),
    description: t(c.description),
    idealFor: opt(c.idealFor, t),
    durationBadge: opt(c.durationBadge, t),
    items: c.items.map((item) => ({ ...item, editorialNote: opt(item.editorialNote, t) })),
  };
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

function translateDeep(value: unknown, t: TextFn): unknown {
  if (typeof value === "string") return t(value);
  if (Array.isArray(value)) return value.map((item) => translateDeep(item, t));
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translateDeep(item, t)]));
  }
  return value;
}

/**
 * Texts written inline in English and Polish (`{ en, pl }`, the circuit day
 * plans, stays and tier tables) gain the page language's own text, so
 * `pickLocalized` finds it in the browser without the data catalogue.
 */
export function addInlineTranslations<T>(value: T, locale: string, t: TextFn): T {
  if (Array.isArray(value)) return value.map((item) => addInlineTranslations(item, locale, t)) as T;
  if (!isPlainObject(value)) return value;
  if ("en" in value && (typeof value.en === "string" || "pl" in value)) {
    return { ...value, [locale]: translateDeep(value.en, t) } as T;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, addInlineTranslations(item, locale, t)]),
  ) as T;
}
