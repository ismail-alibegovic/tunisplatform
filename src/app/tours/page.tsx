import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ExploreCatalogue } from "@/components/tours/ExploreCatalogue";
import { parseInitialCatalogueFilters } from "@/components/tours/catalogueFilters";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { getServerCatalogService } from "@/lib/services/catalogServer";

export const metadata: Metadata = {
  title: "Explore Tunisia Excursions",
  description: `Browse ${brandConfig.name}'s catalogue of shared and private Tunisia excursions departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [resolvedParams, catalog] = await Promise.all([
    searchParams,
    getServerCatalogService(),
  ]);

  const tours = catalog.getAllTours();
  const cities = catalog.getAllDepartureCities();
  const initialFilters = parseInitialCatalogueFilters(resolvedParams);

  return (
    <div className="bg-ivory">
      {/* Editorial Catalogue Header */}
      <section className="border-b border-sand bg-linen py-7 sm:py-12 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <Badge tone="terracotta">
                {tours.length} Excursions · 6 Departure Cities
              </Badge>
              <h1 className="mt-2.5 sm:mt-3 font-serif text-[clamp(1.75rem,6.5vw,3rem)] font-medium leading-[1.1] text-charcoal text-balance">
                Explore Tunisia Excursions
              </h1>
              <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                Filter by departure city, travel date, season, duration, shared
                or private format, budget, and guide language. All Sahara
                itineraries are 2 days / 1 night or shorter.
              </p>
              <p className="mt-2 text-xs text-slate">
                Illustrative seasonal availability — subject to operator
                confirmation.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/sahara"
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>2-Day Sahara Trips</span>
              </Link>
              <Link
                href="/build-your-trip"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>Build Your Trip</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate sm:px-6 lg:px-8">
            Loading excursion catalogue...
          </div>
        }
      >
        <ExploreCatalogue
          tours={tours}
          cities={cities}
          initialFilters={initialFilters}
        />
      </Suspense>
    </div>
  );
}
