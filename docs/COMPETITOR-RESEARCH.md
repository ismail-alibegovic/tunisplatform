# Competitor Research & Tunisia Excursion Matrix

**Platform Working Brand:** Tunaya *(temporary working brand; configurable for Tuniway / Zayra)* `[requires-client-confirmation]`  
**Scope Enforcement:** Strictly 6 coastal and northern departure hubs — **Monastir (primary hub), Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui**. Excludes Djerba-only and Zarzis-only excursions and multi-day circuits exceeding 2 days.  
**Verification Legend:**
- `[source-verified]` — Observed directly in live public pages or verified search outputs during this research pass (no booking or payment forms were ever submitted).
- `[inferred-demo]` — Synthesized operational baseline (e.g., standardized pickup windows, coordinate centroids, normalized English titles, or demo tier rules) derived from verified regional patterns.
- `[requires-client-confirmation]` — Commercial, contractual, or operational parameter requiring local operator sign-off prior to production launch.

---

## 1. Executive Summary & Market Positioning

Across the Tunisia excursions landscape, travelers departing from **Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, and Tunis** currently face a fragmented market split into three weak archetypes:

1. **Mass Charter Tour Operators (Rainbow, SeePlaces / Itaka):** Strong logistics, clear hotel pickup schedules, and Polish/Central European market penetration, but dated directory UX, mixed-language catalog fragments, and coach-heavy itineraries with brief monument stops.
2. **Local Multi-Subdomain Agencies (Départ Travel Services, Tunisia Trips, Tunisia Travel Guide):** Broad catalogs and genuine Sahara/heritage knowledge, yet heavily anchored in Djerba, suffering from inconsistent English/French mixing, multi-domain checkout redirects (e.g., `depart-travel-services.com` → `tours.depart-travel-services.com` → `payment.depart-travel-services.com`), and opaque pricing basis switches.
3. **Boutique Private-Vehicle Specialists (Wonders of Tunisia, Excursion Tunisie, Tunisia Attractions, The Landlord):** Much stronger clarity on per-vehicle vs. per-person pricing, pickup times by city, and Stripe/no-deposit trust signals, yet limited to narrow catalogs (7–15 items) and lacking a cohesive editorial brand capable of serving both curated small-group departures and private-vehicle charters under one roof.

**Strategic Opportunity for Tunaya:** Combine **Editorial Mediterranean Craft** storytelling (inspired by Black Tomato, Much Better Adventures, Abercrombie & Kent, and Fjord Tours) with **Monastir-first Sahel operational clarity**—delivering a single-domain, EUR-first, transparent booking flow that separates Group vs. Private pricing cleanly and respects local pickup geography across all 6 hubs.

---

## 2. Competitor & Editorial Reference Benchmarks

### 2.1 Direct Tunisia Operators & Marketplaces

| Reference | URLs Inspected | Positioning & Business Model | Pricing & Payment UX | Strengths | Weaknesses & Risks to Avoid |
|---|---|---|---|---|---|
| **Départ Travel Services** | `depart-travel-services.com/eng/`, `/excursion-en/`, `/tours-en/`, `tours.depart-travel-services.com/` (`/join`, `/private`, `/tours/2-day-express-sahara-tour`), `payment.depart-travel-services.com/products/activity/1703232026` | Full-spectrum Tunisian DMC operating Djerba-anchored and northern excursions, split into Join-a-Group (`/join`) and Private (`/private`) catalogs `[source-verified]`. | Mixed: `excursion-en` states *"Price based on 4 people"* (e.g., €70–€175), `/join` lists per-person EUR (€19–€185 for 1–2 day tours), `/private` mixes group and per-person prices (2-day Sahara €699 vs. €130–€175). Checkout redirects to `payment.depart-travel-services.com` via **ClicToPay in TND** `[source-verified]`. | Deep Sahara logistics (Sabria camp, Ksar Ghilane, Matmata), explicit 6:00 AM pickup and day-by-day descriptions, multilingual support (EN/FR/DE/IT), WhatsApp contact `[source-verified]`. | Three disconnected subdomains; untranslated French strings on English pages (*"Depuis Sousse..."*, *"Nos services et Assistance 24/7"*); heavy Djerba bias; Djerba Explore/Crocodile Park mixed into `/join`; ClicToPay TND redirect breaks EUR checkout confidence `[source-verified]`. |
| **Rainbow (R.pl)** | `r.pl/tunezja`, `r.pl/wycieczki-fakultatywne/kierunki/tunezja`, `/monastyr`, `/al-mahdijja`, `/susa`, `/hammamet` | Major Polish package-tour operator offering facultative excursions open to *any* traveler (not only Rainbow hotel guests) across Monastir (6), Sousse (5), Mahdia (5), and Hammamet (4) `[source-verified]`. | Transparent **PLN per-person** pricing (`119–299 zł/os.`), instant pickup city + date selector, cart & "Buy Now" flow, flexible cancellation, ratings on a `/6` scale (`4.6/6–5.4/6`) `[source-verified]`. | Crucial benchmark for **Monastir & Mahdia** demand; explicit pickup windows (e.g., Sousse/Port El Kantaoui 06:00–06:30, Mahdia 07:00), clear child rules (e.g., child under 10 shares camel with parent), explicit split between Polish-guided cultural tours and English-staffed marine/active tours `[source-verified]`. | Polish-only UI; rigid coach schedule (quick 30-min exterior Ribat/Mausoleum stops); limited boutique/coastal breadth (no Kuriat yacht or Dougga) `[source-verified]`. |
| **Tunisia Trips** | `tunisia-trips.com/` | Djerba-based B2C aggregator connecting travelers with local agencies across 12 Tunisian destinations `[source-verified]`. | EUR / USD switcher; search bar with date range, destination, and category filters (`Camel riding`, `Quad`, `Cultural`, `Desert`, `Sea-Cruise`, `Star Wars`) `[source-verified]`. | Broad category taxonomy and multi-currency toggle `[source-verified]`. | Heavy Djerba/South focus; dated template UI; thin operational transparency on exact pickup windows and group vs. private splits `[source-verified]`. |
| **Tunisia Travel Guide** | `tunisia-travel-guide.com/` | Djerba-headquartered private & tailor-made agency featuring destination editorial cards and handpicked tours `[source-verified]`. | EUR from-pricing (e.g., Ksar Ghilane €80, Tataouine €74, Mountain Oases 2-day, Desert Express 2-day) with WhatsApp inquiry CTA (`+216 92 791 450`) `[source-verified]`. | Strong destination storytelling tags (*UNESCO Sacred City*, *Blue & White Village*); clear 1-day/2-day badges `[source-verified]`. | Djerba-centric catalog; heavy reliance on WhatsApp/custom-quote forms rather than instant structured checkout `[source-verified]`. |
| **GetYourGuide** | `getyourguide.com/tunis-l304/`, `.../t261072/`, `.../depart-travel-services-s129057/` | Global OTA marketplace aggregating local suppliers including Départ Travel Services (`s129057`) `[source-verified]`. | Per-person dynamic OTA pricing (~$76–$77 USD / ~€70–€75+ promo base, scaling with options) with free cancellation up to 24h `[source-verified]`. *(Note: direct HTTP inspection blocked by anti-bot protection; benchmarked via public search summaries.)* | High trust via verified review counts, clear pickup inclusion badges, 24h free cancellation, and mobile voucher standardization `[source-verified]`. | Generic blue/white OTA grid devoid of Tunisian editorial craft; supplier commission overhead; occasional mismatch between advertised "from" price and multi-hub pickup surcharges `[inferred-demo]`. |
| **Viator** | `viator.com/tours/Sousse/Tunisian-Santorini-Sidi-BouSaid-Tunis-Medina-Markets-Carthage/d4466-458330P1` | TripAdvisor-owned OTA listing full-day private & group tours from Sousse (e.g., Tunis Medina, Carthage, Sidi Bou Said, 8–10h) `[source-verified]`. | Private group pricing ($150–$200+ per group) or per-person tiers; entrance fees and lunch frequently excluded as pay-on-site extras `[source-verified]`. *(Direct page gated by anti-bot check; benchmarked via search summaries.)* | Strong SEO framing (*"Tunisian Santorini"* hook), explicit 24h cancellation, TripAdvisor social proof `[source-verified]`. | Cluttered marketplace chrome; hidden site-ticket exclusions surprise travelers at monuments `[inferred-demo]`. |
| **SeePlaces / Itaka SeePlaces** | `seeplaces.com/excursions/tunisia/monastir/`, `itaka-ee.seeplaces.com/excursions/tunisia/monastir/` | Polish/European facultative excursion marketplace powered largely by local partner **Best Time Travel Tunisia** (Port El Kantaoui, NIP `1223303H`) `[source-verified]`. | Exact EUR per-person (`€23.88–€125.37`) and per-vehicle (`€31.34` single quad/camel, `€47.76` double) pricing; child discounts; 24h free cancellation; instant e-voucher + 1 GB eSIM promo `[source-verified]`. | Exceptional **Monastir (17 offers), Sousse, Mahdia, and Hammamet** coverage; exposes real Sahel supply (Kuriat, PEK fishing, Chott Mariem quads, Friguia, Zaghouan organic farm); transparent provider legal disclosure and `/6` review breakdown `[source-verified]`. | Uninspiring clinical marketplace UI; odd decimal EUR prices converted from PLN (`€62.69`, `€31.34`); duplicate listings for Single vs. Double quads/camels instead of a clean option selector `[source-verified]`. |
| **Wonders of Tunisia** | `wondersoftunisia.com/en/excursions-monastir`, `/en/kuriat`, `/en/kuriat-zodiac`, `/en/el-jem`, `/en/sahara-1-jour`, `/en/sahara-2-jours`, `/en/friguia`, `/en/grand-heritage-tour` | Monastir Marina-anchored boutique operator (`#1 in Monastir on TripAdvisor` claim) running scheduled yacht/Sahara tours and minimum-3-pax private-car heritage trips `[source-verified]`. | **City-tiered EUR pricing** (e.g., El Jem: Mahdia €84, Monastir €93, Sousse €101, Hammamet €127; Kuriat VIP boat €590–€690; Friguia €47 adult / €31.96 child 68% / free <3); **Stripe + Apple Pay + Google Pay** inline checkout `[source-verified]`. | Best-in-class Monastir operational detail: exact pickup windows by city (Hammamet 08:00, Mahdia 08:15, Sousse 08:30–08:45, Monastir 09:15), hour-by-hour timelines, explicit differentiation vs. rushed 30-min coach stops `[source-verified]`. | Limited to ~8 core tours; strict min-3-adult rule on some private-car pages creates friction for couples; emoji-heavy copy `[source-verified]`. |
| **Excursion Tunisie** | `excursiontunisie.com/en` | Curated 7-tour private-vehicle operator covering Hammamet, Sousse, and Tunis `[source-verified]`. | **Fixed per-vehicle EUR pricing** for 1–4 pax (`€45–€120/vehicle`), **no deposit, pay on the day**, 4 languages (FR/EN/DE/IT) `[source-verified]`. | Anti-bloat editorial restraint (*"We do not pile up catalogues. We operate seven excursions, all tested on the ground"*); strong destination comparison guides (`El Jem or Dougga`, `Excursions from Hammamet`) `[source-verified]`. | Excludes Monastir & Mahdia as primary pickup hubs; no group-join option for solo/budget travelers; no Sahara or coastal boat trips `[source-verified]`. |
| **Tunisia Attractions** | `tunisiaattractions.com/` | Hammamet-based private driver & sightseeing guide featuring 8 private day tours + 15 must-see attraction profiles `[source-verified]`. | Fixed per-vehicle EUR pricing for 1–4 pax (`€45–€120/vehicle`) from Hammamet, Sousse, Port El Kantaoui, or Tunis; no deposit; free cancellation up to 48h `[source-verified]`. | Excellent educational "Tunisia at a glance" table + structured 15-attraction guide; clean pickup-city + traveler-group adjuster `[source-verified]`. | No Mahdia/Monastir pickup parity; no multi-day Sahara or marine reserve yachting `[source-verified]`. |
| **The Landlord** | `thelandlord.tn/en/excursions-tunisia/` | Luxury villa/dar hospitality concierge offering 15 single-day private bespoke tours across 5 regions `[source-verified]`. | **Tiered per-group TND pricing** (`1–2 pax`, `3–5 pax`, `6–9 pax`, e.g., `540–1,070 DT` per group) via 24h quote request `[source-verified]`. | Highest editorial copy quality in Tunisia (*"No 5am alarm, no group departure... A nap in the shade of an olive tree counts as an itinerary"*); rare coverage of **Monastir–El Jem–Mahdia**, Utica/Bizerte/Ras Angela, and Sbeitla `[source-verified]`. | Quote-only (no instant booking); TND-only pricing; excludes Sahara overnight and coastal water activities `[source-verified]`. |

