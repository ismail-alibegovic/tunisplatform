import type { Metadata } from "next";
import { Compass } from "lucide-react";
import {
  CollectionsIndexClient,
  type CollectionCardEntry,
} from "@/components/collections/CollectionsIndexClient";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
import { getMediaManifest } from "@/lib/data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.collections.indexTitle,
    description: messages.collections.indexSubtitle,
    robots: { index: false, follow: false },
  };
}

export default async function CollectionsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);

  const [collections, catalog, mediaManifest, localizedMedia] =
    await Promise.all([
      getLocalizedCollections(locale),
      getLocalizedCatalogService(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
    ]);

  const entries: CollectionCardEntry[] = collections.map((collection) => {
    const heroAsset = mediaManifest.find(
      (m) => m.id === collection.heroImageId,
    );
    const mediaOverlay = localizedMedia[collection.heroImageId];
    const tourTitles = collection.items
      .map((item) => catalog.getTourBySlug(item.tourSlug)?.title)
      .filter((title): title is string => Boolean(title));

    return {
      collection,
      heroImageSrc: heroAsset?.path ?? null,
      heroImageAlt: mediaOverlay?.alt || heroAsset?.alt || collection.title,
      tourTitles,
    };
  });

  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">
                  {isPl
                    ? `${collections.length} wyselekcjonowanych kolekcji`
                    : `${collections.length} Curated Collections`}
                </Badge>
                <Badge tone="mediterranean">
                  {isPl
                    ? "Przewodniki sezonowe, pakiety i VIP"
                    : "Seasonal, Hotel & VIP Formats"}
                </Badge>
              </div>
              <h1 className="mt-4 font-serif text-[clamp(1.85rem,7vw,3rem)] font-medium leading-[1.12] tracking-tight text-charcoal">
                {messages.collections.indexTitle}
              </h1>
              <p className="mt-3.5 text-[15px] sm:text-lg text-charcoal/85 leading-[1.68]">
                {isPl ? (
                  <>
                    Zacznij od przewodników sezonowych —{" "}
                    <strong className="font-semibold text-charcoal">
                      Lato w Tunezji
                    </strong>{" "}
                    oraz{" "}
                    <strong className="font-semibold text-charcoal">
                      Tunezja poza latem
                    </strong>{" "}
                    — albo wybierz{" "}
                    <strong className="font-semibold text-charcoal">
                      Kolekcję VIP
                    </strong>{" "}
                    i krótkie wypady{" "}
                    <strong className="font-semibold text-charcoal">
                      Idealne uzupełnienie wakacji
                    </strong>
                    . Zaznacz wybrane wycieczki, sprawdź zgodność z miastem
                    wyjazdu i prześlij plan jednym kliknięciem do planera
                    podróży.
                  </>
                ) : (
                  <>
                    Start with our seasonal guides —{" "}
                    <strong className="font-semibold text-charcoal">
                      Summer in Tunisia
                    </strong>{" "}
                    and{" "}
                    <strong className="font-semibold text-charcoal">
                      Tunisia Beyond Summer
                    </strong>{" "}
                    — or explore{" "}
                    <strong className="font-semibold text-charcoal">
                      The VIP Collection
                    </strong>{" "}
                    and{" "}
                    <strong className="font-semibold text-charcoal">
                      Perfect for Your Hotel Holiday
                    </strong>
                    . Pick any combination of excursions inside a collection to
                    check departure city compatibility and send them straight to
                    Build Your Trip.
                  </>
                )}
              </p>
            </div>

            <LocaleLink
              href="/build-your-trip"
              className={buttonVariants({
                variant: "mediterranean",
                size: "lg",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>
                {isPl ? "Otwórz planer podróży" : "Open Trip Builder"}
              </span>
            </LocaleLink>
          </div>
        </div>
      </section>

      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CollectionsIndexClient entries={entries} />
        </div>
      </section>
    </div>
  );
}
