import type { Metadata } from "next";
import { ManageBookingClient } from "@/components/booking/ManageBookingClient";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

export const metadata: Metadata = {
  title: "Manage & Lookup Booking",
  description:
    "Look up your demonstration reservation reference, inspect vouchers, reschedule dates, or simulate cancellation.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ManageBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const catalog = await getServerCatalogService();
  const tours = catalog.getAllTours();
  const pickupLocations = DEPARTURE_HUB_SLUGS.flatMap((slug) =>
    catalog.getPickupLocationsForCity(slug),
  );

  return (
    <ManageBookingClient
      initialReference={ref}
      tours={tours}
      pickupLocations={pickupLocations}
    />
  );
}
