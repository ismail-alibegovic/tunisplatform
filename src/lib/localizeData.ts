// Locale overlays are imported statically: a path built at runtime made the
// bundler trace the whole project into every server function.
import plCollections from "../../data/i18n/pl/collections.pl.json";
import plDestinations from "../../data/i18n/pl/destinations.pl.json";
import plEditorial from "../../data/i18n/pl/editorial.pl.json";
import plExcursions from "../../data/i18n/pl/excursions.pl.json";
import plMedia from "../../data/i18n/pl/media.pl.json";
import type { ActiveLocale } from "@/config/locales";
import "@/lib/i18n/catalogs.server";
import { dataTextFn, hasDataCatalog } from "@/lib/i18n/dataCatalogs.server";
import { addInlineTranslations, translateCollection, translateDestination, translateFaqs, translateTour } from "@/lib/i18n/dataText";
import {
  getDestinationDossiers,
  getAttractions,
  getExtendedCollections,
  getMediaManifest,
  getTourFaqs,
  type DestinationDossier,
  type ExtendedCollection,
  type FaqItem,
} from "@/lib/data";
import { ISLAND_HUB } from "@/lib/hubRegion";
import { createCatalogService, type CatalogService } from "@/lib/services/catalogService";
import {
  loadCircuits,
  loadPublicCatalogDataset,
} from "@/lib/services/catalogServer";
import type {
  Attraction,
  DepartureHubSlug,
  ExperienceCategorySlug,
  Tour,
} from "@/types/domain";

interface LocalizedCheckpointOverlay {
  title?: string;
  locationName?: string;
  location?: string;
  summary?: string;
  description?: string;
  expandableNotes?: string;
  illustrativeTime?: string;
}

interface LocalizedVariantOverlay {
  title?: string;
  name?: string;
  description?: string;
  vehicleLabel?: string;
  transport?: string;
  languages?: string[];
  priceRule?: {
    priceNote?: string;
  };
}

interface LocalizedDepartureOverlay {
  cityName?: string;
  transferNote?: string;
  pickupSummary?: string;
  operatingDaysNote?: string;
  schedule?: {
    scheduleNote?: string;
  };
  availability?: {
    availabilityNote?: string;
  };
  variants?: Record<string, LocalizedVariantOverlay>;
}

export interface LocalizedTourOverlay {
  title?: string;
  subtitle?: string;
  destinationRegion?: string;
  durationLabel?: string;
  summary?: string;
  editorialDescription?: string;
  highlights?: string[];
  included?: string[];
  excluded?: string[];
  goodToKnow?: string[];
  cancellationPolicy?: string;
  seasonalNote?: string;
  weatherDependencyNote?: string;
  weatherDependency?: {
    note?: string;
  };
  checkpoints?: Record<string, LocalizedCheckpointOverlay>;
  faqs?: FaqItem[];
  departureOptions?: Record<string, LocalizedDepartureOverlay>;
}

interface LocalizedPickupZoneOverlay {
  id?: string;
  name?: string;
  zone?: string;
  pickupWindow?: string;
  pickupWindowNote?: string;
  notes?: string;
  description?: string;
}

interface LocalizedNearbyAttractionOverlay {
  name?: string;
  distanceLabel?: string;
  summary?: string;
  description?: string;
}

export interface LocalizedDestinationOverlay {
  name?: string;
  region?: string;
  regionLabel?: string;
  tagline?: string;
  shortIntro?: string;
  description?: string;
  pickupNotes?: string;
  pickupOverview?: string;
  editorialIntro?: string;
  pickupZones?:
    | Record<string, LocalizedPickupZoneOverlay>
    | LocalizedPickupZoneOverlay[];
  nearbyAttractions?: LocalizedNearbyAttractionOverlay[];
  faqs?: FaqItem[];
}

export interface LocalizedCollectionOverlay {
  title?: string;
  subtitle?: string;
  description?: string;
  idealFor?: string;
  durationBadge?: string;
  items?: Record<string, { editorialNote?: string }>;
}

export type LocalizedMediaOverlay = Record<
  string,
  { alt?: string; caption?: string }
>;

export interface LocalizedEditorialCategory {
  title?: string;
  shortTitle?: string;
  tagline?: string;
  eyebrow?: string;
  intro?: string;
  pacingNote?: string;
  idealFor?: string;
  seasonalHighlight?: string;
  featuredCollectionTitle?: string;
  highlights?: string[];
  bestFor?: string;
}

export interface LocalizedEditorialData {
  categories?: Partial<
    Record<ExperienceCategorySlug, LocalizedEditorialCategory>
  >;
  vip?: Record<string, unknown>;
  sahara?: Record<string, unknown>;
  about?: Record<string, unknown>;
  faq?: Record<string, unknown>;
  terms?: Record<string, unknown>;
}

