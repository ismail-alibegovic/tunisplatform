import type { Metadata } from "next";
import { BookingVoucher } from "@/components/booking/BookingVoucher";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ reference: string }>;
}): Promise<Metadata> {
  const { reference } = await params;
  return {
    title: `Booking Voucher ${reference.toUpperCase()}`,
    description:
      "Printable and downloadable demonstration excursion voucher.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const catalog = await getServerCatalogService();
  const tours = catalog.getAllTours();
  const pickupLocations = DEPARTURE_HUB_SLUGS.flatMap((slug) =>
    catalog.getPickupLocationsForCity(slug),
  );

  return (
    <BookingVoucher
      reference={decodeURIComponent(reference)}
      tours={tours}
      pickupLocations={pickupLocations}
    />
  );
}
