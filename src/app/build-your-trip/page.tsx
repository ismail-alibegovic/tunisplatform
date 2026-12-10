import { Suspense } from "react";
import type { Metadata } from "next";
import { TripBuilderClient } from "@/components/trip-builder/TripBuilderClient";
import { Badge } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";
import {
  getExtendedCollections,
  getServerCatalogService,
  loadCatalogDatasetFromDisk,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Build Your Custom Tunisia Trip & Private Transfer Enquiry",
  description: `Plan multi-day excursions across Tunisia from Monastir, Tunis, Hammamet, Mahdia, Sousse, or Port El Kantaoui with date, season, and weekday schedule checks, or submit a private transfer enquiry on ${brandConfig.name}.`,
  robots: { index: false, follow: false },
};

export default async function BuildYourTripPage() {
  const [dataset, collections, catalog] = await Promise.all([
    loadCatalogDatasetFromDisk(),
    getExtendedCollections(),
    getServerCatalogService(),
  ]);

  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-7 sm:py-12 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="terracotta">Build Your Trip</Badge>
              <Badge tone="mediterranean">
                Schedule check (dates, seasons &amp; weekdays)
              </Badge>
            </div>
            <h1 className="mt-3 sm:mt-4 font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-charcoal">
              Build Your Tunisia Itinerary
            </h1>
            <p className="mt-3 text-base sm:text-lg text-charcoal/80 leading-relaxed">
              Combine day trips, coastal outings, and 2-day Sahara journeys
              around your departure city — or send an optional private airport
              or city-to-city transfer enquiry. Our planner checks illustrative
              seasons, operating weekdays, 2-day overlaps, and departure city
              compatibility before you save a quote request.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8 pb-28 sm:py-12 sm:pb-28 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-[4px] border border-sand bg-linen/60 p-8 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate">
                Loading Trip Builder…
              </div>
            }
          >
            <TripBuilderClient
              tours={catalog.getAllTours()}
              collections={collections}
              departureCities={dataset.departureCities}
              pickupLocations={dataset.pickupLocations}
            />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
