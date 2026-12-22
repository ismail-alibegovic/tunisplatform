import { describe, expect, it } from "vitest";
import { homePackageOrder, PACKAGES } from "@/lib/packages";

const slugs = PACKAGES.map((pkg) => pkg.slug);

describe("the packages on the homepage", () => {
  it("opens with the essentials, the Roman sites and the package for the season", () => {
    for (const month of [4, 7, 10]) {
      expect(homePackageOrder(slugs, month).slice(0, 3)).toEqual(["essential-tunisia", "roman-tunisia", "short-escapes"]);
    }
    for (const month of [11, 12, 1, 3]) {
      expect(homePackageOrder(slugs, month).slice(0, 3)).toEqual(["essential-tunisia", "roman-tunisia", "sahara-and-beyond"]);
    }
  });
  it("keeps every package once, and never adds one that is not on offer", () => {
    expect([...homePackageOrder(slugs, 7)].sort()).toEqual([...slugs].sort());
    expect(homePackageOrder(["djerba-grand-discovery", "roman-tunisia"], 7)).toEqual(["roman-tunisia", "djerba-grand-discovery"]);
  });
});
