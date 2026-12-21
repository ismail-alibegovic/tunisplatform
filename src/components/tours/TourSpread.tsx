"use client";

import { SupplierReferenceCard } from "@/components/tours/SupplierReferenceCard";
import type { SupplierReferenceCardData } from "@/lib/ownedOfferPresentation";
import { TourCard, type TourCardProps } from "@/components/tours/TourCard";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour } from "@/types/domain";

/** Splits a list into rows of two and three, never leaving one card alone. */
export function getRowSizes(count: number): number[] {
  const rows: number[] = [];
  let left = count;
  while (left > 0) {
    const wanted = rows.at(-1) === 2 ? 3 : 2;
    let size = Math.min(left, wanted);
    if (left <= 3) size = left;
    else if (left - size === 1) size = wanted === 3 ? 2 : 3;
    rows.push(size);
    left -= size;
  }
  return rows;
}

const WIDE = "aspect-[4/3] lg:aspect-auto lg:h-[27rem]";

/** Frames for a photo grid whose rhythm always fills the last row. */
export function getSpreadFrames(count: number) {
  let pairs = 0;
  return getRowSizes(count).flatMap((size) => {
    if (size === 3) {
      return Array.from({ length: 3 }, () => ({
        item: "lg:col-span-4",
        photo: "aspect-[4/3]",
        large: false,
      }));
    }
    if (size === 1) {
      return [{ item: "sm:col-span-2 lg:col-span-8", photo: WIDE, large: true }];
    }
    const widths = pairs++ % 2 ? [5, 7] : [7, 5];
    return widths.map((width) => ({
      item: width === 7 ? "lg:col-span-7" : "lg:col-span-5",
      photo: WIDE,
      large: true,
    }));
  });
}

export function TourSpread({
  tours,
  city,
  photos,
  className,
  cardProps,
  supplierReferences = [],
  ...rest
}: {
  tours: Tour[];
  city?: DepartureHubSlug;
  /** Other cover photos by tour slug, so neighbours do not repeat. */
  photos?: Record<string, { src: string; alt: string }>;
  className?: string;
  cardProps?: (tour: Tour, index: number) => Partial<TourCardProps>;
  "data-testid"?: string;
  supplierReferences?: SupplierReferenceCardData[];
}) {
  const frames = getSpreadFrames(tours.length + supplierReferences.length);
  return (
    <div
      {...rest}
      className={cn(
        "grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-12",
        className,
      )}
    >
      {tours.map((tour, i) => (
        <TourCard
          key={tour.id}
          tour={tour}
          size={frames[i].large ? "lg" : "md"}
          className={frames[i].item}
          photoClassName={frames[i].photo}
          preferredCitySlug={city}
          photo={photos?.[tour.slug]}
          {...cardProps?.(tour, i)}
        />
      ))}
      {supplierReferences.map((card, index) => (
        <SupplierReferenceCard key={card.cardId} card={card} className={frames[tours.length + index].item} />
      ))}
    </div>
  );
}
