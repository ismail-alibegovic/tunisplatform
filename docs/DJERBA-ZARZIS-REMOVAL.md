# Djerba and Zarzis removal

19 December 2026. Client correction: no circuit, multi-day tour or excursion may start in Djerba or Zarzis, and a Djerba start must not be renamed to a supported town.

Supported departure towns: Monastir, Sousse, Port El Kantaoui, Mahdia, Hammamet, Tunis. Supported airports: Monastir, Enfidha-Hammamet, Tunis-Carthage.

Rollback reference: tag `rollback/pre-djerba-zarzis-removal` (commit `afa9bea`).

## Audit

Every product in `data/excursions.json` and its Polish overlay was checked on departure fields (`primaryDepartureCity`, `departureCitySlugs`, `departureOptions`, pickup points), circuit start and end points, the day-by-day plan, checkpoints and source programmes.

- No product had Djerba or Zarzis as a departure town, pickup, stop or night.
- One product was adapted from Djerba-departing programmes with the Djerba start replaced by a hub pickup (recorded in `CARREFOUR-FRAM-FULL-AUDIT.md` and `COMPETITOR-PRODUCT-MATRIX.md`, rows 21, 33, 48). That is the rename the client forbids, so it is removed.
- Hub products that were only *compared* with Djerba competitor pages (`seven-day-north-to-south-grand-circuit`, `eight-day-deep-south-ksour-and-oases`, `four-day-berber-ksour-tataouine-ghilane-circuit`, `three-day-grand-sahara`, and others) were designed from the hubs before that review and are kept.
- The tailor-made journey form offered "Djerba airport" as an arrival and departure point. Removed in English and Polish.
- `four-day-new-year-in-the-sahara` cited the Djerba variant (700317) next to the Sousse variant it is based on. The source now cites only the Sousse departure (700318).

## Removed

| Programme | Slug | Reason |
|---|---|---|
| 5-Day Troglodytes, Ksour & the Grand Erg (PL: Pięć dni: troglodyci, ksary i Wielki Erg) | `five-day-troglodytes-ksour-and-grand-erg` | Adapted from Carrefour 551324 and 685322, FRAM 71502, which start in Djerba |

Removed from `data/excursions.json`, `data/i18n/pl/excursions.pl.json`, `data/routes.json` and `scripts/add-carrefour-circuits.mjs`. Collections, search, maps, Saved, Compare and Plan your own read from the catalogue, so the product disappears from all of them; its URL now returns 404.

## Counts

| | Before | After |
|---|---|---|
| Products | 57 | 56 |
| Excursions (2 days or less) | 40 | 40 |
| Circuits (3 days or more) | 17 | 16 |
| Routes on the circuits page | 21 | 20 |

## Regression tests

- `src/lib/__tests__/departureScope.test.ts`: six towns, three airports, every departure option and circuit end, itinerary and source text in EN and PL, routes, all application code, and the removed slug in every data file.
- `e2e/catalogue-ux-quality.spec.ts`: circuit start selector and tailor-made airport selectors in EN and PL, and a 404 for the removed circuit.
