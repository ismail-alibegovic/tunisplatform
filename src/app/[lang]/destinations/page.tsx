import type { Metadata } from "next";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import {
  DestinationsOverviewGrid,
  type DestinationHubCardData,
} from "@/components/destinations/DestinationsOverviewGrid";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { pluralizePl } from "@/lib/i18n/formatting";
import {
  getLocalizedCatalogService,
  getLocalizedDestinations,
} from "@/lib/localizeData";
import { getStartingPriceForTour } from "@/lib/pricing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.destinations.indexTitle,
    description: messages.destinations.indexSubtitle,
    robots: { index: false, follow: false },
  };
}

export default async function DestinationsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";

  const [dossiers, catalog] = await Promise.all([
    getLocalizedDestinations(locale),
    getLocalizedCatalogService(locale),
  ]);

  const allToursCount = catalog.getAllTours().length;

  const hubs: DestinationHubCardData[] = dossiers.map((dossier) => {
    const cityTours = catalog.getToursByDepartureCity(dossier.slug);
    const prices = cityTours
      .map((t) => getStartingPriceForTour(t, dossier.slug, locale))
      .filter((p) => !p.isOnRequest && p.amount !== null)
      .map((p) => p.amount as number);

    return {
      dossier,
      tourCount: cityTours.length,
      lowestStartingPriceEur: prices.length > 0 ? Math.min(...prices) : null,
      saharaCount: cityTours.filter((t) => t.category === "sahara-desert")
        .length,
      coastalCount: cityTours.filter(
        (t) => t.category === "mediterranean-coastal",
      ).length,
    };
  });

  const overviewMarkers: DestinationMapMarker[] = dossiers.map((d) => ({
    id: `hub-${d.slug}`,
    label: d.name,
    subtitle: isPl
      ? `${d.region} · ${d.pickupZones.length} ${pluralizePl(d.pickupZones.length, "strefa odbioru", "strefy odbioru", "stref odbioru")}`
      : `${d.region} · ${d.pickupZones.length} hotel pickup areas`,
    kind: d.isPrimaryHub ? "hub" : "pickup",
    coordinates: d.coordinates,
    href: `/destinations/${d.slug}`,
  }));

  return (
    <div className="bg-ivory">
      {/* Header Band */}
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="terracotta">
                {isPl ? "Sześć miast wyjazdu" : "Six Departure Cities"}
              </Badge>
              <Badge tone="mediterranean">
                {isPl ? "Sahel i północne wybrzeże" : "Sahel & Northern Coast"}
              </Badge>
            </div>
            <h1 className="mt-4 font-serif text-[clamp(1.85rem,7vw,3rem)] font-medium leading-[1.12] tracking-tight text-charcoal">
              {isPl
                ? "Skąd zaczyna się Twoja podróż po Tunezji"
                : "Where Your Tunisia Journey Begins"}
            </h1>
            <p className="mt-3.5 text-[15px] sm:text-lg text-charcoal/85 leading-[1.68]">
              {isPl ? (
                <>
                  {brandConfig.name} organizuje wycieczki z sześciu miast
                  wybrzeża i stolicy — z główną bazą w{" "}
                  <strong className="font-semibold text-charcoal">
                    Monastirze
                  </strong>{" "}
                  oraz wyjazdami z Tunisu, Hammametu, Mahdii, Susy (Sousse) i
                  Port El Kantaoui. Wybierz miasto poniżej, aby zobaczyć wyłącznie
                  trasy startujące z Twojego kurortu, strefy odbioru spod hoteli
                  oraz dostępność sezonową.
                </>
              ) : (
                <>
                  {brandConfig.name} organizes excursions from six coastal and
                  capital departure cities — anchored by{" "}
                  <strong className="font-semibold text-charcoal">
                    Monastir
                  </strong>{" "}
                  alongside Tunis, Hammamet, Mahdia, Sousse, and Port El
                  Kantaoui. Choose your departure city below to see only tours
                  departing from your stay area, along with local hotel pickup
                  areas and seasonal availability.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Flagship + 5 Departure Cities Grid */}
      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <DestinationsOverviewGrid hubs={hubs} />
        </div>
      </section>

      {/* Tunisia 6-City Map */}
      <section className="border-t border-sand bg-linen/50 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                {isPl ? "Sieć wyjazdów" : "Departure Network"}
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                {isPl
                  ? "Interaktywna mapa miast wyjazdu w Tunezji"
                  : "Interactive Tunisia Departure Map"}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate leading-relaxed">
                {isPl
                  ? "Kliknij dowolny znacznik miasta na mapie, aby sprawdzić strefy odbioru spod hoteli i przejść do przewodnika wyjazdowego."
                  : "Tap any departure city marker to inspect its hotel pickup areas and open the city excursion guide."}
              </p>
            </div>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {isPl
                ? `Zobacz wszystkie ${allToursCount} wycieczek`
                : `Browse All ${allToursCount} Excursions`}
            </LocaleLink>
          </div>

          <DestinationMap
            center={[36.05, 10.65]}
            zoom={7}
            markers={overviewMarkers}
            heightClassName="h-[300px] sm:h-[440px]"
          />
        </div>
      </section>
    </div>
  );
}
