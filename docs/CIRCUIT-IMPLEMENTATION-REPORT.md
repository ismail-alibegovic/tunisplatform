# Circuit implementation report

Branch `feature/carrefour-circuits` (from `feature/seasonal-multiday`, 16 December 2026). Preview only: not merged into `main`; the public production site is unchanged.

The four new journeys are **proposals**. Nothing on them is offered, priced or guaranteed until the operator confirms it ([CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md), CC-C1 to CC-C18).

## Summary

| | Count |
|---|---|
| Carrefour products reviewed | 46 (28 product pages read in full) |
| Unique Carrefour routes | 17 |
| Already covered by an Adaymore circuit | 9 |
| New Adaymore programmes | 4 (from 6 routes) |
| Routes flagged for approval (Djerba) | 2, plus the Djerba versions of 7 covered routes |
| Accommodation variants (same route, different hotel) | 16 |
| Unresolved questions | 18 |
| Circuits of 3 days or more | 11 → 15 |
| Day excursions | 40, unchanged |
| New photos | 1 (Korbous, CC0) |

Research: [CARREFOUR-CATALOGUE-AUDIT.md](CARREFOUR-CATALOGUE-AUDIT.md). Product matrix: [CIRCUIT-PRODUCT-MATRIX.md](CIRCUIT-PRODUCT-MATRIX.md). Photos: [CIRCUIT-PHOTO-REGISTER.md](CIRCUIT-PHOTO-REGISTER.md).

## The new journeys