### 2.2 Editorial Visual & UX References (Global Benchmarks)

| Reference | UX & Design Pattern to Adopt | Application to Tunaya |
|---|---|---|
| **Black Tomato** | Emotion-led narrative framing, asymmetrical editorial magazine grids, cinematic whitespace, non-aggressive contextual CTAs (`Inquire` / `Explore Journey`), interactive preference intake `[source-verified]`. | Apply generous warm-ivory breathing room, serif story headlines, and "Pace / Interest" curation rather than discount-badge clutter. |
| **Much Better Adventures** | Crisp metadata visualization (duration, group size, difficulty/pace, host clarity) paired with grounded photography and instant date/availability confidence `[source-verified]`. | Standardize clean mono/sans operational badges (`6h 30m`, `Max 12`, `Monastir Pickup 08:30`, `Free cancel 24h`) on every excursion card and detail view. |
| **Abercrombie & Kent** | Seamless bridge between deep cultural destination stories and conversion modules ("Why This Route Works" + direct booking/concierge trigger) `[source-verified]`. | Pair every hub page (`/departures/monastir`, `/departures/mahdia`) and landmark dossier with direct filtered excursion recommendations. |
| **Fjord Tours** | Modular step-by-step logistical clarity ("Norway in a Nutshell" timeline pattern) making multi-stop routes feel effortless with interactive maps and optional add-ons `[source-verified]`. | Use vertical checkpoint timelines with exact transit/stop durations, GPS coordinates, and clean Group vs. Private + optional-extra toggles. |

---

## 3. Master Researched Excursion Matrix (24 Non-Duplicated Excursions)

All 24 excursions below strictly originate from the **6 authorized hubs** (Monastir, Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui) and never exceed **2 days**. Special emphasis is placed on **Monastir (primary hub), Mahdia, and Port El Kantaoui**.

### 3.1 Summary Matrix (Quick Reference)

