"use client";

import { useState } from "react";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import type { PickupSelection } from "@/lib/hotelPickup";

/** A stand-alone hotel and pickup-time finder for a product's page, for one departure town. Render it with key={city} so a new town starts empty. */
export function PickupFinder({ tourSlug, city }: { tourSlug: string; city: string }) {
  const [value, setValue] = useState<PickupSelection>({});
  return (
    <div className="mt-5 max-w-[28rem]" data-testid="pickup-finder">
      <HotelPickupPicker tourSlug={tourSlug} city={city} value={value} onChange={setValue} testId="finder" />
    </div>
  );
}