const LOCALE_OVERLAYS: Record<string, unknown> = {
  "data/i18n/pl/collections.pl.json": plCollections,
  "data/i18n/pl/destinations.pl.json": plDestinations,
  "data/i18n/pl/editorial.pl.json": plEditorial,
  "data/i18n/pl/excursions.pl.json": plExcursions,
  "data/i18n/pl/media.pl.json": plMedia,
};

/** A locale overlay, or the fallback when that language has none (English). */
async function readOptionalJson<T>(relPath: string, fallback: T): Promise<T> {
  const overlay = LOCALE_OVERLAYS[relPath];
  return overlay === undefined ? fallback : (overlay as T);
}

export async function getLocalizedMediaMap(
  locale: ActiveLocale = "en",
): Promise<Record<string, { alt: string; caption: string }>> {
  const manifest = await getMediaManifest();
  const baseMap: Record<string, { alt: string; caption: string }> = {};
  for (const item of manifest) {
    baseMap[item.id] = { alt: item.alt, caption: item.caption };
  }

  if (locale === "en") return baseMap;
  if (hasDataCatalog(locale)) {
    const t = dataTextFn(locale);
    for (const id of Object.keys(baseMap)) {
      baseMap[id] = { alt: t(baseMap[id].alt), caption: t(baseMap[id].caption) };
    }
    return baseMap;
  }

  const overlay = await readOptionalJson<LocalizedMediaOverlay>(
    `data/i18n/${locale}/media.${locale}.json`,
    {},
  );

  for (const [id, entry] of Object.entries(overlay)) {
    if (baseMap[id]) {
      baseMap[id] = {
        alt: entry.alt || baseMap[id].alt,
        caption: entry.caption || baseMap[id].caption,
      };
    } else if (entry.alt || entry.caption) {
      baseMap[id] = {
        alt: entry.alt ?? "",
        caption: entry.caption ?? "",
      };
    }
  }

  return baseMap;
}

function applyTourOverlay(
  tour: Tour,
  overlay: LocalizedTourOverlay | undefined,
  mediaMap: Record<string, { alt: string; caption: string }>,
): Tour {
  const localizedImages = tour.images.map((img) => {
    const media = mediaMap[img.id];
    if (!media) return img;
    return {
      ...img,
      alt: media.alt || img.alt,
      caption: media.caption || img.caption,
    };
  });

  if (!overlay) {
    return {
      ...tour,
      images: localizedImages,
    };
  }

  const weatherNote =
    overlay.weatherDependency?.note ??
    overlay.weatherDependencyNote ??
    tour.weatherDependency.note;

  return {
    ...tour,
    title: overlay.title ?? tour.title,
    subtitle: overlay.subtitle ?? tour.subtitle,
    destinationRegion: overlay.destinationRegion ?? tour.destinationRegion,
    durationLabel: overlay.durationLabel ?? tour.durationLabel,
    summary: overlay.summary ?? tour.summary,
    editorialDescription:
      overlay.editorialDescription ?? tour.editorialDescription,
    highlights:
      overlay.highlights && overlay.highlights.length > 0
        ? overlay.highlights
        : tour.highlights,
    included:
      overlay.included && overlay.included.length > 0
        ? overlay.included
        : tour.included,
    excluded:
      overlay.excluded && overlay.excluded.length > 0
        ? overlay.excluded
        : tour.excluded,
    goodToKnow:
      overlay.goodToKnow && overlay.goodToKnow.length > 0
        ? overlay.goodToKnow
        : tour.goodToKnow,
    cancellationPolicy:
      overlay.cancellationPolicy ?? tour.cancellationPolicy,
    seasonalNote: overlay.seasonalNote ?? tour.seasonalNote,
    weatherDependency: {
      ...tour.weatherDependency,
      note: weatherNote,
    },
    images: localizedImages,
    checkpoints: tour.checkpoints.map((cp) => {
      const cpOverlay = overlay.checkpoints?.[cp.id];
      if (!cpOverlay) return cp;
      return {
        ...cp,
        title: cpOverlay.title ?? cp.title,
        locationName:
          cpOverlay.locationName ?? cpOverlay.location ?? cp.locationName,
        summary: cpOverlay.summary ?? cpOverlay.description ?? cp.summary,
        expandableNotes: cpOverlay.expandableNotes ?? cp.expandableNotes,
        illustrativeTime: cpOverlay.illustrativeTime ?? cp.illustrativeTime,
      };
    }),
    departureOptions: tour.departureOptions.map((opt) => {
      const optOverlay = overlay.departureOptions?.[opt.citySlug];
      if (!optOverlay) return opt;
      return {
        ...opt,
        cityName: optOverlay.cityName ?? opt.cityName,
        transferNote:
          optOverlay.transferNote ?? optOverlay.pickupSummary ?? opt.transferNote,
        schedule: {
          ...opt.schedule,
          scheduleNote:
            optOverlay.schedule?.scheduleNote ??
            optOverlay.operatingDaysNote ??
            opt.schedule.scheduleNote,
        },
        availability: {
          ...opt.availability,
          availabilityNote:
            optOverlay.availability?.availabilityNote ??
            opt.availability.availabilityNote,
        },
        variants: opt.variants.map((variant) => {
          const vOverlay = optOverlay.variants?.[variant.id];
          if (!vOverlay) return variant;
          return {
            ...variant,
            title: vOverlay.title ?? vOverlay.name ?? variant.title,
            description: vOverlay.description ?? variant.description,
            vehicleLabel:
              vOverlay.vehicleLabel ??
              vOverlay.transport ??
              variant.vehicleLabel,
            languages:
              vOverlay.languages && vOverlay.languages.length > 0
                ? vOverlay.languages
                : variant.languages,
            priceRule: {
              ...variant.priceRule,
              priceNote:
                vOverlay.priceRule?.priceNote ?? variant.priceRule.priceNote,
            },
          };
        }),
      };
    }),
  };
}

