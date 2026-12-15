# Adaymore: UX simplification audit

Branch `feature/ux-simplification`, started from production `main` at `bd8377a`.
Production is unchanged. Nothing here goes to production until it is approved.

The audit was done on the live site (https://tunaya-tunisia-demo.vercel.app/) in a real browser (Playwright Chromium, iPhone-size 390 × 844 and desktop 1440 × 900), walking each journey as a first-time visitor. Counts below are measured by script. Human task times were **not** measured: there were no test participants, and timing a script says nothing about how long a person takes.

Screenshots: `docs/screenshots/ux/before/` (production before the change) and `docs/screenshots/ux/after/` (this branch).

## 1. Findings

Severity: **High** misleads or blocks a customer; **Medium** adds a step, a decision or confusion; **Low** wording or polish.

| # | Where | Finding | Severity | Done |
| --- | --- | --- | --- | --- |
| 1 | `/en/tours/camel-caravan-sunset-experience` (and checkout for it) | The excursion leaves at 15:30, but "Hotel pickup" and every pickup area say "06:15 – 09:15". A data check of all 46 excursions found this is the only one: 11 pickup areas in 5 towns show a morning window next to an afternoon departure | High | Yes. A window that cannot fit the departure is not shown; the page says the time is confirmed with the booking. No time was invented |
| 2 | Checkout, step 1 | "Children under 3 travel free" next to "Infants: Under 2 (lap/seat)" reads as two different rules. Pricing treats every infant as free | High | Yes. Infants now read "Under 2 · free" |
| 3 | Checkout, steps 5 and 6 | How to pay (full, deposit, pay later) is asked on the summary step and again on the payment page | Medium | Yes. Asked once, on the payment page |
| 4 | Checkout, step 3 | A whole step for optional companion names, nothing required on it | Medium | Yes. Folded into the contact step as an optional, collapsed section. Steps 7 → 6 |
| 5 | Checkout, step 5 | Promo code field and the codes themselves shown to everyone | Low | Yes. Behind "Have a promo code?", opens by itself once a code is in use |
| 6 | Checkout, all steps | Developer wording: "Sandbox Test Instrument", "Read-Only Test Display", "Choose a Demo Outcome to Test", "Hotel & Pickup Logistics", "Price Breakdown, Promo Code & Conditions", "Step 06 · Sandbox simulation", Title Case buttons ("Continue to Customer Information") | Medium | Yes, English. Demo notices kept, in plain words |
| 7 | Excursion page, catalogue, sheet, header | One action, four names: "Plan this day" (phone bar), "Reserve excursion" (cards), "Continue to Booking" (sheet), "Book" (header). "Plan this day" also sounds like the planner | Medium | Yes. "Book" / "Book excursion" / "Continue to booking"; Polish "Zarezerwuj" |
| 8 | Planner name | "Plan your own" (menu), "Build your trip" (homepage, breadcrumb), "Multi-day planner" (tab), "Design your own adventure" | Medium | Yes. "Plan your own" everywhere; the tab is "Excursion plan". The phone tab bar keeps "My trip" |
| 9 | Homepage | 18 sections, 16,094 px tall on a phone. Excursions listed four times (season, short days, map, picks), filters three times (search card, "Where are you staying", map), categories twice ("Find your kind of day", "What are you in the mood for"), the planner pitched three times | Medium | Yes. Removed the map block (the same map is on `/map`), the second category list, the collection tiles (in the menu) and the four-day planner example. Client-requested blocks (trip paths, hotel versus whole country) kept |
| 10 | Footer, every page | "Bosanski (soon)", "Français (soon)", "Deutsch (soon)", "Italiano (soon)": placeholders with nothing to do | Low | Yes. Only live languages are listed |
| 11 | Planner | With nothing planned, a quote form with four required fields already shows at the bottom | Medium | Yes. It appears once something is in the plan |
| 12 | Planner, phone | Empty plan says "pick any excursion on the left"; on a phone nothing is on the left | Low | Yes |
| 13 | Planner | "Country" picker with one choice (Tunisia) | Low | Yes. Hidden while there is only one country |
| 14 | Planner | Wording such as "save a simulated quote", "Illustrative Subtotal", "itemised per-person rates and an illustrative EUR subtotal", "06:00–22:00 hotel day" | Low | Yes |
| 15 | Excursion page | "Map: OpenStreetMap, routing: OSRM." under the map, which already carries the credit | Low | Yes |
| 16 | Excursion page, "When it runs" | Two notices in a row saying the season is not confirmed | Low | Yes. The general one is shown only when the excursion's own note does not already say so |
| 17 | Excursion page, details | "Weather note: Moderate" does not say what is moderate | Low | Yes. "Weather dependence: Moderate" |
| 18 | Excursion page | Title Case headings ("What's Included", "Optional Extras") next to sentence case everywhere else | Low | Yes |
| 19 | Checkout, step 2 | Nationality is required. It is not needed to run a demo excursion, but an operator may need it | Medium | No. Commercial decision, added to the confirmation register |
| 20 | Checkout summary | "Due now" (deposit) is shown in the side summary before the visitor chooses how to pay | Low | Partly. The phone bar on the summary step now shows the total. The side summary row is unchanged |
| 21 | Catalogue and search | No date filter in the catalogue; date sits under "More filters" in the homepage search | Low | No. Adding a filter is a new feature; the town, length and return-time filters already work |

Data check of all 46 excursions: child prices are exactly half the adult price on every variant, durations match the times, no titles repeat and every excursion has photos. Only finding 1 came out of the data.

## 2. Measured before and after

Before: production (`bd8377a`). After: this branch, production build run locally. Phone size 390 × 844, English, Chromium. Counted by script (visible elements only).

| Measure | Before | After |
| --- | --- | --- |
| Homepage sections | 18 | 14 |
| Homepage length on a phone | 16,094 px | 12,497 px (−22%) |
| Homepage words | 1,697 | 1,069 (−37%) |
| Homepage buttons / links | 56 / 68 | 18 / 55 |
| Times excursions are listed on the homepage | 4 | 3 |
| Filter blocks on the homepage | 3 | 2 |
| Category lists on the homepage | 2 | 1 |
| Checkout steps shown ("Step x of y") | 7 | 6 |
| Clicks from an excursion to the payment page (scripted, demo guest filled) | 9 | 8 |
| Required fields to book an excursion | 6 | 6 (unchanged, see finding 19) |
| Times "how do you want to pay" is asked | 2 | 1 |
| Fields on the summary step | 5 | 2 (promo code behind a link, terms box) |
| Words on the summary step | 308 | 222 |
| Planner, empty: fields shown / required | 13 / 4 | 6 / 0 |
| Planner length on a phone, empty | 6,452 px | 5,112 px |
| Names for "book this excursion" | 4 | 2 ("Book", "Continue to booking") |
| Names for the planner | 4 | 1, plus "My trip" in the tab bar |
| "Coming soon" languages in the footer | 4 | 0 |
| Excursions showing a pickup time that contradicts the departure | 1 (11 pickup rows) | 0 |

Navigation menus, the tab bar and the number of pages are unchanged.

## 3. Not changed on purpose

- The phone layout, the tab bar, the booking sheet, colours, type and photography.
- Every demo notice that says prices, times and availability are unconfirmed.
- Commercial information: prices, pickup windows that fit, departure days, inclusions.
- Trip paths and the "a day out, or the whole country" split on the homepage: both were client requests.
