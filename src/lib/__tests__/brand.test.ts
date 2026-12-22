import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brandConfig } from "@/config/brand";
import { DEMO_SEED_BOOKINGS, migrateStoredBookings, resolveBookingReferenceAlias } from "@/lib/storage";

// The brand is discoveryourtrip since December 2026; it was adaymore before.
// Only the browser's storage names keep the old word, so saved plans survive.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const texts = [
  ...readdirSync(join(process.cwd(), "src/lib/i18n")).filter((f) => f.endsWith(".ts") && f !== "catalog.ts").map((f) => `src/lib/i18n/${f}`),
  ...["bs", "de", "fr", "it"].flatMap((l) => [`src/lib/i18n/catalogs/${l}.json`, `data/i18n/${l}/text.${l}.json`]),
  ...readdirSync(join(process.cwd(), "data/i18n/pl")).map((f) => `data/i18n/pl/${f}`),
  "data/destinations.json",
  "src/config/brand.ts",
  "src/lib/planPdf.ts",
];

describe("the discoveryourtrip brand", () => {
  it("is the site's name", () => {
    expect(brandConfig.name).toBe("discoveryourtrip");
  });

  it("leaves no old name or old booking code in any guest text, in six languages", () => {
    for (const file of texts) expect(read(file), file).not.toMatch(/adaymore|\bAD[MQTC]-/i);
  });

  it("still finds a sample booking by its earlier numbers", () => {
    expect(resolveBookingReferenceAlias("adm-2026-mon01")).toBe("DYT-2026-MON01");
    expect(resolveBookingReferenceAlias("TNY-2026-MON01")).toBe("DYT-2026-MON01");
    const saved = { ...DEMO_SEED_BOOKINGS[0], reference: "ADM-2026-MON01" };
    expect(migrateStoredBookings([saved])[0].reference).toBe("DYT-2026-MON01");
  });
});
