import { z } from "zod";
import { addDaysToIsoDate, parseIsoDate } from "@/lib/utils";
import {
  DEPARTURE_HUB_SLUGS,
  VariantOptionSchema,
  type DepartureHubSlug,
} from "@/types/domain";

/** The planner covers two weeks at most. */
export const MAX_PLAN_DAYS = 14;
const MAX_ENTRIES = 40;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => parseIsoDate(value) !== null);
const slug = z.string().regex(/^[a-z0-9-]{1,100}$/);

/** Everything needed to open a plan again: kept in the browser or in a link. */
export const TripPlanSchema = z.object({
  start: isoDate,
  end: isoDate,
  city: z.enum(DEPARTURE_HUB_SLUGS),
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(20),
  tier: z.enum(["standard", "vip"]),
  hotel: z.string().max(120).default(""),
  pickupId: z.string().max(80).default(""),
  trips: z
    .array(
      z.object({
        slug,
        date: isoDate,
        city: z.enum(DEPARTURE_HUB_SLUGS),
        /** Night or meal chosen where the excursion offers one. */
        option: VariantOptionSchema.optional(),
      }),
    )
    .max(MAX_ENTRIES),
  places: z.array(z.object({ id: slug, date: isoDate })).max(MAX_ENTRIES),
  freeDates: z.array(isoDate).max(MAX_PLAN_DAYS).default([]),
  /** Older plans could be started from a package; it no longer changes anything. */
  package: slug.optional(),
});
export type TripPlan = z.infer<typeof TripPlanSchema>;

export const SavedPlanSchema = TripPlanSchema.extend({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  savedAt: z.string().min(1),
});
export type SavedPlan = z.infer<typeof SavedPlanSchema>;

export function daysBetween(from: string, to: string): number {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export const isPlanEmpty = (plan: TripPlan) =>
  plan.trips.length === 0 && plan.places.length === 0;

/**
 * A plan as a readable link. Dates are written as day numbers from the start.
 * The hotel is left out on purpose: a shared link should not say where
 * someone is staying.
 */
export function encodePlan(plan: TripPlan): URLSearchParams {
  // Something may sit before the first day after the dates were changed.
  const start = [plan.start, ...plan.trips, ...plan.places]
    .map((entry) => (typeof entry === "string" ? entry : entry.date))
    .sort()[0];
  const day = (date: string) => daysBetween(start, date);
  const params = new URLSearchParams({
    plan: "1",
    start,
    days: String(day(plan.end) + 1),
    city: plan.city,
    adults: String(plan.adults),
    format: plan.tier,
  });
  if (plan.children > 0) params.set("children", String(plan.children));
  if (plan.trips.length > 0) {
    params.set(
      "trips",
      plan.trips
        .map(
          (trip) =>
            `${trip.slug}.${day(trip.date)}${trip.city === plan.city && !trip.option ? "" : `.${trip.city}`}${trip.option ? `.${trip.option}` : ""}`,
        )
        .join("_"),
    );
  }
  if (plan.places.length > 0) {
    params.set(
      "places",
      plan.places.map((place) => `${place.id}.${day(place.date)}`).join("_"),
    );
  }
  if (plan.package) params.set("pkg", plan.package);
  if (plan.freeDates.length > 0) {
    params.set("free", plan.freeDates.filter((date) => date >= start).map(day).join("_"));
  }
  return params;
}

/** Reads a shared link. Anything malformed gives null, never a broken plan. */
export function decodePlan(params: URLSearchParams): TripPlan | null {
  if (params.get("plan") !== "1") return null;
  const start = params.get("start") ?? "";
  if (!isoDate.safeParse(start).success) return null;
  const at = (offset: string | undefined) =>
    offset !== undefined && /^\d{1,3}$/.test(offset)
      ? (addDaysToIsoDate(start, Number(offset)) ?? "")
      : "";
  const list = (key: string) =>
    (params.get(key) ?? "").split("_").filter(Boolean);
  const city = params.get("city") as DepartureHubSlug;
  const days = Number(params.get("days"));
  const parsed = TripPlanSchema.safeParse({
    start,
    end: at(
      String(
        Math.min(MAX_PLAN_DAYS, Math.max(1, Number.isInteger(days) ? days : 1)) -
          1,
      ),
    ),
    city,
    adults: Number(params.get("adults") ?? 2),
    children: Number(params.get("children") ?? 0),
    tier: params.get("format") === "vip" ? "vip" : "standard",
    trips: list("trips").map((entry) => {
      const [tripSlug, offset, tripCity, option] = entry.split(".");
      return {
        slug: tripSlug,
        date: at(offset),
        city: tripCity ?? city,
        ...(option ? { option } : {}),
      };
    }),
    places: list("places").map((entry) => {
      const [id, offset] = entry.split(".");
      return { id, date: at(offset) };
    }),
    freeDates: list("free").map(at),
    ...(params.get("pkg") ? { package: params.get("pkg") } : {}),
  });
  return parsed.success ? parsed.data : null;
}
