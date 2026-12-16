# Acceptance matrix: circuits expansion and UX quality review

Branch `feature/catalogue-ux-quality`, draft PR #1. Checked on 16 December 2026 against the production build (`next build && next start`) and the Vercel preview.

A requirement is marked **Done** only when the screen was checked by eye as well as by a test. **Done, operator input needed** means the site side is finished but the content needs a decision from the operator. **Partly done** means a fixable gap remains, and the gap is named.

Screenshots are in `docs/screenshots/acceptance/before/` and `docs/screenshots/acceptance/after/`. A name in the Evidence column refers to those folders.

## 1. Plan Your Own (planner)

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| No empty column space; balanced desktop layout | Two columns only: the catalogue on the left (24–26 rem) and the day-by-day plan on the right. The third column, the top conflict banner and the second request form at the bottom are gone. | before `planner-several-desktop.jpg` vs after `planner-several-desktop.jpg`, `planner-empty-desktop.jpg` | none seen | Done |
| No nested scrolling; no clipped items | Only the catalogue list scrolls inside its sticky column on desktop, and its header stays fixed. The plan scrolls with the page. Phones have no inner scroll areas: the catalogue shows 8 items, then "Show all". | after `planner-several-desktop.jpg`, `planner-several-mobile.jpg`; e2e `catalogue-ux-quality` | none seen | Done |
| Sections connected; spacing not excessive | Notes, days and summary sit in one plan column. Each day is a single card that holds its trips. | before `planner-several-desktop-scrolled.jpg` vs after `planner-several-summary-desktop.jpg` | none seen | Done |
| No repeated controls | One day selector per trip replaces the up/down buttons plus the date field. One request form remains, down from two. Pickup, hotel and interests appear only in the request form. | after `planner-one-desktop.jpg`, `planner-request-sheet-desktop.jpg` | none seen | Done |
| Clear date, city and pickup interactions | Changing the stay city moves trips that also leave from the new city. A city selector shows only when a trip leaves from more than one hub. Pickup is asked once, with the request ("Pickup from your hotel"). | after `planner-request-sheet-mobile.jpg`; e2e `planner-booking`, `customer-experience` | none seen | Done |
| No city-incompatible excursions | Trips from the guest's town are listed first; the others sit behind "Other towns". A trip that does not run during the stay is listed last with its add button disabled. A trip that cannot be placed is refused, with a message. | after `planner-not-running-desktop.jpg`; e2e `catalogue-ux-quality` | none seen | Done |
| No overlapping activities on the same day | New helpers in `src/lib/planEdit.ts` (`windowsOf`, `windowsOverlap`, `occupiedDays`, `dayChoicesFor`) disable days that are busy, days the trip does not run and days after the stay. Each disabled day says why. | after `planner-busy-day-choice-desktop.jpg`; e2e "a taken day cannot be chosen" | none seen | Done |
| Warnings not repeated; fixes clear | The global banner was removed. Each note appears once, on the trip it concerns, with at most two fix buttons ("Move to …", "Extend stay", "Next date"). | after `planner-outside-stay-desktop.jpg` | none seen | Done |
| Simpler cost summary | It shows a per-person price, a party total ("€X for 2 adults"), the number of trips on request and an optional VIP comparison, with one request button. | after `planner-several-summary-desktop.jpg`, `planner-several-summary-mobile.jpg` | none seen | Done |
| Consistent per-person and party labels | Per-person figures are used on trip cards, the summary, the mobile bar and the request recap. The party total is labelled with who it covers. Standard and VIP are both per person. | e2e `tripPlan.test.ts` (€118 / €310 / €428); after `planner-children-mobile.jpg` | none seen | Done |
| Keep the mobile experience | The sticky bottom bar and the request sheet are kept. The bar now has two lines: the per-person price, then the total and trip count. This fixes truncated Polish text. | after `planner-several-mobile.jpg`, `planner-request-sheet-mobile.jpg` | none seen | Done |
| Guest always knows the next step | Each state has one next step. Empty: "Start by adding a trip". With trips: "Send request". With problems: the fix button on the trip card. | after `planner-empty-mobile.jpg`, `planner-one-mobile.jpg` | none seen | Done |

