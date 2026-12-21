import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import type { QuotePrice } from "@/types/domain";

export function quoteUnitLabel(price: QuotePrice, locale: ActiveLocale): string {
  switch (price.unit) {
    case "per-person":
      return tx(locale, "per person", "za osobę");
    case "per-group":
      return price.groupSize
        ? tx(locale, "per group, up to {0}", "za grupę do {0} osób", String(price.groupSize))
        : tx(locale, "per group", "za grupę");
    case "per-vehicle":
      return tx(locale, "per vehicle", "za pojazd");
    case "unspecified":
      return tx(locale, "Pricing unit to confirm", "Jednostka ceny do potwierdzenia");
  }
}
