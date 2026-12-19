import { formatOperatingMonths } from "@/components/tour-detail/tourDetailFormat";
import type { ActiveLocale } from "@/config/locales";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import {
  PACKAGES,
  packageCities,
  packageDays,
  packageMonths,
  quotePackage,
  type ExcursionPackage,
  type PackageQuote,
} from "@/lib/packages";
import { getPhotoLookup } from "@/lib/photos";
import type { DepartureHubSlug, Tour } from "@/types/domain";

export interface PackageView {
  pkg: ExcursionPackage;
  quote: PackageQuote;
  quotes: PackageQuote[];
  cities: DepartureHubSlug[];
  days: number;
  /** When it runs, if not all year (e.g. a boat trip in summer only). */
  season: string | null;
  titles: string[];
  tours: Tour[];
  photo: { src: string; alt: string };
}

const seasonOf = (months: number[], locale: ActiveLocale) =>
  months.length === 12 ? null : formatOperatingMonths(months, locale);

/** Every package that can be priced from at least one town, in the reader's language. */
export async function getPackageViews(locale: ActiveLocale): Promise<PackageView[]> {
  const [catalog, photo] = await Promise.all([
    getLocalizedCatalogService(locale),
    getPhotoLookup(locale),
  ]);
  const tours = new Map(catalog.getAllTours().map((tour) => [tour.slug, tour]));
  return PACKAGES.flatMap((pkg) => {
    const cities = packageCities(pkg, tours);
    if (cities.length === 0) return [];
    const quotes = cities.map((city) => quotePackage(pkg, tours, city)!);
    const included = pkg.tours.map((slug) => tours.get(slug)!);
    return [
      {
        pkg,
        quote: quotes[0],
        quotes,
        cities,
        days: packageDays(pkg, tours),
        season: seasonOf(packageMonths(pkg, tours), locale),
        titles: included.map((tour) => tour.title),
        tours: included,
        photo: photo(pkg.image),
      },
    ];
  });
}
