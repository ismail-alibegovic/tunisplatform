# Competitor Parity & Gap Specification: Ôthentic Travel & Xperience Tunisia

**Audited Competitors:**
- **Ôthentic Travel & Services** — `https://othentictravel.com/` (FR primary + `/en/` & `/es/` catalogs, 32 live pages & activity listings inspected)
- **Xperience Tunisia** — `https://xperiencetunisia.com/multidaytours/` (all 12 multi-day circuits, 4 private day tours, Luxury, Custom Trip Builder, First-Time Guide & FAQ pages inspected — 28 live pages)

**Baseline Compared Against (`redesign/adaymore`):**
- `data/excursions.json` (34 excursions: 30 single-day + 4 two-day Sahara tours; referred to as `tours.json` in legacy specs)
- `data/attractions.json` (39 geolocated attractions) & `data/collections.json` (13 collections)
- `src/app/[lang]/sahara/page.tsx`, `src/components/sahara/SaharaRoutes.tsx`, `src/components/tour-detail/TourDetailClient.tsx`, `src/components/tour-detail/ItineraryTimeline.tsx`, and `src/components/tour-detail/InteractiveRouteMap.tsx`

**Strict Scope Rule Enforced:** **Zero Djerba.** All Djerba-only tours, Djerba departures, and Djerba Island overnight legs (Houmet Souk, Guellala, Djerbahood, El Ghriba Djerba, Djerba Crocodile Park) are excluded. Mainland southern stops (Matmata, Douz, Ksar Ghilane, Tataouine, Chenini, Douiret, Ksar Ouled Soltane, Ksar Hadada, Toujane, Tozeur, Chott El Jerid, Chebika, Tamerza, Mides) are retained exclusively via **Sahel & Northern hubs** (`Monastir`, `Sousse`, `Port El Kantaoui`, `Mahdia`, `Hammamet`, `Tunis`).

---

## 1. Executive Snapshot: Competitor Positioning vs. `adaymore`

| Dimension | Ôthentic Travel (`othentictravel.com`) | Xperience Tunisia (`xperiencetunisia.com`) | Current `adaymore` State & Opportunity |
|---|---|---|---|
| **Core Positioning** | Sousse-based (IATA-accredited, est. 2008) private & small-group authentic excursions, home cooking, equestrian (`Eki Club`), eco-farm, 2–7 day circuits, and `Ôvolant` chauffeur/car-rental cross-sell. | Tunis-based upscale private DMC (`min 2 pax`) specializing in 3–14 day bespoke cultural, UNESCO, Berber village, Star Wars, hiking, and luxury Sahara circuits. | Monastir-first 6-hub EN/PL platform with superior editorial craft and instant Standard + VIP architecture, but **capped at 2-day tours** and missing key culinary, northern Roman, and 3–5 day circuits. |
| **Multi-Day Depth** | 2-day Group (€150) & Private (€320–€360), 3-day Tozeur/Douz (€450–€490), 4-day Cap Bon/Zaghouan (€399), 4-day Sahel Coastal (€499), 7-day Culinary (€999). | 12 signature multi-day tours: 3-day Sahara (€550), 3–4 day Sahara LUXperience, 4-day Best of Tunisia (€690), 4-day Berber Villages (€690), 5-day UNESCO (€950), 5-day Star Wars (€890), 6-day Hiking (€1,050), 6-day Sahara Trek (€790), 7–14 day grand loops. | Only **4 two-day Sahara routes**. Hardcoded `durationDays === 2` in `sahara/page.tsx` and `1 \| 2 \| "all"` in `ItineraryTimeline.tsx` & `TourDetailClient.tsx`. |
| **Accommodation Tiers** | Differentiates Standard Desert Tent, Palm-Edge Guesthouse (Douz), Charming Oasis Hotel (Tozeur), and Eco-Farm (`Dar Zaghouan`). | Explicit 4-tier selector on every multi-day inquiry: **Economy**, **Mid-range (4\*)**, **Superior (5\*)**, **Luxury (5\* Boutique & Luxury En-Suite Camp)**. | Single overnight variant per 2-day tour; no user-selectable accommodation tier (Standard Camp vs. 4\* Oasis Hotel vs. Luxury En-Suite Camp / Boutique Dar). |
| **Seasonal Honesty** | Generic "mild weather required" FAQ note; no summer Sahara warning. | **Best-in-class desert rule** on every Sahara tour: *"Desert camps are unavailable June–September due to >40°C Sahara heat (substituted by A/C hotels; 6-day dune trek closed Jun–Sep)."* | `two-day-sahara-express` and `two-day-ksar-ghilane-matmata` list `operatingMonths: [1..12]` without Peak Summer (Jul–Aug) camp substitution or heat warnings. |
| **Pricing & Child Rules** | Live EUR prices on FR (`€49–€999`), but **broken `from €0,00`** across most `/en/` WPML pages; child selector `Age 6–17` / `Infant 0–5`; bulk discount `30%–40%` for `5–14` adults. | `From €125–€1,290` ("Price dependant on group size"); asks **`Children (under 12)`** everywhere; **no instant checkout** (2–3 step quote form) and **rejects solo travelers**. | Instant city-specific EUR pricing, welcomes solo travelers on Standard group departures, and is upgrading to a clear, site-wide **50% off children up to 12 years (`<= 12`)** rule. |
| **Map Presentation** | Broken Traveler-theme Google Maps pin (`zoom=1` world view + dead `travelerdemo.wpengine.com` marker icon); no route line. | Embedded 3rd-party `travellerspoint.com` route iframes on multi-day tours; **no maps on day tours**; zero sync between itinerary text and map pins. | Native Leaflet `InteractiveRouteMap` synced with checkpoints, ready to generalize to `1..N` days with multi-day polylines and a master Tunisia discovery map. |