async function localizeTours(
  tours: Tour[],
  locale: ActiveLocale,
): Promise<Tour[]> {
  const mediaMap = await getLocalizedMediaMap(locale);

  if (locale === "en") {
    return tours.map((t) => applyTourOverlay(t, undefined, mediaMap));
  }
  if (hasDataCatalog(locale)) {
    // Guide languages stay as English names in the data (filters and the
    // circuit planner match on them); the components name them per locale.
    const text = dataTextFn(locale);
    return tours.map((tour) =>
      addInlineTranslations(applyTourOverlay(translateTour(tour, text), undefined, mediaMap), locale, text),
    );
  }

  const overlays = await readOptionalJson<Record<string, LocalizedTourOverlay>>(
    `data/i18n/${locale}/excursions.${locale}.json`,
    {},
  );

  return tours.map((tour) =>
    applyTourOverlay(tour, overlays[tour.slug], mediaMap),
  );
}

/** The short excursions: up to one day, and two days in the Sahara. */
export async function getLocalizedTours(
  locale: ActiveLocale = "en",
): Promise<Tour[]> {
  const { tours } = await loadPublicCatalogDataset();
  return localizeTours(tours, locale);
}

/** Circuits of three days and more, shortest first. */
export async function getLocalizedCircuits(
  locale: ActiveLocale = "en",
): Promise<Tour[]> {
  return localizeTours(await loadCircuits(), locale);
}

export async function getLocalizedTourBySlug(
  slug: string,
  locale: ActiveLocale = "en",
): Promise<Tour | undefined> {
  const tours = await getLocalizedTours(locale);
  return tours.find((tour) => tour.slug === slug);
}

/**
 * Everything a town's page lists. Djerba's own circuits belong there too, as
 * no other town offers them; mainland circuits leave from every town and have
 * their own page.
 */
export async function getTownOffer(
  city: DepartureHubSlug,
  locale: ActiveLocale = "en",
): Promise<Tour[]> {
  const [tours, circuits] = await Promise.all([
    getLocalizedTours(locale),
    city === ISLAND_HUB ? getLocalizedCircuits(locale) : [],
  ]);
  return [...tours, ...circuits].filter((tour) => tour.departureCitySlugs.includes(city));
}

export async function getLocalizedTourFaqs(
  slug: string,
  locale: ActiveLocale = "en",
): Promise<FaqItem[]> {
  const baseFaqs = await getTourFaqs(slug);
  if (locale === "en") return baseFaqs;
  if (hasDataCatalog(locale)) return translateFaqs(baseFaqs, dataTextFn(locale));

  const overlays = await readOptionalJson<Record<string, LocalizedTourOverlay>>(
    `data/i18n/${locale}/excursions.${locale}.json`,
    {},
  );

  const translatedFaqs = overlays[slug]?.faqs;
  if (translatedFaqs && translatedFaqs.length > 0) {
    return translatedFaqs;
  }
  return baseFaqs;
}