| Journey | Days | Nights | Road (from Monastir) | Season | Built from |
|---|---|---|---|---|---|
| Authentic Tunisia: Zaghouan, Carthage & Cap Bon | 5 | Hammamet, guesthouse ×2, Hammamet | 634 km; longest day 3 h 30 | Sep to Jun | R1 (client's priority product) |
| Coast & Oasis from Your Hotel | 8 | own hotel, Douz, Tozeur, own hotel ×4 | 1,658 km; days 2 and 4 about 6 h | Sep to Jun | R5, R6, R7 |
| Classic Grand Tour: Cap Bon, Zaghouan & the Oases | 11 | Hammamet ×3, guesthouse ×2, Tozeur ×2, Douz, Sousse ×2 | 1,891 km; day 6 about 6 h 20 | Sep to Jun | R2 |
| New Year in the Sahara | 4 | Douz ×2, Tozeur | 1,171 km; days 1 and 4 about 6 h | 30 Dec to 2 Jan | R9a |

All four: six pickup hubs (Monastir primary); Standard and VIP per person, both **price on request**; quote request beside the price; at least 14 days' notice; never instantly confirmed; English and Polish throughout.

### Authentic Tunisia, day by day

| Day | Route | Meals (B L D) | Night |
|---|---|---|---|
| 1 | Hotel or airport pickup, free afternoon in Hammamet | – – ? | Hammamet, 4-star (VIP 5-star) |
| 2 | Water Temple of Zaghouan, old town, crafts at the guesthouse, Zriba El Oulia at sunset | ✓ ✓ ✓ | Rural guesthouse near Zaghouan |
| 3 | Carthage (Antonine Baths, Byrsa), Sidi Bou Saïd, medina of Tunis | ✓ ✓ ✓ | Rural guesthouse |
| 4 | Korbous hot springs, Nabeul potters and spice market, Hammamet medina, farewell dinner | ✓ ✓ ✓ | Hammamet |
| 5 | Free morning, return to the hotel or airport | ✓ – – | — |

"?" = to be confirmed. The reference contradicted itself on the order of nights and on day 1 dinner; the resolution is in the audit (R1). The guesthouse is **not named**, and no partnership with any guesthouse or hotel is claimed. Optional: hammam, horse ride or hike, pottery wheel, hotel spa, all on request.

## Data model

New, optional and country-neutral, in [src/types/domain.ts](../src/types/domain.ts):

- `Tour.circuit` (`CircuitPlanSchema`): nights; arrival and departure points (`hotel`, `monastir-airport`, `enfidha-airport`, `tunis-airport`); a day plan with meals per day (`included`, `not-included`, `optional`, `to-confirm`) and the accommodation for each night; accommodations with type (hotel, beach hotel, rural guesthouse, traditional house, desert camp), Standard and VIP category, room types, status (`illustrative`, `proposed`, `operator-confirmed`), a name only once confirmed, a flag for the guest's own hotel and for illustrative photos; optional experiences with a price or `null`; Standard and VIP comparison rows; guide languages; group size; family suitability; single supplement, child rule and room occupancy; beach nights; important information; sources.
- Every text in the plan is `{ en, pl }`, so a missing translation fails validation.
- `JourneyDetails` (the request) gains rooms, guide language, optional experiences, beach nights, extra free days and places to add.
- No database migration: data stays in `data/excursions.json` and the Polish overlay.

[src/lib/circuitPlan.ts](../src/lib/circuitPlan.ts) turns a circuit into one plan per language. Circuits without a written plan get one read from their stops: nights from the overnight stops, meals and properties "to be confirmed", never guessed.

The four journeys are written by [scripts/add-carrefour-circuits.mjs](../scripts/add-carrefour-circuits.mjs), which also writes their Polish overlay; `scripts/build-routes.mjs` adds the OSRM road per hub; `--times` derives illustrative times (driving +10%, an hour for lunch, arrivals at overnight stops not before 15:00, sunsets and dinners at fixed hours).

## Circuit page

Order: photo, title and introduction → key facts (days and nights, start, arrival options, distance, group, guide languages, families) → save and compare → proposed notice → **photo gallery** → overview and highlights → **map and day-by-day plan**, one day open at a time, each with its photo, stops, times, distance, **meals** and **night** → **where you sleep** (per stay: nights, Standard and VIP category, rooms, illustrative photo label, confirmation status) → **meals table** → included and excluded → **optional experiences** → **Standard or VIP** cards with a **comparison table** → **arrival and departure** → when to go → **important information** (rooms, single supplement, children, families, beach nights, practical notes) with FAQ and cancellation → customise → related circuits. The booking panel stays beside the content on desktop; the phone keeps its sticky bar above the bottom navigation.

The visual language, typography, colours and components are unchanged ([CircuitStay.tsx](../src/components/journeys/CircuitStay.tsx) reuses the page's section, card and table styles).

## Booking and quotation

Beside the price (unchanged): Standard or VIP, departure town, date, adults and children, total. The request sheet adds: **start and end** (hotel or an airport, where the circuit allows it), **rooms** (double, twin, single, triple, with a bed check), **guide language**, **accommodation preference** (as planned, upgrade, traditional houses), **optional experiences** and **beach nights**. The receipt lists every choice. Prices: per person; VIP above Standard wherever both exist (existing test); "price on request" instead of zero; the button says "Request a quote" when there is no price or date. Requests stay in the browser (demo); no payment, email or reservation is made.

## Customize this journey

From any circuit, the tailor-made form now also takes **extra free days**, **beach nights**, **places to add** and **optional experiences**, beside the existing length, skipped stops, start and end, regions, Standard or VIP, accommodation, pace and budget. An **original route / your version** panel keeps the circuit visible for comparison, and the summary lists every change.

## Discovery

The circuits page adds **collections** (Tunisia in 5 days, One week, Sahara and desert, Culture and heritage, Grand tours, Premium journeys, Circuit and beach), each a filter over existing routes. "More choices" adds **starting from** (six towns, three airports), **nights in** (hotels, guesthouses, desert camps) and **budget per person** (three bands, or price on request), next to interest, Standard or VIP and travel date. New interests: Cap Bon and the coast, Villages and guesthouses, Grand tours. All choices stay in the address (`collection`, `from`, `stay`, `budget`); old `price=` links still work.

Seasonal behaviour is unchanged: the homepage, catalogue and circuits page share one season model; the New Year departure appears in winter only; nothing is blocked by season.

## Also fixed

The five journeys added on 15 December showed their Standard and VIP descriptions, vehicle and price notes in English on Polish pages. They now have Polish text (60 variant entries).

## Testing

| Check | Result |
|---|---|
| TypeScript (`npm run typecheck`) | pass |
| ESLint (`npm run lint`) | pass |
| Unit tests (Vitest) | **154 passed** (9 new in [circuitPlan.test.ts](../src/lib/__tests__/circuitPlan.test.ts)) |
| Production build (`npm run build`) | pass; one Turbopack tracing warning in `localizeData.ts`, present before this branch |
| Browser tests (Playwright, production build; Chromium, WebKit, iPhone 15 WebKit) | **382 passed, 1 skipped** (an existing conditional skip), 0 failed |
| New browser spec [carrefour-journeys.spec.ts](../e2e/carrefour-journeys.spec.ts) | 16 tests × 3 engines = 48 passed |

The new spec checks each new journey in English and Polish (days, stays, meals, ends, tiers, no "€0", no English left on Polish pages, no horizontal scroll on phones, no page errors); the order of nights on the 5-day journey and that the guesthouse is never named; meals "to be confirmed" on older circuits; the request with airports, rooms, language, options and beach nights, and what is stored; customising with the original route kept for comparison; collections, start point, kind of night and budget in the address; the New Year departure in winter only; comparison with an older circuit.

Two existing assertions changed because the catalogue grew: tour and circuit counts (51 → 55, 11 → 15) and the 8- and 11-day lists, which now hold two journeys each (now counted from the data).

## Screenshots

In [screenshots/carrefour/](screenshots/carrefour/). "Before" is the current public site; "after" is the production build of this branch.

| Before | After |
|---|---|
| `before-en-desktop-circuits.jpg` | `after-en-desktop-circuits-collections.jpg`, `after-en-desktop-circuits-more-filters.jpg` |
| `before-en-desktop-circuit-7-days.jpg` | `after-en-desktop-circuit-7-days-meals.jpg` |
| `before-pl-mobile-circuits.jpg` | `after-pl-mobile-authentic-top.jpg`, `after-pl-mobile-authentic-stay.jpg`, `after-pl-mobile-authentic-meals.jpg`, `after-pl-mobile-coast-oasis-days.jpg` |
| — | `after-en-desktop-authentic-top.jpg`, `-days.jpg`, `-stay.jpg`, `-meals.jpg`, `-tiers.jpg`; `after-en-desktop-grand-tour-stay.jpg`; `after-en-desktop-new-year-top.jpg`; `after-en-mobile-request-options.jpg`; `after-en-desktop-customise-compare.jpg`; `after-pl-tablet-authentic-endpoints.jpg` |

## Preserved

Excursions and summer offers, Plan your own, tailor-made journeys, saved tours, comparison, maps, VIP page, the six hubs with Monastir first, mobile bottom navigation and sticky booking bar, demo mode, `noindex`, earlier client decisions (Djerba and Zarzis out of scope). No admin, CRM, database migration, payment, email or flight sales.

## Limitations

- No confirmed hotels, guesthouse, camp, meals, vehicles, dates or prices for the four journeys.
- The older 11 circuits have no written plan yet: their meals and properties read "to be confirmed".
- Times are illustrative (OSRM plus margins), not a timetable.
- The Djerba routes, the troglodyte-house night and Utica/Bizerte are not built; see CC-C9 and CC-C16.
- Only one new photo; the rest reuse the licensed library. Accommodation photos show the area, not a property.