| # | Excursion Name | Category | Departure Hubs | Duration | Tour Types | Reference Price | Basis | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | El Jem Roman Amphitheatre & Mosaic Museum Half-Day | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 4h–6h | Group, Private | €25.37–€35.82 (grp) / €84–€127 (pvt) | `per_person` | `[source-verified]` |
| 2 | Kairouan Holy City & El Jem Amphitheatre Heritage Day | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis | 7h45–8h | Group, Private | €62.69–€75 (grp) / €90+ (pvt vehicle) | `per_person` / `per_vehicle` | `[source-verified]` |
| 3 | Tunisia 3-in-1: El Jem, Kairouan & Monastir Monuments | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 8h–9h | Group | €55–€62.69 (239 PLN eq.) | `per_person` | `[source-verified]` |
| 4 | Sahel Tri-City Coastal Heritage: Monastir, Sousse & Port El Kantaoui | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 5h–6h30 | Group, Private | €23.88 (grp) / €90 (pvt vehicle 1–4) | `per_person` / `per_vehicle` | `[source-verified]` |
| 5 | Tunis Medina, Bardo Museum, Carthage & Sidi Bou Said Full-Day | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis | 8h–10h | Group, Private | €55–€80 (grp) / €80–€195 (pvt) | `per_person` / `per_vehicle` | `[source-verified]` |
| 6 | Carthage & Sidi Bou Said Cliffside Half-Day | Cultural & Historical | Tunis, Hammamet, Sousse, Port El Kantaoui | 4h–5h | Group, Private | €25–€30 (grp) / €70 (pvt vehicle 1–4) | `per_person` / `per_vehicle` | `[source-verified]` |
| 7 | Dougga UNESCO Ruins & Testour Andalusian Heritage | Cultural & Historical | Tunis, Hammamet, Sousse, Monastir | 9h–10h | Group, Private | €100 (grp) / €120 (pvt vehicle 1–4) | `per_person` / `per_vehicle` | `[source-verified]` |
| 8 | Grand Heritage Circuit: Zaghouan, Dougga, Makthar & Kesra | Cultural & Historical | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 12h–14h | Private | €106–€135.99 (min 3 pax) | `per_person` | `[source-verified]` |
| 9 | Cap Bon Punic Coast: Nabeul Pottery, Kerkouane, Kelibia & Korbous | Cultural & Historical | Hammamet, Tunis, Sousse, Port El Kantaoui | 5h–7h30 | Group, Private | €25.07 (Nabeul grp) / €90 (Cap Bon pvt) | `per_person` / `per_vehicle` | `[source-verified]` |
| 10 | 2-Day Sahara Express: El Jem, Matmata, Sabria Dunes, Chott El Jerid & Chebika | Sahara & Desert | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis | 2 days / 1 night | Group, Private | €125.37–€185 (grp) / €699 (pvt) | `per_person` / `per_group` | `[source-verified]` |
| 11 | 2-Day Sahara Oasis & Berber Ksour: Matmata, Ksar Ghilane, Ouled Soltane & Chenini | Sahara & Desert | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 2 days / 1 night | Group, Private | €160–€260 | `per_person` | `[source-verified]` |
| 12 | 1-Day Sahara Express: Matmata Troglodytes, Tatooine Set & Ksar Ghilane Oasis | Sahara & Desert | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 15h–16h | Group, Private | €65–€189 | `per_person` | `[source-verified]` |
| 13 | 2-Day Tozeur Mountain Oases: Chebika, Tamerza, Ong Jemel & Chott El Jerid | Sahara & Desert | Tunis, Hammamet, Sousse, Monastir | 2 days / 1 night | Group, Private | €170 | `per_person` | `[source-verified]` |
| 14 | Kuriat Islands Marine Reserve Yacht Cruise (From Monastir Marina) | Mediterranean & Coastal | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 6h–7h | Group | €53.73–€69.99 | `per_person` | `[source-verified]` |
| 15 | Kuriat Islands Private VIP Boat & Turtle Sanctuary Charter (Max 7) | Mediterranean & Coastal | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 6h30 | Private | €590–€690 (1–7 pax) | `per_group` | `[source-verified]` |
| 16 | Sahel Pirate Ship Coastal Cruise with Open-Sea Swim & Lunch | Mediterranean & Coastal | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 3h–4h30 | Group | €25–€35 (149 PLN eq.) | `per_person` | `[source-verified]` |
| 17 | 2-Hour Mediterranean Catamaran Sail & Dolphin Watch | Mediterranean & Coastal | Port El Kantaoui, Sousse, Monastir, Hammamet | 2h–2h30 | Group, Private | €31.34 (grp) / €150 (pvt charter) | `per_person` / `per_group` | `[source-verified]` |
| 18 | Port El Kantaoui Open-Sea Traditional Fishing & Harbor Catch Lunch | Mediterranean & Coastal | Monastir, Sousse, Port El Kantaoui | 5h | Group, Private | €77.61 | `per_person` | `[source-verified]` |
| 19 | Zaghouan Roman Water Temple, Zriba El Oulia Berber Ridge & Organic Farm | Adventure & Outdoor | Monastir, Sousse, Port El Kantaoui, Hammamet, Tunis | 5h–6h15 | Group, Private | €52.24–€55 (grp) / €70–€75 (pvt) | `per_person` / `per_vehicle` | `[source-verified]` |
| 20 | Sahel Olive Groves & Chott Mariem Quad Bike Safari | Adventure & Outdoor | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 1h30–2h | Group | €31.34–€40 (single) / €47.76 (double) | `per_vehicle` | `[source-verified]` |
| 21 | Port El Kantaoui Coast, Hergla Fishing Village, Camel & Quad Combo | Adventure & Outdoor | Monastir, Sousse, Port El Kantaoui, Hammamet | 8h | Group | €68.66 | `per_person` | `[source-verified]` |
| 22 | Mediterranean Sandy Beach & Coastal Lagoon Horseback Ride | Adventure & Outdoor | Monastir, Sousse, Port El Kantaoui, Hammamet | 1h30–2h | Group, Private | €35–€62.69 | `per_person` | `[source-verified]` |
| 23 | Friguia Wildlife Park Safari & Marine Shows Half-Day | Family | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 3h–5h | Group, Private | €28.36–€47 (grp) / €45 (pvt transfer) | `per_person` / `per_vehicle` | `[source-verified]` |
| 24 | Sahel Palm & Olive Grove Camel Caravan with Traditional Bread Tasting | Family | Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet | 1h30–2h30 | Group | €28–€36 (119 PLN eq.) / €31.34–€47.76 | `per_person` / `per_vehicle` | `[source-verified]` |

---

### 3.2 Detailed Excursion Specifications (24 Excursions)

