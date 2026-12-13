# Pricing rules

## The rule

Standard and VIP are both priced **per person**, and VIP costs more than the matching Standard Experience from the same city.

    total = adults × adult price + children × child price + extras − discount

| Party | Standard €59 | VIP €89 |
|---|---|---|
| 1 adult | €59 | €89 |
| 2 adults | €118 | €178 |
| 4 adults | €236 | €356 |

## Details

- **Basis.** A price rule is `per-person` or `on-request`. Per-vehicle and per-group bases no longer exist in the schema, so they cannot come back by accident.
- **Children.** A child price applies only where one is set. If none is set, children are charged the adult price and the page says the child rate is to be confirmed. No child discount has been invented.
- **Unknown prices.** Shown as "Price on request" / "Cena na zapytanie". A missing or zero price never appears as €0.
- **Extras.** Per person or per booking, as labelled.
- **Promo codes.** `DAYMORE10` (10%, from €30) and `HOTEL5` (5%, trips up to 5.5 hours) are demo codes. They never apply to on-request trips.
- **Rounding.** Calculated in whole cents.
- **Currency.** EUR only. Nothing is converted to PLN, because no conversion method has been approved.
- **Party-size tiers.** Not active. `TourPriceRule` is the place to add them if the client wants them.

## Where the figures come from

| Figure | Source |
|---|---|
| €59 Standard, €89 VIP | Client brief, illustrative |
| Other VIP prices | Standard × 1.5, rounded up to a whole euro. Illustrative, not a conversion of the old vehicle prices |
| Other Standard prices | Illustrative, set against public reference prices in `SUMMER-EXCURSIONS-RESEARCH.md` |
| Yacht day, double quad, desert camp and similar | Price on request until the client confirms |

The calculation lives in `src/lib/pricing.ts`. Tests check the table above and compare VIP with Standard on every tour and city.
