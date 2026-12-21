# Djerba: Tours Sans Soucis inventory, price comparison and hotel pickup coverage

> **Update, 21 December 2026 (final operator update).** Seven products now: the operator set
> EUR 45 for the crocodile park and EUR 35 for the cultural day (no crocodile park, no
> longer "private"), and a Tataouine & Chenini day was added on request. The current decision
> matrix is in `docs/FINAL-OPERATOR-UPDATE-2026-12.md`; the tables below are the earlier snapshot.

## Second review, 21 December 2026 (acceptance audit)

**Decision: no new Djerba product, variant or price.** The catalogue stays at seven Djerba
products. The inventory still cannot be proven complete.

**Sources tried.** `tours-sans-soucis.com`: DNS failure, then HTTP 502. GetYourGuide
supplier page 410907 and its listings: HTTP 403. easyJet holidays: 404. Musement: redirects
to a general page. Expedia: HTTP 429. No block was bypassed. What follows comes from
public search-index snapshots, which sometimes contradict each other.

| Listing | What the snapshots show | Compared with our product | Decision | Missing |
|---|---|---|---|---|
| t812375 Tataouine, Chenini & sunset at desert | Names Tours sans soucis. Causeway, salt lake, Ksar Hadada, lunch, sunset ending | Same route as `djerba-tataouine-chenini-berber-villages-day`; the sunset ending differs | Pending as a variant | Departure and return time, EUR adult price |
| t871495 Berber villages and desert sunset | 8 h, dinner under the stars, optional camel ride. Provider differs between snapshots | Different: evening programme with dinner | Pending | Provider, stops, times, EUR price |
| t804674 Sunset, Matmata, Tataouine & Star Wars 4x4 | Provider named once. 10 h, from USD 115 | Different from the Ksar Ghilane 4x4 day (about 13 h): other route and time of day | Pending | Stops, meals, EUR price and unit |
| t813882 Sunset & sunrise desert tour with tent night | Provider named. 4.8 (373 reviews), from USD 115 to 144 | Different from both two-day trips: one tent night, sunset to sunrise | Pending | Departure time, dinner and breakfast, accommodation, EUR price |
| t1135082 Star Wars and sunset | 10 h | Probably the same service as t804674 | Pending | Provider, stops |
| t1362227; t1051007 (private 4x4 with lunch) | Title only | Unknown | Pending | Provider and programme |
| t1065335 | Benneji Travel Djerba | - | Excluded: other operator | - |
| Musement 489673, 489426, 494810, 489319, 494812, 494808, 489501, 489504 | From GBP 70 to EUR 118, 9 to 24 h | Overlap with the southern routes | Pending | Provider is not named |
| Expedia a51911532, a51770382, a52581772, a52127827, a52153567 | EUR 49 to 99 where in euro | Overlap with the southern routes | Pending | Provider is not named |
| Expedia a51690995 (pirate boat); quad, buggy, jet ski, SUP, dolphin boat and Swin-car listings | - | - | Excluded by the brief | - |

The earlier report called the sunset 4x4 and the tent night "variants". The snapshots do not
support that: their times, length and meals differ. They are separate services that wait for
the supplier's programme.

**Prices.** No EUR adult price from the supplier could be confirmed, so the "EUR 10 less"
rule was applied to nothing. EUR 49, 80, 89 and 108 stay unapproved candidates. The only
Djerba prices on the site are the operator's own: EUR 35 (cultural day) and EUR 45
(crocodile park).

## First review

Prepared 21 December 2026 for the "Djerba offer completion and hotel pickup system"
release (baseline `7b411a7`). It supersedes the three-product list in
`docs/DJERBA-SUPPLIER-RESEARCH.md`.

## What could and could not be verified

* The supplier's profile page, `https://www.getyourguide.com/en-gb/tours-sans-soucis-s410907/`,
  and every listing page return **HTTP 403** to automated access. That is bot protection,
  and it was **not** bypassed (no browser spoofing, no proxy rotation, no scraping service).
* The listings below were therefore identified from public search-index snapshots of the
  listing pages, which show the activity provider, itinerary, duration and review counts.
  Snapshots show **USD**, never EUR, and the pricing unit is often unstated.
* Consequences:
  1. **The inventory cannot be proven complete.** The profile page's pagination, variants
     and any listing that never appeared in a search snapshot could not be enumerated.
  2. **No EUR price was verified**, so no EUR 10 reduction was computed. Every Djerba
     product is **on request** and shows no price. This follows the rule "do not invent
     prices; if a price cannot be verified, document the missing information".
* The operator can unblock both points by supplying the profile's listing table and the
  EUR prices (with unit, group size, date and inclusions), or by granting the site's
  permission for a read.

## Included (six products)

Provider evidence is the activity-provider line in the index snapshot. Prices are the
unverified USD snapshots, for reference only.

