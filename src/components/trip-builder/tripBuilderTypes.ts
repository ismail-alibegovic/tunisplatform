import { kmBetween } from "@/lib/geo";
import type { Photo } from "@/lib/photos";
import type { Attraction, DepartureHubSlug, Tour, VariantOption } from "@/types/domain";

export interface BuilderAttraction {
  id: string;
  region: string;
  category: Attraction["category"];
  visitMinutes: number;
  accessibility: Attraction["accessibility"];
  requirements: Attraction["requirements"];
  name: string;
  description: string;
  photo: Photo;
  coordinates: [number, number];
  matchingTourSlugs: string[];
}

export interface BuilderLineItem {
  id: string;
  tourSlug: string;
  assignedDate: string;
  departureCitySlug: DepartureHubSlug;
  /** Night or meal chosen where the excursion offers one. */
  option?: VariantOption | null;
}

export interface BuilderAttractionItem {
  id: string;
  attractionId: string;
  assignedDate: string;
}

export interface DayOverloadWarning {
  date: string;
  dayNumber: number;
  plannedHours: number;
  stopCount: number;
  suggestedFreeDate: string | null;
  lastMoveableTarget: { kind: "excursion" | "attraction"; id: string } | null;
}

export function detectDayOverloads(params: {
  sortedDates: string[];
  excursions: BuilderLineItem[];
  attractions: BuilderAttractionItem[];
  tourBySlug: Map<string, Tour>;
  attractionById: Map<string, BuilderAttraction>;
  /** Days the visitor wants to keep free. Never suggested for a move. */
  keepFree?: readonly string[];
}): DayOverloadWarning[] {
  const {
    sortedDates,
    excursions,
    attractions,
    tourBySlug,
    attractionById,
    keepFree = [],
  } = params;

  const dayStats = sortedDates.map((date, idx) => {
    const dayExcursions = excursions.filter((item) => item.assignedDate === date);
    const dayAttractions = attractions.filter(
      (item) => item.assignedDate === date,
    );

    const excursionHours = dayExcursions.reduce((sum, item) => {
      const tour = tourBySlug.get(item.tourSlug);
      if (!tour) return sum;
      // Multi-day tours fill about 10 hours of their first day
      const effectiveHours =
        tour.durationDays >= 2 ? 10 : Math.min(14, tour.durationHours);
      return sum + effectiveHours;
    }, 0);

    const attractionHours = dayAttractions.reduce((sum, item) => {
      const attr = attractionById.get(item.attractionId);
      if (!attr) return sum;
      // Include modest transfer buffer between standalone stops (+25 min)
      return sum + (attr.visitMinutes + 25) / 60;
    }, 0);

    const plannedHours = Math.round((excursionHours + attractionHours) * 10) / 10;
    const stopCount = dayExcursions.length + dayAttractions.length;
    const hasFullDayExcursion = dayExcursions.some((item) => {
      const tour = tourBySlug.get(item.tourSlug);
      return tour ? tour.durationHours >= 6 || tour.durationDays >= 2 : false;
    });

    const isOverloaded =
      // One long trip is simply a long day: there is nothing to move elsewhere.
      (plannedHours > 10.5 && stopCount > 1) ||
      stopCount >= 4 ||
      (hasFullDayExcursion && dayAttractions.length >= 2) ||
      dayExcursions.length >= 2 && plannedHours > 8.5;

    const lastMoveableTarget =
      dayAttractions.length > 0
        ? {
            kind: "attraction" as const,
            id: dayAttractions[dayAttractions.length - 1].id,
          }
        : dayExcursions.length > 0
          ? {
              kind: "excursion" as const,
              id: dayExcursions[dayExcursions.length - 1].id,
            }
          : null;

    return {
      date,
      dayNumber: idx + 1,
      plannedHours,
      stopCount,
      isOverloaded,
      lastMoveableTarget,
    };
  });

  const openDays = dayStats.filter(
    (d) => d.stopCount === 0 && !keepFree.includes(d.date),
  );
  const warnings: DayOverloadWarning[] = [];
  for (const stat of dayStats) {
    if (!stat.isOverloaded) continue;
    const nextFree =
      openDays.find((d) => d.date > stat.date)?.date ??
      openDays.find((d) => d.date !== stat.date)?.date ??
      null;
    warnings.push({
      date: stat.date,
      dayNumber: stat.dayNumber,
      plannedHours: stat.plannedHours,
      stopCount: stat.stopCount,
      suggestedFreeDate: nextFree,
      lastMoveableTarget: stat.lastMoveableTarget,
    });
  }

  return warnings;
}

/** Straight-line distance above which two places do not fit one day. */
const FAR_APART_KM = 150;

/** The two places furthest from each other on a day, when that is too far. */
export function detectFarApart(
  attractions: readonly BuilderAttractionItem[],
  attractionById: ReadonlyMap<string, BuilderAttraction>,
): { date: string; a: string; b: string; km: number }[] {
  const byDate = new Map<string, BuilderAttraction[]>();
  for (const item of attractions) {
    const place = attractionById.get(item.attractionId);
    if (!place) continue;
    byDate.set(item.assignedDate, [
      ...(byDate.get(item.assignedDate) ?? []),
      place,
    ]);
  }
  return [...byDate].flatMap(([date, places]) => {
    const [worst] = places
      .flatMap((a, i) =>
        places.slice(i + 1).map((b) => ({
          date,
          a: a.name,
          b: b.name,
          km: Math.round(kmBetween(a.coordinates, b.coordinates) / 10) * 10,
        })),
      )
      .sort((x, y) => y.km - x.km);
    return worst && worst.km > FAR_APART_KM ? [worst] : [];
  });
}
