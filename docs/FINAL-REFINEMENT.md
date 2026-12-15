# Adaymore: final refinement and production release

Branch `feature/circuits-tailor-made`, merged into `main` for production at https://tunaya-tunisia-demo.vercel.app/.
Everything is still a demonstration: bookings, quotes and payments stay in the visitor's browser, nothing is sent and nothing is paid.
Open commercial questions are listed in `CLIENT-CONFIRMATIONS.md`.

## Release

| | |
| --- | --- |
| Production URL | https://tunaya-tunisia-demo.vercel.app/ (public, no login) |
| Released commit | `bd8377a` on `main` (application code from `3458a59`; `bd8377a` changes only one test and this record), fast-forwarded from `18e75dc` without force |
| Vercel deployment | `dpl_Br3PDWcHKxS5ypksn4ksSq8uzj2r`, ready. The first release deployment was `dpl_Ec3a7zTQfN9pvYa7fhGvp42onq2S` (`3458a59`). Existing project `tunaya-tunisia-demo`, settings and domain unchanged |
| Rollback | Branch `rollback/pre-final-release-2026-12-15` at `18e75dc`. The previous production deployment, `dpl_GBs48Z994EfvWDKhhcF44yThtwU8`, can be promoted again in Vercel |
| Search engines | Still blocked: `robots.txt` says `Disallow: /`, every page has `noindex, nofollow, nocache` |

## 1. What changed in this round

| Area | Change | Where to see it |
| --- | --- | --- |
| Save circuits | Heart on every circuit card and on each circuit page. Saved circuits have their own section on the saved page, apart from excursions, with Remove. Kept in the browser through reloads and language changes, counted in the phone tab bar | `/en/circuits`, `/en/saved` |
| Compare circuits | Up to three circuits side by side: adult and child price, Standard and VIP, days and nights, start, departure days, season, places, main sights, nights, transport, inclusions, exclusions. Lowest price, shortest and longest are marked. A switch keeps it apart from the excursion comparison | `/en/compare?kind=circuits` |
| Customize this journey | The button on a circuit opens the tailor-made form with the circuit, length, Standard or VIP, date and party filled in. Stops can be kept or skipped, and the summary shows what changed ("7 → 5 days, 1 stop skipped") and the arrival and departure dates | Circuit page, closing section |
| Realistic plans | Advice when the days are fewer than the route, when the chosen areas need more days at the chosen pace, or when the dates meet trips already in the hotel day plan. It never blocks the request | Tailor-made form |
| Maps | A shared map background with "Loading the map…" and, if the background never arrives, a plain message in English or Polish. Stops, routes and booking keep working | All four maps |
| Safari | Polish month initials differed between server and Safari, which made React redraw the page. Fixed | Every page with a month strip |
| Safari | Opening a request sheet could move focus away from a field a visitor had just started typing in. Fixed | Every bottom sheet |
| Saved page | The page no longer jumps when the saved items are read (layout shift 0.187 → 0) | `/en/saved` |

## 2. Planner booking checklist (Zohajr)

| Item | Result |
| --- | --- |
| "Request booking" inside the price estimate | Passes in Chromium, WebKit and iPhone |
| "Request a quote" when a price is missing or days clash | Passes |
| Request opens without saving the plan first, with dates, travellers, hotel and excursions kept | Passes |
| Back closes the request without losing what was typed | Passes |
| Phone bar with total and action, above the tab bar, stepping aside for the form | Passes at 320, 390 and 430 px |
| "Book my plan" in the header from any page | Passes |
| Nothing sent: the request is stored in the browser with a reference | Passes |

## 3. Functionality matrix

| Feature | Chromium | WebKit desktop | iPhone (WebKit) |
| --- | --- | --- | --- |
| 46 excursions, nine summer experiences, six towns, EN/PL | Pass | Pass | – |
| Standard and VIP per person, child prices | Pass | Pass | – |
| Seasons, hotel discovery, back-by filter | Pass | Pass | – |
| Excursion comparison, recently viewed, saved | Pass | Pass | – |
| Maps, guide | Pass | Pass | Pass (map fallback) |
| Planner, free days, sharing, PDF | Pass | Pass, except copying the link (see 6) | Pass |
| Simulated checkout and vouchers | Pass | Pass | Pass |
| Circuits, saved circuits, circuit comparison | Pass | Pass | Pass |
| Tailor-made, customize, group and personal enquiries | Pass | Pass | Pass |
| Phone tab bar, sheets, Back | Pass | Pass | Pass |

## 4. Tests

