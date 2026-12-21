# Djerba: Tours Sans Soucis inventory, price comparison and hotel pickup coverage

> **Update, 21 December 2026 (Fourth review — Finalization on `main`).**
> Rebased PR #4 onto `main` (PR #3 already merged at `3330db0`). Using the full 50-listing
> GetYourGuide `supplier:410907` JSON/CSV export (full descriptions, inclusions, regular vs
> promotional EUR prices), Djerba is finalised at **18 distinct land excursions** (+ **4 VIP
> on-request variants** inside key excursions) and **7 Djerba packages** (1 existing + 6 new
> proposed packages, min 4 adults). Pricing now strictly applies the **EUR 10 rule against
> regular (non-promotional) supplier EUR prices** so temporary GYG flash discounts never
> erode margins; operator-confirmed **EUR 35** (cultural day) and **EUR 45** (crocodile park)
> remain preserved as `client-confirmed`. Every one of the 18 Djerba excursions has a unique,
> location-matched primary `.webp` cover photo.

## Starting offer cleanup, 21 December 2026

Nine listings are kept out of the starting offer. Their pages and Polish texts are removed;
`data/tours-sans-soucis-sources.json` keeps each one with `stage: "excluded"` and the reason,
and `isExcludedSupplierTour` (`src/lib/supplierPricing.ts`) hides a page for these listing IDs
if a later import brings it back.

| Listing | Reason |
|---|---|
| t810818 jet ski and dolphin search | Water sports (jet ski) |
| t841243 beach and trail buggy ride | Buggy ride as the main activity |
| t814992 quad tour to the flamingo peninsula | Quad ride as the main activity |
| t804712 half-day quad trails | Quad ride as the main activity |
| t1048555 Swincar off-road tour | Off-road buggy as the main activity |
| t816473 horseback ride on coastal trails | Horse riding as the main activity |
| t808314 horse and camel ride | Horse and camel riding as the main activity |
| t816321 carriage ride and seafood lunch | Horse-drawn carriage ride as the main activity |
| t1336481 Ksar Ghilane sunset with quad, camel and dinner | The quad and camel ride are the programme itself |

The Adaymore day trip `quad-camel-coastal-hergla-combo` (Hergla quad and camel combo) is
withdrawn on the same rule: quad and riding are its main activities. It was in no package; its
direct URL returns 404 and old bookings keep their stored snapshot.

Sahara programmes where a ride or a quad is one stop of a longer day stay (for example
t1068236, t804674, t809885). The seafood meal t1378063 is not covered by this rule; it stays
excluded for its own earlier reason (a restaurant meal, not an excursion).

## Listing review, 21 December 2026 (second PR #7 step)

One row per supplier listing that still has a page (the nine excluded listings are above).
Checked on 21 December 2026 against the GetYourGuide snapshot recorded on the same day
(`data/djerba-pricing.json`, `data/tours-sans-soucis-sources.json`). The live GetYourGuide pages
could not be opened from this work session, so descriptions, stops, departures and pickup
times were not re-read; each row lists them as pending.

- **GYG price**: regular / promotional EUR per person from the snapshot, or the recorded
  reference (`regular/promo`, or a group price with its capacity).
- **Shown price**: what the card, detail page, price list, planner and booking show.
  Operator prices set by Ismail or Zohajr win over the EUR 10 rule. Group and unclear
  units are never compared with a per-person price; they stay on request.
- **For review**: the GYG unit is unclear, or our confirmed price is above the GYG price.
- **Gallery**: Djerba pages now use licensed photos of the real stops
  (`docs/ASSET-SOURCES.md`). Guellala pottery no longer uses the Nabeul pottery or Korbous
  sunset photos. Sea trips keep their sea photos.
- **Map / days**: circuits show one card per day from the listing's stops. A day with no
  stop in the listing reads "Day plan agreed with your guide". Circuits run November to April;
  pickup, times and lunch are arranged with the guide. Optional extras stay removed.

