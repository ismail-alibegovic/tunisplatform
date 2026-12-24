# Final operator update (December 2026): progress and report

Brief: `Adaymore_Final_Operator_Update_Claude.md` (20 December 2026).
Branch: `feature/final-operator-update`, from `main` at `dcd1935`.
**Rollback reference:** `dcd1935` (the production commit before this release).
Website work only. Demo mode, `noindex` and the robots restrictions are kept. Payments,
bookings, emails and supplier connections were not activated.

## Status by section

| § | Requirement | Status | Where |
| --- | --- | --- | --- |
| 2.1 | Package price covers all excursions; booked-separately price and saving; minimum shown as guests, not days; recommended stay shown separately; real plurals in six languages | Done | `src/components/packages/PackageCard.tsx`, `src/app/[lang]/packages/[slug]/page.tsx`, `src/lib/i18n/packages.ts` |
| 2.1 | Per-package minimum guests; quote below the minimum; discount applied once | Done. Every package has a **proposed** minimum of 4 adults. Below it the planner shows a quote and a "Plan for 4 adults" button | `data/packages.json` (`minGuests`), `src/lib/packages.ts` (`pricePlan`, `meetsMinimum`) |
| 2.2 | Djerba: cultural day EUR 35 without the crocodile park; crocodile park EUR 45; no private-transport promise; no fixed 09:30; one duration wording | Done. Both shown as "Price per adult, set by the operator". The cultural day is a day tour; the operator confirms shared or private. The crocodile park reads "about 2 h 30 m visit, 3 h 30 m with hotel transfers". The pickup time comes from the hotel timetable | `scripts/add-djerba-products.mjs`, `data/djerba-pricing.json` |
| 2.3 / 8 | Restricted Polish translation workflow | Prepared, **not activated**. GitHub fork + pull request, with an automatic Polish-only check. No web editor: the site has no login or storage. Nobody is invited | `docs/POLISH-TRANSLATION-WORKFLOW.md`, `scripts/i18n/polish-check.mjs`, `.github/workflows/polish-translation.yml` |
| 2.4 / 7 | One calendar for every circuit of 3+ days; November–April only, whole trip ends by 30 April; end date; "Suggest another date"; accessible, locale-aware | Done. Monday-first month grid; only bookable starts enabled; arrow keys, Home/End and PageUp/PageDown | `src/components/journeys/DepartureCalendar.tsx`, `src/lib/departureCalendar.ts` |
| 3 | Supplier catalogue decision matrix | Done (below). One product added on request | `data/djerba-pricing.json` |
| 4 | Packages reworked; meaningful combinations; discounts as proposals | Done: the 7 packages have the new card and minimum, and one combination was added: Djerba Culture & Crocodiles (EUR 80 separately, proposed 10%, EUR 72) | `data/packages.json` |
| 5 | Mainland hotel pickup: Monastir, Hammamet, Sousse/Port El Kantaoui, Mahdia | Done. Every printed cell is in `data/mainland-pickup.json` and pinned by a unit test. Accent-insensitive search; "My hotel isn't listed" path; Tunisia local time; no invented times. Circuits stay guide-coordinated | `src/lib/hotelPickup.ts`, `src/lib/hotelSearch.ts`, `src/lib/__tests__/hotelPickup.test.ts` |
| 6 | Protected prices | Checked unchanged: Zaghouan 52/48 (Hammamet), Testour & Dougga Hammamet-only EUR 79, Sahara Express 120/140, Carthage 32/45 (Tunis). Child pricing neutral; no Optional Extras | `operatorPdf.test.ts`, `catalogue.test.ts`, `pricingRevision.test.ts` |
| 6 | Mainland comparison against tunezja.travel.pl | Not affected: this release changes no mainland price | `docs/MAINLAND-PRICING-REVIEW.md` |
| 9 | Italian WebKit hydration error #418 | Fixed at two root causes (below) | `e2e/hydration-locales.spec.ts` |
| 9 | Title audit (Sahara Express / El Jem) | The Two-Day Sahara Express itinerary now includes its El Jem photo stop, which its text already promised; road route rebuilt | `data/excursions.json`, `data/routes.json` |
| — | French, German, Italian, Bosnian | Complete: UI 2590/2590, data 3049/3049 | `node scripts/i18n/catalogs.mjs status` |

## Hydration error #418: root causes

1. **Language names.** `Intl.DisplayNames` returns "Polacco" in Safari but "polacco" in Node
   and Chrome. The guide-language names on Italian tour pages therefore differed between
   server and browser, in WebKit only. `formatGuideLanguages` now produces one capitalised
   form everywhere.
2. **Build date vs view date.** Pages are prerendered at build time. The tour booking card
   and the planner called `new Date()` while rendering, so a page opened on a later day
   hydrated with other dates. This happened in every language; the release-candidate run
   saw it only in Italian WebKit. The booking card's date line and the planner now wait for
   the browser's date (`useToday`).