---

## 2. High-Value Authentic & Multi-Day Tours to Add or Enrich (Excluding Djerba)

### 2.1 Net-New Multi-Day Circuits to Add (`3–5 Days`, Non-Djerba)

> **Engineering Prerequisite:** Remove the 2-day ceiling in `src/app/[lang]/sahara/page.tsx` (`t.durationDays >= 2`), `src/components/sahara/SaharaRoutes.tsx`, `src/components/tour-detail/TourDetailClient.tsx` (`dayBars = Array.from({ length: tour.durationDays }, (_, i) => i + 1)`), and `src/components/tour-detail/ItineraryTimeline.tsx` (`ItineraryDay = number | "all"`).

#### Circuit A — 3-Day Grand Sahara, Chott El Jerid & Tozeur Mountain Oases
- **Competitor Benchmark:** Matches Ôthentic's *3-Day Private Sahara Adventure: Tozeur & Douz* (€450 hotel / €490 deep-camp) and Xperience's *3-Day Sahara Xperience* (from €550) + *Sahara LUXperience* (luxury tier).
- **Why We Need It:** Our current 2-day Sahara tours compress 900–1,100 km into 37 hours. A 3-day / 2-night loop (1 night Douz desert camp + 1 night Tozeur boutique/4\* oasis hotel) is the #1 high-margin upgrade for guests wanting unhurried time in both the Grand Erg dunes and all three mountain oases.
- **Departure Hubs:** `monastir`, `sousse`, `port-el-kantaoui`, `mahdia`, `hammamet`, `tunis`
- **Recommended Seasons:** `autumn`, `winter`, `spring` (Available in `summer` / `peak-summer` **only** with A/C oasis hotel substitution in place of desert tented camp, Jun–Sep).
- **Benchmark Pricing (Adult / Child ≤12 at 50% off):** Standard Small-Group `€260 / €130` · VIP Private `€460 / €230` (Comfort 4\* + Standard Camp) or `€690 / €345` (LUX Boutique 5\* + En-Suite Luxury Camp).
- **Day-by-Day Stops & Coordinates:**
  - **Day 1 (Coast/Tunis → El Jem → Matmata → Douz Desert Camp):**
    1. `el-jem-amphitheatre` — Amphitheatre & Mosaic Museum of El Jem (`35.2964, 10.7069`)
    2. `matmata` — Matmata Troglodyte Dwellings & Hosted Berber Lunch / Hotel Sidi Driss (`33.5446, 9.9670`)
    3. `douz` — Douz Oasis Gateway & Sunset Camel/4x4 Transfer to Sabria / Wad Erraml Dunes (`33.4663, 9.0203` → Sabria Camp `33.3475, 8.7842`) — *sand-baked `khobz mellah` dinner & stargazing*
  - **Day 2 (Douz → Chott El Jerid → Chebika → Tamerza → Mides → Ong Jemel → Tozeur):**
    4. `chott-el-jerid` — Chott El Jerid Salt Flats Morning Crossing (`33.9328, 8.4700`)
    5. `chebika` — Chebika Spring-Fed Mountain Oasis (`34.3231, 7.9410`)
    6. `tamerza` — Tamerza Canyon Waterfall & Old Abandoned Village (`34.3864, 7.9335`)
    7. `mides-canyon` *(new attraction)* — Mides Gorge & Border Canyon Panorama (`34.4078, 7.9192`)
    8. `ong-jemel` — Ong Jemel ("Camel's Neck") & Mos Espa Desert Set (`33.9943, 7.8428`)
    9. `tozeur` — Tozeur Palmery (`Deglet Nour` date tasting) & Overnight in Tozeur (`33.9197, 8.1335`)
  - **Day 3 (Tozeur → Gafsa → Kairouan → Departure Hub):**
    10. `tozeur-medina` — Ouled El Hadef Brickwork Medina Walk (`33.9204, 8.1381`)
    11. `kairouan-great-mosque` & `kairouan-aghlabid-basins` & `kairouan-medina` — Great Mosque, Aghlabid Basins & Makroudh/Carpet Souk (`35.6815, 10.1039`)