| Check | Result |
| --- | --- |
| TypeScript, ESLint | Clean |
| Unit tests (Vitest) | 126 of 126 |
| Browser tests, Chromium | 130 of 130 |
| Browser tests, WebKit desktop | 129 of 130, 1 skipped (clipboard, see 6). In 2 of the last 4 full runs, one image check failed on the homepage, see 6 |
| Browser tests, iPhone 15 (WebKit) | 51 of 51 |
| Overflow sweep, nine widths × EN/PL | 576 views, 0 problems |
| Full browser suite against production, after release | 309 of 311 passed, 1 skipped. One WebKit test moved to a new page before the previous change had reached the address bar. The test now waits for the address too, and passes 6 of 6 against production in Chromium and WebKit |
| Full browser suite against production, final deployment | 304 of 311 passed, 1 skipped, 6 failed on first try. All 6 passed when run again: 4 Chromium page loads that timed out, 1 WebKit planner load that waits for the map background (OpenStreetMap), and 1 WebKit homepage image check whose second attempt met a short network error loading a script file that the server returns normally |
| Production error sweep | 24 pages × EN/PL × Chromium and WebKit at 390 px: 96 loads, all status 200, 0 console or page errors |
| Production demo check | A planner booking and a circuit request were stored in the browser only (`ADQ-2026-…` references); no form data left the browser |
| WebKit hydration and console sweep | 144 page loads (every excursion and circuit page, EN and PL), 0 errors |

New tests are in `e2e/final-refinement.spec.ts` and `src/lib/__tests__/journeys.test.ts`. Set `PLAYWRIGHT_BASE_URL` to run the browser suite against a deployment.

Several older tests filled in a form before React had taken over the page. WebKit takes longer to do so, and those tests now wait for the page to load fully first. Two tests now ignore one WebKit message, "…?_rsc=… due to access control checks". WebKit prints it when a Next.js page prefetch is cancelled because the test moves on. Every other error still fails those tests.

## 5. Performance (production build, local, Chromium)

| Page | LCP ms | Layout shift | JS KB | Total KB |
| --- | --- | --- | --- | --- |
| Home | 1652 | 0 | 313 | 908 |
| Catalogue | 2040 | 0 | 374 | 1004 |
| Excursion | 1896 | 0 | 377 | 822 |
| Circuits | 1900 | 0 | 328 | 786 |
| Seven-day circuit | 1848 | 0 | 343 | 706 |
| VIP | 1904 | 0 | 336 | 741 |
| Planner | 1356 | 0.002 | 363 | 826 |
| Tailor-made | 1140 | 0 | 323 | 656 |
| Circuit comparison | 1284 | 0 | 352 | 751 |
| Saved | 1288 | 0 (was 0.187) | 313 | 714 |

Measured on production (Chromium desktop, median of 3 loads, LCP ms / layout shift): home 1140 / 0, catalogue 952 / 0, excursion 680 / 0, circuits 752 / 0, seven-day circuit 680 / 0.001, VIP 644 / 0, planner 1104 / 0.001, tailor-made 728 / 0, circuit comparison 668 / 0, saved 544 / 0.001.

Compared with the previous round, home moved from 1668 to 1652 ms, the circuits list from 1944 to 1900 ms, and its JavaScript from 323 to 328 KB. Animations respect "reduce motion".

## 6. Limitations

- **WebKit is not Safari.** The WebKit and iPhone runs use Playwright's WebKit build with iPhone size, touch and user agent. Real iPhones and Safari were not tested.
- **Copying the plan link** is not tested in WebKit, because Playwright cannot grant clipboard permission there. It passes in Chromium.
- **Date fields in WebKit.** In a test, when a date typed into the planner moves that row, the page can scroll as the field loses focus, and the next click may miss. This was not seen in Chromium and could not be checked in real Safari.
- **One WebKit image check is load-dependent.** When all three browsers run at once on one machine, four photos in the homepage's sideways season and category rails sometimes have not loaded within the test's time. Run alone, the test passed 9 times out of 9 in WebKit, and the photos load in WebKit when their rail is on screen.
- **Map background.** It comes from OpenStreetMap's public servers, whose policy does not cover heavy commercial use. A provider is needed before launch, see `CLIENT-CONFIRMATIONS.md`.
- **Branch preview.** Previews sit behind the Vercel login and the local Vercel login has expired, so the preview was not tested from outside. Production is public and was tested after the release.
- **Reference images.** The Dribbble links in the brief could not be opened, so no comparison with them was made.
- **Circuit content** (routes, prices, departure days, hotels, meals, vehicles) is still a demo programme awaiting the operator.

## 7. Screenshots

`docs/screenshots/final/before-after/` shows production before this release on the left and the new version on the right, for 12 pages in EN and PL at 1440 and 390 px. On the left, the circuit pages show the old "not found" page, because circuits did not exist in production yet. Single views of the new parts are in `docs/screenshots/final/`. Views taken on the live site after release (iPhone 15 size in WebKit, and desktop Chromium) are in `docs/screenshots/final/production/`.
