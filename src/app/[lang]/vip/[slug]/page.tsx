import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircuitPage } from "@/components/journeys/CircuitPage";
import { TourPage } from "@/components/tour-detail/TourPage";
import { ACTIVE_LOCALES, isActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getVipPath, toVipTours } from "@/lib/inclusions";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";

type Params = Promise<{ lang: string; slug: string }>;

export const dynamicParams = false;

/** Every excursion and circuit with a VIP package has its own VIP page. */
export async function generateStaticParams() {
  const [tours, circuits] = await Promise.all([
    getLocalizedTours("en"),
    getLocalizedCircuits("en"),
  ]);
  const slugs = new Set(toVipTours([...tours, ...circuits]).map(({ slug }) => slug));
  return ACTIVE_LOCALES.flatMap((lang) => [...slugs].map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = isActiveLocale(lang) ? lang : "en";
  const [tours, circuits] = await Promise.all([
    getLocalizedTours(locale),
    getLocalizedCircuits(locale),
  ]);
  const tour = [...tours, ...circuits].find((item) => item.slug === slug);
  if (!tour) return {};
  return {
    title: `${getMessages(locale).terminology.vipExperience}: ${tour.title}`,
    description: tour.subtitle || tour.summary,
    alternates: localeAlternates(lang, getVipPath(slug)),
    robots: { index: false, follow: false },
  };
}

export default async function VipPackagePage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const circuits = await getLocalizedCircuits(lang);
  return circuits.some((circuit) => circuit.slug === slug) ? (
    <CircuitPage lang={lang} slug={slug} vip />
  ) : (
    <TourPage lang={lang} slug={slug} vip />
  );
}
