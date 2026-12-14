# Pricing rules

## The rule

Standard and VIP are both priced **per person**, and VIP costs more than the matching Standard Experience from the same city.

    total = adults × adult price + children × child price + extras − discount

| Party | Standard €59 | VIP €89 |
|---|---|---|
| 1 adult | €59 | €89 |
| 2 adults | €118 | €178 |
| 4 adults | €236 | €356 |
| 2 adults, 1 child (0–12) | €147.50 | €222.50 |

## Details

- **Basis.** A price rule is `per-person` or `on-request`. Per-vehicle and per-group bases no longer exist in the schema, so they cannot come back by accident.
- **Children.** Everyone aged 0 to 12 pays 50% of the adult price, on Standard and VIP alike (requested December 2026, still to be signed off by the operator). From 13 the adult price applies. Children under 3 travel free on the 21 Standard excursions that carry `freeUnderAge: 3`. On the other 20, and on every VIP option, they pay the child price. The excursion page states which applies. The half price is worked out from the adult price in `getChildUnitPrice`, so it cannot drift from it, whatever `childPrice` a rule carries.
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
| Other Standard prices | Illustrative, set against public reference prices in `COMPETITOR-RESEARCH.md` |
| Multi-day circuits and the other trips added in December 2026 | Illustrative. The client has not confirmed prices, hotels or inclusions |
| Yacht day, double quad, desert camp and similar | Price on request until the client confirms |

The calculation lives in `src/lib/pricing.ts`. Tests check the table above and compare VIP with Standard on every tour and city.
