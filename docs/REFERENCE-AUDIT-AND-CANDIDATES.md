# Reference Market Audit & Vetted Candidate Experiences (Tunaya)

**Prepared for:** Tunaya Product & Data Architecture (`season-core`) and Operator Review (Zohajr)  
**Scope:** Curated short, half-day, full-day, and up to 2-day / 1-night Sahara excursions departing from **6 supported Tunisian cities**: Monastir *(primary)*, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.  
**Reference Websites Inspected (Read-Only):**
1. **Bravo Tour** — `https://www.bravotour.tn/excursions` *(plus excursion detail pages)*
2. **Wonders of Tunisia** — `https://www.wondersoftunisia.com/` *(plus excursion detail pages, city landing pages, interactive map, and seasonal guides)*
3. **Activity Tunisia** — `https://activitytunisia.com/centres-de-loisirs-touristique-en-tunisie/` *(plus city leisure-centre pages, `/excursions/`, `/trip/`, and activity detail pages)*

---

## 1. Strict Honesty & Non-Copying Guardrails

1. **No competitor facts imported as Tunaya truths:** Branding, customer reviews, star ratings, vessel names, guide claims, contact numbers, email addresses, cancellation policies, and prices observed on the three reference sites are **never** copied into Tunaya as operator-confirmed data.
2. **No assumed operator inventory:** An excursion or activity offered by another Tunisian agency is **never** assumed to be operated by Zohajr. Any new sample item added for prototype/discovery completeness must carry `confirmationStatus: "sample-unconfirmed"` and `Price on request`.
3. **Strict duration & geographic boundaries:** Cross-border Algeria trips, multi-week travel packages, and 3-day / 4-day circuits are **explicitly excluded**. Every candidate remains within short (2–3h), half-day (3.5–5.5h), full-day (6–10h), or <= 2-day / 1-night Sahara scope.
4. **No invented commercial commitments:** Proposed sample tours must **never** fabricate exact EUR/TND tariffs, guaranteed hotel pickup times, fixed operating weekdays, confirmed lunch/ticket inclusions, or binding cancellation terms.
5. **Visual accuracy:** Every recommended sample tour is paired strictly with verified, subject-accurate local WebP assets already catalogued in `data/media-manifest.json`.

---

## 2. Structured Audit of the Three Reference Websites

### 2.1 Bravo Tour (`bravotour.tn/excursions`)

* **Observed Catalog Structure:** Lists 10 mixed domestic excursion and multi-day circuit cards in French, priced in Tunisian Dinars (TND), oriented primarily toward local/domestic Tunisian travellers departing from Sousse (Sahloul), Monastir, and Tunis.
* **Relevant Short / Full-Day Excursions Observed:**
  * *Journée VIP Dar Zaghouan* (Zaghouan / Hammamet region): Full-day ecological countryside farm immersion combining traditional *tabouna* flatbread making, Andalusian *kaak warka* pastry demonstration, fresh farm cheese, olive oil mill, seasonal herbal distillation, farmyard visit for children, eco-museum, gentle nature-and-culture walk, Roman Water Temple, and Zaghouan's Andalusian old town.
  * *Journée VIP Dar El Hanchir (Oueslatia / Kesra & Sidi Rimeni)* (departing Monastir & Sousse): Countryside farm breakfast/lunch paired with a guided nature-and-heritage walk around Kesra and Sidi Rimeni in the central highlands.
  * *Randonnée Oued Zitoun* (Bizerte governorate): Full-day nature hike to waterfall and wooded river valley in northern Tunisia (departing Sousse early morning, returning evening; self-catered hike).
  * *Tunis – Carthage*: Classic full-day coach circuit (Bardo Museum, Tunis Medina & Avenue Habib Bourguiba, La Goulette lunch stop, Carthage Antonine Baths & Byrsa Hill, Sidi Bou Saïd).