#### 1. El Jem Roman Amphitheatre & Mosaic Museum Half-Day
- **Source URLs:** `https://www.wondersoftunisia.com/en/el-jem`, `https://seeplaces.com/excursions/tunisia/mahdia/el-jem-from-mahdia/`, `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/el-jem-i-monastir-1130`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** El Jem (Mahdia Governorate)
- **Category:** Cultural & Historical
- **Duration:** 4h–6h (half-day morning) `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group from €25.37 (Mahdia) / €35.82 (Monastir/Sousse) / 189 PLN; Private minivan from €84 (Mahdia), €93 (Monastir), €101 (Sousse), €127 (Hammamet) `[source-verified]`
- **Pricing Basis:** `per_person` (minimum 3 adults on Wonders of Tunisia private-car tier) `[source-verified]`
- **Departure / Return Times:** Pickup 06:00–07:00 (Rainbow coach) or 08:30 → Return 12:30–14:30 `[source-verified]`
- **Pickup Info:** Hotel lobby or designated resort meeting point; confirmed 24h prior `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Highway transfer to El Jem → Full amphitheatre exploration (arena, upper tiers, gladiator subterranean corridors) → El Jem Archaeological Museum (Roman mosaic rooms) → Optional Monastir Bourguiba Mausoleum extension on coach route → Drop-off `[source-verified]`
- **Attractions:** UNESCO Roman Amphitheatre of Thysdrus (35,000-seat capacity), Gladiator Undergrounds, El Jem Archaeological Museum `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide, amphitheatre + museum entry tickets, bottled water (private tier). Excluded: Lunch, personal drinks, gratuities `[source-verified]`
- **Optional Extras:** Private photographic extension or Monastir Medina combo `[inferred-demo]`
- **Guide Languages:** English, French, German, Polish, Italian, Spanish `[source-verified]`
- **GPS Coordinates:** `35.2964, 10.7069` (El Jem Amphitheatre) `[source-verified]`
- **Verification Status:** `[source-verified]` (base prices & times); `[requires-client-confirmation]` (exact child ratio & private 1–2 pax supplement).

#### 2. Kairouan Holy City & El Jem Amphitheatre Heritage Day
- **Source URLs:** `https://www.excursiontunisie.com/en`, `https://www.tunisiaattractions.com/`, `https://tours.depart-travel-services.com/tours/sousse-journee-kairouan-el-jemm`, `https://thelandlord.tn/en/excursions-tunisia/`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis
- **Destination:** Kairouan & El Jem
- **Category:** Cultural & Historical
- **Duration:** 7h45–8h `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €65–€75 `per_person`; Private vehicle €90 `per_vehicle` (1–4 pax from Hammamet/Sousse) or 690–1,050 TND `per_group` `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private 1–4 pax) `[source-verified]`
- **Departure / Return Times:** Pickup 08:00 → Return ~15:45–16:30 `[inferred-demo]`
- **Pickup Info:** Door-to-door pickup at hotel, Airbnb, or marina address `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Kairouan Aghlabid Basins → Great Mosque of Uqba (courtyard & minaret) → Sidi Sahbi Mausoleum (Zaouia of the Barber) → Kairouan Medina carpet & makroudh walk → Lunch → El Jem Roman Amphitheatre → Return `[source-verified]`
- **Attractions:** Great Mosque of Kairouan (UNESCO), Aghlabid Basins (9th century), Sidi Sahbi Mausoleum, El Jem Colosseum (UNESCO) `[source-verified]`
- **Included / Excluded:** Included: A/C transport, driver/guide, lunch (group tier) & entry fees (select tiers). Excluded: Drinks, entry tickets on driver-only private-car base (€90) `[source-verified]`
- **Optional Extras:** Licensed heritage guide add-on for private driver-only bookings (~€40–€60/day) `[requires-client-confirmation]`
- **Guide Languages:** English, French, German, Italian `[source-verified]`
- **GPS Coordinates:** `35.6815, 10.1039` (Kairouan Great Mosque) / `35.2964, 10.7069` (El Jem) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 3. Tunisia 3-in-1: El Jem, Kairouan & Monastir Monuments
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/kairouan-el-jem-monastir/`, `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/tunezyjskie-3-w-1-el-jem-kairouan-monastir-1950`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Kairouan, El Jem & Monastir
- **Category:** Cultural & Historical
- **Duration:** 8h–9h `[source-verified]`
- **Tour Types:** Group
- **Public Reference Price:** €62.69 (SeePlaces) / 239 PLN (~€55) (Rainbow) `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Pickup ~07:00–08:00 → Return ~16:00–17:00 `[inferred-demo]`
- **Pickup Info:** Hotel / designated resort zone pickup; arrive 15 min prior `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Kairouan Great Mosque & Bir Barouta Sacred Well (1h30) → Kairouan Medina souvenir/carpet stop → Lunch → El Jem Amphitheatre & Mosaic Museum → Monastir Ribat exterior & Habib Bourguiba Mausoleum → Drop-off `[source-verified]`
- **Attractions:** Great Mosque of Sidi Okba, Bir Barouta Well, Aghlabid Basins, El Jem Colosseum, Monastir Ribat, Habib Bourguiba Mausoleum `[source-verified]`
- **Included / Excluded:** Included: Coach transfers, licensed guide, lunch, entrance fees to El Jem & Kairouan Mosque. Excluded: Beverages, gratuities `[source-verified]`
- **Optional Extras:** Ribat interior climbing ticket (small local fee if free time allows) `[inferred-demo]`
- **Guide Languages:** English, Polish, French, German `[source-verified]`
- **GPS Coordinates:** `35.7763, 10.8331` (Monastir Ribat) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 4. Sahel Tri-City Coastal Heritage: Monastir, Sousse & Port El Kantaoui
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/sousse-monastir/`, `https://www.excursiontunisie.com/en`, `https://www.tunisiaattractions.com/`, `https://thelandlord.tn/en/excursions-tunisia/`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Monastir, Sousse & Port El Kantaoui
- **Category:** Cultural & Historical
- **Duration:** 5h–6h30 `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €23.88 `per_person` (group) / €90 `per_vehicle` (1–4 pax private) / 590–900 TND `per_group` `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private) `[source-verified]`
- **Departure / Return Times:** Pickup 08:30–09:00 → Return 13:30–15:30 `[inferred-demo]`
- **Pickup Info:** Hotel, villa, or marina pickup in Monastir, Mahdia, Sousse, PEK, or Hammamet `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Monastir 8th-century Ribat fortress & panoramic tower → Habib Bourguiba Mausoleum → Monastir Marina promenade → Sousse UNESCO Medina & Great Mosque / Grand Bazaar → Port El Kantaoui Andalusian harbor promenade → Return `[source-verified]`
- **Attractions:** Ribat of Monastir, Habib Bourguiba Mausoleum, Medina of Sousse (UNESCO), Port El Kantaoui Yacht Harbor `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide/driver, Ribat entry (group tier). Excluded: Lunch, drinks, optional Sousse Archaeological Museum entry `[source-verified]`
- **Optional Extras:** Waterfront lunch at Port El Kantaoui or Sousse Archaeological Museum guided stop `[inferred-demo]`
- **Guide Languages:** English, French, German, Italian `[source-verified]`
- **GPS Coordinates:** `35.8939, 10.5944` (Port El Kantaoui) / `35.8256, 10.6389` (Sousse Medina) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 5. Tunis Medina, Bardo Museum, Carthage & Sidi Bou Said Full-Day
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/tunis-carthage-antonine-baths-sidi-bou-said/`, `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/tunis-kartagina-sidi-bou-said-496`, `https://www.viator.com/tours/Sousse/Tunisian-Santorini-Sidi-BouSaid-Tunis-Medina-Markets-Carthage/d4466-458330P1`, `https://tours.depart-travel-services.com/tours/Medina-carthage-bardo-and-sidi-bousaid-tour-with-lunch`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis
- **Destination:** Tunis, Carthage & Sidi Bou Said
- **Category:** Cultural & Historical
- **Duration:** 8h–10h `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €60–€80 `per_person` (239–299 PLN eq. on Rainbow; €62.69 SeePlaces); Private €80–€195 `per_vehicle` (city dependent) `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private) `[source-verified]`
- **Departure / Return Times:** Pickup 07:00 (Monastir/Mahdia) or 08:00 (Hammamet/Tunis) → Return 17:00–18:30 `[inferred-demo]`
- **Pickup Info:** Hotel/residence pickup across all 6 hubs `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Tunis Medina (Bab El Bhar, Zitouna Mosque exterior, spice & perfume souks) → Bardo National Museum (Roman mosaics; subject to gallery schedule) → Lunch in Tunis/La Goulette → Carthage Archaeological Park (Antonine Baths, Byrsa Hill, Punic Ports) → Sidi Bou Said cliffside stroll & mint tea → Return `[source-verified]`
- **Attractions:** Medina of Tunis (UNESCO), Bardo National Museum, Carthage Ruins & Antonine Baths (UNESCO), Sidi Bou Said village `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide, lunch & monument entry tickets (group package). Excluded: Beverages, Dar El Annabi / Ennejma Ezzahra entry, pine-nut mint tea at Café des Délices `[source-verified]`
- **Optional Extras:** Private Bardo mosaic curator walk or traditional Dar lunch upgrade `[inferred-demo]`
- **Guide Languages:** English, French, German, Italian, Polish `[source-verified]`
- **GPS Coordinates:** `36.8705, 10.3411` (Sidi Bou Said) / `36.8543, 10.3358` (Antonine Baths) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 6. Carthage & Sidi Bou Said Cliffside Half-Day
- **Source URLs:** `https://tours.depart-travel-services.com/join`, `https://www.tunisiaattractions.com/`
- **Departure Cities:** Tunis, Hammamet, Sousse, Port El Kantaoui
- **Destination:** Carthage & Sidi Bou Said
- **Category:** Cultural & Historical
- **Duration:** 4h–5h `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €25–€30 `per_person`; Private €70 `per_vehicle` (1–4 pax) `[source-verified]`
- **Pricing Basis:** `per_person` / `per_vehicle` `[source-verified]`
- **Departure / Return Times:** Morning 08:30–13:15 or Afternoon 14:00–18:30 `[inferred-demo]`
- **Pickup Info:** Hotel, cruise port (La Goulette), or Tunis/Hammamet residence `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Carthage Byrsa Hill & Acropolium → Carthage Punic Ports → Antonine Baths seafront ruins → Sidi Bou Said cobbled blue-and-white lanes & Gulf of Tunis panorama → Return `[source-verified]`
- **Attractions:** Antonine Baths, Byrsa Hill, Punic Ports, Sidi Bou Said cliff terrace `[source-verified]`
- **Included / Excluded:** Included: A/C transport, driver/guide. Excluded: Carthage multi-site pass (~12 TND), drinks, meals `[source-verified]`
- **Optional Extras:** Sunset terrace table reservation at Sidi Bou Said `[inferred-demo]`
- **Guide Languages:** English, French, Italian, German `[source-verified]`
- **GPS Coordinates:** `36.8529, 10.3233` (Byrsa Hill, Carthage) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 7. Dougga UNESCO Ruins & Testour Andalusian Heritage
- **Source URLs:** `https://tours.depart-travel-services.com/tours/testour-dougga`, `https://www.tunisiaattractions.com/`, `https://thelandlord.tn/en/excursions-tunisia/`
- **Departure Cities:** Tunis, Hammamet, Sousse, Monastir
- **Destination:** Testour & Dougga (optional Bulla Regia pairing)
- **Category:** Cultural & Historical
- **Duration:** 9h–10h `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €100 `per_person`; Private €120 `per_vehicle` (Hammamet/Tunis base) or 690–1,050 TND `per_group` `[source-verified]`
- **Pricing Basis:** `per_person` / `per_vehicle` `[source-verified]`
- **Departure / Return Times:** Pickup 07:30–08:00 → Return 17:30–18:30 `[inferred-demo]`
- **Pickup Info:** Direct hotel or apartment pickup `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Testour (Andalusian village, Great Mosque, famous counter-clockwise clock) → Teboursouk ridge drive → Dougga UNESCO Roman City (3,500-seat Theatre, Capitol, Licinian Baths, Trifolium House, Libyco-Punic Mausoleum) → Local farm/restaurant lunch → Return `[source-verified]`
- **Attractions:** Great Mosque of Testour, Dougga (Thugga) UNESCO Archaeological Site, Roman Theatre & Capitol `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide/driver. Excluded: Site entry fees (~8–10 TND), lunch on driver-only tier, tips `[source-verified]`
- **Optional Extras:** Subterranean Roman Villas of Bulla Regia extension (+1h30) `[source-verified]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `36.4225, 9.2189` (Dougga) / `36.5514, 9.4450` (Testour) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 8. Grand Heritage Circuit: Zaghouan, Dougga, Makthar & Kesra
- **Source URLs:** `https://www.wondersoftunisia.com/en/grand-heritage-tour`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Zaghouan, Dougga, Makthar & Kesra
- **Category:** Cultural & Historical
- **Duration:** 12h–14h (full day) `[source-verified]`
- **Tour Types:** Private (min 3 guests on Wonders of Tunisia)
- **Public Reference Price:** Monastir €106, Sousse €112, Mahdia €121.99, Hammamet €135.99 `[source-verified]`
- **Pricing Basis:** `per_person` (city-tiered private minivan, min 3 pax) `[source-verified]`
- **Departure / Return Times:** Mahdia 06:00 / Monastir 06:30 / Sousse 07:00 / Hammamet 07:30 → Return 20:00–20:45 `[source-verified]`
- **Pickup Info:** Private hotel pickup across Sahel & Cap Bon hubs `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Zaghouan Roman Water Temple (08:30, 30 min) → Dougga UNESCO Roman City (11:00, 2h) → Traditional Tunisian lunch (13:15, 45 min) → Makthar Numidian-Roman ruins (15:15, 1h) → Kesra cliffside Berber village (17:45, 30 min) → Return `[source-verified]`
- **Attractions:** Zaghouan Nymphaeum, Dougga UNESCO Ruins, Makthar Archaeological Park, Kesra Berber Village `[source-verified]`
- **Included / Excluded:** Included: Private A/C vehicle, driver-guide, all archaeological site entries, traditional lunch. Excluded: Drinks, personal expenses `[source-verified]`
- **Optional Extras:** Certified archaeologist guide upgrade `[requires-client-confirmation]`
- **Guide Languages:** English, French, German, Spanish, Italian `[source-verified]`
- **GPS Coordinates:** `36.4225, 9.2189` (Dougga) / `35.8544, 9.2056` (Makthar) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 9. Cap Bon Punic Coast: Nabeul Pottery, Kerkouane, Kelibia & Korbous
- **Source URLs:** `https://www.excursiontunisie.com/en`, `https://www.tunisiaattractions.com/`, `https://seeplaces.com/excursions/tunisia/hammamet/nabeul-hammamet-with-polish-guide/`
- **Departure Cities:** Hammamet, Tunis, Sousse, Port El Kantaoui
- **Destination:** Nabeul, Kerkouane, Kelibia, El Haouaria & Korbous (Cap Bon)
- **Category:** Cultural & Historical
- **Duration:** 5h (Nabeul–Hammamet) to 7h30 (Full Cap Bon loop) `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €25.07 `per_person` (Nabeul & Hammamet 5h group) / €90 `per_vehicle` (1–4 pax full Cap Bon private) `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private 1–4 pax) `[source-verified]`
- **Departure / Return Times:** Pickup 08:30 → Return 16:00 `[inferred-demo]`
- **Pickup Info:** Hotel, riad, or Airbnb pickup in Hammamet, Tunis, Sousse, or Port El Kantaoui `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Nabeul ceramic workshop & Friday/craft market → Kerkouane UNESCO Punic town → Kelibia coastal fortress overlooking turquoise bay → El Haouaria Roman sea caves → Korbous 45°C thermal coastal springs → Return `[source-verified]`
- **Attractions:** Kerkouane Punic Ruins (UNESCO), Kelibia Byzantine-Ottoman Fort, El Haouaria Caves, Korbous Thermal Coast, Nabeul Pottery Workshops `[source-verified]`
- **Included / Excluded:** Included: A/C transport, driver/guide. Excluded: Lunch, Kerkouane/Kelibia entry tickets on private driver-only tier, drinks `[source-verified]`
- **Optional Extras:** Cap Bon vineyard wine tasting & seafood lunch near Kelibia `[inferred-demo]`
- **Guide Languages:** English, French, German, Italian, Polish `[source-verified]`
- **GPS Coordinates:** `36.9464, 11.0992` (Kerkouane) / `36.8442, 11.1164` (Kelibia Fort) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 10. 2-Day Sahara Express: El Jem, Matmata, Sabria Dunes, Chott El Jerid & Chebika
- **Source URLs:** `https://tours.depart-travel-services.com/tours/2-day-express-sahara-tour`, `https://www.getyourguide.com/tunis-l304/from-tunis-hammamet-sousse-2-day-sahara-express-tour-t261072/`, `https://seeplaces.com/excursions/tunisia/monastir/the-south-2-days-safari/`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet, Tunis
- **Destination:** El Jem, Matmata, Tamazret, Sabria/Douz, Chott El Jerid, Chebika & Kairouan
- **Category:** Sahara & Desert (`<= 2 days`)
- **Duration:** 2 days / 1 night `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €125.37–€185 `per_person` (SeePlaces €125.37 hotel-camp tier; Départ €185 desert-camp tier; GYG promo from ~$77 base); Private €699 `per_group` `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_group` (private) `[source-verified]`
- **Departure / Return Times:** Day 1 pickup 06:00 → Day 2 return ~19:30–21:00 `[source-verified]`
- **Pickup Info:** Hotel or residence pickup across all 6 hubs `[source-verified]`
- **Itinerary / Checkpoints:** Day 1: El Jem Amphitheatre → Matmata troglodyte houses & Sidi Driss Hotel (Star Wars) → Tamazret Berber ridge → Lunch → Sabria dunes arrival, sand-bread baking show, campfire dinner & overnight desert camp (or 3*/4* oasis hotel). Day 2: Sunrise breakfast → Chott El Jerid salt lake → Chebika mountain oasis waterfall hike → Lunch → Kairouan Great Mosque exterior & Medina → Return `[source-verified]`
- **Attractions:** El Jem Colosseum, Matmata Troglodyte Homes, Sabria/Douz Sahara Dunes, Chott El Jerid, Chebika Oasis, Kairouan Medina `[source-verified]`
- **Included / Excluded:** Included: A/C transport, licensed driver & multilingual guide, 1 night camp/hotel, Day 1 lunch & dinner, Day 2 breakfast & lunch, sand-bread demonstration. Excluded: Drinks, camel ride (~40 TND), quad (~65–80 TND), 4x4 Star Wars decor (~60 TND), single supplement (45–60 TND), monument fees on select tiers `[source-verified]`
- **Optional Extras:** Sunset camel ride, dune quad safari, 4x4 Ong Jemel rally excursion, single tent/room upgrade `[source-verified]`
- **Guide Languages:** English, French, German, Italian, Polish `[source-verified]`
- **GPS Coordinates:** `33.4550, 8.8070` (Sabria/Douz Gate of Sahara) / `33.9194, 7.9439` (Chebika) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 11. 2-Day Sahara Oasis & Berber Ksour: Matmata, Ksar Ghilane, Ouled Soltane & Chenini
- **Source URLs:** `https://www.wondersoftunisia.com/en/sahara-2-jours`, `https://tours.depart-travel-services.com/tours/2-day-sahara-ghilane-from-sousse`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** El Jem, Matmata, Ksar Ghilane, Tataouine, Ksar Ouled Soltane & Chenini
- **Category:** Sahara & Desert (`<= 2 days`)
- **Duration:** 2 days / 1 night `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €160–€260 `per_person` (Départ €160 Bedouin camp; Wonders of Tunisia all-inclusive €260) `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Day 1 pickup 07:00 → Day 2 return ~21:00 `[source-verified]`
- **Pickup Info:** Hotel pickup in Monastir, Mahdia, Sousse, Port El Kantaoui, or Hammamet `[source-verified]`
- **Itinerary / Checkpoints:** Day 1: 07:00 pickup → 08:00 El Jem photo stop → 12:30 Matmata underground house & lunch at Sidi Driss → 15:30 Ksar Ghilane oasis thermal spring swim → 18:30 Sunset quad to Tisavar Roman fort → 20:00 4x4 transfer to Berber camp, fire dinner & stargazing. Day 2: 07:30 breakfast → 09:30 morning camel trek → 12:00 Tataouine lunch → 13:30 Ksar Ouled Soltane granaries → 14:30 Chenini mountain village → 21:00 return `[source-verified]`
- **Attractions:** Ksar Ghilane Thermal Oasis, Tisavar Roman Ruins, Matmata, Ksar Ouled Soltane, Chenini Berber Village `[source-verified]`
- **Included / Excluded:** Included (all-in tier): Private A/C minivan + 4x4 camp transfer, Berber tent night, all meals (2B/2L/1D), unlimited water, sunset quad + morning camel (Wonders tier). Excluded: Drinks/tips on standard €160 tier (where quad/camel are optional extras) `[source-verified]`
- **Optional Extras:** Private Berber tent upgrade, camel/quad add-on on base tier `[source-verified]`
- **Guide Languages:** English, French, German, Spanish, Italian `[source-verified]`
- **GPS Coordinates:** `32.9878, 9.6358` (Ksar Ghilane) / `32.9125, 10.2619` (Chenini) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 12. 1-Day Sahara Express: Matmata Troglodytes, Tatooine Set & Ksar Ghilane Oasis
- **Source URLs:** `https://www.wondersoftunisia.com/en/sahara-1-jour`, `https://tours.depart-travel-services.com/join` (`Ksar Ghilane Matmata excursion 1 Day`)
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Matmata & Ksar Ghilane Oasis
- **Category:** Sahara & Desert (`<= 2 days`)
- **Duration:** 15h–16h (full single day) `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €65–€90 (standard group/share from south-facing tier) to €173–€189 `per_person` (Monastir/Sahel full-day express with breakfast, lunch & camel ride) `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Pickup 06:00 → Return ~22:00 `[source-verified]`
- **Pickup Info:** Early hotel lobby pickup across Sahel & Hammamet `[source-verified]`
- **Itinerary / Checkpoints:** 06:00 Pickup → 07:30 Café breakfast stop → 09:30 Matmata troglodyte home & Berber bread/mint tea → 10:15 Sidi Driss / Tatooine set → 12:00 Ksar Ghilane oasis arrival, 45-min camel ride, Berber lunch, thermal spring swim & optional quad to Tisavar → Sunset return `[source-verified]`
- **Attractions:** Matmata Underground Homes, Sidi Driss Star Wars Set, Ksar Ghilane Dunes & Thermal Spring `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide, breakfast & lunch, 45-min camel ride (all-in tier). Excluded: Quad biking to Fort Tisavar, drinks `[source-verified]`
- **Optional Extras:** Optional 1h dune quad biking at Ksar Ghilane `[source-verified]`
- **Guide Languages:** English, French, German, Spanish, Italian `[source-verified]`
- **GPS Coordinates:** `33.5444, 9.9694` (Matmata) / `32.9878, 9.6358` (Ksar Ghilane) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 13. 2-Day Tozeur Mountain Oases: Chebika, Tamerza, Ong Jemel & Chott El Jerid
- **Source URLs:** `https://tours.depart-travel-services.com/join` (`Tozeur and the mountain oases trip 2 days`), `https://tunisia-travel-guide.com/` (`The Mountain Oases`)
- **Departure Cities:** Tunis, Hammamet, Sousse, Monastir
- **Destination:** Tozeur, Chebika, Tamerza, Mides, Ong Jemel & Chott El Jerid
- **Category:** Sahara & Desert (`<= 2 days`)
- **Duration:** 2 days / 1 night `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €170 `per_person` `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Day 1 pickup 06:00 → Day 2 return ~20:00 `[inferred-demo]`
- **Pickup Info:** Hotel/residence pickup in Tunis, Hammamet, Sousse, or Monastir `[inferred-demo]`
- **Itinerary / Checkpoints:** Day 1: Transfer via Kairouan/Gafsa to Tozeur → Old Medina brick alleys & palm grove → 4x4 excursion to Chott El Jerid & Ong Jemel (Mos Espa Star Wars set) → Dinner & 4* Tozeur hotel overnight. Day 2: Morning 4x4 mountain oases circuit (Chebika waterfall, Tamerza canyon, Mides gorge) → Return via Kairouan `[source-verified]`
- **Attractions:** Tozeur Palm Oasis, Chebika Waterfall, Tamerza Canyon, Mides Gorge, Ong Jemel / Mos Espa, Chott El Jerid `[source-verified]`
- **Included / Excluded:** Included: Transport, 1 night Tozeur hotel (half-board), 4x4 mountain oasis & Ong Jemel circuit, guide. Excluded: Drinks, carriage ride in Tozeur (~30 TND), entrance fees, tips `[source-verified]`
- **Optional Extras:** Horse-drawn calèche ride through Tozeur palmeraie, Dar Cheraït museum entry `[source-verified]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `33.9197, 8.1335` (Tozeur) / `33.9936, 7.8358` (Ong Jemel) `[source-verified]`
- **Verification Status:** `[source-verified]` (base route & €170 price); `[inferred-demo]` (Sahel departure timing alignment).

#### 14. Kuriat Islands Marine Reserve Yacht Cruise (From Monastir Marina)
- **Source URLs:** `https://www.wondersoftunisia.com/en/kuriat`, `https://seeplaces.com/excursions/tunisia/monastir/kuriat-island/`
- **Departure Cities:** Monastir (home port), Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Kuriat Islands (Grande & Petite Kuriat)
- **Category:** Mediterranean & Coastal
- **Duration:** 6h–7h `[source-verified]`
- **Tour Types:** Group (max ~55–60 guests on 25m yacht)
- **Public Reference Price:** €53.73 (SeePlaces) to €69.99 `per_person` (Wonders of Tunisia yacht) `[source-verified]`
- **Pricing Basis:** `per_person` (child discount available) `[source-verified]`
- **Departure / Return Times:** Pickups: Hammamet ~08:00, Mahdia ~08:15, Sousse ~08:30–08:45, Monastir ~09:15 → Sail 10:00/10:15 → Return Marina 17:00 `[source-verified]`
- **Pickup Info:** Round-trip hotel shuttle included; exact time confirmed via WhatsApp day before `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Board 25m yacht at Monastir Marina → 1h Mediterranean crossing with dolphin-spotting watch → 2–3 open-water & beach swimming stops at Grande/Petite Kuriat → Fresh Tunisian fish & mechouia lunch on board → Sunbathing & sea-turtle habitat awareness → Return to Monastir Marina (17:00) `[source-verified]`
- **Attractions:** Kuriat Islands Protected Marine Reserve, Monastir Marina, Loggerhead Sea Turtle Nesting Coast, Wild Dolphin Corridor `[source-verified]`
- **Included / Excluded:** Included: Hotel transfers, 25m yacht cruise, Tunisian lunch (grilled fish, salads, brik, seasonal fruit), soft drinks/water. Excluded: Alcoholic beverages, snorkeling gear rental if not personal `[source-verified]`
- **Optional Extras:** Mask & snorkel set rental `[inferred-demo]`
- **Guide Languages:** English, French, German, Spanish, Italian `[source-verified]`
- **GPS Coordinates:** `35.7981, 11.0336` (Grande Kuriat) / `35.7814, 10.8364` (Monastir Marina) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 15. Kuriat Islands Private VIP Boat & Turtle Sanctuary Charter (Max 7)
- **Source URLs:** `https://www.wondersoftunisia.com/en/kuriat-zodiac`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Grande & Petite Kuriat Islands
- **Category:** Mediterranean & Coastal
- **Duration:** 6h30 at sea (10:00–16:30) `[source-verified]`
- **Tour Types:** Private (100% privatized vessel, max 7 guests)
- **Public Reference Price:** Monastir €590, Sousse/PEK €610, Mahdia €650, Hammamet €690 `per_group` `[source-verified]`
- **Pricing Basis:** `per_group` (whole boat, 1–7 passengers) `[source-verified]`
- **Departure / Return Times:** Marina boarding 10:00 → Return 16:30 (earlier hotel transfer based on city) `[source-verified]`
- **Pickup Info:** Private round-trip hotel transfer included from selected hub `[source-verified]`
- **Itinerary / Checkpoints:** 10:00 Depart Monastir Marina → 10:15 Dolphin watch near offshore bay → 10:45 Grande Kuriat circumnavigation → 11:30 Shipwreck snorkeling → 12:15 Lagoon swim between Grande & Petite Kuriat → 13:00 Private beach table & parasol lunch (grilled sea bream, salads, fruit) → 14:30 Notre Grand Bleu sea-turtle conservation introduction → 16:00 Return sail `[source-verified]`
- **Attractions:** Shipwreck Snorkel Site, Turquoise Inter-Island Lagoon, Notre Grand Bleu Turtle Conservation Station `[source-verified]`
- **Included / Excluded:** Included: Private boat & skipper, hotel transfers, snorkeling masks/snorkels, beach parasol/table/chairs, full grilled seafood lunch & water, marine insurance. Excluded: Tips, personal drinks `[source-verified]`
- **Optional Extras:** Underwater camera / sunset extension `[requires-client-confirmation]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.7689, 11.0114` (Petite Kuriat Lagoon) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 16. Sahel Pirate Ship Coastal Cruise with Open-Sea Swim & Lunch
- **Source URLs:** `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/wielka-piracka-wyprawa-499`, `https://seeplaces.com/excursions/tunisia/monastir/pirate-boat-tour/`, `https://seeplaces.com/excursions/tunisia/mahdia/pirate-boat-tour-from-mahdia/`, `https://tours.depart-travel-services.com/join`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Monastir / Mahdia / Sousse / Hammamet Coastal Bay
- **Category:** Mediterranean & Coastal
- **Duration:** 3h–4h30 `[source-verified]`
- **Tour Types:** Group
- **Public Reference Price:** €25–€29.85 `per_person` (SeePlaces €26.87 Monastir / €29.85 Mahdia; Rainbow 149 PLN ~€34) `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Pickup 08:30 → Return 13:00 (or 08:00–15:00 full-day variant) `[source-verified]`
- **Pickup Info:** Hotel shuttle pickup from resort reception `[source-verified]`
- **Itinerary / Checkpoints:** Hotel transfer to closest marina (Monastir, Port El Kantaoui, Mahdia, or Yasmine Hammamet) → Board traditional wooden schooner → Coastal sail with crew entertainment & music → Open-sea swimming anchor stop → Grilled lunch & soft drinks on board → Return transfer `[source-verified]`
- **Attractions:** Traditional Wooden Pirate Schooner, Sahel Coastline Panorama, Open-Sea Swimming Cove `[source-verified]`
- **Included / Excluded:** Included: Round-trip transfer, boat cruise, crew animation, lunch & non-alcoholic drinks. Excluded: Alcoholic drinks, onboard souvenir photos `[source-verified]`
- **Optional Extras:** Souvenir photo pack, banana-boat add-on at anchor `[inferred-demo]`
- **Guide Languages:** English-speaking boat crew `[source-verified]`
- **GPS Coordinates:** `35.7814, 10.8364` (Monastir Port) / `35.5020, 11.0694` (Mahdia Port) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 17. 2-Hour Mediterranean Catamaran Sail & Dolphin Watch
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/catamaran-cruise-2h/`, `https://seeplaces.com/excursions/tunisia/hammamet/catamaran-cruise-2h/`, `https://quadsoussetours.com/` (Port El Kantaoui market benchmark)
- **Departure Cities:** Port El Kantaoui, Sousse, Monastir, Hammamet
- **Destination:** Gulf of Hammamet / Sousse–Monastir Bay
- **Category:** Mediterranean & Coastal
- **Duration:** 2h–2h30 `[source-verified]`
- **Tour Types:** Group, Private charter
- **Public Reference Price:** €31.34 `per_person` (group) / ~€150 `per_group` (private 2h charter up to 14 pax from Port El Kantaoui) `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_group` (private charter) `[source-verified]`
- **Departure / Return Times:** Morning 10:00–12:00 or Afternoon 14:30–16:30 `[inferred-demo]`
- **Pickup Info:** Hotel transfers included from Sousse, Port El Kantaoui, Monastir, or Hammamet `[source-verified]`
- **Itinerary / Checkpoints:** Marina transfer → Board sailing catamaran → Coastline cruise with dolphin-spotting watch → Open-sea swim stop → Fresh seasonal fruit & soft drinks on deck → Return to marina `[source-verified]`
- **Attractions:** Port El Kantaoui / Monastir Coastal Waters, Wild Bottlenose Dolphins (seasonal sighting, not guaranteed), Sailing Catamaran Deck `[source-verified]`
- **Included / Excluded:** Included: Transfers, 2h catamaran sail, light snacks & soft drinks. Excluded: Gratuities, underwater gear `[source-verified]`
- **Optional Extras:** Private sunset champagne/mint-tea charter upgrade `[requires-client-confirmation]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.8939, 10.5944` (Port El Kantaoui Marina) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 18. Port El Kantaoui Open-Sea Traditional Fishing & Harbor Catch Lunch
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/fishing-trip/`
- **Departure Cities:** Monastir, Sousse, Port El Kantaoui
- **Destination:** Port El Kantaoui & Open Mediterranean Waters
- **Category:** Mediterranean & Coastal
- **Duration:** 5h (minimum age 10 years) `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €77.61 `per_person` `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Morning 08:00–13:00 `[inferred-demo]`
- **Pickup Info:** Hotel pickup in Monastir, Sousse, or Port El Kantaoui with transfer to Port El Kantaoui harbor `[source-verified]`
- **Itinerary / Checkpoints:** Hotel transfer to Port El Kantaoui → Embark traditional fishing boat → Open-sea line fishing with local crew guidance → Return to harbor → Waterfront lunch cooked from the morning catch → Hotel drop-off `[source-verified]`
- **Attractions:** Port El Kantaoui Marina, Sahel Offshore Fishing Grounds, Harbor Seafood Restaurant `[source-verified]`
- **Included / Excluded:** Included: Transfers, boat cruise, fishing rods/bait/tackle, fresh catch lunch. Excluded: Beverages `[source-verified]`
- **Optional Extras:** Private boat buyout for sport/family fishing `[requires-client-confirmation]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.8939, 10.5944` (Port El Kantaoui) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 19. Zaghouan Roman Water Temple, Zriba El Oulia Berber Ridge & Organic Farm
- **Source URLs:** `https://tours.depart-travel-services.com/tours/hammamet-half-day-hiking-zaghouan-zriba-sunset`, `https://seeplaces.com/excursions/tunisia/monastir/zaghouan-and-the-water-temple/`, `https://www.excursiontunisie.com/en`, `https://www.tunisiaattractions.com/`
- **Departure Cities:** Monastir, Sousse, Port El Kantaoui, Hammamet, Tunis
- **Destination:** Zaghouan, Zriba El Oulia & Hammamet Medina
- **Category:** Adventure & Outdoor
- **Duration:** 5h–6h15 `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €52.24–€55 `per_person` (group) / €70–€75 `per_vehicle` (1–4 pax private) `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private 1–4 pax) `[source-verified]`
- **Departure / Return Times:** Morning 08:30–14:45 (Farm & Temple) or Afternoon 14:00–19:00 (Sunset Ridge Hike) `[inferred-demo]`
- **Pickup Info:** Hotel/residence pickup; hiking variant requires moderate fitness `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Zaghouan Roman Nymphaeum (Temple of Waters, source of Carthage aqueduct) → Ridge ascent to abandoned Berber stone village of Zriba El Oulia → Panoramic mountain trail walk & Berber tea/coffee (or Douar Laroussi organic farm harissa, orange-blossom water, bread & wine tasting) → Optional Hammamet Medina stroll → Return `[source-verified]`
- **Attractions:** Temple of Waters (Zaghouan), Zriba El Oulia Abandoned Berber Village, Djebel Zaghouan Views, Douar Laroussi Organic Farm `[source-verified]`
- **Included / Excluded:** Included: A/C transport, guide, tea/coffee (hike) or farm lunch & wine tasting (farm tour). Excluded: Personal expenses, tips `[source-verified]`
- **Optional Extras:** Sunset mountain terrace dinner or Hammamet Medina stop `[inferred-demo]`
- **Guide Languages:** English, French, German `[source-verified]`
- **GPS Coordinates:** `36.3894, 10.1306` (Zaghouan Water Temple) / `36.3422, 10.2519` (Zriba El Oulia) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 20. Sahel Olive Groves & Chott Mariem Quad Bike Safari
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/quad-trip-tour-single/`, `https://seeplaces.com/excursions/tunisia/monastir/quad-trip-tour-double/`, `https://tours.depart-travel-services.com/tours/quad-hammamet`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Chott Mariem / Sahel Countryside / Hammamet South Hills
- **Category:** Adventure & Outdoor
- **Duration:** 1h30–2h riding (+ transfers) `[source-verified]`
- **Tour Types:** Group
- **Public Reference Price:** Single quad €31.34–€40 `per_vehicle`; Double quad (2 riders) €47.76 `per_vehicle` `[source-verified]`
- **Pricing Basis:** `per_vehicle` (single or double quad) `[source-verified]`
- **Departure / Return Times:** Morning 09:00 or Afternoon 15:00 slots `[inferred-demo]`
- **Pickup Info:** Round-trip hotel transfer included; minimum driver age 18 (children ride as passenger with parent) `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Transfer to quad base → Helmet & safety briefing → Guided off-road trail through ancient olive groves, sandy tracks & Chott Mariem rural lanes → Soft drink/mint tea break → Return transfer `[source-verified]`
- **Attractions:** Chott Mariem Rural Trails, Sahel Olive Groves, Panoramic Coastal Ridge `[source-verified]`
- **Included / Excluded:** Included: Hotel transfers, quad bike, helmet, safety escort, soft drink (Hammamet tier). Excluded: Dust scarf (~10 TND), action photos (~10 TND/photo), personal drinks `[source-verified]`
- **Optional Extras:** Double-rider upgrade, cheche headscarf, photo package `[source-verified]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.9367, 10.5567` (Chott Mariem) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 21. Port El Kantaoui Coast, Hergla Fishing Village, Camel & Quad Combo
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/port-el-kantaoui-camels-and-quads/`
- **Departure Cities:** Monastir, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Port El Kantaoui, Chott Mariem & Hergla
- **Category:** Adventure & Outdoor
- **Duration:** 8h `[source-verified]`
- **Tour Types:** Group
- **Public Reference Price:** €68.66 `per_person` `[source-verified]`
- **Pricing Basis:** `per_person` (child discount available) `[source-verified]`
- **Departure / Return Times:** Pickup ~08:30 → Return ~16:30 `[inferred-demo]`
- **Pickup Info:** Hotel pickup with local shuttle `[source-verified]`
- **Itinerary / Checkpoints:** Pickup → Guided walk & free time at Port El Kantaoui Marina → Local lunch → Camel caravan ride → Quad bike off-road loop → Traditional tabouna bread & olive oil tasting → Photo stop at cliffside fishing village of Hergla (historic seaside cemetery & Mediterranean vista) → Return `[source-verified]`
- **Attractions:** Port El Kantaoui Marina, Hergla Cliffside Village, Traditional Olive Oil & Bread Tasting, Camel & Quad Trails `[source-verified]`
- **Included / Excluded:** Included: Transfers, guide, lunch, bread & olive oil tasting, camel ride, quad ride. Excluded: Beverages, scarf `[source-verified]`
- **Optional Extras:** Single-quad upgrade or seafood lunch upgrade `[requires-client-confirmation]`
- **Guide Languages:** English, French, Polish `[source-verified]`
- **GPS Coordinates:** `36.0317, 10.5089` (Hergla) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 22. Mediterranean Sandy Beach & Coastal Lagoon Horseback Ride
- **Source URLs:** `https://seeplaces.com/excursions/tunisia/monastir/horse-riding/`, `https://tours.depart-travel-services.com/tours/guided-Horse-ride-hammamet`
- **Departure Cities:** Monastir, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Monastir/Sousse Coastline or Hammamet South Wild Beach
- **Category:** Adventure & Outdoor
- **Duration:** 1h30–2h `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** €35–€62.69 `per_person` (Départ €35–€50; SeePlaces €62.69) `[source-verified]`
- **Pricing Basis:** `per_person` `[source-verified]`
- **Departure / Return Times:** Morning 09:00 or Golden Hour 16:30 `[inferred-demo]`
- **Pickup Info:** Round-trip hotel transfer included; minimum age 12 on SeePlaces beach ride; suitable for beginners & experienced riders `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Transfer to coastal equestrian ranch → Rider matching & safety briefing → 1.5–2h guided ride through pine trails, coastal dunes & Mediterranean shoreline → Ranch refreshment break → Return `[source-verified]`
- **Attractions:** Unspoiled Sahel / Hammamet South Beaches, Pine Forest Coastal Trails, Barb/Arabian Horses `[source-verified]`
- **Included / Excluded:** Included: Transfers, horse & tack, riding helmet, equestrian guide. Excluded: Beverages, tips `[source-verified]`
- **Optional Extras:** Private sunset gallop session for experienced riders `[requires-client-confirmation]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.7580, 10.7900` (Monastir/Skanes Coastal Ranch zone) `[inferred-demo]`
- **Verification Status:** `[source-verified]` (pricing, duration & age policy); `[inferred-demo]` (centroid coordinate).

