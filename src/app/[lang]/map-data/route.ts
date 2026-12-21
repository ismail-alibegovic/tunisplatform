import type { TripMapData } from "@/components/maps/tripMapData";
import {
  ACTIVE_LOCALES,
  isActiveLocale,
  type InlineLocale,
} from "@/config/locales";
import { getAllRoadRoutes, getAttractions } from "@/lib/data";
import { getPhotoLookup } from "@/lib/photos";
import {
  getLocalizedCatalogService,
  getLocalizedDestinations,
} from "@/lib/localizeData";
import { pickLocalized } from "@/lib/i18n/catalog";

/** Short names for a few places that help people find their way on the map. */
const LABELS: Record<string, Record<InlineLocale, string>> = {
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
  const [catalog, roads, attractions, towns, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getAllRoadRoutes(),
    getAttractions(),
    getLocalizedDestinations(lang),
    getPhotoLookup(lang),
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
      id: place.id,
      name: pickLocalized(place, lang).name,
      description: pickLocalized(place, lang).description,
      image: photo(place.coverImageId),
      label: LABELS[place.id] ? pickLocalized(LABELS[place.id], lang) : undefined,
      coordinates: place.coordinates,
    })),
    trips: Object.fromEntries(
      catalog.getAllTours().map((tour) => [
        tour.slug,
        {
          checkpoints: tour.checkpoints.filter((stop) => !stop.locationPending).map((stop) => ({
            id: stop.id,
            order: stop.order,
            day: stop.day,
            type: stop.type,
            title: stop.title,
            locationName: stop.locationName,
            coordinates: stop.coordinates,
            illustrativeTime: stop.illustrativeTime,
            durationMinutes: stop.durationMinutes,
            attractionId: stop.attractionId,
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