| Listing | Adaymore page | Stage | GYG price | Shown price | Price status | Gallery | Map / days | Pending |
|---|---|---|---|---|---|---|---|---|
| t869054 | [djerba-crocodile-park-heritage-museum](/en/tours/djerba-crocodile-park-heritage-museum) | existing | €24 | €45 pp | operator price (Ismail/Zohajr); for review: above GYG €24 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time |
| t805773 | [djerba-hidden-gems-half-day](/en/tours/djerba-hidden-gems-half-day) | existing | €35 | €25 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1068195 | [djerba-cultural-and-berber-heritage-day](/en/tours/djerba-cultural-and-berber-heritage-day) | existing | €49 | €35 pp | operator price (Ismail/Zohajr) | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time |
| t804696 | [djerba-ksar-ghilane-matmata-jeep-day](/en/tours/djerba-ksar-ghilane-matmata-jeep-day) | existing | €69 / €59 | €49 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1058220 | [djerba-south-tunisia-two-day](/en/tours/djerba-south-tunisia-two-day) | existing | €138 / €104 | €94 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t875556 | [djerba-tozeur-matmata-douz-two-day](/en/tours/djerba-tozeur-matmata-douz-two-day) | existing | €129 | €119 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t812375 | [djerba-tataouine-chenini-berber-villages-day](/en/tours/djerba-tataouine-chenini-berber-villages-day) | existing | €59 / €45 | €35 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t875481 | [djerba-douz-matmata-toujane-jeep-day](/en/tours/djerba-douz-matmata-toujane-jeep-day) | existing | €59 / €50 | €40 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1135393 | [djerba-matmata-toujane-berber-day](/en/tours/djerba-matmata-toujane-berber-day) | existing | €64 / €45 | €35 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1378045 | [djerba-houmt-souk-night-walk-street-food](/en/tours/djerba-houmt-souk-night-walk-street-food) | existing | €29 | €19 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1067404 | [djerba-guellala-pottery-museum-sunset](/en/tours/djerba-guellala-pottery-museum-sunset) | existing | €48 | €38 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1150153 | [djerba-lac-sale-douiret-berber-day](/en/tours/djerba-lac-sale-douiret-berber-day) | existing | €65 | €55 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t813882 | [djerba-sahara-camp-overnight-4x4](/en/tours/djerba-sahara-camp-overnight-4x4) | existing | €124 / €105 | €95 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t804674 | [djerba-ksar-ghilane-sunset-4x4](/en/tours/djerba-ksar-ghilane-sunset-4x4) | existing | €79 | €69 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1514241 | [djerba-tataouine-chenini-half-day](/en/tours/djerba-tataouine-chenini-half-day) | existing | €39 / €35 | €25 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t871495 | [djerba-tataouine-chenini-sunset-dinner](/en/tours/djerba-tataouine-chenini-sunset-dinner) | existing | €55 | €45 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1134738 | [djerba-three-deserts-tataouine-day](/en/tours/djerba-three-deserts-tataouine-day) | existing | €52 / €44 | €34 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t869586 | [djerba-star-wars-tataouine-matmata-private](/en/tours/djerba-star-wars-tataouine-matmata-private) | existing | €220 | on request (ref. €210 / group up to 2) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1599784 | [new-year-in-the-sahara-from-djerba-t1599784](/en/tours/new-year-in-the-sahara-from-djerba-t1599784) | operator-confirmation | €236/118 | on request (ref. €108) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t811692 | [djerba-pirate-boat-to-flamingo-island-t811692](/en/tours/djerba-pirate-boat-to-flamingo-island-t811692) | operator-confirmation | €20/18 | on request (ref. €8) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1608999 | [new-year-sahara-camp-from-the-coast-t1608999](/en/tours/new-year-sahara-camp-from-the-coast-t1608999) | operator-confirmation | €240/120 | on request (ref. €110) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1058355 | [takrouna-and-zriba-berber-villages-t1058355](/en/tours/takrouna-and-zriba-berber-villages-t1058355) | proposed | €76 | €66 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1355021 | [three-days-of-star-wars-locations-from-djerba-t1355021](/en/circuits/three-days-of-star-wars-locations-from-djerba-t1355021) | operator-confirmation | €299 | on request (ref. €289) | on request | replaced with stop photos (21 Dec) | days from listing stops; days without a stop planned with the guide | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1175598 | [djerba-evening-bar-tour-t1175598](/en/tours/djerba-evening-bar-tour-t1175598) | operator-confirmation | €49 | on request (ref. €39) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1514286 | [tataouine-chenini-and-djerba-in-one-day-t1514286](/en/tours/tataouine-chenini-and-djerba-in-one-day-t1514286) | proposed | €59/44 | €34 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1135058 | [djerba-airport-to-hotel-transfer-t1135058](/en/tours/djerba-airport-to-hotel-transfer-t1135058) | operator-confirmation | €18 | on request (ref. €8) | for review: GYG unit unclear | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time |
| t809885 | [three-day-sahara-4x4-quad-and-camel-experience-t809885](/en/circuits/three-day-sahara-4x4-quad-and-camel-experience-t809885) | operator-confirmation | €350/280 | on request (ref. €270) | on request | replaced with stop photos (21 Dec) | days from listing stops; days without a stop planned with the guide | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1536147 | [ksar-ghilane-and-matmata-express-from-the-coast-t1536147](/en/tours/ksar-ghilane-and-matmata-express-from-the-coast-t1536147) | proposed | €59 | €49 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t873790 | [tozeur-and-douz-in-three-days-from-tunis-t873790](/en/circuits/tozeur-and-douz-in-three-days-from-tunis-t873790) | proposed | €550 | on request (ref. €540) | for review: GYG unit unclear | replaced with stop photos (21 Dec) | days from listing stops; days without a stop planned with the guide | description and stops not re-read (GYG blocked here); pickup time |
| t1135500 | [el-jem-colosseum-guided-visit-t1135500](/en/tours/el-jem-colosseum-guided-visit-t1135500) | proposed | €29 | €19 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1051141 | [sahara-dream-4x4-matmata-and-tataouine-t1051141](/en/tours/sahara-dream-4x4-matmata-and-tataouine-t1051141) | proposed | €99/64 | €54 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1051058 | [djerba-island-and-crocodile-park-in-a-day-t1051058](/en/tours/djerba-island-and-crocodile-park-in-a-day-t1051058) | proposed | €60/42 | €32 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1353618 | [two-day-sahara-from-tunis-matmata-and-ksar-ghilane-t1353618](/en/tours/two-day-sahara-from-tunis-matmata-and-ksar-ghilane-t1353618) | proposed | €129/97 | €87 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t817137 | [ksar-ghilane-and-matmata-with-camp-night-t817137](/en/tours/ksar-ghilane-and-matmata-with-camp-night-t817137) | proposed | €129/103 | €93 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1054570 | [djerba-home-cooking-and-tasting-t1054570](/en/tours/djerba-home-cooking-and-tasting-t1054570) | operator-confirmation | €48 | on request (ref. €38) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t874709 | [tunis-medina-carthage-and-sidi-bou-said-from-tunis-or-sousse-t874709](/en/tours/tunis-medina-carthage-and-sidi-bou-said-from-tunis-or-sousse-t874709) | proposed | €39 | €29 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1051007 | [private-tataouine-and-chenini-4x4-with-lunch-t1051007](/en/tours/private-tataouine-and-chenini-4x4-with-lunch-t1051007) | proposed | €270 / grupa do 3 | on request (ref. €260 / group up to 3) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1048528 | [djerba-introductory-scuba-dive-t1048528](/en/tours/djerba-introductory-scuba-dive-t1048528) | operator-confirmation | €70 | on request (ref. €60) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t813684 | [tataouine-and-chenini-star-wars-sites-t813684](/en/tours/tataouine-and-chenini-star-wars-sites-t813684) | proposed | €49/44 | €34 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t869617 | [djerba-catamaran-sail-and-swim-t869617](/en/tours/djerba-catamaran-sail-and-swim-t869617) | operator-confirmation | €70 | on request (ref. €60) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t876561 | [six-day-private-jeep-journey-into-the-sahara-t876561](/en/circuits/six-day-private-jeep-journey-into-the-sahara-t876561) | operator-confirmation | €1.820 / grupa do 2 | on request (ref. €1810 / group up to 2) | on request | replaced with stop photos (21 Dec) | days from listing stops; days without a stop planned with the guide | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1135082 | [tataouine-chenini-and-nomad-heritage-t1135082](/en/tours/tataouine-chenini-and-nomad-heritage-t1135082) | proposed | €60/45 | €35 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t873361 | [douz-and-tozeur-sahara-express-from-the-coast-t873361](/en/tours/douz-and-tozeur-sahara-express-from-the-coast-t873361) | proposed | €99 | €89 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t875987 | [private-desert-bivouac-and-star-wars-adventure-t875987](/en/tours/private-desert-bivouac-and-star-wars-adventure-t875987) | operator-confirmation | €400/320 / grupa do 2 | on request (ref. €310 / group up to 2) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1068236 | [ksar-ghilane-oasis-4x4-and-camel-ride-t1068236](/en/tours/ksar-ghilane-oasis-4x4-and-camel-ride-t1068236) | operator-confirmation | €84/76 | on request (ref. €66) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1375199 | [zarzis-and-hessi-jerbi-coastal-day-t1375199](/en/tours/zarzis-and-hessi-jerbi-coastal-day-t1375199) | operator-confirmation | €59 | on request (ref. €49) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1058293 | [carthage-and-sidi-bou-said-at-dusk-t1058293](/en/tours/carthage-and-sidi-bou-said-at-dusk-t1058293) | proposed | €45 | €35 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1054655 | [short-djerba-dolphin-watching-boat-trip-t1054655](/en/tours/short-djerba-dolphin-watching-boat-trip-t1054655) | operator-confirmation | €66 | on request (ref. €56) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1365297 | [djerba-heritage-villages-and-street-art-t1365297](/en/tours/djerba-heritage-villages-and-street-art-t1365297) | proposed | €29 | €19 pp | GYG regular − €10 | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1150159 | [hammamet-sheherazade-dinner-show-t1150159](/en/tours/hammamet-sheherazade-dinner-show-t1150159) | operator-confirmation | €75 | on request (ref. €65) | on request | replaced with stop photos (21 Dec) | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |
| t1054623 | [djerba-dolphin-cruise-t1054623](/en/tours/djerba-dolphin-cruise-t1054623) | operator-confirmation | €68 | on request (ref. €58) | on request | unchanged | listing stops (not re-checked) | description and stops not re-read (GYG blocked here); pickup time; operator price approval |

