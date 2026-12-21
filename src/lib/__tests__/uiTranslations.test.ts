import { describe, expect, it } from "vitest";
import source from "../../../i18n/source.ui.json";
import bs from "@/lib/i18n/catalogs/bs.json";
import de from "@/lib/i18n/catalogs/de.json";
import fr from "@/lib/i18n/catalogs/fr.json";
import it_ from "@/lib/i18n/catalogs/it.json";

describe("interface texts", () => {
  it.each(Object.entries({ bs, de, fr, it: it_ }))("are all translated into %s", (_, catalog) => {
    const missing = Object.entries(source).filter(([key]) => !(key in catalog));
    expect(missing.map(([, text]) => text.en)).toEqual([]);
  });
});
