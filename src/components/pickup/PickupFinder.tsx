"use client";

import { useState } from "react";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import type { PickupSelection } from "@/lib/djerbaPickup";

/** A stand-alone hotel and pickup-time finder for a product's page. */
export function PickupFinder({ tourSlug }: { tourSlug: string }) {
  const [value, setValue] = useState<PickupSelection>({});
  return (
    <div className="mt-5 max-w-[28rem]" data-testid="pickup-finder">
      <HotelPickupPicker tourSlug={tourSlug} value={value} onChange={setValue} testId="finder" />
    </div>
  );
}