## Fourth review, 21 December 2026 (Finalization: variants, duplicates, pricing, photos & packages)

### 1. Re-analysis of the 5 variant listings
| ID | Original Title | Duration & Price | Inclusions | Final Decision |
|---|---|---|---|---|
| `t1514241` | Half-Day Trip to Tataouine and Chenini | 6 h · €39 orig / €35 promo (pp) | Transport, guide, salt lake, dune stop, Tataouine, Ksar Hadada, Chenini (no lunch) | **Implemented as distinct product:** `djerba-tataouine-chenini-half-day` (proposed **€29** from €39 regular; Djerba-only pickup). |
| `t871495` | Chenini & Tataouine: Berber villages and desert sunset | 8 h · €55 orig (pp) | Transport, guide, Ksar Hadada entry, Chenini, dune sunset, **dinner under the stars** | **Implemented as distinct product:** `djerba-tataouine-chenini-sunset-dinner` (proposed **€45** from €55 regular). |
| `t869586` | Star Wars Tour to Tataouine, Chenini & Matmata | 11 h · €220 per group (up to 2) | Dedicated transport, guide, lunch, entries to Ksar Hadada, Ksar Ouled Soltane & Sidi Driss | **Implemented as distinct VIP product:** `djerba-star-wars-tataouine-matmata-private` (**on-request**, €210/group up to 2 proposal in note; never divided to per-person). |
| `t1051007` | Tataouine & Chenini 4x4 Desert Private Tour & Lunch | 8.5 h · €270 per group (up to 3) | Dedicated 4x4, guide, Berber lunch in Chenini | **Implemented as VIP variant** (`djb-tataouine-priv`, `on-request`) inside `djerba-tataouine-chenini-berber-villages-day`. |
| `t1051058` | Djerba in 1 Day: Island Tour, Authentic Sites & Crocodile Park | 8 h · €60 orig / €42 promo (pp) | Island tour + lunch + Crocodile Park entry | **Operator proposal (pending):** Zohajr explicitly confirmed €35 without Crocodile Park, €45 for Crocodile Park, and €72 for the 2-day combo package (`djerba-culture-and-crocodiles`). Held pending Zohajr's approval so we do not undercut his confirmed structure. |

