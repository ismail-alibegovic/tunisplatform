import { describe, expect, it } from "vitest";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";
import { searchPickupHotels } from "@/lib/hotelPickup";
import {
  TRANSFER_AIRPORTS,
  emptyRoute,
  routeErrors,
  routeText,
  searchTransferHotels,
  townsForAirport,
} from "@/lib/transfers";

describe("VIP transfer", () => {
  it("offers the four airports that serve our towns, and every town has one near it", () => {
    expect(TRANSFER_AIRPORTS.map((a) => a.code)).toEqual(["MIR", "NBE", "TUN", "DJE"]);
    for (const town of DEPARTURE_HUB_SLUGS) {
      expect(TRANSFER_AIRPORTS.some((a) => a.near.includes(town)), town).toBe(true);
    }
  });

  it("lists every town for every airport, the near ones first", () => {
    for (const airport of TRANSFER_AIRPORTS) {
      const towns = townsForAirport(airport.code);
      expect([...towns].sort()).toEqual([...DEPARTURE_HUB_SLUGS].sort());
      expect(towns.slice(0, airport.near.length)).toEqual(airport.near);
    }
  });

  it("suggests hotels in every town before the guest types anything", () => {
    for (const town of DEPARTURE_HUB_SLUGS) {
      expect(searchTransferHotels(town, "").length, town).toBeGreaterThanOrEqual(5);
    }
    expect(searchTransferHotels("hammamet", "")).toHaveLength(
      searchPickupHotels("hammamet", "", 500).length,
    );
  });

  it("finds a hotel from its first letters, only in the chosen town", () => {
    expect(searchTransferHotels("monastir", "hab")).toContain("Habib");
    expect(searchTransferHotels("hammamet", "hab")).not.toContain("Habib");
    expect(searchTransferHotels("tunis", "shera")).toEqual(["Sheraton Tunis Hotel"]);
    expect(searchTransferHotels("monastir", "villa imaginaire")).toEqual([]);
  });

  it("asks for the town, and takes any hotel name the guest types", () => {
    const route = emptyRoute();
    expect(routeErrors(route)).toEqual(["to"]);
    const known = { ...route, to: { town: "tunis" as const, hotel: "Dar Ben-Gacem" } };
    expect(routeErrors(known)).toEqual([]);
    expect(routeText(known, "en")).toEqual({
      airport: "Monastir Habib Bourguiba (MIR)",
      destinationOrHotel: "Dar Ben-Gacem, Tunis",
    });
  });

  it("needs both towns when no airport is involved", () => {
    const route = { ...emptyRoute(), direction: "private-transfer" as const };
    expect(routeErrors(route)).toEqual(["from", "to"]);
    expect(
      routeText(
        { ...route, from: { town: "sousse", hotel: "" }, to: { town: "djerba", hotel: "" } },
        "en",
      ),
    ).toEqual({ airport: "Sousse", destinationOrHotel: "Djerba" });
  });
});
