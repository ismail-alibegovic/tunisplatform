import { parseClock } from "@/lib/dayline";
import type {
  DepartureCity,
  RoadRoute,
  Tour,
  TourCheckpoint,
  TourDepartureOption,
} from "@/types/domain";

const toClock = (minutes: number): string => {
  const rounded = Math.round(minutes / 5) * 5;
  return `${String(Math.floor(rounded / 60)).padStart(2, "0")}:${String(rounded % 60).padStart(2, "0")}`;
};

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

  const timeFor = (cp: TourCheckpoint): string => {
    const own = option.checkpointTimes?.[cp.id];
    if (own) return own.replace("~", "");
    if (cp.type === "departure" && start !== null) return toClock(start);
    if (cp.type === "return" && end !== null) return toClock(end);
    const at = parseClock(cp.illustrativeTime);
    if (at === null || baseStart === null || start === null) {
      return cp.illustrativeTime.replace("~", "");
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
