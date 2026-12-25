import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourPage } from "@/components/tour-detail/TourPage";
import { brandConfig } from "@/config/brand";
import { ACTIVE_LOCALES, isActiveLocale, LOCALE_REGISTRY, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedTourBySlug, getLocalizedTours } from "@/lib/localizeData";
import { tx } from "@/lib/i18n/catalog";

export const dynamicParams = false;

export async function generateStaticParams(): Promise<
  { lang: ActiveLocale; slug: string }[]
> {
  const tours = await getLocalizedTours("en");
  return ACTIVE_LOCALES.flatMap((lang) =>
    tours.map((tour) => ({
      lang,
      slug: tour.slug,
    })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const activeLocale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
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
  return <TourPage lang={lang} slug={slug} />;
}
