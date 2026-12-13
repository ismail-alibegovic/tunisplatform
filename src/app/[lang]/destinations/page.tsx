import type { Metadata } from "next";
import { ArrowRight, Globe2 } from "lucide-react";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import {
  DestinationsOverviewGrid,
  type DestinationHubCardData,
} from "@/components/destinations/DestinationsOverviewGrid";
import { EditorialReveal } from "@/components/motion";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import {
  getCountryBySlug,
  getLocalizedCountryCopy,
  getPlannedCountries,
} from "@/config/countries";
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
  const messages = getMessages(locale);

  const [dossiers, catalog] = await Promise.all([
    getLocalizedDestinations(locale),
    getLocalizedCatalogService(locale),
  ]);

  const activeCountry = getCountryBySlug("tunisia");
  const countryCopy = activeCountry
    ? getLocalizedCountryCopy(activeCountry, locale)
    : { name: messages.country.tunisia, tagline: "" };
  const plannedCountries = getPlannedCountries();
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
    <div className="bg-ivory text-ink">
      {/* Deep Petrol Country & Regions Header */}
      <section className="border-b border-aqua/20 bg-petrol text-ivory surface-paper-grain py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-aqua/35 bg-petrol-deep px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                  <Globe2 className="h-3 w-3" strokeWidth={1.75} />
                  {messages.country.label}: {countryCopy.name} ·{" "}
                  {messages.country.activeBadge}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ivory/70">
                  {isPl ? "6 miast wyjazdu" : "6 Departure Regions"}
                </span>
              </div>

              <h1 className="type-display-hero text-ivory">
                {isPl ? (
                  <>
                    Skąd zaczyna się Twoja{" "}
                    <em className="italic text-aqua">podróż po Tunezji</em>
                  </>
                ) : (
                  <>
                    Where your Tunisia journey{" "}
                    <em className="italic text-aqua">begins</em>
                  </>
                )}
              </h1>

              <p className="max-w-3xl text-[15px] sm:text-lg text-ivory/82 leading-[1.68]">
                {isPl ? (
                  <>
                    {brandConfig.name} organizuje wycieczki z sześciu miast
                    wybrzeża i stolicy — z główną bazą w{" "}
                    <strong className="font-semibold text-ivory">
                      Monastirze
                    </strong>{" "}
                    oraz wyjazdami z Tunisu, Hammametu, Mahdii, Susy (Sousse) i
                    Port El Kantaoui. Wybierz miasto poniżej, aby zobaczyć
                    wyłącznie trasy startujące z Twojego kurortu, strefy odbioru
                    spod hoteli oraz dostępność sezonową.
                  </>
                ) : (
                  <>
                    {brandConfig.name} organizes excursions from six coastal and
                    capital departure cities — anchored by{" "}
                    <strong className="font-semibold text-ivory">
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

            <div className="lg:col-span-4 border-t border-aqua/20 pt-5 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                {messages.country.comingSoon}
              </p>
              <p className="text-xs text-ivory/70 leading-relaxed">
                {plannedCountries
                  .map((c) => getLocalizedCountryCopy(c, locale).name)
                  .join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Flagship + 5 Departure Cities Grid */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <DestinationsOverviewGrid hubs={hubs} />
          </EditorialReveal>
        </div>
      </section>

      {/* Tunisia 6-City Interactive Map */}
      <section className="border-t border-sand bg-linen/50 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {isPl ? "Sieć wyjazdów" : "Departure Network"}
              </p>
              <h2 className="mt-1.5 type-display-section text-ink">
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
              <span>
                {isPl
                  ? `Zobacz wszystkie ${allToursCount} wycieczek`
                  : `Browse All ${allToursCount} Excursions`}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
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