#### Circuit B — 4-Day Berber Ksour, Tataouine Citadels & Ksar Ghilane Oasis (100% Mainland, Zero Djerba)
- **Competitor Benchmark:** Directly matches Xperience's *4-Day Tunisia Berber Villages Tour* (from €690, 100% non-Djerba) and captures the mainland ksour highlights of Ôthentic's southern 4-day circuit without touching Djerba.
- **Why We Need It:** Gives cultural and photography travelers deep Dahar mountain Amazigh heritage (Douiret, Chenini, Ksar Ouled Soltane, Ksar Hadada, Toujane home-hosted lunch) plus Ksar Ghilane's thermal oasis spring.
- **Departure Hubs:** `monastir`, `sousse`, `port-el-kantaoui`, `mahdia`, `hammamet`, `tunis`
- **Recommended Seasons:** `autumn`, `winter`, `spring` (Jun–Sep hotel/troglodyte lodge substitution for desert camp).
- **Benchmark Pricing (Adult / Child ≤12 at 50% off):** Standard Small-Group `€380 / €190` · VIP Private `€650 / €325`.
- **Day-by-Day Stops & Coordinates:**
  - **Day 1:** Departure Hub → `el-jem-amphitheatre` (`35.2964, 10.7069`) → `matmata` troglodyte homes (`33.5446, 9.9670`) → `tataouine` traditional mountain lodge overnight (`32.9297, 10.4518`)
  - **Day 2:** `douiret` hilltop troglodyte citadel (`32.8669, 10.2875`) → `chenini` perched Berber village & Mosque of the Seven Sleepers (`32.9122, 10.2625`) → `ksar-ouled-soltane` multi-story vaulted granary (`32.7886, 10.4981`) → `ksar-hadada` fortified ghorfas (`33.1003, 10.3139`) → `ksar-ghilane` thermal spring swim, Roman Fort Tisavar & desert camp overnight (`32.9886, 9.6394`)
  - **Day 3:** `ksar-ghilane` morning dunes → `toujane` mountain switchbacks & hosted Berber family lunch (`33.4686, 10.1331`) → `tamezret` ridge village (`33.5381, 9.8653`) → `douz` (`33.4663, 9.0203`) → `chott-el-jerid` sunset crossing (`33.9328, 8.4700`) → `tozeur` overnight (`33.9197, 8.1335`)
  - **Day 4:** `chebika` & `tamerza` 4WD mountain oases (`34.3231, 7.9410` / `34.3864, 7.9335`) → `kairouan-great-mosque` & Medina (`35.6815, 10.1039`) → Return to Hub.

