import type { Metadata } from "next";
import { SavedWishlistClient } from "@/components/saved/SavedWishlistClient";
import { Badge } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMediaManifest } from "@/lib/data";
import { getMessages } from "@/lib/i18n";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedMediaMap,
} from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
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
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);

  const [catalog, collections, mediaManifest, localizedMedia] =
    await Promise.all([
      getLocalizedCatalogService(locale),
      getLocalizedCollections(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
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
    <div className="bg-ivory">
      <section className="border-b border-petrol-deep bg-petrol text-ivory py-9 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <Badge
            tone="aqua"
            className="bg-petrol-deep/70 text-aqua border-aqua/35"
          >
            {messages.nav.saved}
          </Badge>
          <h1 className="font-display text-2xl sm:text-4xl leading-[1.06] text-ivory">
            {messages.saved.title}
          </h1>
          <p className="max-w-[65ch] text-base sm:text-[17px] text-ivory/80 leading-[1.65]">
            {isPl
              ? `Wycieczki i kolekcje zapisane w serwisie ${brandConfig.name} przechowywane są wyłącznie lokalnie w Twojej przeglądarce. Porównuj trasy, przejdź do rezerwacji pojedynczej wycieczki lub wyślij wybrane pozycje bezpośrednio do Planera podróży.`
              : `Items saved across ${brandConfig.name} are stored locally in your browser. Compare routes, open checkout for any single tour, or send your shortlisted excursions directly into the Custom Trip Builder.`}
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SavedWishlistClient
            tours={catalog.getAllTours()}
            collections={collections}
            mediaManifest={translatedManifest}
          />
        </div>
      </section>
    </div>
  );
}