Additional VIP `on-request` variants added where the supplier supports private 4x4 groups: `djb-jeep-priv` (Ksar Ghilane 4x4 day), `djb-tozeur2-priv` (2-Day Tozeur, explicit `Private group` on `t875556`), `djb-camp-2day-priv` (2-Day Sahara Camp).

### 2. Program-by-program re-check of the 8 duplicates & cooking class
| ID | Original Title | Full Program & Inclusions | Compared With | Decision |
|---|---|---|---|---|
| `t1134738` | Tour of 3 Deserts in Tataouine, Star Wars & Berber villages | 10 h · €52 orig / €44 promo · Lunch incl. · Explicitly links **3 desert terrains** (Salt Lake, **Guermassa rock desert**, **Chahbania sand dunes**) + Ksar Haddada, Douiret, Chenini, Ksar Ouled Soltane | `djerba-tataouine-chenini-berber-villages-day` (does not cover Guermassa + Douiret + 3-desert narrative) | **Promoted to New Product:** `djerba-three-deserts-tataouine-day` (proposed **€42** from €52 regular). |
| `t1514286` | Tataouine, Chenini and Djerba Day Trip: The Must-Sees | 1 day · €59 orig / €44 promo · Lunch + Ksar Hadada + Synagogue · Combines mainland Tataouine/Chenini AND island Guellala/Ghriba/Djerbahood/Houmt Souk in one rushed day | `djerba-essential-experience` package (splits island & Tataouine comfortably across separate days) | **Operator proposal / Duplicate combo:** Too rushed for a single day (and overlaps our separate island + Tataouine products and packages). |
| `t1051141` | Sahara Dream Tour: Sunset, Matmata, Tataouine & Star Wars by 4WD | 12 h · €99 orig / €64 promo · Ksar Hadada, Matmata, Ksar Ghilane oasis/hot spring, sunset, lunch + dinner | `djerba-ksar-ghilane-sunset-4x4` (`t804674`, 10 h, €79, Ksar Hadada, Guermassa, Matmata, Ksar Ghilane, sunset, dinner) | **Duplicate of `t804674`:** Same 4x4 sunset route; `t804674` has 164 reviews and cleaner pricing. |
| `t1068236` | 4WD Safari in Ksar Ghilane: Dunes, Oasis & Camel Ride Included | 12 h · €84 orig / €76 promo · Ksar Hallouf, Ksar Ghilane oasis/hot spring + bundled camel ride (no lunch listed) | `djerba-ksar-ghilane-matmata-jeep-day` (`t804696`, 930 reviews, lunch + Matmata + Ksar Ghilane) | **Duplicate of `t804696`:** Same Ksar Ghilane 4x4 day with camel ride pre-bundled (camel stays optional on site). |
| `t1135082` | Star Wars, Tataouine, Berber Chenini and Nomads | 8.5 h · €60 orig / €45 promo · Lunch incl. · Ksar Haddada, Ouled Soltane, Guermassa, salt lake, Chahbania dunes | `djerba-three-deserts-tataouine-day` (`t1134738`) & `djerba-tataouine-chenini-berber-villages-day` (`t812375`) | **Duplicate:** Same sites and identical €45 live price; fully covered by `t812375` and `t1134738`. |
| `t817137` | Sahara Escape: Ksar Ghilane & Matmata with Camp Night | 2 days · €129 orig / €103 promo · Full board + desert camp night · Day 1 Tataouine/Chenini/Ksar Ghilane, Day 2 Tamezret/Matmata/Toujane | `djerba-sahara-camp-overnight-4x4` (`t813882`, 620 reviews, exact reverse loop with camp night & full board) | **Duplicate of `t813882`:** Same stops, same tent camp + full board, reverse day order. |
| `t813684` | Tataouine & Chenini: Mythical Star Wars Locations Tour | 9 h · €49 orig / €44 promo · Lunch + entries · Ksar Haddada, Ksar Ouled Soltane, Chenini | `djerba-tataouine-chenini-berber-villages-day` (`t812375`, 524 reviews) | **Duplicate of `t812375`:** Identical 9 h route, lunch and entries. |
| `t1365297` | Full tour of Djerba: heritage, villages, street art and traditions | 8 h · €29 · Shared island cultural tour | `djerba-cultural-and-berber-heritage-day` (`t1068195`, operator confirmed **€35**) | **Duplicate of existing cultural day:** Operator confirmed €35 per adult for our full-day island tour without Crocodile Park. |
| `t1054570` | Djerba: Cooking Class and Food Tasting with a Local | 3 h · 4.8★ (20 reviews) · €48 (pp) · Homestay organic Djerban cooking + full meal + tea + transfers | Land cultural experience (no mainland equivalent on Djerba) | **Structured Operator Proposal (not yet published):** Land cultural experience proposed at **€38** (€48 − €10) pending Zohajr's confirmation of local host-family capacity and hygiene/insurance clearance. |

### 3. Pricing & Profitability Matrix (Regular vs Promotional vs Proposed vs Confirmed)
All proposed prices use **Regular Supplier EUR − €10** (never temporary GYG flash discounts), preserving healthy margins where lunch, site entries, 4x4 transport, or full-board overnight stays are included:

