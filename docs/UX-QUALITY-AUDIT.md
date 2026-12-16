# UX and product quality audit

Branch `feature/catalogue-ux-quality`, 16 December 2026. The visual identity and the approved mobile layout are kept: same colours, type, cards, bottom navigation and hero. Changes are about density, order, wording and correctness.

Screenshots: [screenshots/catalogue-ux/](screenshots/catalogue-ux/) (`before/`, `after/`, `journeys/`). Planner details: [PLANNER-CORRECTIONS.md](PLANNER-CORRECTIONS.md).

## Pages checked

15 pages at 1440, 820 and 390 px, before and after, on a production build: home (EN, PL), circuits (EN, PL), a circuit page, compare, experiences, guide, map, my booking, planner, saved, tailor-made, a tour page, VIP. All returned HTTP 200 with no horizontal overflow at any width.

## Findings and what was done

### Circuits catalogue

| Finding | Done |
|---|---|
| Cards were tall: full titles over three or four lines, a long route list, a wide "lead" card. The desktop page was 10,027 px high | Compact cards: short title (text before the colon, full title kept as the link's tooltip), nights shown once, the route clamped to two lines, one signature line taken from the first highlight. Two cards to a row from 768 px, image beside the text from 1280 px. The lead card is gone. Desktop page height is now 6,912 px |
| Length filter was a select, season a second style of button | Both are the same pill rows; they scroll sideways on phones and wrap on larger screens |
| Collections sat open above the results | Moved into "More choices". The panel opens on its own when the link carries such a choice; "Clear choices" closes it |

### Homepage

| Finding | Done |
|---|---|
| The search showed season, return time and interest by default on desktop, pushing the main fields apart | City, length, date and party stay visible. The three others sit behind "More filters" on every screen. The mobile pattern is unchanged |
| "Short escapes", "Hidden gems" and "Sahara" used photos that did not show the theme | Hammamet medina lane, Zriba ochre mosque and the Douz dunes |
| The VIP comparison used the yacht photo, which read as generic stock | El Jem amphitheatre; the yacht stays only as the small VIP icon |
| "Circuits of three to seven days" (EN and PL, twice each) | Corrected to three to eleven days |
| "Demo child fare: half price up to age 12" did not say that under-3s are often free | Added "under 3 free on many trips" (EN and PL) |

### Planner

Twelve corrections; see [PLANNER-CORRECTIONS.md](PLANNER-CORRECTIONS.md). In short: the holiday dates no longer move, multi-day trips are placed over free days only, conflicts and fixes sit beside each item, alternatives must be related, each day is labelled, the under-3 rule is applied per excursion, the request button sits under the total and the sticky column no longer hides it.

### Editorial

| Finding | Done |
|---|---|
| Badges "Check Schedule First", "Operator Quote Required" (title case, operator jargon) | "Check the dates first", "Needs a quote" |
| A new circuit's included list said "per vehicle", which reads as a price unit | "Four-wheel drives with driver-guides, six seats in each" |
| A new circuit's FAQ mentioned Djerba | Removed; a unit test now rejects Djerba or Zarzis anywhere in a circuit's text except its source links |

### Build and code health

| Finding | Done |
|---|---|
| Turbopack warned about tracing the whole project (`localizeData` read files with `fs`) | Polish overlays are imported statically |
| Next warned about the workspace root (two lockfiles) | `turbopack.root` set in `next.config.ts` |

## Ten customer journeys

Run on the production build at 1440, 820 and 390 px (30 runs). Every run: HTTP 200 on each page, no page errors, no horizontal overflow, bottom navigation present on phones.

| # | Journey | Result |
|---|---|---|
| 1 | Summer family in Monastir, 2 adults 2 children | Summer page, then excursions from Monastir with the party carried over |
| 2 | Couple in Hammamet, half day | Half-day list from Hammamet |
| 3 | Multi-day from Tunis | 20 of the 21 routes start from Tunis |
| 4 | Autumn cultural week | 20 routes in autumn; the new 8-day Roman North-West page opens |
| 5 | Winter Sahara with a camp night | 9 routes; the new 5-day troglodyte programme opens |
| 6 | Comparing two long circuits | 11-day Classic Grand Tour beside the 8-day Roman North-West |
| 7 | Customising a circuit with beach nights | Two beach nights added; "Original route" stays beside the changes |
| 8 | Overlapping dates | Conflict shown beside the moved item with one fix: move to Sat 26 Dec, inside the stay |
| 9 | VIP | VIP page and the private yacht day |
| 10 | Polish user on a phone | Home, circuits and planner in Polish; none of the new English planner strings leak through |

## Acceptance round, 16 December 2026

The full requirement list is in [ACCEPTANCE-MATRIX.md](ACCEPTANCE-MATRIX.md). Main changes:

- **Planner:** rebuilt, see [PLANNER-CORRECTIONS.md](PLANNER-CORRECTIONS.md).
- **Child pricing:** neutral everywhere. The stray "Children 1 × €0" row in the tour booking module is fixed.
- **Seasonal home page:** the hero headline, support line, button and photo follow the season, and the cool-season picks and rails come first from autumn to spring.
- **Photos:** corrected for Monastir marina, Bulla Regia, the Zaghouan temple and the Tunis medina.
- **Circuits catalogue:** unique covers, shorter titles, nights and accommodation type, "Best in …", and seasonal collections.

## Still open

| Item | Why it is open |
|---|---|
| The `monastir-marina` photo shows trees and buildings, not a marina | Caption and image do not match. Needs a correct photo; not replaced here to avoid using an unverified image |
| Child age bands: most of the site says "0–12 half price"; the planner separates under-3s | The rule itself is unconfirmed (CC-U1). The copy will be aligned once the operator decides |
| Full-page phone screenshots show the sticky header and bottom bar part-way down | A screenshot artefact of fixed elements, not a layout fault; checked on viewport screenshots |
| One WebKit test (`i18n-vip`) timed out at 90 s once during an earlier full parallel run; it passed alone and in the final full run | Load-sensitive on this machine; watch it in CI. Test not changed |
| Polish copy on the two new circuits | Written for this branch; needs a native review like the rest of the Polish text |
