import { z } from "zod";
import type { ActiveLocale } from "@/config/locales";
import {
  getLocalizedDepartureHubs,
  type DepartureHubMeta,
} from "@/config/navigation";
import {
  CountryDefinitionSchema,
  type CountryDefinition,
} from "@/types/domain";
import rawCountries from "../../data/countries.json";
import { pickLocalized } from "@/lib/i18n/catalog";

export const DEFAULT_COUNTRY_SLUG = "tunisia";

export const COUNTRIES: CountryDefinition[] = z
  .array(CountryDefinitionSchema)
  .parse(rawCountries);

export function getAllCountries(): CountryDefinition[] {
  return COUNTRIES;
}

export function getActiveCountries(): CountryDefinition[] {
  return COUNTRIES.filter((country) => country.status === "active");
}

export function getPlannedCountries(): CountryDefinition[] {
  return COUNTRIES.filter((country) => country.status === "planned");
}

export function getCountryBySlug(
  slug: string | undefined | null,
): CountryDefinition | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return COUNTRIES.find((country) => country.slug === normalized);
}

export function getLocalizedCountryCopy(
  country: CountryDefinition,
  locale: ActiveLocale = "en",
): { name: string; tagline: string } {
  return {
    name: pickLocalized({ en: country.name, pl: country.plName }, locale),
    tagline: pickLocalized({ en: country.tagline, pl: country.plTagline }, locale),
  };
}

export function getRegionsForCountry(
  countrySlug: string,
  locale: ActiveLocale = "en",
): DepartureHubMeta[] {
  const country = getCountryBySlug(countrySlug);
  if (!country || country.status !== "active" || country.regionSlugs.length === 0) {
    return [];
  }
  const regionSet = new Set(country.regionSlugs);
  return getLocalizedDepartureHubs(locale).filter((hub) =>
    regionSet.has(hub.slug),
  );
}