Regression test: `e2e/hydration-locales.spec.ts` now also opens pages with the browser clock
set nine days after the build.

## Supplier decision matrix (Tours Sans Soucis, ID 410907)

Rule: the operator's own price wins. Otherwise the price is the verified EUR price minus
EUR 10, or "on request". The supplier site (tours-sans-soucis.com) did not resolve from
this environment (DNS failure), and GetYourGuide returns HTTP 403 to automated browsers.
Neither block was bypassed.

| Product | Decision | Price on site |
| --- | --- | --- |
| Crocodile Park & Heritage Museum | Kept | EUR 45 (operator) |
| Cultural & Berber Heritage Day, without crocodile park | Kept, now a day tour (no "private") | EUR 35 (operator) |
| Hidden Gems half day | Kept | On request |
| Ksar Ghilane & Matmata 4x4 day | Kept | On request |
| South Tunisia two days | Kept | On request |
| Tozeur, Matmata & Douz two days | Kept | On request |
| Tataouine & Chenini Berber villages day | **Added** (distinct land tour) | On request; EUR 49 proposed if the EUR 59 observed price is verified |
| Chenini/Tataouine sunset | Not added: variant of the day above | — |
| Ksar Ghilane sunset 4x4 | Not added: variant of the 4x4 day | — |
| Star Wars tent overnight | Not added: likely a variant of the two-day trip; to confirm | — |
| Buggy, quad, horse, jet ski, parasailing, boat, catamaran, yacht, pirate trips | Excluded by the brief | — |
| Zarzis pickups and the Zarzis bivouac | Excluded (Zarzis not activated) | — |

Earlier exclusions (unverified provider, other operators) stay as listed in
`docs/DJERBA-SUPPLIER-INVENTORY.md`.

## Mainland pickup sources

The source is the operator's photographed sheets: Monastir, Hammamet (2 pages), Sousse
(2 pages), Mahdia, and an untitled "Blue Beach" sheet. Every row and time was checked
against the photos. Raw spellings are kept as `sourceLabel`; display names are normalised.

- The Sousse sheet serves Sousse and Port El Kantaoui.
- "Riadh Palms/Mövenpick" is one printed row and is shown as two hotels with the same times.
- **Update, 24 December 2026:** the operator sent Word documents for the four towns.
  Monastir, Hammamet and Sousse match the photographs. The Monastir document includes
  Blue Beach, so it is now shown. The Mahdia document (12 hotels, the same seven columns)
  replaces the Mahdia WhatsApp message.
- Sheet columns with no product on the site (Friguia Zulu, Oudhna/Uthina, Bizerte) are not shown.
- A hotel with no time on a sheet gets "Your guide will confirm your pickup time".

## Test results (this release)

| Check | Result |
| --- | --- |
| `tsc --noEmit` | pass |
| ESLint (whole repo) | pass |
| Vitest | 383/383 |
| `npm run build` | pass (1008 pages) |
| `npm audit` | 0 vulnerabilities |
| Hydration specs, Chromium + WebKit, local build | 16/16 |
| Focused e2e (packages, Djerba, pickup, journeys, prices, season, calendar) | pass |
| Full Playwright regression (Chromium, WebKit, iPhone), local build | 497 passed, 1 skipped (clipboard test, not possible in WebKit) |
| Viewports 320, 360, 390, 768, 1024, 1440 px | No horizontal overflow (overflow sweeps in `mobile.spec.ts`, `platform.spec.ts`, `i18n-vip.spec.ts`) |

The first full run found 31 failures, all fixed before the run above:
- **Phone overflow (fixed):** the new package cards' hidden labels widened the homepage to 540–660 px on phones.
- **Hotel field (intended change):** towns with an operator pickup sheet now ask for the hotel in the hotel picker, so the specs were updated. The checkout's demo autofill now fills the picker as well.

## Questions for the operator

1. **Package minimums.** Is 4 the right minimum for each package? Do children count towards it?
2. **Package discounts.** All discounts are proposals, including 10% on Djerba Culture & Crocodiles. Please approve or change them.
3. **Cultural day.** Is the EUR 35 day shared or private, and is there a minimum party?
4. ~~Blue Beach sheet.~~ Answered: Monastir.
5. ~~Meliá in Mahdia.~~ The Mahdia document lists only "Melia El Mansour"; "Melia Mahdia" was removed.
6. **Shorter El Jem days (Mahdia).** The document does not name the El Jem/Monastir days.
   They use the Kairouan/El Jem times. Is that right?
7. **"SUD 2J" column.** Does it apply to every two-day southern trip, or only the Sahara Express?
8. **Friguia Zulu, Oudhna/Uthina and Bizerte columns.** Should these become products?
9. **Sousse and Port El Kantaoui.** Should both towns keep using the Sousse sheet?
10. **Djerba prices on request.** Please give prices for the five other Djerba products, including the Tataouine & Chenini day (EUR 59 observed, not verified).
11. **Polish translator.** Name and GitHub username, and written approval, before anyone is set up.
