# Operator update (Djerba, circuit season, logistics, extras): progress notes

> **Update, 21 December 2026.** The Djerba offer was completed in a second release: six
> excursions (the buggy was removed), the operator's hotel pickup timetable as structured
> data with a searchable hotel selector, and a Chromium, WebKit and iPhone-emulation test
> run (WebKit is now installed, so the earlier "WebKit not run" blocker no longer applies).
> See `docs/DJERBA-SUPPLIER-INVENTORY.md` and `docs/MAINLAND-PRICING-REVIEW.md`. The notes
> below describe the first release.

Brief: `Adaymore_Operator_Updates_Djerba.md` (Master Finalization V2).
Branch: `claude/practical-hawking-ufy0df`, continued from `claude/upbeat-einstein-78ggaj`.
Website only. No PDF catalogues, workbooks or brochures were produced.

## Status by section

| § | Requirement | Status | Where |
| --- | --- | --- | --- |
| 1 | Compact language selector: globe, code and chevron, native names, the active one checked; keeps page and state; remembered; accessible | Done | `src/components/layout/LanguageMenu.tsx`, `e2e/language-selector.spec.ts` |
| 2 | Circuits (3 days or more) only November–April, checked for the whole trip; two-day Sahara trips keep their own months; one shared check; browsable all year; "Available November–April" in six languages; homepage follows the season | Done | `src/lib/circuitSeason.ts`, `src/lib/availability.ts`, `src/lib/circuitFilters.ts`, `src/lib/seasonalStrategy.ts`, `e2e/seasonal-multiday.spec.ts`, `e2e/home-booking.spec.ts` |
| 3 | Circuit pickup and lunch times go to the guide (exact operator sentences); request asks for a pickup place, not a time; excursions unchanged | Done | `src/components/journeys/CircuitBooking.tsx`, `CircuitDays.tsx`, `e2e/carrefour-journeys.spec.ts` |
| 4 | Optional Extras removed everywhere; old saved data cannot bring back their charges; Standard/VIP, hotel/camp, Carthage meal and package discounts kept | Done | commit 229526e; `catalogue.test.ts` (no extras wording), `operatorPdf.test.ts` |
| 5–9 | Djerba from Tours Sans Soucis only; exactly EUR 10 below a verified price for the same unit; original text and licensed photos; island kept separate from the mainland | Done. **No prices published**: no verified EUR price could be read (see below) | `docs/DJERBA-SUPPLIER-RESEARCH.md`, `data/djerba-pricing.json`, `src/lib/djerbaPricing.ts`, `src/lib/hubRegion.ts`, `e2e/djerba.spec.ts` |
| 10 | Earlier corrections kept: approved mainland prices, Zaghouan 52/48, Hammamet-only Testour & Dougga, Sahara 120/140, Carthage 32/45, yachts/catamarans, New Year circuit and 7-day camel trip removed, Zarzis excluded, neutral child pricing | Kept, guarded by `operatorPdf.test.ts` | |
| 11 | en, pl, fr, de, it, bs complete, no English fallback | Done: UI 2544/2544 and data 2927/2927 in fr, de, it and bs; Polish written inline | `node scripts/i18n/catalogs.mjs status` |
| 12 | Checks: types, lint, unit, build, E2E, visual, hydration, audit | Done, except WebKit (see Blockers) | below |
| 13 | Commits by phase, notes, rollback reference, merge, deploy, live check; demo mode and noindex kept | See Release | |

## Catalogue

55 products:
- 37 day and half-day excursions, including the 3 on Djerba.
- 4 two-day Sahara trips.
- 14 circuits of 3 to 11 days.

There are 7 departure points: six mainland towns and Djerba. Djerba products go only to Djerba guests. The planner refuses mixing island and mainland pickups, and no mainland package or circuit includes Djerba.

## Djerba pricing

| Product | Listing | Verified EUR price | Unit | Adaymore price |
| --- | --- | --- | --- | --- |
| Crocodile Park & heritage museum | getyourguide.com …-t869054 | none | per person | on request |
| Buggy, beach and off-road (1.5 h) | getyourguide.com …-t841243 | none | per buggy (up to 2) | on request |
| Cultural and Berber day, private | getyourguide.com …-t1068195 | none | per person, private | on request |

GetYourGuide returned HTTP 403 to automated browsers, and that block was not bypassed. Index snapshots exist, but they are in USD, undated and inconsistent, so they are not verified prices. Once someone records a EUR price for each listing in `data/djerba-pricing.json` and reruns `node scripts/add-djerba-products.mjs`, the site shows that price less EUR 10 as "proposed" until the operator approves it.

## Fixes found during final verification (20 December)

- **Header overflow.** With a plan in progress, the "Book my plan" label pushed the menu button off phone screens (384–520 px, all languages). French, German and Italian also overflowed 1024–1280 px desktops. The full label now shows only on wide screens and only where it fits; elsewhere the button reads "Book" and keeps the full accessible name. Covered by `e2e/header-fit.spec.ts`.
- **Bosnian hydration error.** Chrome has no Bosnian Intl data, so the server's Bosnian dates and prices did not match the browser's generic output (React error #418 on every Bosnian page). Bosnian now formats with `sr-Latn-BA`, which gives the same Bosnian forms in Node and in browsers. Covered by `e2e/hydration-locales.spec.ts`.
- **Phone tab bar.** Long labels (Moje putovanje, Il mio viaggio, Enregistrés) were cut off. They now wrap to two lines, and French uses "Favoris".
- **Catamaran wording.** The summer photo's alt text named the withdrawn catamaran product. It now says "sailing boat" in all six languages.
- **Destinations title.** It still said "six departure towns"; the count is dropped now that Djerba is listed.
- **Stale E2E specs.** Several still checked pre-brief behaviour (summer circuits, optional extras, six hubs, no desert trip in summer). They now check the brief's rules, with the assertions tightened, not loosened.

## Language menu focus fix

Tab pressed in the instant after the menu opened, before focus had moved into it, left the menu open. The menu now closes whenever focus leaves the button and its list.

## Test results (final commit before merge)

| Check | Result |
| --- | --- |
| `tsc --noEmit` | pass |
| ESLint | pass |
| Vitest | 251/251 |
| `npm run build` | pass |
| Playwright, Chromium, full suite (200 tests) | 198/200 on the last complete run; the two failures were tests acting before the page was interactive, now fixed and passing 128/128 over 4 repeats. A double run (400) was stopped at 368/400 with no failures |
| Phone specs on Chromium, Pixel 7 profile (stand-in for the iPhone project) | 81/81 |
| Playwright WebKit and iPhone | **not run**: WebKit is not installed in this environment |
| Console and hydration scan (13 pages × 6 languages) | 0 errors |
| `npm audit` | 0 vulnerabilities |

## Blockers and open questions for the operator

1. **Djerba prices.** A EUR price for each of the three listings is needed, read in a normal browser (see above).
2. **Unattributed Tours Sans Soucis listings** (pirate boat to Flamingo Island, two-day Ksar Ghilane from Djerba, jet ski) were left out because no listing could be tied to the supplier by name. Please confirm which belong to them.
3. **WebKit / Safari.** Safari was not tested here. Run `npx playwright install webkit` followed by `npx playwright test --project=webkit --project=iphone` on a machine with WebKit.
4. **Circuit-season exceptions.** No circuit may cross into May. If the operator wants an exception, it has to be confirmed first.
