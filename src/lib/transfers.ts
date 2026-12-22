import { getDepartureHubMeta } from "@/config/navigation";
import type { ActiveLocale } from "@/config/locales";
import { searchPickupHotels } from "@/lib/hotelPickup";
import { tx } from "@/lib/i18n/catalog";
import {
  DEPARTURE_HUB_SLUGS,
  type DepartureHubSlug,
  type TransferDirection,
} from "@/types/domain";

export type TransferAirportCode = "MIR" | "NBE" | "TUN" | "DJE";

/** The airports that serve the towns we work in, with the towns each is used for. */
export const TRANSFER_AIRPORTS: readonly {
  code: TransferAirportCode;
  near: DepartureHubSlug[];
}[] = [
  { code: "MIR", near: ["monastir", "sousse", "port-el-kantaoui", "mahdia"] },
  { code: "NBE", near: ["hammamet", "sousse", "port-el-kantaoui"] },
  { code: "TUN", near: ["tunis", "hammamet"] },
  { code: "DJE", near: ["djerba"] },
];

export function airportName(code: TransferAirportCode, locale: ActiveLocale): string {
  switch (code) {
    case "MIR":
      return tx(locale, "Monastir Habib Bourguiba (MIR)", "Lotnisko Monastir Habib Bourguiba (MIR)");
    case "NBE":
      return tx(locale, "Enfidha-Hammamet (NBE)", "Lotnisko Enfidha-Hammamet (NBE)");
    case "TUN":
      return tx(locale, "Tunis-Carthage (TUN)", "Lotnisko Tunis-Kartagina (TUN)");
    case "DJE":
      return tx(locale, "Djerba (DJE)", "Lotnisko Dżerba (DJE)");
  }
}

/** Every town we serve, those by this airport first. */
export function townsForAirport(code: TransferAirportCode): DepartureHubSlug[] {
  const near = TRANSFER_AIRPORTS.find((airport) => airport.code === code)!.near;
  return [...near, ...DEPARTURE_HUB_SLUGS.filter((town) => !near.includes(town))];
}

/** The hotels of a town, all of them until the guest starts typing. */
export function searchTransferHotels(town: DepartureHubSlug, query: string): string[] {
  return searchPickupHotels(town, query, 500).map(({ hotel }) => hotel.display);
}

export interface TransferStop {
  town: DepartureHubSlug | "";
  hotel: string;
}

export interface TransferRoute {
  direction: TransferDirection;
  airport: TransferAirportCode;
  /** The first town of a transfer that starts at no airport. */
  from: TransferStop;
  /** The town and hotel at the other end of the airport, or the second town. */
  to: TransferStop;
}

export const emptyRoute = (): TransferRoute => ({
  direction: "airport-to-hotel",
  airport: "MIR",
  from: { town: "", hotel: "" },
  to: { town: "", hotel: "" },
});

/** The ends of the route that still have no town. */
export function routeErrors(route: TransferRoute): ("from" | "to")[] {
  const ends = route.direction === "private-transfer" ? (["from", "to"] as const) : (["to"] as const);
  return ends.filter((end) => !route[end].town);
}

function stopText({ town, hotel }: TransferStop, locale: ActiveLocale): string {
  const name = town ? (getDepartureHubMeta(town, locale)?.name ?? town) : "";
  return [hotel.trim(), name].filter(Boolean).join(", ");
}

/** The two ends in words, as the request keeps them. */
export function routeText(route: TransferRoute, locale: ActiveLocale) {
  return {
    airport:
      route.direction === "private-transfer"
        ? stopText(route.from, locale)
        : airportName(route.airport, locale),
    destinationOrHotel: stopText(route.to, locale),
  };
}