| Slug | Listing | Type | Duration | Unit | Provider evidence | USD snapshot |
|---|---|---|---|---|---|---|
| `djerba-crocodile-park-heritage-museum` | t869054 | Sightseeing, group | 3 h 30 m window | per person | Names Tours sans soucis (4.9, 34 reviews) | 26 to 29 |
| `djerba-hidden-gems-half-day` | t805773 | Cultural half day, group | 5 h 30 m window | per person | Names Tours sans soucis | 41 |
| `djerba-cultural-and-berber-heritage-day` | t1068195 | Cultural day, **private** | 8 h | unit to confirm | Names Tours sans soucis | 103 to 141 (snapshots disagree) |
| `djerba-ksar-ghilane-matmata-jeep-day` | t804696 | Desert 4x4 day, group | about 13 h | per person | "Activity provider: Tours sans soucis" (4.8, 313 reviews) | 67 to 79 |
| `djerba-south-tunisia-two-day` | t1058220 | Two days, one night, group | 2 d / 1 n | per person | Names Tours sans soucis (4.8, 23 reviews) | 133 to 158 |
| `djerba-tozeur-matmata-douz-two-day` | t875556 | Two days, one night, group | 2 d / 1 n | per person | Names Tours sans soucis | none found |

The durations of the two half-day products are the full pickup-to-return window of the
timetable (earliest pickup to latest return), not the length of the activity itself.

## Excluded, with the reason

| Listing | Reason |
|---|---|
| t841243 buggy on beach and off-road | Specialist activity (excluded by the brief). **Removed from every customer-facing surface**, data and translations |
| t804712 quad bike | Specialist activity |
| t811692 pirate boat | Boat trip |
| t1378063 seafood experience | Boat and food activity |
| t817137 Sahara Escape | Provider unverified: one snapshot attributes it to another operator |
| t813882 sunset and sunrise tent night | Provider not verified |
| t875987 Djerba and Zarzis bivouac | Zarzis pickups; Zarzis is not activated |
| t871495 Chenini and Tataouine | Provider not verified |
| t809885 Desert Safari, 3 days | Provider not verified; also a circuit (three days or more) |
| t875481 Douz, Matmata, Toujane jeep | Provider not verified |
| t804674 Sunset, Matmata, Tataouine | Provider not verified |
| t598629, t725203, t1335902, t351936 island tours | Operator unknown |
| t364335, t1382521, t1264708 "Djerba Explore" listings | Other operators |
| t1054570 cooking class | Not an excursion in scope; provider not verified |

A listing is included only when a snapshot **names Tours Sans Soucis as the provider**.
A listing with no provider line, or with another operator's name, is excluded until the
profile page can be read. Additional corroboration of the operator's identity: a tourHQ
profile and registered address in Houmt Souk.

## Price comparison (EUR 10 rule)

The rule: Adaymore price = verified EUR price of the equivalent Tours Sans Soucis unit
minus EUR 10, same unit, same inclusions, same group size and accommodation, never zero
or negative (`src/lib/djerbaPricing.ts`).

| Product | Verified supplier price | Adaymore price | Status | Exact missing information |
|---|---|---|---|---|
| Crocodile Park and museum | none | on request | pending | Adult price in EUR and date from `getyourguide.com/midoun-l126473/djerba-crocodile-park-museum-tour-with-hotel-pickup-t869054/` |
| Hidden gems half day | none | on request | pending | Adult price in EUR and date from `getyourguide.com/houmt-souk-l142890/discover-djerba-s-hidden-gems-half-day-island-adventure-t805773/` |
| Cultural and Berber day (private) | none | on request | pending | EUR price, **unit (per person or per private group) and group size**, from `getyourguide.com/souk-de-houmt-l142890/explorez-djerba-autrement-tour-culturel-et-berbere-excursion-privee-t1068195/` |
| Ksar Ghilane and Matmata 4x4 day | none | on request | pending | Adult price in EUR; lunch and entry inclusions, from `getyourguide.com/matmata-l142646/full-day-star-wars-jeep-safari-ksar-ghilane-matmata-t804696/` |
| South Tunisia two days | none | on request | pending | Adult price in EUR; the night's accommodation (cave dwelling or private tent differ between snapshots), from `getyourguide.com/djerba-l302/djerba-ksar-ghilane-2-day-1-night-tour-in-a-private-tent-with-a-berber-show-t1058220/` |
| Djerba to Tozeur two days | none (no snapshot shows any price) | on request | pending | Any price, in EUR, from `getyourguide.com/tozeur-l115147/from-djerba-2day-tour-to-tozeur-the-mountain-oasis-matmata-t875556/` |

Per-person amounts are never compared with per-group amounts: `proposeDjerbaPrice`
returns "pending / unit-mismatch" for a unit mismatch, and a unit test pins it.

## Hotel pickup system

