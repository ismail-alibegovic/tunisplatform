# Adaymore: client requirements delivery

Branch `feature/circuits-tailor-made`, started from `feature/visual-refinement` at `18e75dc`. Production (`main`) is unchanged.
All bookings and enquiries are simulated: they stay in the visitor's browser, nothing is sent and nothing is paid.

## 1. Requirements checklist

| # | Requirement | Where to see it | State |
| --- | --- | --- | --- |
| 1 | Booking button inside the price estimate | `/en/build-your-trip`, under the total: "Request booking" | Done |
| 2 | "Request a quote" when a price is missing or days clash | Same button | Done |
| 3 | Straight to the request, without saving first, with the whole plan kept | Opens over the page. Dates, people, hotel and excursions come along. Back closes it and keeps what was typed | Done |
| 4 | Phone bar with total and main action | Planner on a phone, above the bottom navigation. It steps aside when the price button or the form is on screen | Done |
| 5 | Book in the header opens the current plan | Header reads "Book my plan" while a plan exists | Done |
| 6 | Empty plan, missing details, clashing days | Empty plan points to the excursions. Missing details move to the first empty field. Clashing days are explained and noted in the request | Done |
| 7 | Circuits in their own section, by length | `/en/circuits`, 2 to 7 days | Done, no six-day route exists (see 7) |
| 8 | Circuit page: photo, map, day by day, included, Standard and VIP, season, price, booking | `/en/circuits/seven-day-north-to-south-grand-circuit` | Done |
| 9 | Unconfirmed details marked | Notice on the list, on each circuit and beside each night | Done |
| 10 | Tailor-made request | `/en/tailor-made`, three short steps | Done |
| 11 | Hotel holiday and complete journey kept apart | Homepage, menu, `/en/tailor-made` | Done |
| 12 | Clear main action on every journey | See the matrix below | Done |
| 13 | English and Polish | Every new page, button, error and receipt | Done |
| 14 | Existing features kept | All earlier browser tests still pass. Two were edited, see 4 | Done |
| 15 | Separate preview, production untouched | Branch preview on Vercel | Done. Testing the preview itself needs access, see 7 |

## 2. Functionality matrix

| Page | Main action | With a price | Without a price |
| --- | --- | --- | --- |
| Homepage | Find an excursion; See the circuits | Book on each card | Request a quote |
| Catalogue, VIP list | Text link under each card | Reserve excursion | Request VIP quote |
| Excursion | Booking card and phone bar | Book | Request a quote |
| Circuits list | See the circuit | Price beside the button | Same |
| Circuit | Panel beside the text, bar on phones | Request booking | Request a quote |
| Plan Your Own | Inside the price card, phone bar, header | Request booking | Request a quote |
| Tailor-made | Start your request | – | Price on request |
| Saved | Book, or request a saved plan | Book | Request a quote |
| Comparison | Button under each column | Book | Request a quote |
| Map | Button under the price of the chosen trip | See dates and book | Request a quote |

A circuit request and a tailor-made request use the same request service as the planner. "Make it my own" on a circuit opens the tailor-made form with the length and places already filled in.

## 3. What was taken from the references

| Reference | Lesson used |
| --- | --- |
| Xperience Tunisia | Multi-day tours have their own place in the menu. Length and price are read in one line |
| Départ, sur mesure | Short form, four plain steps from idea to departure, "personalise" next to the price |
| Départ, Grand Tour | Each day names its places, distance, driving time and night. Ours folds, so the page stays short |
| Tripset and Luxury Travel concepts | Wide opening photo with one featured route |

No text, photos, ratings or reviews were copied.

## 4. Also corrected

- The planner put two excursions on the same day although other days were free. It also skipped the first possible departure. Each trip now gets its own day.
- The planner told visitors to move part of a day that held a single long excursion. It no longer does.
- "~8,8333 godz." is now "~9 godz.".
- The Sahara page said "two to five days" but lists only two-day trips.
- The empty checkout page had no main heading.

Two earlier tests were edited. The one that required circuits to be hidden now requires that they stay out of the short-excursion catalogue and appear once, at their own address. The free-day test relied on the weekday it was run on; it now picks an open day.

## 5. Tests

| Check | Result |
| --- | --- |
| TypeScript, ESLint, production build | No errors. The build shows one older warning about how data files are read |
| Unit tests (Vitest) | 121 of 121 (110 before) |
| Browser tests (Playwright, Chromium) | 113 of 113 (84 before), run twice |
| 30 pages, English and Polish, at 320, 360, 375, 390, 430, 768, 1024, 1280 and 1440 px | 540 views, no sideways scrolling, no cut-off buttons or headings |
| Map tiles blocked | Circuit page and its request still work |
| Plan PDF and share link | Downloaded and read in both languages; link reopens the plan without the hotel name |

New tests: `e2e/planner-booking.spec.ts`, `e2e/journeys.spec.ts`, `src/lib/__tests__/journeys.test.ts`.

All of this ran against a local production build, in Chromium only. Real iPhones and Safari were not tested.

## 6. Performance

390 px phone, slow 4G, processor four times slower, middle value of five runs.

| Page | Main content visible, before → after (ms) | Scripts (KB) | Total (KB) |
| --- | --- | --- | --- |
| /en | 1692 → 1668 | 299 → 311 | 900 → 905 |
| /pl | 1692 → 1676 | 299 → 311 | 920 → 925 |
| /en/tours | 2040 → 2040 | 359 → 371 | 985 → 1000 |
| Excursion (El Jem) | 1904 → 1924 | 362 → 374 | 804 → 819 |
| Planner | 1336 → 1344 | 338 → 359 | 785 → 815 |
| /en/vip | 1916 → 1904 | 321 → 334 | 723 → 738 |
| /en/circuits | new: 1944 | 323 | 779 |
| Seven-day circuit | new: 1900 | 339 | 699 |
| /en/tailor-made | new: 1136 | 319 | 650 |

Layout shift is 0 on every page. No dependency was added.

## 7. Remaining limitations

- **Preview access.** Branch previews sit behind the Vercel login, so the deployed preview was not tested from the outside.
- **Six days.** There is no six-day route in the data and none was made up. The page offers a tailor-made request for six days instead.
- **Circuit content is a proposal.** Routes, prices, departure days, hotels, meals and vehicles come from demo data. See `CLIENT-CONFIRMATIONS.md`.
- **Circuits cannot be added to a day plan.** They replace a hotel stay rather than fit into one. Saving and comparing circuits came later, see `FINAL-REFINEMENT.md`.
- **Sent requests show only a reference, a date and a length.** They are listed on the planner page in the same browser. Their details cannot be opened again, because there is no back office in this phase.
- **Map tiles** come from the public OpenStreetMap server. A provider is needed before launch.

## 8. Screenshots

`docs/screenshots/client-requirements/` holds each new view as `-desktop`, `-mobile` and `-mobile-pl`. `before-after/` shows the previous version on the left and this one on the right for the homepage, catalogue, VIP page and planner.
