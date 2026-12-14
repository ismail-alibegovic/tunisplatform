# adaymore: implementation plan

Branch `redesign/adaymore`. Baseline commit `e3d4822` holds the working tree as it was found. The live demo at tunaya-tunisia-demo.vercel.app stays as it is; this work goes to a separate Vercel preview.

## Starting point

| Area | State found | Decision |
|---|---|---|
| Functions | 14 modules: catalogue, filters, six departure cities, maps, booking, checkout, simulated payment, voucher, manage booking, saved, trip builder, collections, VIP, EN/PL | Keep all of it, with its `data-testid` hooks |
| Content | 27 tours, 13 collections, about 80 licensed photos | Keep, correct, extend to 34 tours |
| Pricing | VIP sold as a flat price per vehicle | Replaced: Standard and VIP both per person |
| Look | The old layout in new colours | Redesign the composition, not only the palette |
| Gaps | Nine summer excursions, attraction records, guides, summer page, client copy | Build |

## Phases

| # | Phase | Depends on | Done when |
|---|---|---|---|
| 0 | Audit, branch, baseline | none | Feature matrix written, baseline tests pass |
| 1 | Competitor and market research | 0 | `COMPETITOR-RESEARCH.md` cites what was and was not readable |
| 2 | Product specification | 1 | `MASTER-PRODUCT-SPECIFICATION.md` |
| 3 | Pricing correction | 0 | €59/€89 gives 118/178 for 2 and 236/356 for 4; VIP is above Standard on every departure; tests guard both |
| 4 | Photos and licences | 1 | Every new photo is in the manifest with author, licence and source |
| 5 | Attractions and guides | 4 | One record per attraction, reused by tours and the trip builder |
| 6 | Nine summer excursions, EN and PL | 3, 5 | All nine have detail pages, per-city schedules, itinerary, gallery, both tiers |
| 7 | Routes and Tunisia map | 6 | Road geometry where the router returned it, otherwise labelled schematic |
| 8 | Three homepage explorations | 4 | Three built, compared, one chosen with reasons in `DESIGN-DIRECTION.md` |
| 9 | Design system, header, footer, homepage | 8 | 18 homepage sections, each linking to something that works |
| 10 | Catalogue, destinations, categories, summer, Sahara, VIP, collections | 9 | Same system, different compositions |
| 11 | Excursion detail and booking | 9 | Sections A to M; itinerary and map in sync; mobile booking sheet |
| 12 | Trip builder | 5, 9 | Attractions and excursions by day, reorder, conflicts, visual review, simulated quote |
| 13 | Checkout to voucher, manage booking | 11 | Adult and child subtotals shown; guiding language carried through |
| 14 | Polish review | 10 to 13 | No missing keys; every client-supplied line present as supplied |
| 15 | QA | all | Lint, types, unit, Playwright, build; screenshots checked at ten widths |
| 16 | Preview deployment | 15 | Preview URL checked in EN and PL; production untouched; not indexed |

## Risks

| Risk | Handling |
|---|---|
| Prices are not confirmed by the client | Marked illustrative; listed in `CLIENT-CONFIRMATIONS.md` |
| Child prices are not signed off by the operator | Ages 0 to 12 pay half on every excursion (requested December 2026); open points are listed in `CLIENT-CONFIRMATIONS.md` |
| Photo licences need attribution | Credits are stored per photo and shown in the gallery |
| Old demo bookings in visitors' browsers | Migrated or dropped when read |
| Public routing service may be unavailable | Geometry is computed once and stored in the repository |
| Guides have no approved photos | Neutral monogram placeholders, never generated faces |