#### Circuit C — 4-Day Northern Roman Empire, Coral Coast & Tablelands UNESCO Circuit
- **Competitor Benchmark:** Distills Days 1–4 of Xperience's *5-Day Ancient Tunisia UNESCO Sites & History Tour* (from €950) and *14-Day Immersive* northern arc.
- **Why We Need It:** Zero multi-day tours in our catalog currently go **north/northwest**. This circuit unlocks Tunisia's greenest summer-friendly highland & coastal corridor (Dougga, Bulla Regia's cool underground villas, Tabarka's Genoese fort, El Kef's Kasbah & interfaith "Path of Tolerance", and Makthar).
- **Departure Hubs:** `tunis`, `hammamet`, `sousse`, `port-el-kantaoui`, `monastir`
- **Recommended Seasons:** `spring`, `summer`, `autumn` (uniquely strong in warmer months compared to Sahara circuits).
- **Benchmark Pricing (Adult / Child ≤12 at 50% off):** Standard Small-Group `€390 / €195` · VIP Private `€680 / €340`.
- **Day-by-Day Stops & Coordinates:**
  - **Day 1:** `carthage-antonine-baths` (`36.8543, 10.3351`) → `sidi-bou-said` (`36.8717, 10.3472`) → `bardo-museum` (`36.8093, 10.1344`) → `tunis-medina` (`36.7989, 10.1714`) — Overnight Tunis/Gammarth
  - **Day 2:** `testour` Andalusian Great Mosque & backward clock (`36.5539, 9.4469`) → `dougga` UNESCO Capitol & Roman Theatre + Teboursouk olive-oil tasting (`36.4222, 9.2183`) → `bulla-regia` underground Roman villas (`36.5586, 8.7564`) → `tabarka` Genoese Fort, Needles rock formations & marina overnight (`36.9544, 8.7581`)
  - **Day 3:** `tabarka` cork-oak mountain pass (Aïn Draham scenic ridge `36.7786, 8.6872`) → `el-kef` Kasbah, Bou Makhlouf Mosque, St. Peter's Basilica & El Kef Ghriba (`36.1742, 8.7047`) → `makthar` Roman Arch of Trajan & schola (`35.8544, 9.2056`) → Overnight `kairouan` (`35.6771, 10.1010`)
  - **Day 4:** `kairouan-great-mosque` & `kairouan-sidi-sahbi` (`35.6815, 10.1039`) → `el-jem-amphitheatre` (`35.2964, 10.7069`) → Return to Sahel/Tunis Hub.

#### Circuit D — 4-Day Cap Bon Artisans, Vineyards & Zaghouan Eco-Farm Circuit
- **Competitor Benchmark:** Directly elevates Ôthentic's *4-Day Private Tour: Nabeul – Hammamet – Zaghouan* (€399) blended with Xperience's Cap Bon harissa/winery & Dorsal hiking days.
- **Why We Need It:** Short-drive, slow-travel cultural/gastronomic multi-day option ideal for couples, foodies, and repeat Tunisia visitors who want zero 6-hour desert highway legs.
- **Departure Hubs:** `hammamet`, `tunis`, `sousse`, `port-el-kantaoui`, `monastir`
- **Recommended Seasons:** `spring`, `autumn`, `winter`, `summer` (early-morning hikes & coastal breezes).
- **Benchmark Pricing (Adult / Child ≤12 at 50% off):** VIP Private `€420 / €210` (Standard Small-Group `€290 / €145`).
- **Day-by-Day Stops & Coordinates:**
  - **Day 1:** `hammamet-medina` & 15th-century Kasbah + Villa Sebastian gardens (`36.3941, 10.6142` / `36.3928, 10.5975`) → Hammamet coastal hills quad/countryside trail → Overnight Hammamet
  - **Day 2:** `nabeul` hands-on pottery wheel & artisanal harissa workshop (`36.4542, 10.7347`) → `kerkouane` UNESCO Punic town (`36.9461, 11.0992`) → `kelibia-fort` Byzantine citadel (`36.8383, 11.1156`) → `el-haouaria` Roman quarry caves (`Ghar El Kebir`) & Cape Bon cliffs (`37.0508, 11.0122`) → Optional Cap Bon vineyard tasting (`36.6625, 10.5892`) → Overnight Hammamet
  - **Day 3:** `uthina` (Oudna) Roman amphitheatre & aqueduct (`36.6089, 10.1717`) → `zaghouan-water-temple` (`36.3871, 10.1312`) → `dar-zaghouan` Countryside Eco-Farm check-in, organic farm lunch, wild-herb essential-oil distillation & `kaak warka` rosewater pastry workshop (`36.4172, 10.1194`) → Overnight Dar Zaghouan
  - **Day 4:** Djebel Zaghouan morning nature walk (+ optional Sidi Bou Medyen panoramic zipline `36.3910, 10.1350`) → `zriba-el-oulia` perched Berber village (`36.3422, 10.2519`) → `hergla` cliffside fishing village (`36.0300, 10.5079`) → Return to Hub.