Source: the operator's `PIKEUP TIME S 2025.doc`, heading "PICK UP TIME DES EXCURSIONS",
footer "PICK UP TIME 2025 / PRIMA TOURS DJERBA". Data: `data/djerba-pickup.json`; loader
and search: `src/lib/djerbaPickup.ts`. The timetable is labelled 2025 and is treated as
operator-supplied reference data, **unconfirmed for the coming season**, so every time is
shown as a *planned* pickup that the guide reconfirms.

* 14 columns of hotels; each hotel takes the time of the column it is printed in. Nothing
  is inferred from geography. The full 9 by 14 matrix is pinned in
  `src/lib/__tests__/djerbaPickup.test.ts`, typed independently from the rendered document.
* **Active: columns 1 to 10, 35 hotels.** The hotel-to-column mapping is preserved
  verbatim (`sourceLabel`), with a display name and spelling variants for search.
* **Held, not offered: columns 11 to 14 (9 hotels).** Columns 11 and 14 contain hotels with
  Zarzis in their names, so Zarzis stays inactive pending explicit authorisation. Columns 12
  and 13 sit in the same contiguous block marked in red in the document and are held with
  them. That grouping is an inference to confirm. Held hotels cannot be searched or chosen.
* **Boat excursion row: never offered.** Kept in the data for completeness only.
* A hotel that is not listed gets **no time**: "your guide will confirm", never a guess.
  A near name (for example "vincci") is suggested, never auto-selected.

### Timetable row to product

| Timetable row | Product | Confidence |
|---|---|---|
| Island Tour, morning and afternoon | `djerba-hidden-gems-half-day` | Probable. The listing mentions pickup in Midoun while the timetable covers every island hotel |
| Djerba Explore, morning and afternoon | `djerba-crocodile-park-heritage-museum` | Itinerary-named (the Lalla Hadria complex) |
| South Tunisia, two days | `djerba-south-tunisia-two-day` | Probable |
| Matmata and Douz | `djerba-tozeur-matmata-douz-two-day` | Probable |
| Ksar Ghilane | `djerba-ksar-ghilane-matmata-jeep-day` | Probable |
| Djerbian Evening | none | No supplier listing found, so **no product was created** |
| Boat excursion | none | Excluded |

The first three early rows (South Tunisia, Matmata and Douz, Ksar Ghilane) carry identical
times, so a row ambiguity cannot change what a guest sees. The private cultural day has no
timetable row: its pickup is arranged with the guide.

### Where the pickup appears

Tour detail (key facts, quick facts, pickup section with a finder), the booking module
(searchable hotel selector, morning or afternoon choice, time card), checkout and the
payment summary, the booking page, the voucher and its downloadable HTML, the regional
price list and weekly schedule (a range, with "exact time for your hotel"), Plan Your Own
(hotel selector, then each excursion's pickup, also written into the request), and the
Djerba page (a pickup finder). All text exists in English, Polish, French, German,
Italian and Bosnian. Circuits of three days or more keep guide-coordinated logistics and
show no hotel times.

## Open confirmations for the operator

1. The profile page's full listing table and the EUR price, unit, group size and date of
   each of the six products (the only way to apply the EUR 10 rule).
2. Whether the listings still excluded for an unverified provider belong to Tours Sans
   Soucis, and whether the profile has listings that never appeared in a snapshot.
3. The footer of the timetable reads "PRIMA TOURS DJERBA", a different name from Tours
   Sans Soucis. Confirm that the schedule applies to this supplier's excursions.
4. Confirm the 2025 times for the coming season.
5. Confirm the row-to-product matches marked "probable", in particular the island tour.
6. Confirm the hotel groupings where the document's layout was read from paragraph breaks
   (for example the Meninx names in column 4). The times do not depend on it.
7. Authorise or keep held columns 11 to 14 (Zarzis hotels), and say why some times in those
   columns are red.
8. A "Djerbian Evening" excursion exists in the timetable but not in the supplier's
   inventory. Say whether to add it.

## Verification results (release candidate)

- `tsc --noEmit`, `eslint`: clean. `vitest`: 19 files, 270 tests passed. `npm audit --omit=dev`: 0 vulnerabilities. `npm run build`: passed.
- Playwright Chromium (desktop): 212/212. Playwright iPhone project (mobile emulation, WebKit-based viewport suite): all passed after `journeys.spec.ts` was updated so the two-day count excludes Djerba island trips.
- Playwright WebKit (djerba, djerba-pickup, catalogue-ux-quality, language-selector): passed. `hydration-locales` on WebKit: 6 of 7 locales pass.
- **Known pre-existing issue, not caused by this release:** WebKit shows React hydration error #418 for the Italian (`it`) locale. It reproduces identically on the previous production build (`7b411a7`). The server HTML and the hydrated page differ in season-dependent homepage content. It is not yet fixed; Chromium shows no hydration errors. WebKit also logs RSC prefetch "access control checks" errors that are filtered in the hydration spec, and they also occur on the previous build.
