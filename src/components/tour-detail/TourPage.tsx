import { notFound } from "next/navigation";
import type { RelatedPool } from "@/components/tour-detail/RelatedTours";
import { TourDetailClient } from "@/components/tour-detail/TourDetailClient";
import type { CheckpointThumbnail } from "@/components/tour-detail/ItineraryTimeline";
import { brandConfig } from "@/config/brand";
import type { ActiveLocale } from "@/config/locales";
import { getCategoryMeta } from "@/config/navigation";
import { getMediaManifest, getRoadRoutes } from "@/lib/data";
import { pickLocalized } from "@/lib/i18n/catalog";
import { getVipPath, toVipFaqs, toVipTour, toVipTours } from "@/lib/inclusions";
import {
  getLocalizedAttractions,
  getLocalizedCatalogService,
  getLocalizedMediaMap,
  getLocalizedTourFaqs,
} from "@/lib/localizeData";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getPlaceIds, recommendTours } from "@/lib/recommend";
import { toTourIndex } from "@/lib/tourIndex";
import type { PickupLocation } from "@/types/domain";

/**
 * One excursion page. The VIP section uses the same page with VIP packages
 * only, so there is nothing on it that could be booked as Standard.
 */
export async function TourPage({
  lang,
  slug,
  vip = false,
}: {
  lang: ActiveLocale;
  slug: string;
  vip?: boolean;
}) {
  const [catalog, faqs, mediaMap, mediaManifest, roads, allAttractions] = await Promise.all([
    getLocalizedCatalogService(lang),
    getLocalizedTourFaqs(slug, lang),
    getLocalizedMediaMap(lang),
    getMediaManifest(),
    getRoadRoutes(slug),
    getLocalizedAttractions(lang),
  ]);

  const found = catalog.getTourBySlug(slug);
  const tour = found && vip ? toVipTour(found) : found;

  if (!tour) {
    notFound();
  }

  // The best few for every town this excursion leaves from; the page then
  // orders them by the town and date the visitor picks.
  const allTours = vip ? toVipTours(catalog.getAllTours()) : catalog.getAllTours();
  const places = Object.fromEntries(
    allTours.map((item) => [item.slug, getPlaceIds(item)]),
  );
  const pool = new Map(
    tour.departureCitySlugs.flatMap((city) =>
      recommendTours(tour, allTours, { city }, places, 5).map(
        (item) => [item.tour.slug, item.tour] as const,
      ),
    ),
  );
  const related: RelatedPool = {
    tours: toTourIndex([...pool.values()]),
    places: Object.fromEntries(
      [slug, ...pool.keys()].map((key) => [key, places[key]]),
    ),
    placeNames: Object.fromEntries(
      allAttractions
        .filter(({ id }) => places[slug].includes(id))
        .map((place) => [place.id, pickLocalized(place, lang).name]),
    ),
  };
  const departureCities = catalog.getAllDepartureCities();

  const pickupLocationsByCity: Record<string, PickupLocation[]> = {};
  for (const option of tour.departureOptions) {
    pickupLocationsByCity[option.citySlug] = catalog.getPickupLocationsForCity(
      option.citySlug,
    );
  }

  const attractionIds = new Set(tour.checkpoints.map((cp) => cp.attractionId));
  const attractions = allAttractions.filter(({ id }) => attractionIds.has(id));

  // Only the photos this page can show: checkpoint and attraction covers.
  const photoIds = new Set([
    ...tour.checkpoints.map((cp) => cp.imageId),
    ...attractions.map((attraction) => attraction.coverImageId),
  ]);
  const checkpointImagesById: Record<string, CheckpointThumbnail> = {};
  for (const asset of mediaManifest) {
    if (!photoIds.has(asset.id)) continue;
    const localized = mediaMap[asset.id];
    checkpointImagesById[asset.id] = {
      src: asset.path,
      alt: localized?.alt || asset.alt,
      caption: localized?.caption || asset.caption,
    };
  }
  for (const img of tour.images) {
    if (!photoIds.has(img.id)) continue;
    checkpointImagesById[img.id] = {
      src: img.src,
      alt: mediaMap[img.id]?.alt || img.alt,
      caption: mediaMap[img.id]?.caption || img.caption,
    };
  }

  const startingPrice = getStartingPriceForTour(tour, undefined, lang);
  const categoryName =
    getCategoryMeta(tour.category, lang)?.name ?? tour.category;
  const primaryImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0];

  // Accurate TouristTrip JSON-LD (no fake AggregateRating or fake Review schema)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.title,
    description: tour.editorialDescription || tour.summary,
    touristType: categoryName,
    url: `https://${brandConfig.domain}/${lang}${vip ? getVipPath(tour.slug) : `/tours/${tour.slug}`}`,
    image: primaryImage
      ? `https://${brandConfig.domain}${primaryImage.src}`
      : undefined,
    provider: {
      "@type": "Organization",
      name: brandConfig.legalName,
      url: `https://${brandConfig.domain}`,
    },
    itinerary: {
      "@type": "ItemList",
      numberOfItems: tour.checkpoints.length,
      itemListElement: tour.checkpoints.map((cp, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "Place",
          name: cp.title,
          address: cp.locationName,
          geo: {
            "@type": "GeoCoordinates",
            latitude: cp.coordinates[0],
            longitude: cp.coordinates[1],
          },
        },
      })),
    },
    offers:
      !startingPrice.isOnRequest &&
      startingPrice.amount !== null &&
      startingPrice.amount > 0 &&
      tour.confirmationStatus !== "sample-unconfirmed"
        ? {
            "@type": "Offer",
            price: startingPrice.amount,
            priceCurrency: startingPrice.currency,
            availability: "https://schema.org/InStock",
          }
        : {
            "@type": "Offer",
            priceCurrency: startingPrice.currency,
            availability: "https://schema.org/PreOrder",
          },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TourDetailClient
        tour={tour}
        related={related}
        departureCities={departureCities}
        pickupLocationsByCity={pickupLocationsByCity}
        faqs={vip ? toVipFaqs(faqs) : faqs}
        checkpointImagesById={checkpointImagesById}
        roads={roads}
        attractions={attractions}
        vip={vip}
      />
    </>
  );
}