## 2. Circuits catalogue

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| Fewer filters, smaller cards | Compact cards with a short title, nights, accommodation type and "Best in …". The collections were replaced by five useful ones. | before `circuits-desktop.jpg`, `circuits-desktop-cards.jpg` vs after `circuits-desktop.jpg`, `circuits-mobile.jpg` | none seen | Done |
| Shorter titles | Five long titles were shortened in English and Polish. | after `circuits-cards-pl-tablet.jpg` | none seen | Done |
| No repeated photos | Every route has its own cover (`COVERS` in `src/lib/circuitView.ts`). | after `circuits-desktop.jpg` | none seen | Done |
| Ordering and useful collections | Collections are first visit, Sahara, heritage, villages and beach. Their order follows the travel season (`collectionsForSeason`). | unit `circuitPlan.test.ts` | none seen | Done |
| Duration, season and accommodation on cards | Nights, "hotels & guesthouse" and "Best in {months}" are on every card. | after `circuits-mobile.jpg` | none seen | Done |
| Catalogue matches the detail pages | Title, nights, cover and status come from the same `circuitView` record. | after `circuit-short-desktop.jpg`, `circuit-long-days-desktop.jpg` | none seen | Done |
| Reconcile 57 / 17 / 21 | 57 products = 40 excursions by duration label (16 half-day, 4 short, 16 full-day, 4 two-day Sahara) + 17 circuits of 3 days or more. The circuits page shows 21 routes: the 17 circuits plus the 4 two-day Sahara trips. See `CATALOGUE-FINAL-INVENTORY.md`. | data count, 16 Dec 2026 | The inventory doc previously used a 5-hour cut-off for half days (17/19). It now gives the count by duration label as well. | Done |
| Re-check Carrefour/FRAM for mislabelled duplicates; adapt Djerba-origin routes | Re-reviewed in `CARREFOUR-FRAM-FULL-AUDIT.md`. Djerba-origin mainland routes were adapted to the Monastir, Sousse and Hammamet hubs where their sites are reachable. No distinct experience was missing, so nothing was added. | doc | none | Done |
| No Djerba or Zarzis departures, stops or nights | Data check: 0 products with a Djerba or Zarzis departure, stop or night. | e2e `carrefour-journeys` | none | Done |
| Count not inflated | No products were added in this round. | data | none | Done |

## 3. Seasonal homepage

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| Summer: half and full days, 2-day Sahara | The summer hero shows Monastir Ribat. The headline, support line and button point to day trips, and the rails put coast and short trips first. | after `home-summer-desktop.jpg`, `home-summer-mobile.jpg` | none seen | Done |
| Autumn and winter: circuits, culture, Sahara, tailor-made | The winter headline is "Winter, coast to desert." and the button goes to `/circuits?season=…`. "Cool-season picks" in Handpicked, and the culture, Sahara and hidden-gems rails put cool-season trips first. | before `home-winter-desktop.jpg` vs after `home-winter-desktop.jpg`, `home-winter-picks-desktop.jpg` | none seen | Done |
| Spring: balanced | The headline is "Ruins, oases and the sea." with the Carthage photo. | after `home-spring-desktop.jpg` | none seen | Done |
| Hero, search, CTAs, recommendations, collection order and photos follow the season | The server picks the season from today's date, so there is no flash. The guest's own season choice is stored locally and overrides it. | e2e `seasonal-and-audit`, `i18n-vip` | none seen | Done |
| One homepage, same identity, no implied confirmed dates | Same layout and design. The copy says "best in", never "departs on". | after images | none | Done |

## 4. Homepage visuals

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| Every section has a purpose; no repetition | Seasonal rails replace repeated lists. The duplicate "per child" price was removed from the hero search. | after `home-*-desktop.jpg` | none seen | Done |
| Images match the experiences | Zaghouan now shows the temple (the old cover was a car park). The Tunis medina cover is the Zitouna mosque. Bulla Regia shows the underground villas. | before `photo-zaghouan-old-cover.jpg`, `photo-bulla-regia-villas.jpg` vs after `attraction-zaghouan-desktop.jpg` | The Ong Jemel tour photo is a camel near the area, not the film set. No licensed replacement was found. | Partly done (one photo) |
| Replace the wrong Monastir marina photo with a verified, licensed image | Replaced with Commons "PortPlaisanceMonastir.JPG" (Citizen59, CC BY-SA 3.0). | before `photo-monastir-marina.jpg`; `ASSET-SOURCES.md` | none | Done |
| VIP section: no yacht beside a cultural price example | The VIP example uses a cultural trip and photo. | after `home-vip-desktop.jpg` | none seen | Done |
| No generic copy; no redesign | Only copy and ordering changed; no layout or design-token changes. | diff | none | Done |

