import { OwnedTourDetail } from "@/components/tour-detail/OwnedTourDetail";
import { getOwnedOffer, getSupplierCards, independentSlug, ownedTitle } from "@/lib/supplierCatalogue";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { RelatedPool } from "@/components/tour-detail/RelatedTours";
import { TourDetailClient } from "@/components/tour-detail/TourDetailClient";
import type { CheckpointThumbnail } from "@/components/tour-detail/ItineraryTimeline";
import { brandConfig } from "@/config/brand";
import { ACTIVE_LOCALES, isActiveLocale, LOCALE_REGISTRY, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getCategoryMeta } from "@/config/navigation";
import { getMediaManifest, getRoadRoutes } from "@/lib/data";
import {
  getLocalizedCatalogService,
  getLocalizedMediaMap,
  getLocalizedTourBySlug,
  getLocalizedTourFaqs,
  getLocalizedTours, getLocalizedAttractions } from "@/lib/localizeData";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getPlaceIds, recommendTours } from "@/lib/recommend";
import { toTourIndex } from "@/lib/tourIndex";
import type { PickupLocation } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";
import { tx } from "@/lib/i18n/catalog";

export const dynamicParams = false;

export async function generateStaticParams(): Promise<
  { lang: ActiveLocale; slug: string }[]
> {
  const tours = await getLocalizedTours("en");
  const slugs = [...new Set([...tours.map((tour) => tour.slug), ...getSupplierCards().map((card) => independentSlug(card.id))])];
  return ACTIVE_LOCALES.flatMap((lang) => slugs.map((slug) => ({ lang, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const activeLocale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const offer = getOwnedOffer(slug);
  if (offer) return { title: ownedTitle(offer, activeLocale), alternates: localeAlternates(lang, `/tours/${slug}`), robots: { index: false, follow: false } };
  const tour = await getLocalizedTourBySlug(slug, activeLocale);

  if (!tour) {
    return {
      title:
        tx(activeLocale, "Excursion Not Found", "Nie znaleziono wycieczki"),
      robots: { index: false, follow: false },
    };
  }

  const primaryImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0];
  const localeDef = LOCALE_REGISTRY[activeLocale];

  return {
    title: tour.title,
    description: tour.subtitle || tour.summary,
    alternates: localeAlternates(lang, `/tours/${tour.slug}`),
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
    openGraph: {
      title: `${tour.title} | ${brandConfig.name}`,
      description: tour.subtitle || tour.summary,
      locale: localeDef.ogLocale,
      type: "article",
      images: primaryImage
        ? [
            {
              url: primaryImage.src,
              width: primaryImage.width,
              height: primaryImage.height,
              alt: primaryImage.alt,
            },
          ]
        : undefined,
    },
  };
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }

  const offer = getOwnedOffer(slug);
  if (offer) return <OwnedTourDetail offer={offer} locale={lang} />;

  const [catalog, faqs, mediaMap, mediaManifest, roads, allAttractions] = await Promise.all([
    getLocalizedCatalogService(lang),
    getLocalizedTourFaqs(slug, lang),
    getLocalizedMediaMap(lang),
    getMediaManifest(),
    getRoadRoutes(slug),
    getLocalizedAttractions(lang),
  ]);

  const tour = catalog.getTourBySlug(slug);

  if (!tour) {
    notFound();
  }

  // The best few for every town this excursion leaves from; the page then
  // orders them by the town and date the visitor picks.
  const allTours = catalog.getAllTours();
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
    url: `https://${brandConfig.domain}/${lang}/tours/${tour.slug}`,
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
        faqs={faqs}
        checkpointImagesById={checkpointImagesById}
        roads={roads}
        attractions={attractions}
      />
    </>
  );
}
