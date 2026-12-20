import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecentlyViewed } from "@/components/discover/RecentlyViewed";
import { SavedPlansSection } from "@/components/saved/SavedPlansSection";
import { SavedWishlistClient } from "@/components/saved/SavedWishlistClient";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMediaManifest } from "@/lib/data";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";
import {
  getLocalizedCatalogService,
  getLocalizedCircuits,
  getLocalizedCollections,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
import { toCircuitSummary } from "@/lib/circuitView";
import { toTourIndex } from "@/lib/tourIndex";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    alternates: localeAlternates(lang, "/saved"),
    title: messages.saved.title,
    description: messages.saved.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function SavedPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const locale: ActiveLocale = lang;
  const copy = getPageCopy(locale).saved;

  const [catalog, collections, mediaManifest, localizedMedia, circuits] =
    await Promise.all([
      getLocalizedCatalogService(locale),
      getLocalizedCollections(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
      getLocalizedCircuits(locale),
    ]);

  const translatedManifest = mediaManifest.map((asset) => {
    const ov = localizedMedia[asset.id];
    if (!ov) return asset;
    return {
      ...asset,
      alt: ov.alt || asset.alt,
      caption: ov.caption || asset.caption,
    };
  });

  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.45fr_1fr]">
        <h1 className="type-display-page max-w-4xl">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </header>

      <section className="page-shell pb-20 sm:pb-28">
        <SavedWishlistClient
          tours={catalog.getAllTours()}
          collections={collections}
          mediaManifest={translatedManifest}
          circuits={circuits.map(toCircuitSummary)}
        />
      </section>
      <SavedPlansSection />
      <RecentlyViewed
        tours={toTourIndex(catalog.getAllTours())}
        className="page-shell pb-20"
      />
    </>
  );
}