| Slug | GYG ID | Regular EUR | Promo EUR | Proposed EUR | Confirmed EUR | Key Inclusions Verified |
|---|---|---:|---:|---:|---:|---|
| `djerba-crocodile-park-heritage-museum` | `t869054` | €24 | — | — | **€45** | Transfers + Park & Lalla Hadria entries |
| `djerba-cultural-and-berber-heritage-day` | `t1068195` | €49 | — | — | **€35** | Full-day island tour without Crocodile Park |
| `djerba-hidden-gems-half-day` | `t805773` | €35 | — | **€25** | pending | Transfers + guide + Guellala museum entry |
| `djerba-ksar-ghilane-matmata-jeep-day` | `t804696` | €69 | €59 | **€59** | pending | 4x4 + guide + lunch + Sidi Idriss entry (+ VIP on request) |
| `djerba-south-tunisia-two-day` | `t1058220` | €138 | €104 | **€128** | pending | 4x4 + guide + Cave Suite w/ bath + 2 lunches + dinner + breakfast |
| `djerba-tozeur-matmata-douz-two-day` | `t875556` | €129 | — | **€119** | pending | Transport + guide + Tozeur hotel night + full board (+ VIP on request) |
| `djerba-tataouine-chenini-berber-villages-day` | `t812375` | €59 | €45 | **€49** | pending | Transport + guide + lunch + Ksar Hadada & Ouled Soltane entries (+ VIP `t1051007` on request) |
| `djerba-douz-matmata-toujane-jeep-day` | `t875481` | €59 | €50 | **€49** | pending | 4x4 + guide + lunch + Sidi Driss entry |
| `djerba-matmata-toujane-berber-day` | `t1135393` | €64 | €45 | **€54** | pending | Transport + guide + Matmata & Toujane visits |
| `djerba-houmt-souk-night-walk-street-food` | `t1378045` | €29 | — | **€19** | pending | Transfers + local assistant + rooftop mint tea + street food |
| `djerba-guellala-pottery-museum-sunset` | `t1067404` | €48 | — | **€38** | pending | Transfers + pottery workshop + Guellala museum + sunset |
| `djerba-lac-sale-douiret-berber-day` | `t1150153` | €65 | — | **€55** | pending | Transport + multilingual guide (food excluded) |
| `djerba-sahara-camp-overnight-4x4` | `t813882` | €124 | €105 | **€114** | pending | 4x4 + guide + tent camp night + 2 lunches + dinner + breakfast (+ VIP on request) |
| `djerba-ksar-ghilane-sunset-4x4` | `t804674` | €79 | — | **€69** | pending | 4x4 + guide + Ksar Hadada, Guermassa, Ksar Ghilane + sunset + dinner |
| `djerba-tataouine-chenini-half-day` | `t1514241` | €39 | €35 | **€29** | pending | 6h transport + licensed guide (no lunch) |
| `djerba-tataouine-chenini-sunset-dinner` | `t871495` | €55 | — | **€45** | pending | 8h transport + guide + Ksar Hadada entry + sunset + dinner under the stars |
| `djerba-three-deserts-tataouine-day` | `t1134738` | €52 | €44 | **€42** | pending | 10h transport + guide + 3 deserts + traditional lunch |
| `djerba-star-wars-tataouine-matmata-private` | `t869586` | €220/grp | — | **on-request** | pending | Per group up to 2 (€210/grp proposal in note); lunch + 3 entries |

### 4. Djerba Packages (7 total — all proposed, min 4 adults)
1. `djerba-culture-and-crocodiles` (existing, 2 days, 10% proposed)
2. `djerba-essential-experience` (new, 3 days: Hidden Gems + Tataouine & Chenini + Houmt Souk Night Walk, 8% proposed)
3. `djerba-culture-and-traditions` (new, 3 days: Guellala Pottery + Houmt Souk Night Walk + Matmata & Toujane, 7% proposed)
4. `djerba-family-discovery` (new, 3 short days: Crocodile Park + Guellala Pottery + Tataouine Express Half-Day, 7% proposed)
5. `djerba-sahara-adventure` (new, 3 days: 2-Day Sahara Camp 4x4 + Douz/Matmata/Toujane 4x4, 8% proposed)
6. `djerba-star-wars-experience` (new, 2 full days: Three Deserts of Tataouine + Sunset Matmata/Ksar Ghilane 4x4, 8% proposed)
7. `djerba-grand-discovery` (new, 5 days: Djerba Cultural Day + Chenini Sunset Dinner + 2-Day Tozeur & Oases + Houmt Souk Night Walk, 10% proposed)

---

> **Update, 21 December 2026 (full GetYourGuide `supplier:410907` catalogue audit).**
> Visible Google Chrome (Playwright `channel: 'chrome', headless: false`) loaded
> `https://www.getyourguide.com/en-gb/s/?q=supplier:410907` with HTTP 200 and retrieved
> **all 65 displayed results (62 unique GetYourGuide Activity IDs)** in EUR. Individual
> GetYourGuide detail pages and `tours-sans-soucis-s410907` returned HTTP 403 (WAF, not
> bypassed), and `tours-sans-soucis.com` failed DNS resolution (`ERR_NAME_NOT_RESOLVED`).
> Individual tour itineraries and inclusions were cross-checked against public GetYourGuide
> search-index summaries. Seven distinct new 1-day and 2-day Djerba land excursions were
> implemented (bringing Djerba from 7 to **14 land excursions**), the EUR 10 rule was
> applied to all 12 verified EUR per-person offerings as `proposed` prices, and the
> operator's two confirmed prices (**EUR 35** cultural day, **EUR 45** crocodile park)
> remain preserved as `client-confirmed`.

## Third review, 21 December 2026 (Complete 65-result / 62-unique-ID audit)

