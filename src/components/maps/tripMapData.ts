import type {
  DepartureCity,
  DepartureHubSlug,
  RoadRoute,
  TourCheckpoint,
  TourDepartureOption,
} from "@/types/domain";

export type MapCity = Pick<DepartureCity, "slug" | "name" | "coordinates">;

export interface MapPlace {
  name: string;
  coordinates: [number, number];
}

/** What /[lang]/map-data returns. */
export interface TripMapData {
  cities: MapCity[];
  pickups: (MapPlace & { city: DepartureHubSlug })[];
  /** Map tiles name places in Arabic, so the main sights carry their own label. */
  sights: (MapPlace & { label?: string })[];
  trips: Record<
    string,
    {
      checkpoints: TourCheckpoint[];
      times: Partial<
        Record<
          DepartureHubSlug,
          Pick<TourDepartureOption, "checkpointTimes" | "checkpointOrder">
        >
      >;
      roads: Partial<Record<DepartureHubSlug, RoadRoute>>;
    }
  >;
}

/** One trip as it runs from the chosen town. */
export interface MapTrip {
  slug: string;
  title: string;
  days: number;
  atSea: boolean;
  stops: TourCheckpoint[];
  road?: RoadRoute;
}
