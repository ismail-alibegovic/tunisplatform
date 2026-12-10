import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

export const metadata: Metadata = {
  title: "Reservation Checkout",
  description:
    "Review your Tunisia excursion selection, enter lead traveller details, and continue to the simulated payment demonstration.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage() {
  const catalog = await getServerCatalogService();
  const tours = catalog.getAllTours();
  const departureCities = catalog.getAllDepartureCities();
  const pickupLocations = DEPARTURE_HUB_SLUGS.flatMap((slug) =>
    catalog.getPickupLocationsForCity(slug),
  );

  return (
    <CheckoutFlow
      tours={tours}
      departureCities={departureCities}
      pickupLocations={pickupLocations}
    />
  );
}