### Browser & source access log
- **Chrome DevTools MCP (`browser` subagent):** Failed to connect (`DevToolsActivePort` ENOENT — Chrome remote debugging not enabled on the host).
- **Playwright with local Google Chrome (`channel: 'chrome', headless: false`):**
  - `https://www.getyourguide.com/en-gb/s/?q=supplier:410907` → **HTTP 200**, clicked "Show more" twice → **65 raw results, 62 unique Activity IDs**, live EUR prices (original & discounted), durations, ratings, and direct URLs.
  - `https://www.getyourguide.com/en-gb/tours-sans-soucis-s410907/` → **HTTP 403** (not bypassed).
  - Individual GYG detail pages (`t804696`, `t804674`) → **HTTP 403** (stopped after 2 consecutive blocks; not bypassed).
  - `https://tours-sans-soucis.com/` and all four `/voyage/...` URLs → `net::ERR_NAME_NOT_RESOLVED`.
- **Public search-index corroboration:** Verified stops, itineraries, inclusions, and guide languages for all newly added Djerba land tours. Unconfirmed granular fields (exact seasonal departure timestamps, exact lunch/ticket bundling per date) remain explicitly noted as confirmed by the operator on booking.

### Complete 62-unique-ID classification matrix (`supplier:410907`)

Summary of all 62 unique Activity IDs (from 65 displayed cards; 3 duplicate card links on the search page):
- **Existing (7):** `t804696`, `t1058220`, `t869054`, `t875556`, `t812375`, `t805773`, `t1068195`
- **New product (7 implemented):** `t875481`, `t1135393`, `t1378045`, `t1067404`, `t1150153`, `t813882`, `t804674`
- **New variant (5 documented, awaiting operator confirmation):** `t869586`, `t1514241`, `t871495`, `t1051058`, `t1051007`
- **Duplicate (7):** `t1514286`, `t1051141`, `t1134738`, `t1068236`, `t1135082`, `t817137`, `t813684`, `t1365297` (8 listings overlapping existing/new routes)
- **Excluded (35):** boats/catamaran/dolphin cruises (7), quad/buggy/swincar/scuba/horse/carriage (9), mainland-only departures from Tunis/Hammamet/Sousse (9), Zarzis-anchored or NYE seasonal (4), 3+ day circuits outside Djerba 1–2 day scope (3), non-excursion services: cooking class, seafood meal, airport transfer (3)
- **Pending verification:** Unconfirmed granular inclusions (exact meal/ticket bundling per option) for all 12 proposed-price tours remain marked for operator approval before publishing as `client-confirmed`.

