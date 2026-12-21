import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircuitDetail } from "@/components/journeys/CircuitDetail";
import { ACTIVE_LOCALES, isActiveLocale, localeAlternates } from "@/config/locales";
import { getCircuitPlan } from "@/lib/circuitPlan";
import { getCircuitCover, toCircuitSummary } from "@/lib/circuitView";
import { isIslandTour } from "@/lib/hubRegion";
import { getRoadRoutes } from "@/lib/data";
import {
  getLocalizedCircuits,
  getLocalizedDestinations,
  getLocalizedTourFaqs,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

type Params = Promise<{ lang: string; slug: string }>;

export const dynamicParams = false;

export async function generateStaticParams() {
  const circuits = await getLocalizedCircuits("en");
  return ACTIVE_LOCALES.flatMap((lang) =>
    circuits.map(({ slug }) => ({ lang, slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const circuits = await getLocalizedCircuits(isActiveLocale(lang) ? lang : "en");
  const tour = circuits.find((circuit) => circuit.slug === slug);
  if (!tour) return {};
  const photo = getCircuitCover(tour);
  return {
    title: tour.title,
    description: tour.subtitle,
    alternates: localeAlternates(lang, `/circuits/${slug}`),
    robots: { index: false, follow: false },
    openGraph: {
      title: tour.title,
      description: tour.subtitle,
      images: [{ url: photo.src, alt: photo.alt }],
    },
  };
}

export default async function CircuitPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const [circuits, roads, cities, faqs, photo] = await Promise.all([
    getLocalizedCircuits(lang),
    getRoadRoutes(slug),
    getLocalizedDestinations(lang),
    getLocalizedTourFaqs(slug, lang),
    getPhotoLookup(lang),
  ]);
  const tour = circuits.find((circuit) => circuit.slug === slug);
  if (!tour) notFound();

  // The two routes closest in length, so the next idea fits the same holiday.
  const others = circuits
    .filter((circuit) => circuit.slug !== slug && isIslandTour(circuit) === isIslandTour(tour))
    .sort(
      (a, b) =>
        Math.abs(a.durationDays - tour.durationDays) -
        Math.abs(b.durationDays - tour.durationDays),
    )
    .slice(0, 2)
    .map(toCircuitSummary);

  const safePhoto = (id: string) => {
    try {
      return photo(id);
    } catch {
      return null;
    }
  };
  const plan = getCircuitPlan(tour, lang, safePhoto);

  return (
    <CircuitDetail
      tour={tour}
      plan={plan}
      roads={roads}
      cities={cities}
      photos={Object.fromEntries(
        tour.checkpoints.flatMap(({ imageId }) =>
          imageId ? [[imageId, photo(imageId)]] : [],
        ),
      )}
      faqs={faqs}
      others={others}
    />
  );
}
