# Competitor Parity & Gap Specification — Départ Travel Services (`tours.depart-travel-services.com`)
> **Superseded on 15 December 2026** by [DEPART-FINAL-GAP-AUDIT.md](DEPART-FINAL-GAP-AUDIT.md). This file describes an older 34-excursion baseline; many gaps listed here have since been built.


**Audit Target:** `https://tours.depart-travel-services.com/` (plus linked checkout `payment.depart-travel-services.com` and parent nav pages `depart-travel-services.com/excursion-en/`, `/tours-en/`, `/activities/`)  
**Local Baseline Compared:** `data/excursions.json` (34 excursions; *note: referred to as `data/tours.json` in legacy specs*), `data/destinations.json` (6 hubs), `data/collections.json` (13 collections), `data/attractions.json` (39 stops)  
**Strict Scope Rule:** **ZERO Djerba.** Djerba is excluded as a destination, pickup hub, transfer endpoint, and circuit stop; all 45 Djerba/Zarzis-only listings on Départ are excluded. Every non-Djerba excursion, circuit, activity type, option, filter, and booking capability is captured below for parity and superiority on **adaymore**.

---

## 1. Live Audit Snapshot of `tours.depart-travel-services.com`

Direct inspection of Départ's live React SPA bundle (`/assets/index-CaUnEvmt.js`), REST APIs (`/api/tours` = **90 products**, `/api/properties` = **41 transfer routes**), and payment portal (`payment.depart-travel-services.com/js/application.js`) revealed key mechanics not previously captured in `docs/COMPETITOR-RESEARCH.md`:

1. **Catalog Split (90 Total Products):**
   - `group` (52), `private` (23), `activity` (15); `isListed: true` on 86 items (`false` on 4 drafts).
   - **45 of 90 products (50%)** depart exclusively from Djerba/Zarzis (excluded).
   - **45 non-Djerba products** remain, though Départ inflates this count by creating **separate duplicate slugs per departure city** (e.g., 4 separate listings for *2-Day Express Sahara* from Tunis €185, Hammamet €175, Sousse €135, and Private €699; 4 separate listings for *Kairouan & El Jem* at €65–€115; 3 separate listings for *Tunis/Carthage/Bardo/Sidi Bou Saïd* at €60–€115).
   - Deduplicated by route, Départ operates **17 distinct non-Djerba tour/circuit/activity concepts**, plus **Airport/Intercity Transfers**, **Day-by-Day Build Your Trip (`/build`)**, and **M.I.C.E. Event Requests (`/mice-events`)**.
2. **Hidden Child Rule & Payment Portal Flaw (`application.js`):**
   - The Hero widget defines **Adults = `Ages 13+`** and **Children = `Ages 0-12`**.
   - On `payment.depart-travel-services.com`, `#act_type` (`Adult` vs `Underage`) applies **exact 50% child pricing** (`parseInt(adultPrice) / 2`), and offers two pay buttons separated by `OR`: **Pay 100% total** or **Pay 30% deposit now**, processed in **TND via ClicToPay**.
   - **Critical Competitor Bug to Beat:** Départ's checkout form uses a *single* `#act_type` dropdown (`Adult` OR `Underage`) for the entire booking (and even hardcodes `type="hidden" value="Adult"` on several Sahara pages), making it impossible for a family to pay for 2 Adults + 2 half-price Children in one clean EUR checkout.
3. **Crude Seasonality (`HauteBasse()`):**
   - Multi-day circuits use a binary date check: **Low Season (`Jan 1 – May 31`)** vs **High Season (`Jun 1 – Dec 31`)**, charging peak rates even in November/December and offering zero weather/heat guidance for July–August Sahara trips.

---

## 2. Catalog Parity Matrix (Départ Non-Djerba vs. Our `data/excursions.json`)