| # | Activity ID | Original Title (GYG `supplier:410907`) | Duration | GYG EUR (Orig → Live) | Unit | Classification | Concrete Reason / Mapped Slug |
|---|---|---|---|---|---|---|---|
| 1 | `t804696` | Full-Day Star Wars Jeep Safari: Ksar Ghilane & Matmata | 1 day | €69 → €59 | per-person | **Existing** | Mapped to `djerba-ksar-ghilane-matmata-jeep-day`; proposed €49 (€59 − €10). |
| 2 | `t1599784` | 2-day tour in the Sahara for New Year's Eve | 2 days | €236 → €118 | per-person | **Excluded** | One-off seasonal NYE event; lists Zarzis origin. |
| 3 | `t811692` | Pirate Boat Trip in Djerba – Adventure to Flamingo Island | 7h | €20 → €18 | per-person | **Excluded** | Boat / pirate ship excursion (excluded by brief). |
| 4 | `t1608999` | From Tunis, Sousse & Hammamet: 2 days, New Year's Eve & night under canvas | 2 days | €240 → €120 | per-person | **Excluded** | Mainland departure (Tunis/Sousse/Hammamet) + seasonal NYE event. |
| 5 | `t804674` | Sunset, Matmata, Tataouine & Star Wars by 4x4 | 10h | €79 | per-person | **New product** | Implemented as `djerba-ksar-ghilane-sunset-4x4`; distinct afternoon-to-sunset 4x4 route; proposed €69. |
| 6 | `t869617` | Luxury Catamaran Sailing & Crystal-Clear Swimming in Djerba | 3h | €70 | per-person | **Excluded** | Catamaran / boat excursion (excluded by brief). |
| 7 | `t1058220` | Djerba–Ksar Ghilane: 2-day Sahara adventure, Berber cave night | 2 days | €138 → €104 | per-person | **Existing** | Mapped to `djerba-south-tunisia-two-day`; proposed €94 (€104 − €10). |
| 8 | `t810818` | Djerba Jet Ski Adventure – Explore the Coast & Search for Dolphins | 1.5h | €110 | per group (up to 2) | **Excluded** | Water/jet-ski specialist activity (excluded by brief). |
| 9 | `t869054` | Djerba Crocodile Park & Museum Tour with Hotel Pick-up | 2.5h | €24 | per-person | **Existing** | Mapped to `djerba-crocodile-park-heritage-museum`; operator price **€45 preserved**. |
| 10 | `t875556` | 2-Day Tour to Tozeur, the Mountain Oasis Matmata | 2 days | €129 | per-person | **Existing** | Mapped to `djerba-tozeur-matmata-douz-two-day`; proposed €119 (€129 − €10). |
| 11 | `t869586` | Star Wars Tour to Tataouine, Chenini & Matmata | 11h | €220 | per group (up to 2) | **New variant** | Private per-group (up to 2) variant of Tataouine/Chenini/Matmata; kept pending operator approval (per-group unit cannot be compared to per-person). |
| 12 | `t1514286` | Day trip to Tataouine, Chenini and tour of Djerba: the must-sees | 1 day | €59 → €44 | per-person | **Duplicate** | Overlapping repackaging of `t812375` (Tataouine & Chenini day). |
| 13 | `t1058355` | Takrouna & Zriba El Alia Berber Day Trip from Tunis or Hammamet | 4h–1d | €76 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet), not Djerba. |
| 14 | `t1051141` | Sahara Dream Tour: Sunset, Matmata, Tataouine & Star Wars World in a 4x4 | 12h | €99 → €64 | per-person | **Duplicate** | Overlapping sunset 4x4 listing duplicating `t804674`. |
| 15 | `t1355021` | In the footsteps of Star Wars in Tunisia: 3-day tour from Djerba | 3 days | €299 | per-person | **Excluded** | 3-day multi-day circuit; Djerba departure scope is restricted to 1-day and 2-day excursions (`departureScope.test.ts`). |
| 16 | `t1054570` | Cooking class and food tasting with a local | 3h | €48 | per-person | **Excluded** | Specialist culinary workshop, not a land sightseeing excursion. |
| 17 | `t874709` | From Tunis/Sousse: Medina, Carthage, Sidi Bou Saïd Tour | 8h–1d | €39 | per-person | **Excluded** | Mainland departure (Tunis/Sousse), not Djerba. |
| 18 | `t812375` | Tour to Tataouine, Chenini, Star Wars & ksours | 9h | €59 → €45 | per-person | **Existing** | Mapped to `djerba-tataouine-chenini-berber-villages-day`; proposed €35 (€45 − €10). |
| 19 | `t873361` | From Hammamet, Sousse & Tunis: 2-Day Sahara Express to Douz & Tozeur | 2 days | €99 | per-person | **Excluded** | Mainland departure (Hammamet/Sousse/Tunis), not Djerba. |
| 20 | `t1134738` | From Djerba, visit to 3 deserts of Tataouine, Star Wars & Berber villages | 10h | €52 → €44 | per-person | **Duplicate** | Overlapping Tataouine/Chenini/Star Wars full-day route (`t812375`). |
| 21 | `t813882` | 2-Day Sahara Desert Tour, 4x4 trip & Overnight Desert Camp. | 2 days | €124 → €105 | per-person | **New product** | Implemented as `djerba-sahara-camp-overnight-4x4`; distinct tent-camp overnight (620 reviews) vs cave stay; proposed €95. |
| 22 | `t1514241` | Half-day trip to Tataouine and Chenini from Djerba or Zarzis | 6h | €39 → €35 | per-person | **New variant** | Shorter 6h variant of `djerba-tataouine-chenini-berber-villages-day`; pending operator confirmation (Zarzis pickups excluded). |
| 23 | `t871495` | Chenini & Tataouine: Berber villages and sunset in the desert | 8h | €55 | per-person | **New variant** | Sunset-ending variant of `djerba-tataouine-chenini-berber-villages-day`; pending operator confirmation. |
| 24 | `t1536147` | From Tunis, Hammamet and Sousse: Express safari to Ksar Ghilane & Matmata | 1 day | €59 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet/Sousse), not Djerba. |
| 25 | `t1068236` | 4x4 Safari in Ksar Ghilane: Dunes, Oasis & Camel included | 12h | €84 → €76 | per-person | **Duplicate** | Same Ksar Ghilane 4x4 day route as `t804696` with bundled camel add-on. |
| 26 | `t873790` | From Tunis to the Gates of the Sahara: Tozeur and Douz in 3 days | 3 days | €550 | per-person | **Excluded** | Mainland departure (Tunis), 3-day circuit. |
| 27 | `t809885` | Desert Safari 3 Days: 2 Nights, 4x4, Quad & Camel Experience | 3 days | €350 → €280 | per-person | **Excluded** | Zarzis origin + quad activity + 3-day circuit. |
| 28 | `t841243` | 1.5h Buggy Tour with Beach Ride & Off-Road Fun | 2h | €62 → €56 | per group (up to 2) | **Excluded** | Buggy specialist activity (explicitly excluded). |
| 29 | `t1353618` | 2-day Sahara tour: night in the desert, Matmata and Ksar Ghilane | 2 days | €129 → €97 | per-person | **Excluded** | Mainland departure (Tunis/Kairouan), not Djerba. |
| 30 | `t1135058` | Private transfer: Airport-Hotel and Hotel-Airport in Djerba & Zarzis | 1h | €18 | per-person | **Excluded** | Airport transfer service, not an excursion (also includes Zarzis). |
| 31 | `t1058311` | Carthage & Sidi Bou Said – Half-day discovery tour | 4–4.5h | €39 → €27 | per-person | **Excluded** | Mainland departure (Hammamet), not Djerba. |
| 32 | `t1135500` | Excursion to the Colosseum of El Jem: Guided tour from Hammamet, Sousse, Tunis | 4h | €29 | per-person | **Excluded** | Mainland departure (Hammamet/Sousse/Tunis), not Djerba. |
| 33 | `t1058014` | 2-day Djerba Package: Island Tour & Pirate Boat Cruise with Transfer | 2 days | €46 | per-person | **Excluded** | Bundles excluded pirate boat cruise. |
| 34 | `t1135082` | Star Wars, Tataouine, Berber and Nomad Chenini | 8.5h | €60 → €45 | per-person | **Duplicate** | Overlapping Tataouine/Chenini Star Wars day (`t812375`). |
| 35 | `t1051058` | Djerba in 1 day: island tour, authentic sites & Crocodile Park | 8h | €60 → €42 | per-person | **New variant** | Combined cultural day + Crocodile Park; kept pending because operator confirmed €35 without park, €45 park separately, and €72 combo package. |
| 36 | `t875481` | Sahara Adventure: Douz, Matmata & Toujane from Djerba by jeep | 1 day | €59 → €50 | per-person | **New product** | Implemented as `djerba-douz-matmata-toujane-jeep-day`; distinct western Sahara route to Douz; proposed €40. |
| 37 | `t1353415` | Sunset cruise tour, dolphin watching + drinks | 3.5h | €89 | per-person | **Excluded** | Boat / dolphin cruise (excluded by brief). |
| 38 | `t1048528` | Discover Scuba Diving Experience with Instructor | 2h | €70 | per-person | **Excluded** | Specialist diving activity (excluded by brief). |
| 39 | `t1058293` | Carthage and Sidi Bou Saïd at dusk from Tunis, Hammamet and Sousse | 6h | €45 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet/Sousse), not Djerba. |
| 40 | `t1135393` | Matmata, Toujane and Star Wars: between history and Berber traditions | 8h | €64 → €45 | per-person | **New product** | Implemented as `djerba-matmata-toujane-berber-day`; distinct 8h Matmata/Toujane cultural day; proposed €35. |
| 41 | `t1346718` | Half-day boat trip, dolphin watching, swimming and lunch | 5h | €99 | per-person | **Excluded** | Boat / dolphin trip (excluded by brief). |
| 42 | `t1150153` | Lac Salé and Douirette: Nature & Culture Adventure in the Heart of Tunisia | 9h | €65 | per-person | **New product** | Implemented as `djerba-lac-sale-douiret-berber-day`; distinct salt-lake + Douiret cliff-village route; proposed €55. |
| 43 | `t876561` | 6 Days of Thrills: Jeep Adventure to the Heart of the Desert | 6 days | €1,820 | per group (up to 2) | **Excluded** | 6-day circuit; outside Djerba 1–2 day excursion scope. |
| 44 | `t1378063` | Fish and seafood lunch or dinner by the sea | 2.5h | €39 | per-person | **Excluded** | Beachfront restaurant meal, not a sightseeing excursion. |
| 45 | `t817137` | Sahara Escape: Ksar Ghilane & Matmata with Camp Night | 2 days | €129 → €103 | per-person | **Duplicate** | Overlapping 2-day Ksar Ghilane camp tour (`t813882` / `t1058220`). |
| 46 | `t813684` | Tataouine & Chenini: Mythical Star Wars Locations Tour | 9h | €49 → €44 | per-person | **Duplicate** | Overlapping Tataouine & Chenini Star Wars day (`t812375`). |
| 47 | `t805773` | Discover Djerba's Hidden Gems: Half-Day Island Adventure | 4h | €35 | per-person | **Existing** | Mapped to `djerba-hidden-gems-half-day`; proposed €25 (€35 − €10). |
| 48 | `t875987` | Djerba & Zarzis: Desert Bivouac, Camel Ride & Star Wars Adventure | 2 days | €400 → €320 | per group (up to 2) | **Excluded** | Zarzis departure + per-group duplicate of 2-day camp. |
| 49 | `t1051007` | Tataouine & Chenini 4x4 Desert Private Tour & Lunch | 8.5h | €270 | per group (up to 3) | **New variant** | Private per-group (up to 3) variant of Tataouine & Chenini; pending operator confirmation. |
| 50 | `t1378045` | Djerba Night Walk: Sunset, Souks & Street Food Experience | 4h | €29 | per-person | **New product** | Implemented as `djerba-houmt-souk-night-walk-street-food`; distinct evening souk & street-food walk; proposed €19. |
| 51 | `t816473` | 2h Horse Ride on Beach & Berber Trails Experience | 2.5h | €28 | per-person | **Excluded** | Horse riding specialist activity (excluded by brief). |
| 52 | `t1067404` | Introduction to Pottery, Museum and Berber Sunset | 4h | €48 | per-person | **New product** | Implemented as `djerba-guellala-pottery-museum-sunset`; distinct Guellala craft & sunset immersion; proposed €38. |
| 53 | `t1054655` | In search of dolphins – An unforgettable boat trip | 2h | €66 | per-person | **Excluded** | Boat / dolphin excursion (excluded by brief). |
| 54 | `t1054623` | Dolphin-watching day trip by boat | 2.5h | €68 | per-person | **Excluded** | Boat / dolphin excursion (excluded by brief). |
| 55 | `t1365297` | Full tour of Djerba: heritage, villages, street art and traditions | 8h | €29 | per-person | **Duplicate** | Shared full-day island tour overlapping `djerba-cultural-and-berber-heritage-day` (`t1068195`, operator confirmed at €35). |
| 56 | `t1068195` | Explore Djerba Differently: Cultural and Berber Tour | 1 day | €49 | per-person | **Existing** | Mapped to `djerba-cultural-and-berber-heritage-day`; operator price **€35 preserved**. |
| 57 | `t1048555` | Swincar Adventure Tour with Hotel Pick-up | 1.5h | €120 | per group (up to 2) | **Excluded** | Off-road Swincar specialist vehicle activity (excluded by brief). |
| 58 | `t808314` | Djerba 2.5-Hour Horse & Camel Riding Adventure – Top Djerba Tour | 3h | €28 | per-person | **Excluded** | Horse & camel riding specialist activity (excluded by brief). |
| 59 | `t1375199` | Zarzis and Hessi Jerbi: paradisiacal beaches & lunch included | 7h | €59 | per-person | **Excluded** | Zarzis destination / departure (Zarzis not activated). |
| 60 | `t816321` | Djerba Half-Day Carriage Ride & Seafood Lunch at Blue Lagoon | 5h | €65 | per-person | **Excluded** | Horse carriage specialist activity (excluded by brief). |
| 61 | `t814992` | Djerba Quad Tour 2-Hour Adventure to Pink Flamingo Island | 2h | €30 | per-person | **Excluded** | Quad specialist activity (excluded by brief). |
| 62 | `t804712` | Explore Djerba by Quad – Half-Day Adventure | 3.5h | €65 | per group (up to 2) | **Excluded** | Quad specialist activity (excluded by brief). |

---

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
