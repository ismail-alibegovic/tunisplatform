import type { Metadata } from "next";
import { Compass } from "lucide-react";
import {
  CollectionsIndexClient,
  type CollectionCardEntry,
} from "@/components/collections/CollectionsIndexClient";
import { EditorialReveal } from "@/components/motion";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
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
    <div className="bg-ivory text-ink">
      {/* Deep Petrol Magazine Header */}
      <section className="border-b border-aqua/20 bg-petrol text-ivory surface-paper-grain py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div className="max-w-3xl space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-[2px] border border-aqua/35 bg-petrol-deep px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                  {isPl
                    ? `${collections.length} wyselekcjonowanych kolekcji`
                    : `${collections.length} Curated Collections`}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ivory/70">
                  {isPl
                    ? "Przewodniki tematyczne i pakiety kilkudniowe"
                    : "Editorial Guides & Compatible Packages"}
                </span>
              </div>

              <h1 className="type-display-hero text-ivory">
                {isPl ? (
                  <>
                    Wyselekcjonowane{" "}
                    <em className="italic text-aqua">kolekcje Tunezji</em>
                  </>
                ) : (
                  <>
                    Curated Tunisia{" "}
                    <em className="italic text-aqua">collections</em>
                  </>
                )}
              </h1>

              <p className="text-[15px] sm:text-lg text-ivory/82 leading-[1.68]">
                {isPl ? (
                  <>
                    Zacznij od przewodników sezonowych —{" "}
                    <strong className="font-semibold text-ivory">
                      Lato w Tunezji
                    </strong>{" "}
                    oraz{" "}
                    <strong className="font-semibold text-ivory">
                      Tunezja poza latem
                    </strong>{" "}
                    — albo wybierz{" "}
                    <strong className="font-semibold text-ivory">
                      Kolekcję VIP
                    </strong>
                    , krótkie wypady{" "}
                    <strong className="font-semibold text-ivory">
                      Idealne uzupełnienie wakacji
                    </strong>{" "}
                    i{" "}
                    <strong className="font-semibold text-ivory">
                      Krótkie wycieczki
                    </strong>
                    . Zaznacz wybrane wycieczki, sprawdź zgodność z miastem
                    wyjazdu i prześlij plan jednym kliknięciem do Planera
                    podróży.
                  </>
                ) : (
                  <>
                    Start with our seasonal guides —{" "}
                    <strong className="font-semibold text-ivory">
                      Summer in Tunisia
                    </strong>{" "}
                    and{" "}
                    <strong className="font-semibold text-ivory">
                      Tunisia Beyond Summer
                    </strong>{" "}
                    — or explore{" "}
                    <strong className="font-semibold text-ivory">
                      The VIP Collection
                    </strong>
                    ,{" "}
                    <strong className="font-semibold text-ivory">
                      Perfect for Your Hotel Holiday
                    </strong>
                    , and{" "}
                    <strong className="font-semibold text-ivory">
                      Short Experiences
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
                variant: "primary",
                size: "lg",
                className: "min-h-[44px] w-full sm:w-auto shrink-0",
              })}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>
                {isPl ? "Otwórz planer podróży" : messages.nav.buildTrip}
              </span>
            </LocaleLink>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <CollectionsIndexClient entries={entries} />
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
}
