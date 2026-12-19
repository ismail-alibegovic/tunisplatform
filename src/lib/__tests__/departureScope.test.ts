import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CIRCUIT_STARTS } from "@/lib/circuitFilters";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import {
  CircuitEndpointSchema,
  DEPARTURE_HUB_SLUGS,
  JourneyPointSchema,
  TourSchema,
} from "@/types/domain";

// Adaymore only departs from six mainland towns and three airports. Djerba and
// Zarzis (and places on Djerba) must never come back as a start, stop, pickup,
// airport or source programme. See docs/DJERBA-ZARZIS-REMOVAL.md.
const FORBIDDEN = /djerba|jerba|d[żz]erb|zarzis|houmt|midoun|guellala|ajim\b/i;
const HUBS = ["monastir", "sousse", "port-el-kantaoui", "mahdia", "hammamet", "tunis"];
const AIRPORTS = ["monastir-airport", "enfidha-airport", "tunis-airport"];
const REMOVED = ["five-day-troglodytes-ksour-and-grand-erg"];

const root = process.cwd();
const readJson = (file: string) =>
  JSON.parse(readFileSync(path.join(root, file), "utf8")) as unknown;
const tours = (readJson("data/excursions.json") as unknown[]).map((t) => TourSchema.parse(t));
const plOverlays = readJson("data/i18n/pl/excursions.pl.json") as Record<string, Record<string, unknown>>;
// FAQs may explain that Djerba is outside the area served; everything else is checked.
const withoutFaqs = (record: Record<string, unknown>) => ({ ...record, faqs: undefined });

describe("departure scope: no Djerba or Zarzis", () => {
  it("keeps exactly the six mainland departure towns", () => {
    expect([...DEPARTURE_HUB_SLUGS].sort()).toEqual([...HUBS].sort());
    const destinations = readJson("data/destinations.json") as { slug: string }[];
    expect(destinations.map((d) => d.slug).sort()).toEqual([...HUBS].sort());
  });

  it("offers only Monastir, Enfidha-Hammamet and Tunis-Carthage airports", () => {
    const airports = (list: readonly string[]) => list.filter((p) => p.endsWith("-airport")).sort();
    expect(airports(JourneyPointSchema.options)).toEqual([...AIRPORTS].sort());
    expect(airports(CircuitEndpointSchema.options)).toEqual([...AIRPORTS].sort());
    expect(airports(CIRCUIT_STARTS)).toEqual([...AIRPORTS].sort());
    for (const locale of ["en", "pl"] as const) {
      const copy = JSON.stringify([getJourneysCopy(locale), getCircuitPlanCopy(locale)]);
      expect(copy, locale).not.toMatch(FORBIDDEN);
    }
  });

  it("starts every tour, departure option and pickup in a supported town", () => {
    for (const tour of tours) {
      expect(HUBS, tour.slug).toContain(tour.primaryDepartureCity);
      for (const city of tour.departureCitySlugs) expect(HUBS, tour.slug).toContain(city);
      for (const option of tour.departureOptions) {
        expect(HUBS, tour.slug).toContain(option.citySlug);
        expect(JSON.stringify(option), tour.slug).not.toMatch(FORBIDDEN);
      }
      for (const end of [...(tour.circuit?.arrival ?? []), ...(tour.circuit?.departure ?? [])]) {
        expect(["hotel", ...AIRPORTS], tour.slug).toContain(end);
      }
    }
  });

  it("never names Djerba or Zarzis in a programme's itinerary, text or sources (EN and PL)", () => {
    for (const tour of tours) {
      const record = tour as unknown as Record<string, unknown>;
      expect(JSON.stringify(withoutFaqs(record)), tour.slug).not.toMatch(FORBIDDEN);
      const pl = plOverlays[tour.slug];
      if (pl) expect(JSON.stringify(withoutFaqs(pl)), `${tour.slug} (pl)`).not.toMatch(FORBIDDEN);
    }
    expect(JSON.stringify(readJson("data/routes.json"))).not.toMatch(FORBIDDEN);
  });

  it("keeps removed Djerba-origin programmes out of every data file", () => {
    for (const file of readdirSync(path.join(root, "data"), { recursive: true }) as string[]) {
      const full = path.join(root, "data", file);
      if (!file.endsWith(".json") || !statSync(full).isFile()) continue;
      const text = readFileSync(full, "utf8");
      for (const slug of REMOVED) expect(text, file).not.toContain(slug);
    }
  });

  it("keeps Djerba and Zarzis out of all application code and copy", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === "__tests__" ? [] : walk(full);
        return /\.(ts|tsx|json)$/.test(entry.name) ? [full] : [];
      });
    for (const file of walk(path.join(root, "src"))) {
      expect(readFileSync(file, "utf8"), path.relative(root, file)).not.toMatch(FORBIDDEN);
    }
  });
});
