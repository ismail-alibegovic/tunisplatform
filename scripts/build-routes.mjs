// Computes road geometry for each excursion and departure city, once, and
// stores it in data/routes.json. Run after changing checkpoints:
//   node scripts/build-routes.mjs
// Uses the public OSRM demo server (OpenStreetMap data), one request a second.
import { readFile, writeFile } from "node:fs/promises";

const OSRM = "https://router.project-osrm.org/route/v1/driving/";
const MAX_SNAP_METRES = 2500;
// These happen on the water, so a road line would be wrong.
const SEA = new Set([
  "kuriat-islands-sea-escape",
  "sahel-pirate-boat-coastal-cruise",
  "mahdia-traditional-fishing-cove-swim",
  "family-pirate-ship-calm-water-snorkeling",
]);

const read = async (f) => JSON.parse(await readFile(`data/${f}`, "utf8"));
const tours = await read("excursions.json");
const cities = Object.fromEntries(
  (await read("destinations.json")).map((d) => [d.slug, d.coordinates]),
);
const previous = await read("routes.json").catch(() => ({}));
const routes = {};
let requests = 0;

for (const tour of tours) {
  if (SEA.has(tour.slug)) continue;
  // Djerba trips are drawn stop to stop: no road line is published for the island programme.
  if (tour.departureCitySlugs.every((city) => city === "djerba")) continue;
  for (const option of tour.departureOptions) {
    const order = option.checkpointOrder ?? tour.checkpoints.map((c) => c.id);
    const points = order.map((id) => {
      const cp = tour.checkpoints.find((c) => c.id === id);
      return cp.type === "departure" || cp.type === "return"
        ? cities[option.citySlug]
        : cp.coordinates;
    });
    const key = points.map(([lat, lng]) => `${lng},${lat}`).join(";");
    const cached = previous[tour.slug]?.[option.citySlug];
    let route = cached?.key === key ? cached : null;
    if (!route) {
      const res = await fetch(
        `${OSRM}${key}?overview=simplified&geometries=polyline`,
        { headers: { "User-Agent": "travel-demo-routing/1.0" } },
      );
      requests += 1;
      await new Promise((r) => setTimeout(r, 1100));
      const body = res.ok ? await res.json() : { code: String(res.status) };
      const offRoad = body.waypoints?.some((w) => w.distance > MAX_SNAP_METRES);
      if (body.code !== "Ok" || offRoad) {
        console.warn(tour.slug, option.citySlug, "schematic:", body.code, body.waypoints?.map((w) => Math.round(w.distance)));
        continue;
      }
      const [best] = body.routes;
      route = {
        key,
        geometry: best.geometry,
        km: Math.round(best.distance / 1000),
        legs: best.legs.map((l) => ({
          km: Math.round(l.distance / 100) / 10,
          minutes: Math.round(l.duration / 60),
        })),
      };
    }
    (routes[tour.slug] ??= {})[option.citySlug] = route;
  }
}

await writeFile("data/routes.json", `${JSON.stringify(routes, null, 1)}\n`);
console.log(Object.keys(routes).length, "tours,", requests, "requests");
