# Adaymore: visual refinement

Branch `feature/visual-refinement`, started from `feature/customer-experience` at `3c92977`.
This phase changes how the site looks and how information is presented. Data, prices, booking rules, routes and features stay as they were.

## 1. What the references do well

Nine attached images were studied. The two Dribbble links return an empty page to automated readers, so those two could not be viewed. The three named concepts (Meridia, Norway, Go Travel World) came without links; their qualities are taken from the brief.

| # | Reference | Why it looks professional | What we use |
| --- | --- | --- | --- |
| 1 | Resort app, purple | One large photo card carries title, place and price. Everything else is small. | One lead card, then small ones |
| 2 | Prague trip app | A trip is photos on a vertical line. The map uses the same numbers. | Planner days and detail itinerary |
| 3 | Iceland itinerary | Map on one side, one stop at a time on the other, nothing else. | Map and stops side by side |
| 4 | Roamora app | Photos run to the top of the screen. The sheet overlaps the photo. Dark floating tab bar. | Detail page on phones, tab bar |
| 5 | Aurelia cruises | The headline sits in open sky. The ship is never covered. The search bar is one quiet row across the lower edge. | Homepage hero and search |
| 6 | TripGlide | Dark pill tab bar, round icon buttons on the photo, one meta line under a title. | Tab bar, cards, save button |
| 7 | Aventra tour page | Five-photo mosaic, facts in one hairline row, price card beside the text. | Detail page on desktop |
| 8 | Nusa Penida | Three facts with icons and hairlines, then a photo strip. Price stays in the bottom bar. | Key facts, booking bar |
| 9 | Green itinerary app | Serif second line in the headline, days as numbered steps with small photos. | Planner days |

Shared principles:

1. The subject of a photo is never covered. Text sits where the photo is empty.
2. One element leads each screen. The rest is clearly smaller.
3. Hairlines and space separate facts. Boxes are kept for things you press or fill in.
4. Controls share one height, one radius and one label style.
5. A card says four things at most: where, what, how long, how much.
6. On a phone, photos run wide, rows scroll sideways and actions stay near the thumb.

Not used: purple and green palettes, star ratings, review counts, "top seller" labels, crossed-out prices and AI assistants. Adaymore has no verified data for them, or they belong to another brand.

## 2. Audit of the starting point

Captured in Chromium at 390 and 1440 px, 23 pages. No horizontal overflow on any page.

Worth keeping: the large typographic category list, the arch frame, the day line, the Sahara section, the uneven "Handpicked" layout and the wordmark in the footer.

General weaknesses:

- Photos covered by heavy dark gradients.
- Bordered boxes inside bordered boxes.
- The notes "Illustrative times" and "Demo rates" repeated on every card.
- Native select arrows and five different field styles.
- Long pages on phones: the homepage was 14,986 px and an excursion page 15,237 px.

## 3. Improvement matrix

| Page | Weakness | Improvement | Principle |
| --- | --- | --- | --- |
| Header, phone | Two heavy circles beside the logo | Compact bar with the logo, Book and a quiet menu button | 2 |
| Tab bar | Flat strip, weak active state | Floating petrol bar with a filled active tab | 4, 6 (refs 4, 6) |
| Footer | 27 links in a tall list on phones | Link groups open on tap on phones | 2 |
| Home, hero | Dark overlay, search form as a tall box of eight fields | Headline in the sky, fort in full light, search as one row on the photo edge | 1 (ref 5) |
| Home, discovery | Eight small arches and four equal tiles say the same thing twice | Staggered arch row, then the four ways to travel as one typographic row | 2, 3 |
| Home, seasons | Box with four equal cards | Photo spread with temperatures and a list of four trips | 1, 5 |
| Home, short days | Toolbar looks like a dashboard | One line of controls above the chart | 3, 4 |
| Home, VIP | No photography, only price boxes | Large photo with the two prices overlapping it | 1, 2 |
| Home, guide | The digital guide is not introduced | New photo-led section with regions | 2 |
| Home, team | "Portrait to follow" dominates | Guides as a compact list with languages | 2 |
| Home, end | Contact band directly above a second call to action | Contact becomes part of the close, and the footer opens with links | 2 |
| Catalogue | Filter area reads as a form. Cards repeat notes. | Quiet filter bar, photo-led cards, one note per page | 3, 5 |
| Excursion | Text before photos, tier boxes, repeated sections | Photo first, sheet overlaps it on phones, facts in a hairline row, long parts fold | 3, 6 (refs 4, 7, 8) |
| Comparison | Plain table, no visible difference | Photo heads that stay in view, lowest price and earliest return marked | 2 |
| Planner | Numbered headings, stacked fields, 40-row picker | Trip frame in one bar, days on a line with photos, photo cards to pick from | 4 (refs 2, 9) |
| Map | Street-map colours clash with the palette | Map tiles toned towards sand and petrol | 2 |
| Guide | Opens with text only | Photo opening, places as a photo grid by region | 1 |
| Saved, FAQ, contact, booking | Generic boxes | Shared page opening, shared empty state, shared fields | 3, 4 |
| Collections | Two-line titles too loose on photos | Tighter title style | 4 |

