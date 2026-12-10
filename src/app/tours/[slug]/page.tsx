import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourDetailClient } from "@/components/tour-detail/TourDetailClient";
import type { CheckpointThumbnail } from "@/components/tour-detail/ItineraryTimeline";
import { brandConfig } from "@/config/brand";
import { getCategoryMeta } from "@/config/navigation";
import { getMediaManifest, getTourFaqs } from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import type { PickupLocation } from "@/types/domain";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const catalog = await getServerCatalogService();
  return catalog.getAllTours().map((tour) => ({
    slug: tour.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getServerCatalogService();
  const tour = catalog.getTourBySlug(slug);

  if (!tour) {
    return {
      title: "Excursion Not Found",
      robots: { index: false, follow: false },
    };
  }

  const primaryImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0];

  return {
    title: tour.title,
    description: tour.subtitle || tour.summary,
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const catalog = await getServerCatalogService();
  const tour = catalog.getTourBySlug(slug);

  if (!tour) {
    notFound();
  }

  const [faqs, mediaManifest] = await Promise.all([
    getTourFaqs(slug),
    getMediaManifest(),
  ]);

  const relatedTours = catalog.getRelatedTours(slug, 3);
  const departureCities = catalog.getAllDepartureCities();

  const pickupLocationsByCity: Record<string, PickupLocation[]> = {};
  for (const option of tour.departureOptions) {
    pickupLocationsByCity[option.citySlug] = catalog.getPickupLocationsForCity(
      option.citySlug,
    );
  }

  // Build thumbnail map covering tour images + media manifest IDs used by checkpoints
  const checkpointImagesById: Record<string, CheckpointThumbnail> = {};
  for (const img of tour.images) {
    checkpointImagesById[img.id] = {
      src: img.src,
      alt: img.alt,
      caption: img.caption,
    };
  }
  for (const asset of mediaManifest) {
    if (!checkpointImagesById[asset.id]) {
      checkpointImagesById[asset.id] = {
        src: asset.path,
        alt: asset.alt,
        caption: asset.caption,
      };
    }
  }

  const startingPrice = getStartingPriceForTour(tour);
  const categoryName = getCategoryMeta(tour.category)?.name ?? tour.category;
  const primaryImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0];

  // Accurate TouristTrip JSON-LD (no fake AggregateRating or fake Review schema)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.title,
    description: tour.editorialDescription || tour.summary,
    touristType: categoryName,
    url: `https://${brandConfig.domain}/tours/${tour.slug}`,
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
        relatedTours={relatedTours}
        departureCities={departureCities}
        pickupLocationsByCity={pickupLocationsByCity}
        faqs={faqs}
        checkpointImagesById={checkpointImagesById}
      />
    </>
  );
}
