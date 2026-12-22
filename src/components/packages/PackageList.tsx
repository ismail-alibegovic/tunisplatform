"use client";

import { useState } from "react";
import { PackageCard, type PackageCardProps } from "@/components/packages/PackageCard";
import { PackageTowns } from "@/components/packages/PackageTowns";
import { useLocale } from "@/context/LocaleContext";
import type { PackageQuote } from "@/lib/packages";
import { DEPARTURE_HUB_SLUGS, type DepartureHubSlug } from "@/types/domain";

/** Every package, or only those that leave from one town, at that town's price. */
export function PackageList({
  packages,
}: {
  packages: (Omit<PackageCardProps, "locale" | "quote" | "from"> & { quotes: PackageQuote[] })[];
}) {
  const { locale } = useLocale();
  const [town, setTown] = useState<DepartureHubSlug | null>(null);
  return (
    <>
      <PackageTowns towns={[null, ...DEPARTURE_HUB_SLUGS]} value={town} onChange={setTown} />
      <ul data-testid="packages-list" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packages.flatMap(({ quotes, ...item }) => {
          const quote = town ? quotes.find(({ city }) => city === town) : quotes[0];
          return quote ? (
            <li key={item.pkg.slug} className="flex min-w-0">
              <PackageCard {...item} compact quote={quote} from={town ?? undefined} locale={locale} />
            </li>
          ) : [];
        })}
      </ul>
    </>
  );
}