## 4. What changed

- **Shared design.** One field, one label, one pill button, one hairline, one panel (no border, large radius) and one note per section. They now run through every page, including the booking steps, the voucher and "My booking".
- **Homepage.** The fort stands in full light with the search across the lower edge of the photo. Seasons, VIP and the Tunisia guide each have their own photo-led section.
- **Catalogue.** A quiet filter bar, then photo cards with place, length, price and the line that shows the day.
- **Excursion page.** Photos first, four facts, booking beside the text, then map and stops side by side. Practical details fold.
- **Comparison.** Photo and name stay in view. Lowest price, shortest and longest trip and earliest return are marked from the catalogue data.
- **Planner.** Trip details in one bar, a compact photo picker and a day-by-day line in the same colours as the map.
- **Guide, FAQ, contact.** The guide opens with a photo and its topics fold. FAQ topics sit beside the questions.
- **Small corrections found on the way.** Country in the booking form was labelled "optional" although it is required. The planner no longer offers to move the first day to "Day 0". Suggested new dates in "My booking" are written as dates, not as codes.

## 5. Page length (px)

| Page | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Home | 14,986 | 15,060 | 14,525 | 15,690 |
| Catalogue | 22,568 | 20,166 | 13,955 | 12,312 |
| Excursion (El Jem) | 15,237 | 12,372 | 10,765 | 8,926 |
| Comparison | 5,311 | 3,355 | 3,730 | 3,263 |
| Planner | 10,131 | 7,960 | 12,241 | 5,994 |
| Guide | 8,944 | 7,119 | 6,739 | 6,351 |

The homepage is slightly longer because the guide section is new.

## 6. Checks

- TypeScript, ESLint and the production build: no errors.
- Vitest: 110 of 110. Playwright: 84 of 84 (81 earlier tests, unchanged, and 3 new ones in `e2e/visual-refinement.spec.ts`).
- 25 pages in English and Polish at 320, 360, 375, 390, 430, 768, 1024, 1280 and 1440 px (450 views): no sideways scrolling.
- The booking flow was walked from excursion to voucher on phone and desktop, including a declined payment.

## 7. Performance

Local production build, 390 px phone, slow 4G and a four times slower processor, middle value of five runs.

| Page | Main content visible, before → after (ms) | Layout shift | Scripts (KB) | Total (KB) |
| --- | --- | --- | --- | --- |
| /en | 1692 → 1692 | 0 → 0 | 296 → 299 | 953 → 900 |
| /pl | 1676 → 1692 | 0 → 0 | 296 → 299 | 973 → 920 |
| /en/tours | 2028 → 2040 | 0 → 0 | 357 → 359 | 877 → 985 |
| Excursion (El Jem) | 1896 → 1904 | 0 → 0 | 360 → 362 | 836 → 804 |
| Planner | 1332 → 1336 | 0 → 0 | 335 → 338 | 795 → 785 |
| /en/vip | 1924 → 1916 | 0 → 0 | 319 → 321 | 719 → 723 |

The catalogue loads about 80 KB more photos because its cards are larger. No dependency was added.

## 8. Screenshots

`docs/screenshots/visual-refinement/` holds `<page>-mobile|desktop-before|after.webp` for 23 pages, and after-only images of three Polish pages and three booking steps. Long pages are cut after about 3,000 px.

## 9. Remaining limitations

- The two Dribbble references could not be opened by an automated reader.
- Portraits of the two guides are missing. Their cards still show initials.
- Prices, times and availability are demo data, and each section says so once.
- The base map shows place names in the local script. Our own labels are in English or Polish.
- At 320 px, two labels in the homepage row "VIP excursions" come within a few pixels of the edge of their cell.
