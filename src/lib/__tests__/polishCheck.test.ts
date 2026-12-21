import { describe, expect, it } from "vitest";
import { comparePolishJson, isPolishPath, placeholders, tags } from "../../../scripts/i18n/polish-rules.mjs";

describe("Polish-only translation check", () => {
  it("allows only the Polish translation files", () => {
    expect(isPolishPath("data/i18n/pl/excursions.pl.json")).toBe(true);
    expect(isPolishPath("src/lib/i18n/catalogs/pl.json")).toBe(true);
    expect(isPolishPath("data/i18n/pl/packages.pl.json")).toBe(true);
    expect(isPolishPath("data/packages.json")).toBe(false);
    expect(isPolishPath("i18n/pl-suggestions.md")).toBe(true);
    for (const file of [
      "data/excursions.json",
      "data/i18n/fr/text.fr.json",
      "src/lib/i18n/catalogs/fr.json",
      "src/lib/i18n/messages.pl.ts",
      ".github/workflows/polish-translation.yml",
      "scripts/i18n/polish-rules.mjs",
      "data/i18n/pl/../excursions.json",
    ]) {
      expect(isPolishPath(file), file).toBe(false);
    }
  });

  it("accepts a reworded text", () => {
    const base = { tour: { title: "Wycieczka do El Jem", summary: "Od {0} osób", id: "x" } };
    const head = { tour: { title: "Wyprawa do El Jem", summary: "Już od {0} osób", id: "x" } };
    expect(comparePolishJson(base, head)).toEqual([]);
  });

  it("refuses new or removed keys, locked fields, and changed numbers", () => {
    const base = { a: { title: "Tytuł", slug: "el-jem", order: 1 } };
    expect(comparePolishJson(base, { a: { title: "Tytuł", slug: "el-jem", order: 1, extra: "x" } })).toHaveLength(1);
    expect(comparePolishJson(base, { a: { title: "Tytuł", order: 1 } })).toHaveLength(1);
    expect(comparePolishJson(base, { a: { title: "Tytuł", slug: "inny", order: 1 } })).toHaveLength(1);
    expect(comparePolishJson(base, { a: { title: "Tytuł", slug: "el-jem", order: 2 } })).toHaveLength(1);
    expect(comparePolishJson({ list: ["a", "b"] }, { list: ["a"] })).toHaveLength(1);
  });

  it("refuses lost placeholders, plural arguments, tags and links, empty or executable text", () => {
    expect(placeholders("{count, plural, one {# osoba} other {# osób}} z {city}")).toEqual(["city", "count"]);
    expect(tags("<b>Uwaga</b>")).toEqual(["/b", "b"]);
    const check = (a: string, b: string) => comparePolishJson({ t: a }, { t: b });
    expect(check("Od {0} osób", "Od osób")).toHaveLength(1);
    expect(check("{n, plural, one {# dzień} other {# dni}}", "{x, plural, one {# dzień} other {# dni}}")).toHaveLength(1);
    expect(check("<b>Uwaga</b>", "Uwaga")).toHaveLength(1);
    expect(check("Zobacz https://example.com/a", "Zobacz https://evil.example/a")).toHaveLength(1);
    expect(check("Tekst", "  ")).toHaveLength(1);
    expect(check("Cena €48, odbiór 07:10", "Cena €38, odbiór 07:10")).toHaveLength(1);
    expect(check("Cena €48, odbiór 07:10", "Tylko €48, odbiór o 07:10")).toEqual([]);
    expect(check("Tekst", "Tekst <script>alert(1)</script>").length).toBeGreaterThan(0);
    expect(check("Tekst", 'Tekst <img src=x onerror=alert(1)>').length).toBeGreaterThan(0);
  });

  it("accepts every Polish file compared with itself", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const files = readdirSync("data/i18n/pl").map((f) => `data/i18n/pl/${f}`).concat("src/lib/i18n/catalogs/pl.json");
    for (const file of files) {
      const json = JSON.parse(readFileSync(file, "utf8"));
      expect(comparePolishJson(json, structuredClone(json), file), file).toEqual([]);
    }
  });
});
