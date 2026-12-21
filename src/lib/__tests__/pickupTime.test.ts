import { describe, expect, it } from "vitest";
import excursions from "../../../data/excursions.json";
import destinations from "../../../data/destinations.json";
import { pickupWindowFor, pickupWindowText } from "../pickupTime";

const MORNING = "06:15 – 09:15 (tour dependent)";

describe("pickup window next to a departure", () => {
  it("keeps a window that fits the departure", () => {
    expect(pickupWindowFor(MORNING, "07:45")).toBe(MORNING);
    expect(pickupWindowFor(MORNING, "10:30")).toBe(MORNING);
    expect(pickupWindowFor(MORNING, "06:00")).toBe(MORNING);
  });

  it("drops a morning window next to an afternoon departure", () => {
    expect(pickupWindowFor(MORNING, "15:30")).toBeNull();
    expect(pickupWindowText(MORNING, "15:30", "en")).toBe(
      "Time confirmed with your booking",
    );
    expect(pickupWindowText(MORNING, "15:30", "pl")).toMatch(/rezerwacji/);
  });

  it("leaves text it cannot read alone", () => {
    expect(pickupWindowFor("On request", "15:30")).toBe("On request");
    expect(pickupWindowFor(undefined, "15:30")).toBeNull();
  });

  it("hides exactly the windows that contradict a departure in the catalogue", () => {
    const zones = new Map(
      destinations.flatMap((town) =>
        town.pickupZones.map((zone) => [zone.id, zone.pickupWindow] as const),
      ),
    );
    const hidden = new Set<string>();
    for (const tour of excursions) {
      for (const option of tour.departureOptions as { pickupLocationIds: string[]; schedule: { departureTime?: string } }[]) {
        for (const id of option.pickupLocationIds) {
          const window = zones.get(id);
          if (window && pickupWindowFor(window, option.schedule.departureTime) === null) {
            hidden.add(tour.slug);
          }
        }
      }
    }
    expect([...hidden]).toEqual(["camel-caravan-sunset-experience"]);
  });
});
