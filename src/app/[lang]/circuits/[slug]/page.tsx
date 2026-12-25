import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircuitPage } from "@/components/journeys/CircuitPage";
import { ACTIVE_LOCALES, isActiveLocale, localeAlternates } from "@/config/locales";
import { getCircuitCover } from "@/lib/circuitView";
import { getLocalizedCircuits } from "@/lib/localizeData";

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

export default async function Page({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  return <CircuitPage lang={lang} slug={slug} />;
}