export async function getLocalizedDestinations(
  locale: ActiveLocale = "en",
): Promise<DestinationDossier[]> {
  const dossiers = await getDestinationDossiers();
  if (locale === "en") return dossiers;
  if (hasDataCatalog(locale)) {
    const t = dataTextFn(locale);
    return dossiers.map((d) => translateDestination(d, t));
  }

  const overlays = await readOptionalJson<
    Record<string, LocalizedDestinationOverlay>
  >(`data/i18n/${locale}/destinations.${locale}.json`, {});

  return dossiers.map((dossier) => {
    const ov = overlays[dossier.slug];
    if (!ov) return dossier;

    const pickupZones = dossier.pickupZones.map((zone, idx) => {
      let zoneOv: LocalizedPickupZoneOverlay | undefined;
      if (Array.isArray(ov.pickupZones)) {
        zoneOv =
          ov.pickupZones.find((item) => item.id === zone.id) ??
          ov.pickupZones[idx];
      } else if (ov.pickupZones && typeof ov.pickupZones === "object") {
        zoneOv = ov.pickupZones[zone.id];
      }
      if (!zoneOv) return zone;
      return {
        ...zone,
        name: zoneOv.name ?? zone.name,
        zone: zoneOv.zone ?? zone.zone,
        pickupWindow:
          zoneOv.pickupWindow ?? zoneOv.pickupWindowNote ?? zone.pickupWindow,
        notes: zoneOv.notes ?? zoneOv.description ?? zone.notes,
      };
    });

    const nearbyAttractions = dossier.nearbyAttractions.map((attr, idx) => {
      const attrOv = ov.nearbyAttractions?.[idx];
      if (!attrOv) return attr;
      return {
        ...attr,
        name: attrOv.name ?? attr.name,
        distanceLabel: attrOv.distanceLabel ?? attr.distanceLabel,
        summary: attrOv.summary ?? attrOv.description ?? attr.summary,
      };
    });

    return {
      ...dossier,
      name: ov.name ?? dossier.name,
      region: ov.region ?? ov.regionLabel ?? dossier.region,
      description: ov.description ?? ov.shortIntro ?? dossier.description,
      pickupNotes: ov.pickupNotes ?? ov.pickupOverview ?? dossier.pickupNotes,
      editorialIntro: ov.editorialIntro ?? dossier.editorialIntro,
      pickupZones,
      nearbyAttractions,
      faqs: ov.faqs && ov.faqs.length > 0 ? ov.faqs : dossier.faqs,
    };
  });
}

export async function getLocalizedDestinationBySlug(
  slug: DepartureHubSlug | string,
  locale: ActiveLocale = "en",
): Promise<DestinationDossier | undefined> {
  const destinations = await getLocalizedDestinations(locale);
  return destinations.find((item) => item.slug === slug);
}

export async function getLocalizedCollections(
  locale: ActiveLocale = "en",
): Promise<ExtendedCollection[]> {
  const collections = await getExtendedCollections();
  if (locale === "en") return collections;
  if (hasDataCatalog(locale)) {
    const t = dataTextFn(locale);
    return collections.map((c) => translateCollection(c, t));
  }

  const overlays = await readOptionalJson<
    Record<string, LocalizedCollectionOverlay>
  >(`data/i18n/${locale}/collections.${locale}.json`, {});

  return collections.map((col) => {
    const ov = overlays[col.slug];
    if (!ov) return col;
    return {
      ...col,
      title: ov.title ?? col.title,
      subtitle: ov.subtitle ?? col.subtitle,
      description: ov.description ?? col.description,
      idealFor: ov.idealFor ?? col.idealFor,
      durationBadge: ov.durationBadge ?? col.durationBadge,
      items: col.items.map((item) => {
        const noteOv = ov.items?.[item.tourSlug]?.editorialNote;
        if (!noteOv) return item;
        return {
          ...item,
          editorialNote: noteOv,
        };
      }),
    };
  });
}

export async function getLocalizedCollectionBySlug(
  slug: string,
  locale: ActiveLocale = "en",
): Promise<ExtendedCollection | undefined> {
  const collections = await getLocalizedCollections(locale);
  return collections.find((item) => item.slug === slug);
}

export async function getLocalizedEditorial(
  locale: ActiveLocale = "en",
): Promise<LocalizedEditorialData> {
  if (locale === "en") return {};
  return readOptionalJson<LocalizedEditorialData>(
    `data/i18n/${locale}/editorial.${locale}.json`,
    {},
  );
}

export async function getLocalizedCatalogService(
  locale: ActiveLocale = "en",
): Promise<CatalogService> {
  const [tours, collections, destinations] = await Promise.all([
    getLocalizedTours(locale),
    getLocalizedCollections(locale),
    getLocalizedDestinations(locale),
  ]);

  const pickupLocations = destinations.flatMap((d) => d.pickupZones);

  return createCatalogService({
    tours,
    collections,
    departureCities: destinations,
    pickupLocations,
  });
}

/**
 * Attractions with the page language's own text added for the languages that
 * have a data catalogue, so client components (the itinerary, the planner)
 * show it without that catalogue.
 */
export async function getLocalizedAttractions(locale: ActiveLocale = "en"): Promise<Attraction[]> {
  const attractions = await getAttractions();
  if (!hasDataCatalog(locale)) return attractions;
  return addInlineTranslations(attractions, locale, dataTextFn(locale));
}
