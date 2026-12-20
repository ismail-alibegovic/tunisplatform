"use client";

import { useState } from "react";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import type { PickupSelection } from "@/lib/hotelPickup";

/** Pickup finder for a town page: choose an excursion, then your hotel. */
export function TownPickupFinder({ products, city = "djerba" }: { products: { slug: string; title: string }[]; city?: string }) {
  const { locale } = useLocale();
  const [slug, setSlug] = useState(products[0]?.slug ?? "");
  const [value, setValue] = useState<PickupSelection>({});
  if (products.length === 0) return null;
  return (
    <div className="mt-7 space-y-4 border-t border-ink/15 pt-5" data-testid={`${city}-pickup-finder`}>
      <h3 className="text-lg font-bold">{tx(locale, "Find your pickup time", "Sprawdź godzinę odbioru")}</h3>
      <label className="block text-[15px] text-slate">
        {tx(locale, "Excursion", "Wycieczka")}
        <select
          data-testid={`${city}-finder-tour`}
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value);
            setValue((current) => ({ ...current, session: undefined, time: undefined }));
          }}
          className="field mt-1.5"
        >
          {products.map((product) => (
            <option key={product.slug} value={product.slug}>
              {product.title}
            </option>
          ))}
        </select>
      </label>
      <HotelPickupPicker key={slug} tourSlug={slug} city={city} value={value} onChange={setValue} testId={`${city}-finder`} />
    </div>
  );
}