#### Circuit E — 5-Day Complete Star Wars & Southern Oases Mainland Circuit (Non-Djerba)
- **Competitor Benchmark:** Matches Xperience's *5-Day Star Wars World* (from €890, already 100% non-Djerba!).
- **Why We Need It:** Our `two-day-star-wars-desert-oases` covers Tozeur/Ong Jemel/Mos Espa, OR guests book `two-day-ksar-ghilane-matmata` for Matmata/Ksar Ouled Soltane — forcing Star Wars fans to choose half the filming locations. A 5-day mainland circuit links **every** major Tatooine filming site (Mos Espa, Ong Jemel, Chott El Jerid Lars exterior, Sidi Driss Lars interior, Ksar Hadada, Ksar Ouled Soltane, Chebika canyon) in one definitive itinerary.
- **Departure Hubs:** `tunis`, `hammamet`, `sousse`, `port-el-kantaoui`, `monastir`, `mahdia`
- **Benchmark Pricing (Adult / Child ≤12 at 50% off):** VIP Private `€790 / €395` · Standard Small-Group `€490 / €245`.
- **Day-by-Day Route:** Day 1 Hub → `kairouan-great-mosque` (`35.6815, 10.1039`) → `tozeur` (`33.9197, 8.1335`); Day 2 `chebika` (`34.3231, 7.9410`) → `tamerza` (`34.3864, 7.9335`) → `ong-jemel` & Mos Espa (`33.9943, 7.8428`) → `chott-el-jerid` Lars exterior (`33.8422, 8.0436`) → `douz` desert camp (`33.4663, 9.0203`); Day 3 `matmata` Hotel Sidi Driss (`33.5425, 9.9669`) → `ksar-hadada` (`33.1003, 10.3139`) → `ksar-ouled-soltane` (`32.7886, 10.4981`) → `chenini` troglodyte lodge (`32.9122, 10.2625`); Day 4 `chenini` → `el-jem-amphitheatre` (`35.2964, 10.7069`) → `sousse-medina` (`35.8272, 10.6389`); Day 5 `monastir-ribat` (`35.7761, 10.8329`) → `zriba-el-oulia` Berber lunch (`36.3422, 10.2519`) → `hammamet-medina` (`36.3941, 10.6142`) → Hub return.

---

### 2.2 High-Value Single-Day Authentic Experiences to Add or Enrich

1. **NEW Half-Day Experience — Market-to-Table Tunisian Home Cooking Class (`5h`, Sahel Hubs)**
   - *Inspired by:* Ôthentic's *Journey to the Heart of Tunisian Cuisine with Private Transfer* (`5h`, €50, max 10, cancel 48h).
   - *Stops & Coordinates:* Hotel pickup (`monastir`, `sousse`, `port-el-kantaoui`, `mahdia`) → Guided spice, olive & seasonal produce shopping in `sousse-medina` central souk (`35.8258, 10.6384`) or `monastir-medina-marina` central market (`35.7745, 10.8262`) → Hands-on 3-course Tunisian cooking workshop in a traditional courtyard Dar with a local chef/host (couscous/brik/chakchouka, vegetarian/vegan/allergy adaptable) → Shared courtyard lunch & pine-nut mint tea → Drop-off.
   - *Pricing:* Standard Small-Group `€48` (Child ≤12 `€24`) · VIP Private `€75` (Child ≤12 `€37.50`). Year-round (`all 5 seasons`, indoor shaded courtyard makes it excellent in Peak Summer AND Winter!).

