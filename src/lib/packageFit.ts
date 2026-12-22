import { isDateAvailableForTour, type AvailabilityCheckTour } from "@/lib/availability";
import { packageDays, type ExcursionPackage } from "@/lib/packages";
import { spanOf } from "@/lib/planEdit";
import { daysBetween } from "@/lib/tripPlan";
import type { DepartureHubSlug, Tour } from "@/types/domain";

/** What fitting needs to know about an excursion. */
export type PackageFitTour = AvailabilityCheckTour & Pick<Tour, "slug" | "durationDays">;

export type PackageFit =
  | { ok: true; days: { slug: string; date: string }[] }
  /** short: fewer days than excursion days. season: one does not run then. days: no free combination. */
  | { ok: false; reason: "short" | "season" | "days" };

/**
 * One running day in the stay for every excursion of the package, in the
 * package's order where that works, otherwise in the order that fits.
 */
export function fitPackage(
  pkg: Pick<ExcursionPackage, "tours">,
  tours: ReadonlyMap<string, PackageFitTour>,
  city: DepartureHubSlug,
  from: string,
  to: string,
  now: Date = new Date(),
): PackageFit {
  const length = daysBetween(from, to) + 1;
  if (length < packageDays(pkg, tours)) return { ok: false, reason: "short" };

  const stay = spanOf(from, length);
  const trips = pkg.tours.map((slug) => {
    const tour = tours.get(slug)!;
    const months =
      tour.departureOptions.find((o) => o.citySlug === city)?.availability.operatingMonths ?? tour.operatingMonths;
    return {
      slug,
      length: tour.durationDays,
      inSeason: !months?.length || stay.some((day) => months.includes(Number(day.slice(5, 7)))),
      runs: stay.map((day) => isDateAvailableForTour(tour, day, city, now).available),
    };
  });
  if (trips.some((trip) => !trip.inSeason)) return { ok: false, reason: "season" };

  const deadEnds = new Set<string>();
  const place = (day: number, left: readonly number[]): { slug: string; date: string }[] | null => {
    if (left.length === 0) return [];
    if (day >= length || deadEnds.has(`${day}:${left}`)) return null;
    for (const i of left) {
      const trip = trips[i];
      if (!trip.runs[day] || day + trip.length > length) continue;
      const rest = place(day + trip.length, left.filter((j) => j !== i));
      if (rest) return [{ slug: trip.slug, date: stay[day] }, ...rest];
    }
    const later = place(day + 1, left);
    if (!later) deadEnds.add(`${day}:${left}`);
    return later;
  };
  const days = place(0, trips.map((_, i) => i));
  return days ? { ok: true, days } : { ok: false, reason: "days" };
}
