import type { Metadata } from "next";
import Link from "next/link";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import {
  DestinationsOverviewGrid,
  type DestinationHubCardData,
} from "@/components/destinations/DestinationsOverviewGrid";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { getDestinationDossiers, getServerCatalogService } from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Departure Cities & Destinations Across Tunisia",
  description: `Explore all six ${brandConfig.name} departure cities — Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui — with hotel pickup areas, seasonal browsing, and local excursions.`,
  robots: { index: false, follow: false },
};

export default async function DestinationsPage() {
  const [dossiers, catalog] = await Promise.all([
    getDestinationDossiers(),
    getServerCatalogService(),
  ]);

  const allToursCount = catalog.getAllTours().length;

  const hubs: DestinationHubCardData[] = dossiers.map((dossier) => {
    const cityTours = catalog.getToursByDepartureCity(dossier.slug);
    const prices = cityTours
      .map((t) => getStartingPriceForTour(t, dossier.slug))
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
    subtitle: `${d.region} · ${d.pickupZones.length} hotel pickup areas`,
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
              <Badge tone="terracotta">Six Departure Cities</Badge>
              <Badge tone="mediterranean">Sahel &amp; Northern Coast</Badge>
            </div>
            <h1 className="mt-4 font-serif text-[clamp(1.85rem,7vw,3rem)] font-medium leading-[1.12] tracking-tight text-charcoal">
              Where Your Tunisia Journey Begins
            </h1>
            <p className="mt-3.5 text-[15px] sm:text-lg text-charcoal/85 leading-[1.68]">
              {brandConfig.name} organizes excursions from six coastal and
              capital departure cities — anchored by{" "}
              <strong className="font-semibold text-charcoal">Monastir</strong>{" "}
              alongside Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.
              Choose your departure city below to see only tours departing from
              your stay area, along with local hotel pickup areas and seasonal
              availability.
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
                Departure Network
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                Interactive Tunisia Departure Map
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate leading-relaxed">
                Tap any departure city marker to inspect its hotel pickup areas
                and open the city excursion guide.
              </p>
            </div>
            <Link
              href="/tours"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              Browse All {allToursCount} Excursions
            </Link>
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