2. **NEW Full-Day Roman Underground & Highland Route — Dougga, Bulla Regia & Testour (`10.5h`)**
   - *Inspired by:* Ôthentic's *Private Day Tour to Bulla Regia, Dougga and Testour* (€129) and Xperience's *Carthage & Dougga* (€150) / Day 3 Northern UNESCO route.
   - *Why Critical:* `bulla-regia` (`36.5586, 8.7564`) is **already in `data/attractions.json`** with complete EN/PL translations, yet orphaned from `data/excursions.json`! Its subterranean Roman mosaic palaces (House of the Hunt, House of Amphitrite) were engineered by Romans specifically to beat summer heat.
   - *Stops & Coordinates:* Hub pickup (`tunis`, `hammamet`, `sousse`, `monastir`) → `testour` Great Mosque & counter-clockwise clock (`36.5539, 9.4469`) → `dougga` UNESCO Capitol & Theatre (`36.4222, 9.2183`) → Teboursouk olive-grove lunch (`36.4569, 9.2475`) → `bulla-regia` underground villas (`36.5586, 8.7564`) → Return.
   - *Pricing:* Standard `€99` (Child ≤12 `€49.50`) · VIP Private `€139` (Child ≤12 `€69.50`).

3. **ENRICH Existing `cap-bon-punic-coast-nabeul-kelibia` & `zaghouan-countryside-farm-culinary-day`**
   - Upgrade `zaghouan-countryside-farm-culinary-day` from `on-request` to **bookable EUR pricing** (Standard `€58` / Child `€29`; VIP `€88` / Child `€44`) and add explicit hands-on **`kaak warka` pastry + wild-herb distillation workshop** checkpoints inspired by Ôthentic's Dar Zaghouan program.
   - Enrich `cap-bon-punic-coast-nabeul-kelibia` with an explicit **hands-on Nabeul pottery & artisanal harissa tasting stop** plus an optional **Cap Bon estate vineyard tasting** extra (from Xperience's Cap Bon gastronomy program; non-alcoholic local fig/citrus pairing offered in parallel).
   - Enrich `kairouan-half-day-discovery` and `el-jem-kairouan-day` with **Bir Barrouta Sacred Well** (`35.6766, 10.1011`) and an optional **artisan carpet-weaving & hot `makroudh` pastry tasting** note (featured in both Ôthentic and Xperience Kairouan stops).

4. **NEW Collections in `data/collections.json`**
   - **`col-multi-day-circuits` ("Multi-Day Circuits & Grand Tours" — 2 to 5 Days):** Groups the 4 two-day Sahara routes + the new 3-day, 4-day, and 5-day non-Djerba circuits.
   - **`col-culinary-artisan-tunisia` ("Flavours, Farms & Artisans"):** Groups Market-to-Table Home Cooking, Zaghouan Eco-Farm & Kaak Warka Day, Cap Bon Pottery & Harissa Coast, Kairouan Makroudh & Medina, and 4-Day Cap Bon/Zaghouan Gastronomic Circuit.

---

## 3. Best UX, Itinerary, Map & Trust Features to Incorporate and Surpass

### 3.1 Booking, Pricing & Accommodation Tier UX
- **What Competitors Do Well:**
  - **Xperience:** Sticky in-page section nav (`Gallery | Detail | Highlights | Itinerary | Map | FAQs | Reviews`); explicit **`Children (under 12)`** field on every form; **4-tier accommodation selector** (`Economy / Standard`, `Mid-range 4*`, `Superior 5*`, `Luxury 5* Boutique & Luxury Camp`) on multi-day tours; 3-step Custom Trip Builder capturing *travel stage*, *accommodation tier*, *experience pillars*, and *7 guiding languages* (`EN, PL, FR, DE, IT, ES, AR`).
  - **Ôthentic:** Live time-slot vacancy counters (`08:00 (14 vacancies)`, `15:00 (14 vacancies)`); group-size bulk savings incentives (`5+ adults`); EUR/USD currency toggle; cross-sell of private airport/intercity chauffeur transfers (`Ôvolant`).
- **Where Both Fail (and How `adaymore` Wins):**
  - Ôthentic displays broken `from €0,00` across most English listings and leaks untranslated French strings; Xperience has **no instant checkout** (quote-only) and **turns away solo travelers** (`min 2 people`).
  - **`adaymore` Must Implement:**
    1. **Prominent Hero & Detail Booking Widget** with instant city-tiered EUR pricing, welcoming solo guests (`minParticipants: 1`) on Standard departures while offering instant/transparent VIP & small-group tiers.
    2. **Universal `50% Off Children up to 12 Years (≤ 12)` Badge & Live Math** across cards, `StickyBookingModule`, `TripBuilderClient`, checkout, and vouchers (with infants `< 3` free where applicable).
    3. **Multi-Day Accommodation Tier Pills** on 2–5 day tours (`Standard Camp / 3–4* Hotel`, `Comfort 4* Oasis Hotel & Camp`, `VIP Luxury 5* Boutique & En-Suite Sahara Camp`).
    4. **Sticky Section Sub-Nav** on tour detail pages (`Overview · Day-by-Day & Map · Inclusions · Season & Pickup · Good to Know & FAQ`).

### 3.2 Maps & Stop-by-Stop Itinerary Presentation
- **What Competitors Do Well:**
  - **Xperience:** Shows clean multi-day route overview maps (`travellerspoint` embeds) and clear `Day N: Stop A – Stop B – Stop C` route headers with narrative storytelling + explicit meal tallies.
  - **Ôthentic:** Lists explicit stop durations (`Duration: 1 hour`, `45 min transfer + 1.5h ride`) and pickup/drop-off framing.
- **How `adaymore` Surpasses Both:**
  1. **Full `1..N` Multi-Day Synced Leaflet Map (`InteractiveRouteMap` + `ItineraryTimeline`):** Replace hardcoded `1 | 2 | "all"` tabs with dynamic `Day 1 .. Day N + All Days` tabs, day-colored road polylines, numbered stop pins, overnight camp/boutique-hotel bed pins, and total road `km` + daily drive-time vs. visit-time badges (zero 3rd-party iframes, zero broken single-pin maps).
  2. **Master Interactive Tunisia Discovery Map (Homepage & `/sahara` / `/tours`):** Clickable non-Djerba departure hubs (6 coastal/northern hubs) + major landmarks/regions showing connected routes and filtering excursions live.

### 3.3 Seasonal Honesty (5-Season Model)
- **What Xperience Does Right:** Explicit **June–September Sahara camp closure / A/C hotel substitution notice** + dedicated seasonal climate matrix (*Spring*, *Summer / Peak Coast*, *Autumn*, *Winter cold desert nights*).
- **How `adaymore` Surpasses Both:**
  - Upgrade catalog & UI to the **5-season system** (`Spring`, `Summer`, `Peak Season Jul–Aug`, `Autumn`, `Winter`):
    - Flag Sahara overnight camps in **Peak Season (Jul–Aug)** with an honest amber seasonal notice (*"Daytime desert temperatures exceed 40°C in July–August; itineraries shift to sunrise/sunset dune timings and substitute A/C oasis hotels where tented camps pause"*).
    - Highlight **early-morning half-day heritage, underground Roman villas (`Bulla Regia`), dorsal mountain villages (`Zaghouan / Zriba`), shaded medina cooking classes, and `Kuriat` boat escapes** as top Peak Season (Jul–Aug) picks.

### 3.4 Trust, Inclusions & Practical Transparency
- **Must-Adopt Details Observed on Ôthentic & Xperience:**
  1. **Exact Meal & Tax Accounting on Multi-Day Tours:** State exact meal counts (`e.g., 2 breakfasts, 3 lunches, 2 dinners + bottled water`) AND disclose Tunisia's mandatory **local hotel tourist tax (`~12 TND / person / night`, paid at hotel reception)** where applicable so guests never feel ambushed.
  2. **Activity Age & Safety Rules:** Explicit driver (`16+`) vs. passenger (`6+`) quad ages, minimum riding age (`5+` equestrian), child-seat & stroller availability, and dietary adaptation (`vegetarian, vegan, gluten-free, allergies noted at checkout`) on culinary tours.
  3. **Tiered Multi-Day vs. Day-Tour Cancellation & Packing Clarity:** Keep `24h–48h free cancellation` prominent on day/half-day tours, define clear `7-day` multi-day circuit terms, and include concise `"What to Bring"` & tipping guidance in `Good to Know`.
  4. **Human Local Expertise & Multi-Channel Reassurance:** Surface named licensed local guides/craftspeople (EN/PL/FR/DE/IT) and instant WhatsApp/email concierge support alongside self-serve booking.
