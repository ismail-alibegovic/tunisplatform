import { applySupplierPricing, isExcludedSupplierTour } from "@/lib/supplierPricing";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  getPublicCollections,
  getPublicDuration,
  isCircuit,
} from "@/lib/publicCatalogue";
import { COUNTRIES } from "@/config/countries";
import {
  createCatalogService,
  type CatalogDataset,
  type CatalogService,
} from "@/lib/services/catalogService";
import {
  CollectionSchema,
  CountryDefinitionSchema,
  DepartureCitySchema,
  PickupLocationSchema,
  TourSchema,
} from "@/types/domain";

async function readRawJsonArray(fileName: string): Promise<unknown[] | null> {
  const filePath = path.join(process.cwd(), "data", fileName);
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return null;
    }
    throw error;
  }
}

async function readJsonArray<T>(
  fileName: string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const raw = await readRawJsonArray(fileName);
  if (raw === null) return [];
  return z.array(schema).parse(raw);
}

function extractPickupLocationsFromDestinations(
  rawDestinations: unknown[],
): z.infer<typeof PickupLocationSchema>[] {
  const collected: unknown[] = [];
  for (const entry of rawDestinations) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const zones = Array.isArray(record.pickupZones)
      ? record.pickupZones
      : Array.isArray(record.pickupLocations)
        ? record.pickupLocations
        : [];
    collected.push(...zones);
  }
  return z.array(PickupLocationSchema).parse(collected);
}

export async function loadCatalogDatasetFromDisk(): Promise<CatalogDataset> {
  const [
    rawCountries,
    tours,
    supplierTours,
    collections,
    rawDepartures,
    rawDestinations,
    rawPickups,
  ] = await Promise.all([
    readRawJsonArray("countries.json"),
    readJsonArray("excursions.json", TourSchema),
    readJsonArray("tours-sans-soucis.json", TourSchema),
    readJsonArray("collections.json", CollectionSchema),
    readRawJsonArray("departures.json"),
    readRawJsonArray("destinations.json"),
    readRawJsonArray("pickup-locations.json"),
  ]);

  const countries =
    rawCountries !== null
      ? z.array(CountryDefinitionSchema).parse(rawCountries)
      : COUNTRIES;

  const departureSource = rawDepartures ?? rawDestinations ?? [];
  const departureCities = z.array(DepartureCitySchema).parse(departureSource);

  const pickupLocations =
    rawPickups !== null
      ? z.array(PickupLocationSchema).parse(rawPickups)
      : extractPickupLocationsFromDestinations(rawDestinations ?? []);

  return {
    countries,
    tours: [...tours, ...supplierTours.filter((tour) => !isExcludedSupplierTour(tour))].map(applySupplierPricing),
    collections,
    departureCities,
    pickupLocations,
  };
}

export async function loadPublicCatalogDataset(): Promise<CatalogDataset> {
  const dataset = await loadCatalogDatasetFromDisk();
  const tours = dataset.tours.filter((tour) => getPublicDuration(tour) !== null);
  return {
    ...dataset,
    tours,
    collections: getPublicCollections(dataset.collections, tours),
  };
}

/** The longer routes, from the same records as every other trip. */
export async function loadCircuits(): Promise<CatalogDataset["tours"]> {
  const { tours } = await loadCatalogDatasetFromDisk();
  return tours
    .filter(isCircuit)
    .sort((a, b) => a.durationDays - b.durationDays);
}

export async function getServerCatalogService(): Promise<CatalogService> {
  return createCatalogService(await loadPublicCatalogDataset());
}
