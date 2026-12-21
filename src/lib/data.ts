import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  getServerCatalogService,
  loadCatalogDatasetFromDisk,
  loadPublicCatalogDataset,
} from "@/lib/services/catalogServer";
import { getPublicCollections } from "@/lib/publicCatalogue";
import {
  type Attraction,
  AttractionSchema,
  CollectionSchema,
  DepartureCitySchema,
  type DepartureHubSlug,
  type Guide,
  GuideSchema,
  PickupLocationSchema,
  type RoadRoute,
  RoadRouteSchema,
} from "@/types/domain";

export { getServerCatalogService, loadCatalogDatasetFromDisk };

export const FaqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});
export type FaqItem = z.infer<typeof FaqItemSchema>;

export const NearbyAttractionSchema = z.object({
  name: z.string().min(1),
  distanceLabel: z.string().min(1),
  summary: z.string().min(1),
});
export type NearbyAttraction = z.infer<typeof NearbyAttractionSchema>;

export const DestinationDossierSchema = DepartureCitySchema.extend({
  heroImagePath: z.string().min(1).optional(),
  editorialIntro: z.string().min(1),
  galleryImageIds: z.array(z.string().min(1)).default([]),
  pickupZones: z.array(PickupLocationSchema).default([]),
  nearbyAttractions: z.array(NearbyAttractionSchema).default([]),
  faqs: z.array(FaqItemSchema).default([]),
});
export type DestinationDossier = z.infer<typeof DestinationDossierSchema>;

export const MediaAssetSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  category: z.string().min(1),
  subject: z.string().min(1),
  alt: z.string().min(1),
  caption: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sourceUrl: z.string().min(1),
  license: z.string().min(1),
  author: z.string().min(1),
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;

export const CollectionKindSchema = z.enum(["editorial", "package"]);
export type CollectionKind = z.infer<typeof CollectionKindSchema>;

export const ExtendedCollectionSchema = CollectionSchema.extend({
  collectionKind: CollectionKindSchema.default("editorial"),
});
export type ExtendedCollection = z.infer<typeof ExtendedCollectionSchema>;

const TourFaqRecordSchema = z.object({
  slug: z.string().min(1),
  faqs: z.array(FaqItemSchema).default([]),
});

async function readDataFile<T>(
  fileName: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const filePath = path.join(process.cwd(), "data", fileName);
  const raw = await readFile(filePath, "utf8");
  return schema.parse(JSON.parse(raw) as unknown);
}

/**
 * Load all verified local media entries from data/media-manifest.json.
 */
export async function getMediaManifest(): Promise<MediaAsset[]> {
  return readDataFile("media-manifest.json", z.array(MediaAssetSchema));
}

/**
 * Look up a single media asset by manifest ID.
 */
export async function getMediaAssetById(
  id: string,
): Promise<MediaAsset | undefined> {
  const manifest = await getMediaManifest();
  return manifest.find((item) => item.id === id);
}

/**
 * Load rich destination dossiers (editorial copy, pickup zones, attractions, FAQs)
 * from data/destinations.json.
 */
export async function getDestinationDossiers(): Promise<DestinationDossier[]> {
  return readDataFile(
    "destinations.json",
    z.array(DestinationDossierSchema),
  );
}

/**
 * Load a single destination dossier by departure hub slug.
 */
export async function getDestinationDossierBySlug(
  slug: DepartureHubSlug | string,
): Promise<DestinationDossier | undefined> {
  const dossiers = await getDestinationDossiers();
  return dossiers.find((item) => item.slug === slug);
}

/**
 * Load FAQs attached to a specific excursion slug in data/excursions.json.
 */
export async function getTourFaqs(slug: string): Promise<FaqItem[]> {
  const file = /-t\d+$/.test(slug) ? "tours-sans-soucis.json" : "excursions.json";
  const records = await readDataFile(file, z.array(TourFaqRecordSchema));
  return records.find((item) => item.slug === slug)?.faqs ?? [];
}

/**
 * Load all curated collections including editorial vs package classification.
 */
export async function getExtendedCollections(): Promise<ExtendedCollection[]> {
  const [collections, { tours }] = await Promise.all([
    readDataFile("collections.json", z.array(ExtendedCollectionSchema)),
    loadPublicCatalogDataset(),
  ]);
  return getPublicCollections(collections, tours);
}

/** Every attraction record, shared by excursions, maps and the trip builder. */
export async function getAttractions(): Promise<Attraction[]> {
  return readDataFile("attractions.json", z.array(AttractionSchema));
}

/** Guides that may be shown, in display order. */
export async function getGuides(): Promise<Guide[]> {
  const guides = await readDataFile("guides.json", z.array(GuideSchema));
  return guides
    .filter((guide) => guide.available)
    .sort((a, b) => a.order - b.order);
}

export type TourRoadRoutesByCity = Partial<Record<DepartureHubSlug, RoadRoute>>;
export type RoadRouteRecord = Record<string, TourRoadRoutesByCity>;

const RoadRouteRecordSchema: z.ZodType<RoadRouteRecord> = z.record(
  z.string(),
  z.record(z.string(), RoadRouteSchema) as z.ZodType<TourRoadRoutesByCity>,
);

/**
 * Load all precomputed road geometries across every excursion slug and departure city
 * from data/routes.json (used by the Tunisia Master Map and destination route overlays).
 */
export async function getAllRoadRoutes(): Promise<RoadRouteRecord> {
  return readDataFile("routes.json", RoadRouteRecordSchema);
}

/**
 * Road geometry by departure city for one tour. Empty for boat trips and for
 * stops the road router cannot reach; maps then draw a labelled straight line.
 */
export async function getRoadRoutes(
  slug: string,
): Promise<TourRoadRoutesByCity> {
  const routes = await getAllRoadRoutes();
  return routes[slug] ?? {};
}
