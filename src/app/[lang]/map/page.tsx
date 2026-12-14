import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TunisiaMasterMap } from "@/components/maps/TunisiaMasterMap";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { toTourIndex } from "@/lib/tourIndex";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const copy = getDiscoverCopy(locale).mapPage;
  return {
    title: copy.metaTitle,
    description: copy.metaBody,
    alternates: {
      canonical: `/${locale}/map`,
      languages: { en: "/en/map", pl: "/pl/map", "x-default": "/en/map" },
    },
  };
}

/** The map on its own page. `?trip=` and `?place=` open it on one of them. */
export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isActiveLocale(lang)) notFound();
  const catalog = await getLocalizedCatalogService(lang);
  const one = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : null;

  return (
    <div className="pb-10 pt-2 sm:pt-4">
      <TunisiaMasterMap
        tours={toTourIndex(catalog.getAllTours())}
        page={{ trip: one("trip"), place: one("place") }}
      />
    </div>
  );
}
