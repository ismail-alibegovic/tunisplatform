import type { Metadata } from "next";
import { SimulatedPayment } from "@/components/checkout/SimulatedPayment";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

export const metadata: Metadata = {
  title: "Simulated Payment",
  description:
    "Demonstration payment simulation step — no real card credentials are collected and no real charges are processed.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SimulatedPaymentPage() {
  const catalog = await getServerCatalogService();
  const tours = catalog.getAllTours();
  const departureCities = catalog.getAllDepartureCities();
  const pickupLocations = DEPARTURE_HUB_SLUGS.flatMap((slug) =>
    catalog.getPickupLocationsForCity(slug),
  );

  return (
    <SimulatedPayment
      tours={tours}
      departureCities={departureCities}
      pickupLocations={pickupLocations}
    />
  );
}
