import { parseClock } from "@/lib/dayline";
import { isCircuitDuration } from "@/lib/circuitSeason";
import type {
  DepartureCity,
  RoadRoute,
  Tour,
  TourCheckpoint,
  TourDepartureOption,
} from "@/types/domain";

const toClock = (minutes: number): string => {
  const normalized = ((Math.round(minutes / 5) * 5) % 1440 + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
};

/** Ordered 1-based day indices [1..durationDays] for single-day and multi-day (2–14 day) itineraries. */
export function getItineraryDays(durationDays: number): number[] {
  const safeDays = Math.min(14, Math.max(1, Math.trunc(durationDays || 1)));
  return Array.from({ length: safeDays }, (_, i) => i + 1);
}

/** Trips on the water: no road line exists. Keep in step with scripts/build-routes.mjs. */
const SEA_TRIPS = new Set([
  "kuriat-islands-sea-escape",
  "sahel-pirate-boat-coastal-cruise",
  "mahdia-traditional-fishing-cove-swim",
  "family-pirate-ship-calm-water-snorkeling",
]);

export function isSeaTrip(tour: Pick<Tour, "slug">): boolean {
  return SEA_TRIPS.has(tour.slug);
}

/** One colour per day, used on the timeline and on every route map. */
export const DAY_COLOURS = [
  "#E16B42",
  "#0F7480",
  "#8A5A9E",
  "#5E6D4D",
  "#8A6417",
  "#A8431D",
  "#3D5A9A",
] as const;

export function dayColour(day: number): string {
  return DAY_COLOURS[(day - 1) % DAY_COLOURS.length];
}

/**
 * Cuts a decoded road line at each stop, so a day or a leg can be drawn alone.
 * Each part ends at the line point nearest to the next stop, searching forward
 * only, because routes often return along the road they went out on.
 */
export function splitLineAtStops(
  line: [number, number][],
  stops: [number, number][],
  legKm?: number[],
): [number, number][][] {
  if (stops.length < 2) return [line];
  const dist = (a: [number, number], b: [number, number]) =>
    Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.82);
  const along = [0];
  for (let i = 1; i < line.length; i += 1) {
    along.push(along[i - 1] + dist(line[i - 1], line[i]));
  }
  const totalKm = legKm?.reduce((sum, km) => sum + km, 0) ?? 0;
  const parts: [number, number][][] = [];
  let from = 0;
  let km = 0;
  for (let leg = 0; leg < stops.length - 1; leg += 1) {
    let to = line.length - 1;
    if (leg < stops.length - 2) {
      km += legKm?.[leg] ?? 0;
      const target = totalKm ? (km / totalKm) * along[along.length - 1] : null;
      let best = Infinity;
      for (let i = from; i < line.length; i += 1) {
        const off = target === null ? 0 : Math.abs(along[i] - target) * 0.25;
        const score = dist(line[i], stops[leg + 1]) + off;
        if (score < best) {
          best = score;
          to = i;
        }
      }
    }
    parts.push(line.slice(from, to + 1));
    from = to;
  }
  return parts;
}

/**
 * The same route as it runs from one departure city: that city's stop order,
 * its out and back times, and its pickup point at both ends.
 *
 * Times come from the departure option when it has its own. Otherwise they are
 * fitted between that city's departure and return, keeping the stops in
 * proportion. They are a guide either way, never a promised schedule.
 */
export function getCityItinerary(
  tour: Pick<Tour, "checkpoints" | "durationDays">,
  option: Pick<
    TourDepartureOption,
    "schedule" | "checkpointTimes" | "checkpointOrder"
  >,
  city: Pick<DepartureCity, "name" | "coordinates">,
): TourCheckpoint[] {
  const original = [...tour.checkpoints].sort((a, b) => a.order - b.order);
  const order = option.checkpointOrder;
  const stops = order
    ? order.flatMap((id) => original.filter((cp) => cp.id === id))
    : original;

  const baseStart = parseClock(original[0]?.illustrativeTime ?? "");
  const baseEnd = parseClock(original.at(-1)?.illustrativeTime ?? "");
  const start = parseClock(option.schedule.departureTime);
  const end = parseClock(option.schedule.returnTime);

  // Circuits: pickup and daily timings are coordinated with the guide, so no stop carries a clock time.
  const guideTimed = isCircuitDuration(tour.durationDays);

  const timeFor = (cp: TourCheckpoint): string | undefined => {
    if (guideTimed) return undefined;
    const own = option.checkpointTimes?.[cp.id];
    if (own) return own.replace("~", "");
    if (cp.type === "departure" && start !== null) return toClock(start);
    if (cp.type === "return" && end !== null) return toClock(end);
    const at = parseClock(cp.illustrativeTime);
    if (at === null || baseStart === null || start === null) {
      return cp.illustrativeTime?.replace("~", "");
    }
    if (tour.durationDays > 1) {
      return toClock(cp.day === 1 ? at + (start - baseStart) : at);
    }
    if (baseEnd === null || end === null || baseEnd <= baseStart) {
      return toClock(at);
    }
    const share = (at - baseStart) / (baseEnd - baseStart);
    return toClock(start + share * (end - start));
  };

  return stops.map((cp, index) => {
    const atHotel = cp.type === "departure" || cp.type === "return";
    return {
      ...cp,
      order: index + 1,
      illustrativeTime: timeFor(cp),
      locationName: atHotel ? city.name : cp.locationName,
      coordinates: atHotel ? city.coordinates : cp.coordinates,
    };
  });
}

/** Google/OSRM polyline with precision 5. */
export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  const next = () => {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += next();
    lng += next();
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

/** A stored road line is only used for exactly the stops it was routed for. */
export function getMatchingRoad(
  route: RoadRoute | undefined,
  checkpoints: TourCheckpoint[],
): RoadRoute | undefined {
  const key = checkpoints
    .map(({ coordinates: [lat, lng] }) => `${lng},${lat}`)
    .join(";");
  return route?.key === key ? route : undefined;
}
