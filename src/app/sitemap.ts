import { getVipPath, toVipTours } from "@/lib/inclusions";
import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";
import { ACTIVE_LOCALES } from "@/config/locales";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { getAttractions } from "@/lib/data";
import { getServerCatalogService, loadCircuits } from "@/lib/services/catalogServer";

function buildLocalizedEntries(
  baseUrl: string,
  path: string,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority: number,
): MetadataRoute.Sitemap {
  return ACTIVE_LOCALES.map((lang) => ({
    url: `${baseUrl}/${lang}${path}`,
    changeFrequency,
    priority,
    alternates: {
      languages: Object.fromEntries(
        ACTIVE_LOCALES.map((locale) => [locale, `${baseUrl}/${locale}${path}`]),
      ),
    },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = `https://${brandConfig.domain}`;
  const catalog = await getServerCatalogService();

  const staticPaths = [
    "",
    "/tours",
    "/summer",
    "/collections",
    "/destinations",
    "/experiences",
    "/sahara",
    "/vip",
    "/build-your-trip",
    "/circuits",
    "/tailor-made",
    "/map",
    "/guide",
    "/booking/manage",
    "/saved",
    "/about",
    "/contact",
    "/faq",
    "/terms",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.flatMap((path) =>
    buildLocalizedEntries(
      baseUrl,
      path,
      path === "" ? "weekly" : "monthly",
      path === "" ? 1 : 0.7,
    ),
  );

  const tourEntries: MetadataRoute.Sitemap = catalog
    .getAllTours()
    .flatMap((tour) =>
      buildLocalizedEntries(baseUrl, `/tours/${tour.slug}`, "weekly", 0.85),
    );

  const circuitEntries = (await loadCircuits()).flatMap((tour) =>
    buildLocalizedEntries(baseUrl, `/circuits/${tour.slug}`, "weekly", 0.8),
  );

  const vipEntries = toVipTours([...catalog.getAllTours(), ...(await loadCircuits())]).flatMap(
    ({ slug }) => buildLocalizedEntries(baseUrl, getVipPath(slug), "weekly", 0.8),
  );

  const diskDestinations = catalog.getAllDepartureCities();
  const destinationSlugs =
    diskDestinations.length > 0
      ? diskDestinations.map((city) => city.slug)
      : DEPARTURE_HUBS.map((hub) => hub.slug);

  const destinationEntries: MetadataRoute.Sitemap = destinationSlugs.flatMap(
    (slug) =>
      buildLocalizedEntries(baseUrl, `/destinations/${slug}`, "weekly", 0.8),
  );

  const collectionEntries: MetadataRoute.Sitemap = catalog
    .getAllCollections()
    .flatMap((collection) =>
      buildLocalizedEntries(
        baseUrl,
        `/collections/${collection.slug}`,
        "monthly",
        0.75,
      ),
    );

  const placeEntries = (await getAttractions()).flatMap(({ id }) =>
    buildLocalizedEntries(baseUrl, `/guide/${id}`, "monthly", 0.5),
  );

  return [
    ...staticEntries,
    ...placeEntries,
    ...destinationEntries,
    ...collectionEntries,
    ...tourEntries,
    ...circuitEntries,
    ...vipEntries,
  ];
}