* **Explicitly Excluded Offerings on Bravo Tour:**
  * *Circuit Algérie* — excluded (cross-border Algeria travel).
  * *Circuit Sud Tunisien 4 jours / 3 nuits (Festival Douz)*, *Réveillon Berbère au cœur du Sahara* (multi-day), *Circuit Djerba 4 jours*, *Circuit Tabarka Aïn Draham 3 jours*, *Circuit Berbère & Festival Douz 4 jours* — all excluded (3–4 day circuits beyond Tunaya's <= 2-day / 1-night boundary).
* **Seasonal Patterns Observed:** Strong autumn and spring focus for countryside eco-farms (*Dar Zaghouan*, *Dar El Hanchir*) and northern waterfall hikes (*Oued Zitoun*), plus December/winter focus for southern Sahara circuits.
* **Booking & UX Takeaways:** Uses legacy static dated posts (several archived from 2016–2021) and phone/quote-only reservation. **Takeaway for Tunaya:** Countryside eco-farm and culinary-terroir day trips are genuinely popular from Monastir/Sousse/Hammamet outside peak beach months, and modern guests need transparent seasonal context and structured inquiry flows rather than stale dated flyers.

### 2.2 Wonders of Tunisia (`wondersoftunisia.com`)

* **Observed Catalog Structure:** Focused, modern boutique catalog of **8 core excursions** aimed at international visitors (FR/EN/DE), built around hotel pickup from Monastir, Sousse, Mahdia, and Hammamet, plus airport/hotel transfers.
* **Excursions Observed:**
  1. *Îles Kuriat en yacht* (full-day marine reserve cruise from Monastir Marina, small group).
  2. *Kuriat en bateau privé — VIP* (private full-day boat charter).
  3. *Grand Heritage Tour* (full-day Roman/Numidian/Berber overland route: Zaghouan Water Temple, Dougga UNESCO site, Makthar, and Kesra mountain village).
  4. *El Jem — Amphithéâtre Romain & Musée des Mosaïques* (morning half-day heritage tour).
  5. *Tunis · Carthage · Sidi Bou Saïd* (full-day capital circuit via St. Vincent de Paul Cathedral, Tunis Medina, La Goulette lunch, Carthage Antonine Baths, and Sidi Bou Saïd).
  6. *Parc Friguia — Safari Famille* (half-day wildlife park & animal presentations in Bouficha).
  7. *Sahara — 1 jour* (intensive 16-hour full-day southern run: Matmata troglodyte home, Star Wars set, Ksar Ghilane oasis & camel ride).
  8. *Sahara — 2 jours / 1 nuit* (El Jem, Matmata, Ksar Ghilane oasis, sunset quad to Tisavar ruins, overnight Berber desert camp, Tataouine/Ksar Ouled Soltane & Chenini).
* **Destination & Editorial Organization:**
  * Dedicated departure-city landing pages (`/excursions-monastir`, `/excursions-sousse`, `/excursions-hammamet`) tailored to hotel pickup realities from each coast.
  * Interactive discovery map (`/decouvrir-la-tunisie`) grouping sites into *Roman & Heritage*, *Desert & Berber Villages*, and *Sea & Coastal Villages*.
  * Practical editorial guides (`/guides`, `/guide-tunisie-hiver`, `/guide-iles-kuriat`, `/guide-excursion-sahara`, `/guide-que-faire-monastir`).
* **Seasonal Patterns Observed:** Explicitly and honestly educates travellers on Tunisia's four-season rhythm:
  * **Winter / Shoulder seasons (Autumn–Spring):** Ideal for the Sahara (comfortable daytime 18–24°C vs 45°C July peaks; crisp stargazing nights with warm jacket advised) and uncrowded Roman ruins like El Jem and Dougga.
  * **Summer / Warm sea months:** Peak for Kuriat Islands swimming and marine trips, whereas winter sea outings face cold water, wind, and weather postponements.
* **Booking & UX Takeaways:** Clear separation of pickup cities, honest seasonal suitability advice, transparent multi-day vs single-day Sahara trade-offs, and dedicated airport/hotel transfer inquiry capture. *(All pricing, reviews, policies, and vessel details remain strictly excluded from Tunaya.)*

### 2.3 Activity Tunisia (`activitytunisia.com/centres-de-loisirs-touristique-en-tunisie/`)

* **Observed Catalog Structure:** Organizes experiences around a network of **city-based Tourist Leisure & Activity Centres** (*Centres de loisirs touristique*), with dedicated pages for **Monastir, Sousse, Hammamet, Mahdia, and Gammarth** *(plus out-of-scope hubs such as Tabarka, Djerba, and Tozeur)*, alongside a filterable `/trip/` directory and `/excursions/` overview.
* **Activity & Leisure Spectrum Observed:**
  * **Land & Countryside Leisure:** Quad biking (forest/beach & VIP circuits), off-road **buggy** trails (2–3h countryside/forest tracks near Monastir/Sousse/Hammamet), camel rides & caravan outings, horseback riding (beach/countryside/lessons), karting, cycling/e-scooter.
  * **Marine & Resort Watersports:** Wooden pirate boat cruises, catamaran sailing, private boats & full-day yachts, **scuba diving** (*Plongée sous-marine* beginner & certified dives from Monastir), jet-ski, parasailing (*parachute*), banana boat, towed inflatables (*big mable*, *ski-biscuit*), pedal boats, water-skiing.
  * **Cultural, Culinary & Short Local Walks:** Hands-on **Tunisian cooking workshops** (*Atelier cuisine* in Monastir — 2–3h preparing couscous, brik, tajine, spices), plus short/half-day city walks in **Hammamet Medina & Yasmine Hammamet**, **Nabeul (half-day)**, **Sousse Medina**, **Port El Kantaoui**, **Monastir Medina & Bourguiba Museum**, **Carthage**, **Bardo**, and **Tunis Avenue**.
  * **Longer Excursions:** Tunis/Carthage/Sidi Bou Saïd, Kairouan (1 day), El Jem, Dougga, and 2-day Sahara *(plus an excluded 3-day Safari)*.
* **Destination & Taxonomy Patterns:** Filterable by Destination, Activity Type, and Trip Style (`Child Friendly`, `Nature Walk`, `Atelier cuisine`, `Weekend Trips`, `Desert & Sahara`).
* **Booking & Quality Takeaways:** Uses quote/request (*Devis*) and WhatsApp inquiry flows rather than live inventory. Notably, several city centre pages exhibit copy-paste template errors (e.g., Tabarka introductory copy appearing under Monastir, Hammamet, and Gammarth headings). **Takeaway for Tunaya:** Modular local resort-centre activities — especially **family-friendly outdoor leisure sessions and hands-on culinary/craft experiences** — fill a real half-day demand gap near Monastir, Sousse, and Hammamet, provided copy is bespoke, accurate, and honestly labelled as unconfirmed until Zohajr approves partners.

---

## 3. Comparison Against Existing 24 Tunaya Excursions

Tunaya currently holds **24 excursions** in `data/excursions.json` across 5 categories (`cultural-historical`: 8, `sahara-desert`: 4, `mediterranean-coastal`: 5, `adventure-outdoor`: 5, `family`: 2).

| Theme / Region | Existing Coverage in `data/excursions.json` | Reference Site Signal | Duration & 6-City Fit | Assessment & Action |
|---|---|---|---|---|
| **Tunis / Carthage / Sidi Bou Saïd** | `tunis-medina-carthage-sidi-bou-said` (Full-day, all 6 cities, Bardo option) | Bravo Tour, Wonders, Activity Tunisia | Full-day; all 6 cities | **Already Covered.** Put focused half-day Tunis Medina & Bardo walk in internal backlog for Zohajr. |
| **El Jem** | `el-jem-roman-amphitheatre-half-day` (Half-day, 5 cities) + `el-jem-kairouan-monastir-heritage` (Full-day) | Wonders, Activity Tunisia | Half-day / Full-day; 5 cities | **Already Covered.** Strong coverage from Sahel & Hammamet. |
| **Kairouan** | `el-jem-kairouan-monastir-heritage` (combined with El Jem & Monastir) | Activity Tunisia (1-day Kairouan) | Full-day; Sahel & Hammamet | **Partially Covered.** Dedicated Kairouan Medina & Carpet Craft day logged in internal backlog for Zohajr. |
| **Monastir** | `monastir-ribat-medina-half-day`, `sahel-tricity-monastir-sousse-kantaoui`, Kuriat boats, quad/camel/horse | Wonders, Activity Tunisia | Short / Half-day / Full-day; primary city | **Well Covered** for heritage & sea; gap in **family leisure-centre / culinary craft** sessions (see Sample Addition #2). |
| **Sousse & Port El Kantaoui** | `sahel-tricity-monastir-sousse-kantaoui`, `mediterranean-catamaran-sailing`, `quad-camel-coastal-hergla-combo`, `sahel-pirate-boat-coastal-cruise` | Wonders, Activity Tunisia | Short / Half-day / Full-day | **Well Covered** for medina, marina & quad/camel; shares **family outdoor leisure centre** gap (Sample Addition #2). |
| **Mahdia** | `mahdia-fatimid-medina-cape-africa` (Half-day), `mahdia-traditional-fishing-cove-swim` (Half-day) | Activity Tunisia (15 Mahdia leisure listings) | Half-day; Mahdia + Sahel | **Well Covered** for heritage & traditional fishing; leisure/watersports options logged in backlog. |
| **Zaghouan & Takrouna** | `zaghouan-zriba-el-oulia-mountain-hike` (Full-day active mountain ridge hike) | Bravo Tour (*Dar Zaghouan* eco-farm), Wonders (*Grand Heritage Tour*) | Full-day; Hammamet, Tunis, Sahel | **Distinct Gap Identified:** Existing tour #21 is an active ridge hike. No gentle **countryside eco-farm, olive-grove & culinary heritage** day exists -> **Promote as Sample Addition #1**. |
| **Nature & Countryside Day Trips** | Only mountain hike (#21) & short olive-grove quad (#18) | Bravo Tour (*Dar Zaghouan*, *Dar El Hanchir*, *Oued Zitoun*), Activity Tunisia (*Nature Walk*) | Half-day / Full-day | **High-Value Seasonal Gap:** Covered via Sample Addition #1 (Zaghouan eco-farm & olive groves) + Sample Addition #3 (Korba coastal flamingo wetlands); Ichkeul/Bizerte & Oueslatia/Kesra placed in internal backlog (requires Zohajr sign-off & dedicated local photography). |
| **Family & Local Leisure / Outdoor Centres** | Only 2 primary `family` tours (`friguia-animal-park-family-safari`, `family-pirate-ship-calm-water-snorkeling`) | Activity Tunisia (*Centres de loisirs touristique* in Monastir/Sousse/Hammamet + *Atelier cuisine* + *Buggy*) | Short / Half-day; Sahel & Hammamet | **High-Value Category Gap:** `family` is the thinnest category (2 of 24). Adding a multi-activity **Sahel Family Outdoor Leisure Centre & Local Craft Session** -> **Promote as Sample Addition #2**. |
| **Cap Bon / Hammamet Coastal & Artisan** | `cap-bon-punic-coast-nabeul-kelibia` (Full-day Punic ruins & Kelibia Fort) — **zero** dedicated Hammamet Medina / coastal nature tours | Activity Tunisia (*Hammamet Medina & Yasmine*, *Nabeul 1/2 day*), real Korba lagoon wetland wildlife | Half-day; Hammamet, Tunis & Sahel | **Distinct Gap Identified:** Hammamet is a supported departure city with 3 verified local photos (`hammamet-kasbah-medina`, `hammamet-beach`, `hammamet-yasmine-marina`) + verified Korba flamingo photo (`friguia-park-flamingos`) yet no dedicated coastal/wetland/artisan half-day -> **Promote as Sample Addition #3**. |
| **<= 2-Day Sahara Routes** | 4 distinct 2-day / 1-night tours (`two-day-sahara-express`, `two-day-ksar-ghilane-matmata`, `two-day-star-wars-desert-oases`, `two-day-private-desert-camp-starlight`) | Wonders (*Sahara 1 jour* & *Sahara 2 jours*), Activity Tunisia (*Sahara 2 jours*) | 1-day (very long 15–16h) or 2-day / 1-night | **2-Day Sahara Fully Covered.** Intensive 1-day Sahara run placed in internal backlog pending Zohajr's operational feasibility & fatigue assessment. |
| **Algeria / 3–4 Day Circuits / Multi-Week** | None | Bravo Tour (*Algérie*, *3–4 jour circuits*), Activity Tunisia (*3 jours Safari*) | Out of scope | **Strictly Excluded.** Never add to Tunaya catalog. |

---

## 4. Three Vetted Non-Duplicate Sample Additions (for `season-core`)

All three additions below are **genuinely distinct** from the 24 existing tours, cover underrepresented niches (Countryside Eco-Farm & Culinary, Family Outdoor Leisure Centre, and Coastal Wetlands & Artisan Medina), strengthen **Tunisia Beyond Summer** (Autumn/Winter/Spring) alongside **Summer in Tunisia**, use **100% unique primary images** from `data/media-manifest.json` (none currently used as a primary card photo on the 24 existing tours), and strictly enforce unconfirmed/on-request honesty.

### Shared Honesty Rules for All 3 Sample Additions
* `confirmationStatus`: `"sample-unconfirmed"` *(legacy `verificationStatus`: `"requires-client-confirmation"`)*
* Pricing rule: `basis: "on-request"`, `adultPrice: null`, `childPrice: null`, `flatPrice: null` -> displays strictly as **`Price on request`** (never `€0`).
* Schedule & availability: Clearly noted as **illustrative sample timing** (`availabilityNote` / `scheduleNote`: *"Sample itinerary — operating days, pickup times, and exact inclusions are subject to operator confirmation."*), `instantConfirmation: false`.
* Cancellation policy: `"Subject to operator confirmation prior to booking."`
* Inclusions / Exclusions: Frame as *typical sample elements confirmed on inquiry* — never guarantee specific restaurants, private venues, entry tickets, or lunch menus as confirmed facts.
* `sourceUrls`: `[]` *(do not link competitor URLs as verified sources for unconfirmed sample tours)*.

---

### Sample Addition 1: Zaghouan Countryside Eco-Farm, Olive Groves & Culinary Heritage

* **ID:** `tour-zaghouan-countryside-farm-culinary-day`
* **Slug:** `zaghouan-countryside-farm-culinary-day`
* **Title:** `Zaghouan Countryside Eco-Farm, Olive Groves & Culinary Heritage`
* **Subtitle:** `An unhurried rural day among Zaghouan's olive groves, traditional flatbread ovens, Andalusian pastry craft, and mountain spring heritage.`
* **Category:** `cultural-historical`
* **Secondary Categories:** `["family"]`
* **Destination Region:** `Zaghouan Countryside & Andalusian Old Town`
* **Why Non-Duplicate:** Distinct from `zaghouan-zriba-el-oulia-mountain-hike` (which is an active ridge hike for `adventure-outdoor`). This is an easy, family-paced rural terroir & culinary immersion inspired by the Tunisian countryside eco-farm day-trip format observed on Bravo Tour (*Dar Zaghouan*) and Wonders of Tunisia's Zaghouan heritage interest.
* **Primary Departure City:** `hammamet`
* **Departure Cities:** `["hammamet", "tunis", "sousse", "port-el-kantaoui", "monastir"]`
* **Duration (Illustrative):** `Full-Day · 6h 30m` (`durationDays: 1`, `durationHours: 6.5`; e.g., illustrative `09:00`–`15:30` from Hammamet/Tunis, `08:30`–`15:00` or `08:30`–`16:00` from Sahel cities — ensure `durationHours` matches `departureTime` -> `returnTime` exactly on every city option!)
* **Difficulty / Family:** `difficulty: "easy"`, `familyFriendly: true`
* **Seasonal Metadata:**
  * `availableSeasons`: `["autumn", "winter", "spring", "summer"]`
  * `operatingMonths`: `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]` *(illustrative)*
  * `recommendedSeasons`: `["autumn", "winter", "spring"]` *(prime olive harvest in autumn, blooming wild herbs in spring, crisp mild mountain air in winter — ideal showcase for "Tunisia Beyond Summer")*
  * `seasonalNote`: `"Sample seasonal guide — rural farm workshops and herb or olive-press activities vary by harvest season and require operator confirmation."`
  * `weatherDependency`: `{ level: "low", note: "Most courtyard craft and culinary demonstrations can run under shelter; orchard walks adapt in heavy rain." }`
* **Verified Local Images (`data/media-manifest.json`):**
  * Primary: `activity-olive-groves` (`/images/activities/activity-olive-groves.webp`)
  * Gallery: `activity-tunisian-mint-tea` (`/images/activities/activity-tunisian-mint-tea.webp`), `zaghouan-water-temple` (`/images/landmarks/zaghouan-water-temple.webp`), `takrouna-berber-village` (`/images/destinations/takrouna-berber-village.webp`)
* **Proposed Checkpoints (Day 1, illustrative times):**
  1. Departure pickup (`Hammamet / Selected Departure City`, `[36.4000, 10.6167]`)
  2. Countryside Eco-Farm & Olive Grove Walk (`Zaghouan Foothills`, `[36.3989, 10.1422]`, `imageId: "activity-olive-groves"`)
  3. Traditional Bread, Mint Tea & Regional Craft Demonstration (`Zaghouan Countryside`, `[36.4025, 10.1430]`, `imageId: "activity-tunisian-mint-tea"`)
  4. Roman Water Temple & Andalusian Old Town Stroll (`Zaghouan`, `[36.3897, 10.1308]`, `imageId: "zaghouan-water-temple"`)
  5. Return drop-off (`Selected Departure City`)
* **Honest Sample Inclusions / Exclusions:**
  * Included (subject to confirmation): `"Proposed private or small-group return transport (confirmed on inquiry)"`, `"Proposed rural farm visit and regional tasting outline (final activities confirmed by operator)"`, `"Guided visit to Zaghouan springhead and old town (confirmed on inquiry)"`
  * Excluded: `"Final tariff, farm meal menu, optional workshops, and drinks are confirmed individually upon request"`

---

### Sample Addition 2: Sahel Family Outdoor Leisure Centre & Tunisian Craft Session

* **ID:** `tour-sahel-family-leisure-centre-session`
* **Slug:** `sahel-family-leisure-centre-session`
* **Title:** `Sahel Family Outdoor Leisure Centre & Tunisian Craft Session`
* **Subtitle:** `A relaxed half-day near the Sahel resorts combining supervised outdoor leisure-centre activities with a hands-on Tunisian mint-tea and culinary discovery.`
* **Category:** `family`
* **Secondary Categories:** `["adventure-outdoor"]`
* **Destination Region:** `Monastir & Sousse Sahel Countryside`
* **Why Non-Duplicate:** Strengthens the underrepresented `family` category (currently only Friguia zoo and a pirate boat). Directly inspired by Activity Tunisia's Monastir and Sousse *Centres de loisirs touristique* and *Atelier cuisine* model — offering mixed-age families a short-transfer modular outdoor leisure & local hospitality session instead of a standalone 2-hour quad/camel ride or long highway excursion.
* **Primary Departure City:** `monastir`
* **Departure Cities:** `["monastir", "sousse", "port-el-kantaoui", "mahdia", "hammamet"]`
* **Duration (Illustrative):** `Half-Day · 3h 30m` (`durationDays: 1`, `durationHours: 3.5`; e.g., illustrative `09:30`–`13:00` from Monastir/Sousse/PEK, `09:00`–`13:00` (`4h`) from Mahdia/Hammamet — keep `durationHours` strictly aligned with `departureTime` -> `returnTime`!)
* **Difficulty / Family:** `difficulty: "easy"`, `familyFriendly: true`
* **Seasonal Metadata:**
  * `availableSeasons`: `["spring", "summer", "autumn", "winter"]`
  * `operatingMonths`: `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]` *(illustrative)*
  * `recommendedSeasons`: `["spring", "summer", "autumn"]` *(morning or late-afternoon sessions keep summer comfortable; mild midday pace in spring and autumn)*
  * `seasonalNote`: `"Sample seasonal guide — exact leisure-centre partner, outdoor track mix, and cooking workshop availability require operator confirmation."`
  * `weatherDependency`: `{ level: "moderate", note: "Outdoor tracks and garden sessions are weather-sensitive in heavy rain or strong winds; indoor craft and culinary elements remain feasible." }`
* **Verified Local Images (`data/media-manifest.json`):**
  * Primary: `activity-tunisian-mint-tea` (`/images/activities/activity-tunisian-mint-tea.webp`)
  * Gallery: `activity-horseback-riding` (`/images/activities/activity-horseback-riding.webp`), `activity-quad-safari` (`/images/activities/activity-quad-safari.webp`), `monastir-medina` (`/images/destinations/monastir-medina.webp`)
* **Proposed Checkpoints (Day 1, illustrative times):**
  1. Resort Pickup (`Monastir / Selected Departure City`, `[35.7643, 10.8113]`)
  2. Sahel Outdoor Leisure Centre Welcome & Supervised Circuits (`Monastir–Sousse Countryside`, `[35.7920, 10.7450]`, `imageId: "activity-quad-safari"`)
  3. Family Culinary & Mint-Tea Hospitality Session (`Sahel Leisure Grounds`, `[35.7920, 10.7450]`, `imageId: "activity-tunisian-mint-tea"`)
  4. Return to Hotel (`Selected Departure City`)
* **Honest Sample Inclusions / Exclusions:**
  * Included (subject to confirmation): `"Proposed short return transfer from nearby resort hotels (confirmed on inquiry)"`, `"Proposed supervised leisure-centre access and family hospitality break (exact activities confirmed by operator)"`
  * Excluded: `"Specific motorized add-ons (buggy/quad upgrades), child age limits, and final per-family pricing are confirmed on request"`

---

### Sample Addition 3: Hammamet Kasbah, Nabeul Ceramics & Korba Flamingo Wetlands

* **ID:** `tour-hammamet-medina-nabeul-korba-wetlands`
* **Slug:** `hammamet-medina-nabeul-korba-wetlands`
* **Title:** `Hammamet Kasbah, Nabeul Ceramics & Korba Flamingo Wetlands`
* **Subtitle:** `Pair Hammamet's seaside Kasbah and Nabeul's artisan pottery quarter with seasonal birdwatching along the coastal lagoons of Korba on the Cap Bon shore.`
* **Category:** `mediterranean-coastal`
* **Secondary Categories:** `["cultural-historical"]`
* **Destination Region:** `Hammamet, Nabeul & Korba Coastal Lagoon (Cap Bon)`
* **Why Non-Duplicate:** Completely distinct from `cap-bon-punic-coast-nabeul-kelibia` (which focuses on Punic Kerkouane ruins and Kelibia's northern fortress). Gives **Hammamet** its own destination showcase (currently absent from the 24 tours), reflects Activity Tunisia's Hammamet Medina & Nabeul half-day demand, and adds authentic **coastal eco-nature** (Korba lagoon wetlands, home to greater flamingos) backed by our actual Korba lagoon photograph (`friguia-park-flamingos`).
* **Primary Departure City:** `hammamet`
* **Departure Cities:** `["hammamet", "tunis", "sousse", "port-el-kantaoui", "monastir"]`
* **Duration (Illustrative):** `Half-Day · 5h` (`durationDays: 1`, `durationHours: 5.0` from Hammamet; `6h` from Tunis/Sousse/PEK/Monastir — keep `durationHours` strictly aligned with `departureTime` -> `returnTime`!)
* **Difficulty / Family:** `difficulty: "easy"`, `familyFriendly: true`
* **Seasonal Metadata:**
  * `availableSeasons`: `["spring", "summer", "autumn", "winter"]`
  * `operatingMonths`: `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]` *(illustrative)*
  * `recommendedSeasons`: `["spring", "autumn", "winter"]` *(peak migratory bird & flamingo observation at Korba wetlands and comfortable medina walking; breezy coastal half-day in summer too)*
  * `seasonalNote`: `"Sample seasonal guide — Korba wetland bird sightings are seasonal and natural (not guaranteed); Nabeul market rhythm peaks on Fridays. Subject to operator confirmation."`
  * `weatherDependency`: `{ level: "moderate", note: "Coastal wetland viewpoints and Hammamet seafront walls are exposed in strong wind or rain." }`
* **Verified Local Images (`data/media-manifest.json`):**
  * Primary: `hammamet-kasbah-medina` (`/images/destinations/hammamet-kasbah-medina.webp`)
  * Gallery: `friguia-park-flamingos` (`/images/activities/friguia-park-flamingos.webp` — photographed at Korba Lagoon), `cap-bon-nabeul-pottery` (`/images/landmarks/cap-bon-nabeul-pottery.webp`), `hammamet-beach` (`/images/destinations/hammamet-beach.webp`)
* **Proposed Checkpoints (Day 1, illustrative times):**
  1. Hotel Pickup (`Hammamet / Selected Departure City`, `[36.4000, 10.6167]`)
  2. Hammamet Medina & 15th-Century Kasbah Seafront (`Hammamet`, `[36.3941, 10.6142]`, `imageId: "hammamet-kasbah-medina"`)
  3. Nabeul Traditional Pottery & Artisan Workshops (`Nabeul`, `[36.4561, 10.7376]`, `imageId: "cap-bon-nabeul-pottery"`)
  4. Korba Coastal Lagoon & Wetland Overlook (`Korba, Cap Bon`, `[36.5786, 10.8586]`, `imageId: "friguia-park-flamingos"`)
  5. Return Drop-Off (`Selected Departure City`)
* **Honest Sample Inclusions / Exclusions:**
  * Included (subject to confirmation): `"Proposed return air-conditioned transport (confirmed on inquiry)"`, `"Proposed guided coastal heritage and wetland viewpoint route (exact stops confirmed by operator)"`
  * Excluded: `"Monument admission fees, artisan purchases, refreshments, and final pricing are confirmed upon request"`

---

## 5. Internal Candidate Backlog Requiring Zohajr's Confirmation

The following high-potential candidates emerged from inspecting Bravo Tour, Wonders of Tunisia, and Activity Tunisia, but are **held back from the public demo catalog** until Zohajr confirms operational feasibility, local partners, pricing, and (where noted) authentic photography.

| Backlog ID | Candidate Experience | Reference Signal | Duration | Plausible Departure Cities | Best Seasons | Why Held for Zohajr Confirmation |
|---|---|---|---|---|---|---|
| `BL-01` | **1-Day Sahara Express (Matmata & Ksar Ghilane)** | Wonders (*Sahara 1 jour*) | Full-Day (15–16h, very early start) | Monastir, Mahdia, Sousse, Port El Kantaoui *(too far from Tunis)* | Autumn, Winter, Spring | Very long driving day (~700+ km round trip); confirm whether Zohajr recommends 1-day Sahara or prefers keeping Sahara strictly 2-day / 1-night for guest comfort. |
| `BL-02` | **Grand Roman & Berber Circuit (Zaghouan, Dougga, Makthar & Kesra)** | Wonders (*Grand Heritage Tour*) | Full-Day (10–11h) | Hammamet, Tunis, Sousse, Monastir, Mahdia | Autumn, Winter, Spring | Overlaps partially with `dougga-testour-heritage-day` and `zaghouan-zriba-el-oulia-mountain-hike`; confirm if Zohajr wants a combined 4-site archaeological marathon or separate focused routes. Also requires verified Makthar & Kesra imagery. |
| `BL-03` | **Ichkeul National Park & Bizerte Coastal Nature Day** | Bravo Tour (*Oued Zitoun / Bizerte* hiking demand) + UNESCO nature gap | Full-Day (8–10h) | Tunis, Hammamet *(long day from Sousse/Monastir)* | Winter, Spring, Autumn | Strong northern eco-nature demand (UNESCO lake & migratory birds), but **no verified Ichkeul/Bizerte photos exist in `data/media-manifest.json`** yet; requires Zohajr route sign-off and authentic imagery. |
| `BL-04` | **Oueslatia & Kesra Highland Eco-Farm Hike** | Bravo Tour (*Dar El Hanchir / Oueslatia–Kesra*) | Full-Day (9–10h) | Monastir, Sousse, Port El Kantaoui, Mahdia | Autumn, Winter, Spring | Genuine off-the-beaten-path Sahel hinterland route, but requires confirmed farm host relationship and local mountain trail guide plus authentic Kesra photography. |
| `BL-05` | **Monastir & Sahel Guided Buggy Adventure** | Activity Tunisia (*Buggy à Monastir / Sousse / Hammamet*) | Short (2–3h) | Monastir, Sousse, Port El Kantaoui, Hammamet | All year (best Spring/Autumn) | Confirm licensed buggy fleet partner, insurance coverage, minimum driver age, and whether to position separately from `sahel-olive-groves-quad-safari`. |
| `BL-06` | **Monastir Introductory Scuba Diving & Reef Discovery** | Activity Tunisia (*Plongée sous-marine à Monastir*) | Half-Day (3–4h) | Monastir, Sousse, Port El Kantaoui, Mahdia | Late Spring, Summer, Early Autumn | High safety/certification sensitivity — requires Zohajr to confirm certified diving centre (CMAS/PADI), medical waiver rules, and real diving imagery. |
| `BL-07` | **Dedicated Kairouan Sacred City & Carpet Craft Full-Day** | Activity Tunisia (*Kairouan 1 Jour*) | Half-Day / Full-Day (5–7h) | Monastir, Sousse, Port El Kantaoui, Mahdia, Hammamet | Autumn, Winter, Spring | Currently bundled with El Jem & Monastir (`el-jem-kairouan-monastir-heritage`); confirm demand for a slower standalone Kairouan cultural day (unused verified assets `kairouan-medina` & `kairouan-carpets` already available!). |
| `BL-08` | **Tunis Medina Souks & Bardo Museum Cultural Deep-Dive** | Activity Tunisia (*Bardo*, *L'avenue*) | Half-Day (4–5h) | Tunis, Hammamet | All year (especially Winter/Rainy days) | Unused verified assets (`tunis-medina-souks`, `tunis-zitouna-mosque`, `tunis-bardo-gallery`) already available; confirm if Zohajr wants a dedicated half-day option for Tunis-based travellers alongside the full-day Carthage/Sidi Bou Saïd route. |
| `BL-09` | **Sahel Summer Watersports Desk (Jet-Ski, Parasailing, Paddle)** | Activity Tunisia (Monastir/Sousse/Hammamet/Mahdia nautical centres) | Short (30m–2h) | Monastir, Sousse, Port El Kantaoui, Mahdia, Hammamet | Summer (Jun–Sep) | Strictly seasonal & high-weather-dependency marine activities; confirm licensed nautical base partners and whether Tunaya should sell short watersports or keep focus on curated excursions. |
| `BL-10` | **Airport & Inter-City Private Transfers** | Wonders (*Transferts*), Activity Tunisia (*Transfert*) | Point-to-point | Enfidha (NBE), Monastir (MIR), Tunis-Carthage (TUN) <-> 6 cities | All year | Dedicated inquiry flow (`TransferRequest`) is being integrated as a quote/request form; confirm Zohajr's vehicle classes, luggage capacities, night surcharges, and fixed city-pair tariffs before publishing rates. |

---

## 6. Out-of-Scope Items Permanently Excluded

To keep Tunaya focused on Zohajr's real short-stay excursion market from the 6 supported departure cities, the following competitor offerings were reviewed and **permanently excluded**:
* Cross-border Algeria circuits (*Circuit Algérie* on Bravo Tour)
* Multi-week or 3-day / 4-day southern or northern circuits (*Circuit Sud Tunisien 4 jours*, *Circuit Djerba 4 jours*, *Circuit Tabarka Aïn Draham 3 jours*, *Circuit Berbère 4 jours*, *Excursion Safari 3 jours* on Bravo Tour & Activity Tunisia)
* Car-rental agency listings (*Location de voiture* on Activity Tunisia) and standalone hotel/Omra package bookings (*Hôtels*, *Omra*, *Voyages Organisés* on Bravo Tour)
