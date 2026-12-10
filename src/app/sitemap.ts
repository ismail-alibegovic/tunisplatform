import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { getServerCatalogService } from "@/lib/services/catalogServer";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = `https://${brandConfig.domain}`;
  const catalog = await getServerCatalogService();

  const staticPaths = [
    "",
    "/tours",
    "/collections",
    "/destinations",
    "/experiences",
    "/sahara",
    "/build-your-trip",
    "/booking/manage",
    "/saved",
    "/about",
    "/contact",
    "/faq",
    "/terms",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));

  const tourEntries: MetadataRoute.Sitemap = catalog
    .getAllTours()
    .map((tour) => ({
      url: `${baseUrl}/tours/${tour.slug}`,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const diskDestinations = catalog.getAllDepartureCities();
  const destinationSlugs =
    diskDestinations.length > 0
      ? diskDestinations.map((city) => city.slug)
      : DEPARTURE_HUBS.map((hub) => hub.slug);

  const destinationEntries: MetadataRoute.Sitemap = destinationSlugs.map(
    (slug) => ({
      url: `${baseUrl}/destinations/${slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    }),
  );

  const collectionEntries: MetadataRoute.Sitemap = catalog
    .getAllCollections()
    .map((collection) => ({
      url: `${baseUrl}/collections/${collection.slug}`,
      changeFrequency: "monthly",
      priority: 0.75,
    }));

  return [
    ...staticEntries,
    ...destinationEntries,
    ...collectionEntries,
    ...tourEntries,
  ];
}