### 2.1 Already Covered (and Stronger) in Our 34-Excursion Catalog
- **Kairouan & El Jem Full-Day** (`el-jem-kairouan-day`, plus `el-jem-kairouan-monastir-heritage`, `kairouan-half-day-discovery`, `kairouan-monastir-day`, `el-jem-monastir-day`) — Départ has 5 fragmented city-specific listings (€65–€115); we unify all 6 hubs under clean city-tiered `departureOptions`.
- **El Jem Roman Amphitheatre & Mosaic Museum Half-Day** (`el-jem-roman-amphitheatre-half-day`) — Matches Départ's `excursion-hammamet-el-jem-amphitheatre-musee` (€50, 5h) and adds Monastir, Mahdia, and PEK pickups.
- **Tunis Medina, Bardo, Carthage & Sidi Bou Saïd Full-Day** (`tunis-medina-carthage-sidi-bou-said`) — Matches Départ's 5 city-split full-day listings (€60–€115) across all 6 hubs.
- **Testour & Dougga Full-Day** (`dougga-testour-heritage-day`) — Matches `testour-dougga` (€100 group / €150 private).
- **Zaghouan & Zriba El Oulia Half-Day Sunset Hike** (`zaghouan-zriba-el-oulia-mountain-hike`, `zriba-el-oulia-zaghouan`, `hergla-zriba-el-oulia`) — Matches `hammamet-half-day-hiking-zaghouan-zriba-sunset` (€55, 5h) and expands pickups beyond Hammamet-only.
- **Friguia Wildlife Park Half-Day** (`friguia-animal-park-family-safari`) — Matches `friguia-park-hammamet-sousse` (€36, 3h) across 5 hubs.
- **2-Day Sahara Express (El Jem, Matmata, Douz/Sabria, Chott El Jerid, Chebika, Kairouan)** (`two-day-sahara-express` & `two-day-private-desert-camp-starlight`) — Matches Départ's 4 city-split listings (€135–€185 group / €699 private).
- **2-Day Ksar Ghilane, Matmata & Berber Ksour (Chenini / Ksar Hadada / Ouled Soltane)** (`two-day-ksar-ghilane-matmata`) — Matches `2-day-sahara-ghilane-from-*` (€125–€145).
- **2-Day Tozeur, Star Wars & Mountain Oases** (`two-day-star-wars-desert-oases`) — Covers Tozeur/Chebika/Tamerza/Ong Jemel from northern & Sahel hubs (whereas Départ's 2-day `the-mountain-oases-trip` €170 only departs from the south).
- **Quad Bike Safari (2h), Guided Camel Ride (1.5–2h), Guided Beach Horseback Ride (1.5–2h)** (`sahel-olive-groves-quad-safari`, `camel-caravan-sunset-experience`, `coastal-horseback-riding`, `quad-camel-coastal-hergla-combo`) — Matches `quad-hammamet` (€40), `guided-camel-ride-hammamet` (€36–€39), and `guided-Horse-ride-hammamet` (€50) while serving Monastir, Sousse, PEK, Mahdia, and Hammamet.

---

## 3. Missing Excursions, Multi-Day Circuits & Activities to Add (Zero Djerba)

Our catalog currently caps out at **2 days (`durationDays <= 2`)** and misses **2 high-demand day/half-day tours**, **5 multi-day mainland circuits (3–7 days)** that Départ sells from Tunis/Hammamet/Sousse/Monastir, and **4 coastal/land activity options** present in Départ's Activities & Build-Your-Trip taxonomy.

> **Child Pricing Rule on All New & Existing Entries:** Every Standard and VIP variant below must enforce **`childMaxAge: 12`** (`Ages 0–12`) at **50% of `adultPrice`** (`freeUnderAge: 3` where infant lap policy applies, or 50% flat `0–12` per global pricing rule).

### 3.1 Missing Half-Day & Culinary Day Excursions

| # | Proposed Slug & Title | Category | Hubs | Duration | Recommended / Available Seasons (5-Season Model) | Stops & Coordinates (`[lat, lng]`) | Standard (Group) / VIP (Private) EUR (`per-person`, Child ≤12 = 50%) |
|---|---|---|---|---|---|---|---|
| **1** | `carthage-sidi-bou-said-half-day`<br>**Carthage Ruins & Sidi Bou Saïd Cliffside Half-Day** *(No Medina/Bardo rush — matches Départ's `half-day-sidi-bou-said` €30 & `demie-journee-tunis-de-sousse` €60)* | `cultural-historical` | `tunis`, `hammamet`, `sousse`, `port-el-kantaoui`, `monastir` | **4h 30m** (from Tunis/Hammamet) / **6h** (from Sahel) | **Available:** All 5 (`spring`, `summer`, `peak-summer`, `autumn`, `winter`)<br>**Recommended:** `spring`, `summer`, `autumn` *(morning breeze beats midday heat)* | 1. Carthage Byrsa Hill & Acropolium (`36.8529, 10.3233`)<br>2. Punic Ports & Tophet Sanctuary (`36.8436, 10.3256`)<br>3. Antonine Baths Seafront (`36.8543, 10.3358`)<br>4. Sidi Bou Saïd Cobblestone Village & Café des Délices Panorama (`36.8705, 10.3411`) | **Tunis:** Std €32 / VIP €68<br>**Hammamet:** Std €38 / VIP €79<br>**Sousse/PEK/Monastir:** Std €58 / VIP €98 |
| **2** | `bou-argoub-cap-bon-wine-barbecue-day`<br>**Bou Argoub Wine Cellars, Cap Bon Vineyards & Estate Barbecue** *(Matches Départ's North Tunisia `visite-degustation-de-vin-avec-barbecue` €100)* | `cultural-historical` *(secondary: `mediterranean-coastal`)* | `tunis`, `hammamet`, `sousse`, `port-el-kantaoui`, `monastir` | **6h 30m** (`1 day`) | **Available:** `spring`, `summer`, `peak-summer`, `autumn`, `winter`<br>**Recommended:** `spring`, `autumn` *(September harvest / vendange highlight)* | 1. Grombalia / Mornag Vine Plain Scenic Drive (`36.6122, 10.4958`)<br>2. Bou Argoub Historic Cellars & Château Vineyard Walk (`36.5389, 10.5511`)<br>3. Sommelier Tasting (4 Cap Bon AOC cuvées + local olive oil & cheeses) (`36.5415, 10.5540`)<br>4. Interactive Wood-Fired Tunisian Vineyard Barbecue Lunch (`36.5415, 10.5540`)<br>5. Hammamet Old Kasbah Seafront Digestif Stroll (`36.3942, 10.6148`) | **Hammamet/Tunis:** Std €79 / VIP €115<br>**Sousse/PEK/Monastir:** Std €89 / VIP €129 *(Note: non-alcoholic grape must & mocktail pairing for children ≤12 at 50% rate)* |

### 3.2 Missing Multi-Day Mainland Circuits (3 to 7 Days — Strictly Re-Routed Without Djerba)

Départ sells 3-day, 4-day, 7-day, 9-day UNESCO, and 10–11 day North-to-South circuits departing from Tunis, Hammamet, Sousse, and Monastir. Several of Départ's longer circuits touch Djerba on Day 1 or Day 6; below are clean **100% mainland / zero-Djerba** versions that preserve every mainland attraction while starting and ending cleanly at our 6 authorized hubs:

| # | Proposed Slug & Title | Category | Hubs | Duration | 5-Season Guidance | Day-by-Day Mainland Stops & Coordinates | Standard / VIP EUR (`per-person`, Child ≤12 = 50%) |
|---|---|---|---|---|---|---|---|
| **3** | `three-day-south-sahara-grand-loop`<br>**3-Day South & Sahara Grand Circuit: Kairouan, Tozeur, Mos Espa, Douz Camp, Matmata & El Jem** *(Direct parity with `3-jours-sud-sahara` €350)* | `sahara-desert` | `monastir`, `mahdia`, `sousse`, `port-el-kantaoui`, `hammamet`, `tunis` | **3 Days / 2 Nights** (`~58h`) | **Available:** `spring`, `summer`, `autumn`, `winter` *(flag `peak-summer` Jul–Aug as extreme desert heat 43°C+, private A/C 4x4 early-dawn pacing only)*<br>**Recommended:** `spring`, `autumn`, `winter` | **Day 1:** Kairouan Great Mosque & Aghlabid Basins (`35.6815, 10.1039`) → Gafsa Lunch (`34.4224, 8.7844`) → Tozeur Ouled El Hadef Brick Medina & Palmeraie (`33.9197, 8.1335`, 4* hotel).<br>**Day 2:** 4x4 Chebika Waterfall (`33.9194, 7.9439`) & Tamerza Canyon (`34.3808, 7.9431`) → Dakar Track & Ong Jemel / Mos Espa (`33.9936, 7.8358`) → Chott El Jerid Salt Flats (`33.7156, 8.3665`) → Douz / Sabria Dunes Sunset, Sand-Bread & Luxury/Bedouin Desert Camp (`33.3547, 8.7471`).<br>**Day 3:** Matmata Troglodyte Home & Sidi Driss (`33.5457, 9.9671`) → Tamazret Ridge (`33.5369, 9.8639`) → El Jem Roman Amphitheatre (`35.2964, 10.7075`) → Coastal Return. | **Sahel (Monastir/Mahdia/Sousse/PEK):** Std €329 / VIP €489<br>**Hammamet/Tunis:** Std €349 / VIP €519 |
| **4** | `four-day-ksour-ghilane-tozeur-circuit`<br>**4-Day Grand Desert, Berber Ksour, Ksar Ghilane Thermal Oasis & Mountain Oases** *(Zero-Djerba mainland upgrade of `circuit-4-jours-au-depart-de-toutes-les-villes` €640)* | `sahara-desert` | `monastir`, `mahdia`, `sousse`, `port-el-kantaoui`, `hammamet`, `tunis` | **4 Days / 3 Nights** (`~82h`) | **Available:** `spring`, `autumn`, `winter`, `summer`<br>**Recommended:** `spring`, `autumn`, `winter` *(warn against `peak-summer` midday canyon treks)* | **Day 1:** El Jem Amphitheatre (`35.2964, 10.7075`) → Gabès Jara Spice Market (`33.8815, 10.0982`) → Tataouine (`32.9315, 10.4504`) → Ksar Ouled Soltane (`32.7886, 10.5139`) → Chenini (`32.9147, 10.2782`) → Douiret Troglodyte Guesthouse Night (`32.8572, 10.2894`).<br>**Day 2:** Ksar Hadada (`33.1004, 10.3119`) → Ksar Ghilane Hot Spring Swim & Tisavar Dunes (`32.9878, 9.6358`) → Douz Market (`33.4571, 9.0250`) → Sabria Dunes Campfire Night (`33.3547, 8.7471`).<br>**Day 3:** Chott El Jerid Sunrise (`33.7156, 8.3665`) → Ong Jemel & Mos Espa (`33.9936, 7.8358`) → Tozeur Medina & Palmery (`33.9197, 8.1335`, 4* oasis hotel).<br>**Day 4:** Chebika, Tamerza & Mides Gorges (`34.4081, 7.9189`) → Kairouan Old City (`35.6782, 10.1016`) → Return. | **Sahel Hubs:** Std €560 / VIP €790<br>**Hammamet/Tunis:** Std €590 / VIP €830 |
| **5** | `five-day-tunisia-unesco-master-circuit`<br>**5-Day Tunisia UNESCO Heritage Master Circuit (7 Mainland UNESCO Sites)** *(Mainland distillation of `sites-unesco-en-tunisie` €1,150, zero Djerba)* | `cultural-historical` | `tunis`, `hammamet`, `sousse`, `port-el-kantaoui`, `monastir`, `mahdia` | **5 Days / 4 Nights** | **Available:** All 5 seasons<br>**Recommended:** `spring`, `autumn`, `winter` *(Ichkeul migratory birds peak Oct–Mar)* | **Day 1:** Medina of Tunis (`36.7987, 10.1721`) → Bardo Museum (`36.8094, 10.1342`) → Carthage (`36.8548, 10.3310`) & Sidi Bou Saïd (`36.8711, 10.3491`).<br>**Day 2:** Ichkeul National Park UNESCO Biosphere (`37.1636, 9.6747`) & Bizerte Old Harbour (`37.2744, 9.8739`).<br>**Day 3:** Testour (`36.5520, 9.4419`) → Dougga UNESCO Roman City (`36.4234, 9.2185`) → Bulla Regia Underground Villas (`36.5586, 8.7556`).<br>**Day 4:** Kerkouane UNESCO Punic Town (`36.9457, 11.0991`) → Kelibia Fort (`36.8442, 11.1164`) → Sousse UNESCO Medina (`35.8256, 10.6389`).<br>**Day 5:** Kairouan UNESCO Holy City (`35.6815, 10.1042`) → El Jem UNESCO Amphitheatre (`35.2964, 10.7075`) → Monastir Ribat (`35.7763, 10.8331`). | **All 6 Hubs:** Std €690 / VIP €980 |
| **6** | `seven-day-north-to-south-grand-circuit`<br>**7-Day Grand North-to-South Tunisia Panorama (Mainland Loop)** *(Compact parity for Départ's 10-day `circuit-de-10-jours-du-nord-au-sud` €1,650 & `road-trip-au-depart-de-tunis` €1,900, whose stops already exclude Djerba)* | `cultural-historical` *(secondary: `sahara-desert`)* | `tunis`, `hammamet`, `sousse`, `monastir` | **7 Days / 6 Nights** | **Available:** `spring`, `autumn`, `winter`, `summer`<br>**Recommended:** `spring`, `autumn` | **Day 1:** Tunis Medina, Bardo, Carthage & Sidi Bou Saïd (`36.8705, 10.3411`).<br>**Day 2:** Testour (`36.5520, 9.4419`), Dougga (`36.4234, 9.2185`) & Kairouan (`35.6815, 10.1042`).<br>**Day 3:** Sbeitla Roman Capitoline Temples (`35.2364, 9.1208`) → Tozeur Medina (`33.9197, 8.1335`).<br>**Day 4:** Chebika, Tamerza, Ong Jemel (`33.9936, 7.8358`) → Chott El Jerid → Douz (`33.4571, 9.0250`).<br>**Day 5:** Ksar Ghilane Oasis & Desert Camp (`32.9878, 9.6358`).<br>**Day 6:** Chenini (`32.9147, 10.2782`), Matmata Troglodytes (`33.5457, 9.9671`) → El Jem (`35.2964, 10.7075`) → Monastir/Sousse (`35.7763, 10.8331`).<br>**Day 7:** Hammamet Kasbah & Nabeul Ceramics (`36.4561, 10.7376`) → Departure drop-off. | **All 4 Hubs:** Std €1,090 / VIP €1,490 |
| **7** | `three-day-sahara-camel-bivouac-trek`<br>**3-Day Sahara Dromedary Caravan & Wild Dune Bivouac (Douz & Jebil)** *(Mainland Sahel/North-departing distillation of `randonnee-chameliere-au-desert` €850, zero Djerba)* | `adventure-outdoor` *(secondary: `sahara-desert`)* | `monastir`, `mahdia`, `sousse`, `port-el-kantaoui`, `hammamet`, `tunis` | **3 Days / 2 Nights** *(4–5h gentle walking/riding per day)* | **Available:** `autumn`, `winter`, `spring` *(Strictly closed in `summer` & `peak-summer` May 15–Sep 30 for animal welfare & desert heat safety)*<br>**Recommended:** `autumn`, `winter`, `spring` | **Day 1:** Coastal transfer via El Jem → Douz Desert Gate (`33.4571, 9.0250`) → Meet cameleers at Bir Ezzouhour → First 2h afternoon dune trek & wood-fire wild bivouac (`33.2910, 9.0120`).<br>**Day 2:** Full Sahara immersion toward Zemlet El Beida / Jebil National Park gazelle dunes (`33.0150, 9.0540`) → Sand-bread baking, Bedouin tea & starlight bivouac.<br>**Day 3:** Dawn dune walk back to Douz palm edge → Matmata lunch stop (`33.5457, 9.9671`) → Evening return to coast. | **Sahel Hubs:** Std €390 / VIP €560<br>**Hammamet/Tunis:** Std €420 / VIP €595 |

### 3.3 Missing Coastal & Land Activity Options (Non-Djerba Parity for Départ's `activities` Taxonomy)

Départ's `/build` configurator and `activities` menu advertise **14 activity types** (`Jet Ski`, `Parasailing`, `Pirate Ship`, `Quad`, `Buggy`, `Scuba Diving`, `Dolphin Search`, `Camel Ride`, `Horse Ride`, `Desert Safari`, `Boat Trip`, `Cultural Tours`, `Beach Activities`, `Market Tours`), but on their live site they lazily restrict Buggy, Jet Ski, Parasailing, Scuba Diving, and Market+Grill to Djerba! Adding **3 Sahel/Hammamet coastal activity experiences** gives us **100% activity parity without Djerba**:

1. **`sahel-buggy-offroad-olive-safari` — Chott Mariem & Hammamet South Off-Road Buggy Safari (1h 30m / 2h30 w/ transfer):**
   - **Hubs:** `port-el-kantaoui`, `sousse`, `monastir`, `mahdia`, `hammamet` | **Category:** `adventure-outdoor`
   - **Seasons:** All 5 (`spring`, `summer`, `peak-summer` morning/sunset slots, `autumn`, `winter`)
   - **Stops:** Marina/Hotel pickup → Chott Mariem Off-Road Ranch (`35.9367, 10.5567`) or Hammamet South Ridge (`36.4052, 10.5681`) → Olive grove & coastal sand-track buggy loop → Mint tea break.
   - **Pricing:** Standard €69 / VIP Private Escort €99 (`per-person`, Child ≤12 passenger = 50% €34.50 / €49.50).
2. **`mediterranean-watersports-jetski-parasail-bay` — Port El Kantaoui & Monastir Bay Jet Ski, Parasailing & Scuba Cove Session (2h–3h):**
   - **Hubs:** `port-el-kantaoui`, `sousse`, `monastir`, `mahdia`, `hammamet` | **Category:** `mediterranean-coastal`
   - **Seasons:** `spring` (May), `summer`, `peak-summer` (Jul–Aug prime), `autumn` (through Oct); closed `winter`.
   - **Stops:** Port El Kantaoui Marina Watersports Quay (`35.8939, 10.5944`) or Monastir Cap Marina (`35.7814, 10.8364`) — modular choice of 15-min Parasailing flight (€32), 30-min Jet Ski coastal ride (€55), or Beginner PADI Reef Scuba Discovery dive (€65, VIP €95).
3. **`nabeul-sousse-souk-market-seafood-grill` — Morning Souk Market Walk & Harbour Charcoal Grill Experience (3h 30m):**
   - **Hubs:** `hammamet` (Nabeul Friday/craft market `36.4561, 10.7376`), `sousse`, `port-el-kantaoui`, `monastir`, `mahdia` (Mahdia fish market `35.5041, 11.0672`) | **Category:** `cultural-historical`
   - **Seasons:** All 5 seasons | **Pricing:** Standard €34 / VIP €58 (`per-person`, Child ≤12 = 50% — beats Départ's Djerba-only `visite-du-marche` €29 with real Sahel/Cap Bon culinary depth).

---

## 4. Missing Options, Filters, Pickup Hubs, Languages & Booking Features

### 4.1 Pricing, Child Rule (`<= 12` = 50% Off) & Payment Options
| Dimension | Départ Travel Services (`tours.` + `payment.`) | Our Current `adaymore` Baseline | Required Action for `adaymore` v2 |
|---|---|---|---|
| **Child Age Cutoff** | **Ages 0–12** (`Children: Ages 0-12`, `Adults: Ages 13+` in Hero `Kx` widget) | `childMaxAge: 11` (`freeUnderAge: 3` on select group tours) | **Standardize to Children `0–12` (`<= 12 years`), Adults `13+`** everywhere (EN & PL). |
| **Child Discount Rule** | **50% OFF** (`adultPrice / 2` in `application.js`), *but broken single-select `#act_type` prevents booking Adults + Children together!* | `childPrice: null` on **147 of 244** variant rules (all VIP variants!) and ~33% off (non-50%) on the other 97 group variants | **Enforce universal 50% OFF (`0.5 * adultPrice`) for Children up to 12 years** across **all** Standard & VIP tours, Trip Builder, Checkout, and Vouchers — calculated seamlessly alongside Adults in a single cart/booking. |
| **Deposit vs. Full Payment** | Explicit 2-button choice on checkout: **Pay 100% Total** OR **Pay 30% Now** | `depositPercentage: 30` exists in `excursions.json`, simulated checkout flow | Surface a crystal-clear inline **Pay 30% Deposit Now vs. Pay 100% Full Amount (in EUR)** radio/button choice in Checkout & Voucher. |
| **Checkout Currency & Domain** | Advertises EUR on `tours.`, then redirects off-domain to `payment.depart-travel-services.com` and charges **TND via ClicToPay** | Single-domain EUR pricing | Keep **100% single-domain EUR checkout** (zero TND conversion shock, zero third-party PHP redirect). |
| **Promo / Coupon Code** | `Coupon Code (optional)` field in booking request form | Not surfaced | Optional promo/partner code field or clean omit if keeping luxury editorial restraint. |

### 4.2 Guiding Languages & Communication Preferences
- **Départ's Guide Languages (9 options):** `English` (86), `French` (86), `German` (86), `Arabic` (85), `Italian` (85), `Spanish` (36), `Polish` (10), `Portuguese` (10), plus `No Guide` (driver-only option).
- **Our Current `excursions.json` (6 languages):** `English`, `French`, `German`, `Italian`, `Polish`, `Spanish`.
- **Gap to Close:**
  1. Add **`Arabic`** across heritage/Sahara/private tours (and **`Portuguese`** where applicable, or keep core 7: `English, Polish, French, German, Italian, Spanish, Arabic`) and emphasize **`Polish`** across all 34+ excursions (we already have strong PL i18n, whereas Départ only offers Polish on 10 tours and has **no Polish UI**!).
  2. Add **Preferred Guide / Communication Language** selector + **WhatsApp Number** field in Checkout (matching Départ's high-conversion WhatsApp ops workflow where pickup times are confirmed via WhatsApp 24h prior).

### 4.3 Pickup Hubs, Sub-Zones & Airport/Intercity Transfers (Zero Djerba)
- **Our 6 Core Hubs Are Right:** `Monastir (Primary)`, `Sousse`, `Port El Kantaoui`, `Mahdia`, `Hammamet`, `Tunis` — strictly **zero Djerba / zero Zarzis**.
- **Micro-Zone & Port Coverage to Make Explicit in Pickup Autocomplete (`destinations.json`):**
  - Départ lists northern micro-cities as searchable tags: `Nabeul`, `Kelibia`, `El Haouaria`, `Zaghouan`, `Carthage`, `Sidi Bou Saïd`, `La Marsa`, `Gammarth`, `Ariana`.
  - Our `destinations.json` mentions most of these in `pickupNotes`, but making **Nabeul / Mrezga** (under Hammamet), **Gammarth / La Marsa / La Goulette Cruise Port** (under Tunis), **Skanes / Monastir Habib Bourguiba Airport (MIR)** (under Monastir), and **Chott Mariem / Hergla** (under Port El Kantaoui) searchable in the pickup selector eliminates guest hesitation (*"My hotel is in Nabeul or Gammarth — am I covered?"*).
- **Airport & Intercity Private Transfers (`/transfers` Parity — Non-Djerba Only):**
  - Départ lists 41 transfer routes across 5 vehicle tiers (`Sedan 2 seats`, `SUV/4x4 3–5 seats`, `Microbus 12 seats`, `Minibus 27 seats`, `Bus 49 seats`) + `Include Baby Seat` toggle, covering **Monastir Airport (MIR)**, **Enfidha-Hammamet Airport (NBE)**, and **Tunis-Carthage Airport (TUN)** to `Monastir`, `Sousse`, `Mahdia`, `Hammamet/Nabeul`, and `Tunis` (half of Départ's routes display broken `0.00 TND` prices).
  - **Actionable Upgrade:** Include an **Airport Transfer / Baby Seat Add-On** in Trip Builder (`/build-your-trip`) or a clean non-Djerba **Airport Transfers** option (`MIR`, `NBE`, `TUN` ↔ our 6 hubs in transparent EUR) with **free child/baby seat checkbox**.

### 4.4 Catalogue Filters, Seasonality & Excursion Detail Page Features
1. **Filters to Match & Beat Départ's `/join` & `/private`:**
   - **Duration Buckets:** `Short / Half-Day (0–5h)`, `Full-Day (6–12h)`, `2 Days / 1 Night`, `Multi-Day Circuits (3–7 Days)`.
   - **5-Season Filter & Honesty Badges** *(beating Départ's binary `HauteBasse`)*: **`Spring (Mar–May)`**, **`Summer (Jun & Sep)`**, **`Peak Season (Jul–Aug)`**, **`Autumn (Oct–Nov)`**, **`Winter (Dec–Feb)`** — with smart recommendations (e.g., *Peak Season Jul–Aug* elevates Kuriat Yacht, Catamaran, Watersports & Morning Half-Day Carthage/El Jem while warning of 43°C midday desert heat on Sahara camps; *Winter* greys out closed sea cruises with honest out-of-season badges and elevates Sahara & Roman Heritage).
   - **Guide Language Filter**, **Departure City Filter**, **Standard (Group) vs. VIP (Private) Toggle**, and **Price Sort**.
   - **Operating Weekday Validation (`recurringDepartureDays`):** When a user picks a date on a tour that runs Tue/Thu/Sat, show an instant helpful prompt (*"Departs Tue, Thu & Sat — next available date: Thu, Jul 16"*) instead of Départ's dead-end error string.
2. **Detail Page Features (`TourDetailClient.tsx`) to Match & Surpass Départ:**
   - **Typed Stop-by-Stop Interactive Map:** Départ tags stops with 25 semantic types (`pickup`, `guided_visit`, `walking_tour`, `photo_stop`, `lunch`, `camp`, `overnight`, `boat_tour`, `archaeological_sites`, `dropoff`) + `"Open in Google Maps"`, *but* leaves >50% of tours with 0–1 pins, `0,0` bugs, and no route polyline. **Every single excursion & multi-day tour on `adaymore` must render a complete stop-by-stop timeline synced 1:1 with an interactive route map + master Tunisia routes/attractions explorer.**
   - **"Good to Know / Suitability" Chips:** Clean editorial version of Départ's `Not Suitable For` yellow badges (e.g., *Stroller-friendly*, *Moderate ridge walk*, *Not recommended during pregnancy / severe back issues on 4x4 dune tracks*).
   - **Accommodation & Meal Tier Clarity (on 2–7 Day Tours & Trip Builder):** Explicit tier pills (`Boutique 4* Hotel`, `5* Luxury / Kasbah`, `Troglodyte Cave Lodge`, `Sahara Bedouin / Luxury Tent Camp`) + Meal plan (`Half-Board`, `Full-Board`) + `Include All Monument Entrance Fees` + `Dietary / Allergy Notes`.
   - **Printable / Saveable Itinerary Summary:** Clean print/PDF-ready itinerary sheet (beating Départ's missing `fullProgramUrl` PDFs).

---

## 5. Hero / Search / Booking Widget Analysis: What Départ Does Well & How `adaymore` Beats It

### 5.1 What Départ's Hero Search Widget (`Kx`) Gets Right
On `https://tours.depart-travel-services.com/`, the booking/search bar is **impossible to miss**:
- **Above-the-fold prominence:** Centered directly beneath the H1 (`max-w-5xl mx-auto bg-card/95 backdrop-blur-sm border rounded-2xl shadow-xl p-8`).
- **4 concrete transactional inputs in one horizontal row (`lg:grid-cols-4`):**
  1. **Departure Date Range** (2-month calendar popover with calendar icon).
  2. **Departure City** (select with map-pin icon).
  3. **Tour Type** (`Private Tours`, `Join a Group`, `Build Your Tour`).
  4. **Passengers Popover** (`Adults · Ages 13+` and `Children · Ages 0-12` with `+/-` steppers) + high-contrast **Search** CTA.
- **Immediate Mode Cards Below Hero:** 4 clickable intent cards (`Private Tours`, `Join a Group`, `Build Your Trip`, `Transfers`) give first-time visitors instant mental models of how to book.

### 5.2 Where Départ's Hero & Homepage Fail
1. **Zero Visual Soul:** Plain white/pastel Tailwind boilerplate with no Mediterranean/Sahara photography, no editorial hierarchy, and no map preview.
2. **Broken 38-City Dropdown (`Cse`):** Mixes **Djerba/Zarzis** with tiny suburbs (`Ariana`, `Ben Arous`, `Manouba`, `Raf Raf`) where selecting 20+ of the cities yields **"No results found"**.
3. **Siloed Group vs. Private Routing:** Picking `Private` vs `Join a Group` sends the user to two completely disconnected pages (`/private` multi-select quote form vs `/join` fixed-departure grid) instead of letting travelers compare **Standard vs. VIP** on the same tour.
4. **Dropped Passenger State:** Selecting `2 Adults + 2 Children (Ages 0–12)` in the Hero widget is **discarded** when clicking `Book Now` → `payment.depart-travel-services.com`, forcing the user to re-enter passenger counts in TND without mixed Adult+Child pricing.
5. **No Seasonal Intelligence:** Does not know whether the user is visiting in **Peak July–August** (beach/boat weather) or **January** (prime Sahara trekking weather).

### 5.3 Blueprint: How `adaymore`'s Hero & Homepage Must Beat It
1. **Unmistakable Above-the-Fold Transactional Search & Booking Bar** set over cinematic Tunisian editorial photography, combining 4 high-clarity controls + 1 primary CTA:
   - **Control 1 — Departure City (`From where?`):** Strictly our **6 verified hubs** (*Monastir [Primary]*, *Sousse*, *Port El Kantaoui*, *Mahdia*, *Hammamet*, *Tunis* — **zero Djerba**, zero 0-result cities), each displaying live excursion count & pickup sub-zones (*Skanes, Nabeul, Gammarth, Marina*).
   - **Control 2 — When / 5-Season Smart Date Picker:** Calendar date or month/season quick-pills (**Spring**, **Summer**, **Peak Jul–Aug**, **Autumn**, **Winter**) that automatically pre-select the matching season and filter out out-of-season marine or deep-summer bivouac routes honestly.
   - **Control 3 — Experience & Tier (`What & How?`):** Category (`All Experiences`, `Culture & UNESCO`, `Sahara & Multi-Day Circuits`, `Sea & Kuriat Islands`, `Adventure & Quads`, `Family`) + optional `Standard / VIP Private` pill.
   - **Control 4 — Guests Stepper with Live 50% Child Badge:** `Adults (13+)` and `Children (0–12)` featuring a built-in **`50% OFF ≤12 yrs`** badge — **persisting passenger state into URL/context** so every card, Tour Detail page, Trip Builder, and EUR Checkout immediately shows live calculated family totals (`e.g., 2 Adults + 1 Child = 2.5× Adult EUR`).
2. **Below-the-Fold Homepage Architecture That Converts:**
   - **Quick-Intent Strip** (inspired by Départ's mode cards, elevated): *1-Day Excursions* · *2–7 Day Sahara & UNESCO Circuits* · *VIP Private Charters* · *Build Your Trip Day-by-Day*.
   - **5-Season Curated Shelves** (*Right Now / Peak Summer Escapes*, *Cool-Season Sahara Expeditions*, *Year-Round UNESCO Icons*).
   - **Interactive Homepage Tunisia Master Map** plotting all **6 Departure Hubs** (Monastir highlighted) + major route corridors and 39+ landmarks (strictly zero Djerba), clicking straight into filtered routes and stop-by-stop itineraries.
