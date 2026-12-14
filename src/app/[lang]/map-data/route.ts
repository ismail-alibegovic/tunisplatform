import type { TripMapData } from "@/components/maps/tripMapData";
import {
  ACTIVE_LOCALES,
  isActiveLocale,
  type ActiveLocale,
} from "@/config/locales";
import { getAllRoadRoutes, getAttractions } from "@/lib/data";
import {
  getLocalizedCatalogService,
  getLocalizedDestinations,
} from "@/lib/localizeData";

/** Short names for a few places that help people find their way on the map. */
const LABELS: Record<string, Record<ActiveLocale, string>> = {
  "kairouan-great-mosque": { en: "Kairouan", pl: "Kairuan" },
  "el-jem-amphitheatre": { en: "El Jem", pl: "El Dżem" },
  dougga: { en: "Dougga", pl: "Dugga" },
  tabarka: { en: "Tabarka", pl: "Tabarka" },
  tozeur: { en: "Tozeur", pl: "Tozeur" },
  douz: { en: "Douz", pl: "Douz" },
  chenini: { en: "Chenini", pl: "Chenini" },
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ACTIVE_LOCALES.map((lang) => ({ lang }));
}

/** Stops, roads and sights for the map of every trip, fetched when it is in view. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) return new Response(null, { status: 404 });
  const [catalog, roads, attractions, towns] = await Promise.all([
    getLocalizedCatalogService(lang),
    getAllRoadRoutes(),
    getAttractions(),
    getLocalizedDestinations(lang),
  ]);
  const data: TripMapData = {
    cities: catalog
      .getAllDepartureCities()
      .map(({ slug, name, coordinates }) => ({ slug, name, coordinates })),
    pickups: towns.flatMap((town) =>
      town.pickupZones.flatMap(({ name, coordinates }) =>
        coordinates ? [{ city: town.slug, name, coordinates }] : [],
      ),
    ),
    sights: attractions.map((place) => ({
      name: place[lang].name,
      label: LABELS[place.id]?.[lang],
      coordinates: place.coordinates,
    })),
    trips: Object.fromEntries(
      catalog.getAllTours().map((tour) => [
        tour.slug,
        {
          checkpoints: tour.checkpoints.map((stop) => ({
            id: stop.id,
            order: stop.order,
            day: stop.day,
            type: stop.type,
            title: stop.title,
            locationName: stop.locationName,
            coordinates: stop.coordinates,
            illustrativeTime: stop.illustrativeTime,
            durationMinutes: stop.durationMinutes,
            summary: "",
          })),
          times: Object.fromEntries(
            tour.departureOptions.map((option) => [
              option.citySlug,
              {
                checkpointTimes: option.checkpointTimes,
                checkpointOrder: option.checkpointOrder,
              },
            ]),
          ),
          roads: roads[tour.slug] ?? {},
        },
      ]),
    ),
  };
  return Response.json(data);
}