## 5. Data consistency

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| Attraction photos | Corrected the Zaghouan, Tunis and Bulla Regia covers. Removed 3 gallery entries that repeated the cover. | `ASSET-SOURCES.md` | Ong Jemel (see above) | Partly done |
| Duration labels | Fixed two labels (Kairouan half day: 5 h 45; Sahel tri-city: 6 h). 48 differences between the timetable and the duration are by design: the label uses the main hub, and each tour page shows the timetable per hub. | data | The slug `carthage-sidi-bou-said-half-day` names a 8.8 h trip. The label is right; the URL was kept so links still work. | Done |
| Contradictory child pricing | `CHILD_RATES_CONFIRMED = false`. No child figure or discount is shown anywhere. Every place says "child rates are confirmed with your quote". | unit `pricing.test.ts`; after `tour-booking-child-desktop.jpg`, `planner-children-mobile.jpg` | The operator still has to give the child rule (see Client confirmations). | Done, operator input needed |
| Pickups | 0 mismatches between pickup points and departure cities. | script check | none | Done |
| Departure compatibility | The planner refuses trips that cannot run from the stay city or during the stay. | e2e | none | Done |
| Unrealistic timing | Drive times were checked on OSRM in round 1. Overlapping trips can no longer be booked on the same day. | e2e | none | Done |
| Translations | All new copy exists in English and Polish. The Polish mobile bar was fixed. | e2e `i18n-vip`; after `circuits-cards-pl-tablet.jpg` | none seen | Done |
| Duplicates | Two Hammamet & Nabeul trips are close to each other; the Korba version is on request. | doc | The operator decides whether to keep both. | Done, operator input needed |
| Unsupported accommodation or meal promises | Removed "guaranteed" solo tents and the boutique, en-suite, astronomer and vehicle-model claims for the private camp. | data diff | none | Done |
| Map endpoints | Every circuit starts and ends at the guest's hotel or the airport, as round 1 set up. | e2e `carrefour-journeys` | none | Done |
| Standard and VIP both per person | Labels say "/ person" everywhere. | e2e | none | Done |
| Unapproved programmes marked as proposed, price on request | 14 programmes are `sample-unconfirmed`. They show the "Proposed" badge and "price on request". | after `circuit-long-days-desktop.jpg` | none | Done |

## 6. Visual and functional checks

| Requirement | What was built | Evidence | Remaining problems | Status |
|---|---|---|---|---|
| Homepage in each season | Summer, spring and winter, desktop and mobile | `after/home-*` | Autumn uses the winter copy and photos, so it was not shot separately. | Done |
| Excursions and circuits catalogues | Desktop and mobile | `after/excursions-*`, `after/circuits-*` | none | Done |
| Short and long circuit pages | Desktop and mobile | `after/circuit-*` | none | Done |
| Planner: empty, one trip, several days, conflicting/incompatible | Desktop, tablet and mobile | `after/planner-*` | none | Done |
| Standard/VIP choice; quote and booking flows | Desktop and mobile | `after/tour-vip-mobile.jpg`, `after/tour-booking-child-desktop.jpg`, `after/planner-request-sheet-*`; e2e `platform`, `planner-booking` | none | Done |
| Desktop, tablet and mobile, in English and Polish | Polish is covered by the tablet circuit cards, the planner children view and e2e `i18n-vip`. | as listed | Not every view was shot in Polish; the remaining Polish views are covered by e2e text checks only. | Partly done |
| Before/after of the specific problems | 14 before images (planner, hero, catalogue, three photos) paired with after images of the same views | `before/` | There are no before images of the tour booking module. The stray "Children 1 × €0" row was found and fixed during this review. | Done |
| Inspect the deployed Vercel preview | See the final report: the preview URL and what could be checked remotely | PR #1 | Depends on preview access (Vercel Authentication) | See report |

## 7. Scope limits respected

No redesign, admin panel, CRM, real payments, invented approved prices or availability, copied competitor text or photos, or production deploy. Nothing was merged to `main`.