#### 23. Friguia Wildlife Park Safari & Marine Shows Half-Day
- **Source URLs:** `https://www.wondersoftunisia.com/en/friguia`, `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/zoo-friguia-park-1131`, `https://seeplaces.com/excursions/tunisia/hammamet/friguia-park-from-hammamet-and-korba/`, `https://www.excursiontunisie.com/en`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Bouficha (Friguia Park, Enfidha–Hammamet corridor)
- **Category:** Family
- **Duration:** 3h–5h (approx. 2h30 inside park) `[source-verified]`
- **Tour Types:** Group, Private
- **Public Reference Price:** Group €28.36–€47 `per_person` (child <12: €31.96 / 68% adult rate, <3 free; Rainbow 169 PLN); Private transport €45 `per_vehicle` (1–4 pax, entry extra) `[source-verified]`
- **Pricing Basis:** `per_person` (group) / `per_vehicle` (private transfer) `[source-verified]`
- **Departure / Return Times:** Pickup 06:45–08:30 (city dependent) → Return 13:00–14:00 `[source-verified]`
- **Pickup Info:** Hotel lobby pickup; stroller-friendly wooden walkways `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Drive to 36-hectare Friguia semi-open wildlife park → Guided or self-paced walkway circuit (lions, giraffes, elephants, cheetahs, ostriches, pink flamingos) → Sea-lion / dolphin & birds-of-prey presentations → Return `[source-verified]`
- **Attractions:** Friguia Wildlife Park (60+ African species), Marine Mammal Show, Birds of Prey Presentation `[source-verified]`
- **Included / Excluded:** Included (group tier): A/C transport, park entrance, shows, multilingual escort/water. Excluded: Lunch (~€20 on site), optional giraffe/lemur feeding or souvenir photos `[source-verified]`
- **Optional Extras:** Animal feeding tickets, souvenir photos, Zulu-style restaurant lunch `[source-verified]`
- **Guide Languages:** English, French, German, Spanish, Italian `[source-verified]`
- **GPS Coordinates:** `36.1856, 10.4222` (Friguia Park, Bouficha) `[source-verified]`
- **Verification Status:** `[source-verified]`

#### 24. Sahel Palm & Olive Grove Camel Caravan with Traditional Bread Tasting
- **Source URLs:** `https://r.pl/wycieczki-fakultatywne/kierunki/tunezja/karawana-na-wielbladach-3476`, `https://seeplaces.com/excursions/tunisia/monastir/camel-ride-tour-single-ride/`, `https://seeplaces.com/excursions/tunisia/monastir/camel-ride-tour-adult-child/`, `https://tours.depart-travel-services.com/join`
- **Departure Cities:** Monastir, Mahdia, Sousse, Port El Kantaoui, Hammamet
- **Destination:** Sahel Palm & Olive Groves (Monastir / Sousse / Mahdia countryside)
- **Category:** Family
- **Duration:** 1h30–2h30 `[source-verified]`
- **Tour Types:** Group
- **Public Reference Price:** €28–€36 `per_person` (Rainbow 119 PLN ~€28; Départ Hammamet €36) or €31.34 single / €47.76 adult+child `per_vehicle` (SeePlaces) `[source-verified]`
- **Pricing Basis:** `per_person` or `per_camel_unit` (child under 10 rides with parent on 1 camel) `[source-verified]`
- **Departure / Return Times:** Morning 09:00–11:30 or Afternoon 15:30–18:00 `[source-verified]`
- **Pickup Info:** Hotel shuttle pickup; minimum age 2 years (children <=10 accompanied by adult on same dromedary) `[source-verified]`
- **Itinerary / Checkpoints:** Hotel pickup → Transfer to dromedary ranch → Safety briefing & mounting → 1h30–2h caravan trek through olive & palm groves → Traditional light tasting (tabouna bread, local olive oil, honey & mint tea) → Hotel return `[source-verified]`
- **Attractions:** Sahel Olive & Palm Groves, Dromedary Caravan, Traditional Tabouna Bread & Olive Oil Tasting `[source-verified]`
- **Included / Excluded:** Included: Round-trip hotel transfer, dromedary ride, English-speaking handlers, light Tunisian tasting. Excluded: Extra beverages, souvenir photos `[source-verified]`
- **Optional Extras:** Traditional costume photo souvenir, combined horse + camel upgrade `[source-verified]`
- **Guide Languages:** English, French `[source-verified]`
- **GPS Coordinates:** `35.7640, 10.7680` (Monastir–Sousse Sahel Olive Corridor) `[inferred-demo]`
- **Verification Status:** `[source-verified]` (pricing, child-under-10 rule & program); `[inferred-demo]` (centroid coordinate).
