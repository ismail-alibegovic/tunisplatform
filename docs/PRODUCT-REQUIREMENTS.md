# Product Requirements Document (PRD)

**Platform Working Brand:** Tunaya *(temporary working brand; configurable for Tuniway / Zayra via a single brand config)* `[requires-client-confirmation]`  
**Primary Launch Language & Currency:** English (`en`), Euro (`EUR`) `[source-verified]` market standard, with multilingual and multi-currency architecture built in from day one.  
**Geographic Guardrails:** Strictly 6 departure hubs ONLY — **Monastir (primary hub), Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui**. Excludes Djerba-only and Zarzis-only excursions and multi-day circuits exceeding 2 days (`<= 2 days` max).

---

## 1. Product Vision & Core Differentiators

Tunaya is a curated editorial booking platform for Tunisian day trips, coastal voyages, and 1–2 day Sahara expeditions departing from the Sahel and Northern Tunisia. Unlike generic OTA aggregators or fragmented multi-subdomain local operators, Tunaya combines:

1. **Monastir-First Sahel Authority:** Equal, first-class operational clarity for Monastir, Mahdia, and Port El Kantaoui alongside Sousse, Hammamet, and Tunis.
2. **Transparent Dual-Format Pricing:** Clean separation between **Shared Group** (`per_person`), **Private Vehicle** (`per_vehicle`, 1–4 or 5–8 guests), and **Private Charter / Group Tier** (`per_group`) pricing—zero hidden currency redirects or surprise ticket exclusions.
3. **Editorial Storytelling Meets Operational Precision:** Magazine-grade photography and historical narrative paired with structured checkpoint timelines, pickup windows by hub, GPS coordinates, and instant booking reference generation.
4. **Clean-Room Travline Readiness:** Decoupled catalog, pricing, and reservation boundary designed to plug cleanly into the Travline reservation backend `[requires-client-confirmation]`.

---

## 2. Information Architecture (IA) & Route Map

### 2.1 Public & Transactional Routes

| Route | Page Purpose | Indexability |
|---|---|---|
| `/` | Editorial Home: Hero showcase, 6-hub quick departure finder, featured collections (Monastir & Sahel, Cultural UNESCO, Sahara <=2d, Coastal Marine), why Tunaya, editorial journal teasers. | `index, follow` |
| `/excursions` | Full Filterable Excursion Catalog: Hub selector (6 hubs), category tabs (5 categories), duration (`Half-Day`, `Full-Day`, `2-Day Sahara`), tour type (`Group`, `Private`), sort (`Recommended`, `Price`, `Duration`). | `index, follow` (clean base); `noindex, follow` on query-parameterized filter states |
| `/excursions/[slug]` | Excursion Detail Page: Editorial narrative, gallery, interactive route map & GPS checkpoints, hour-by-hour timeline, included/excluded matrix, guide languages, sticky booking configurator. | `index, follow` |
| `/departures` | Overview of the 6 Authorized Departure Hubs with pickup logistics & transfer times. | `index, follow` |
| `/departures/[hub]` | Dedicated Hub Landing Pages (`/departures/monastir`, `/departures/mahdia`, `/departures/port-el-kantaoui`, `/departures/sousse`, `/departures/hammamet`, `/departures/tunis`) with local pickup zones, marina/meeting points, and pre-filtered tours. | `index, follow` |
| `/collections/[category]` | Category Editorial Landing Pages (`cultural-historical`, `sahara-desert`, `mediterranean-coastal`, `adventure-outdoor`, `family`). | `index, follow` |
| `/guides` & `/guides/[slug]` | Destination Dossiers & Comparison Guides (e.g., *El Jem vs. Dougga*, *Kuriat Islands Marine Reserve Guide*, *1-Day vs. 2-Day Sahara from Monastir*). | `index, follow` |
| `/about` | Brand Story, Local Guiding Standards, Marine Conservation (Kuriat sea turtles), Quality Guarantee. | `index, follow` |
| `/contact` | Concierge Desk, WhatsApp/Phone Inquiry, Custom Group Requests (within the 6 hubs, `<= 2 days`). | `index, follow` |
| `/checkout` | Multi-step or single-page focused reservation checkout (traveler details, hotel/pickup address, language preference, optional extras, terms). | `noindex, nofollow` |
| `/booking/[reference]` | Booking Confirmation & Digital Voucher View (printable & mobile-ready with QR/booking ref `TUN-YYYY-XXXX`, pickup window, cancellation policy). | `noindex, nofollow` |
| `/legal/terms`, `/legal/privacy`, `/legal/cancellation` | Legal Terms, Privacy Policy (GDPR-ready), 24h–48h Free Cancellation Policy. | `index, follow` (or `noindex` if thin during MVP) |

### 2.2 Navigation Structure

- **Primary Header (5 items max + utility):**
  - Brand Wordmark + Ribat-Meridian Mark (`Tunaya`)
  - `Excursions` (megamenu or dropdown by the 5 categories)
  - `Departure Hubs` (Monastir Primary, Mahdia, Port El Kantaoui, Sousse, Hammamet, Tunis)
  - `2-Day Sahara` (featured direct entry)
  - `Field Guides` (`/guides`)
  - Right Utility: Currency badge (`EUR €`, future switcher), Language badge (`EN`, future switcher), `Plan / Find Tours` CTA.
- **Footer:** 4-column editorial layout — Brand & Monastir Desk, Departure Hubs (6 links), Categories (5 links), Trust & Legal (Cancellation, Terms, Privacy, Contact).

---

## 3. Booking UX Specification

### 3.1 Discovery & Pre-Selection
- **Homepage Search Bar:** Compact 3-field bar:
  1. `Departure Hub` (dropdown strictly limited to the 6 hubs, defaulting/highlighting Monastir as primary)
  2. `Date` (calendar picker, enforcing lead-time cutoff e.g. `>= +18h` or next-day) `[inferred-demo]`
  3. `Guests / Format` (Adults, Children, optional Group vs. Private preference)
- **Card Transparency:** Every excursion card displays at most 4 crisp signals: Category tag, Title, Duration + Departure Hubs summary, and clear `From €XX / person` OR `From €XX / vehicle (1–4 pax)` (never mixing units ambiguously).

### 3.2 Excursion Detail Configurator (Sticky Desktop Panel / Mobile Bottom Drawer)
Step-by-step live calculator inside `/excursions/[slug]`:
1. **Select Departure Hub** (filtered to the excursion's supported hubs; dynamically updates pickup time window and hub-specific pricing if city-tiered).
2. **Select Tour Format** (`Shared Group` vs. `Private Vehicle / Charter`, only showing supported formats for that excursion).
3. **Select Date** (disables unavailable weekdays if an excursion runs on fixed days, e.g., Nabeul market or scheduled yacht days) `[requires-client-confirmation]`.
4. **Select Guests / Units:**
   - For `per_person`: Adults (`12+`), Children (`3–11`), Infants (`0–2`).
   - For `per_vehicle` or `per_group`: Total party size (capped at vehicle/boat capacity, e.g., `1–4`, `1–7`, or `1–8`), automatically checking capacity rules; or quad unit count (`Single Quad` vs. `Double Quad`).
5. **Select Guide Language** (only languages verified for that excursion & format, e.g., English, French, German, Polish, Italian, Spanish).
6. **Optional Extras** (checkboxes/steppers with clear `per_person` or `per_booking` cost, e.g., sunset camel ride, quad upgrade, private archaeologist guide, single tent supplement).
7. **Live Price Breakdown:** Base fare + hub adjustment (if any) + optional extras = Total in EUR, plus cancellation badge (`Free cancellation up to 24h prior`).

### 3.3 Checkout & Confirmation Flow (`/checkout` → `/booking/[reference]`)
- **Zero Multi-Domain Redirects:** Entire checkout remains on the primary brand domain (`tunaya.tn` or configured domain), avoiding the trust drop seen in Départ Travel Services' 3-subdomain redirect.
- **Form Sections:**
  1. **Pickup Details:** Exact hotel name from curated autocomplete per hub OR custom Airbnb/marina pin + room/arrival note.
  2. **Lead Traveler Contact:** Full name, email, WhatsApp/mobile phone (international prefix), preferred contact channel.
  3. **Summary & Payment Mode:**
     - Demo / Pre-Production Mode: Clear reservation request / simulated instant confirmation with payment-mode indicator (`Pay online via Stripe / Apple Pay / Google Pay` OR `Pay on the day — No deposit` per tour policy) `[requires-client-confirmation]`.
- **Confirmation Output (`/booking/[reference]`):** Generates deterministic reference (e.g., `TUN-2026-4819`), full itinerary snapshot, exact hub pickup window (`08:15–08:30`), emergency local desk contact, and print/PDF-friendly voucher layout.

---

## 4. Pricing Engine Rules

The pricing engine MUST support all 4 real-world Tunisian market pricing models observed in competitor research `[source-verified]`:

### 4.1 Pricing Models (`pricingBasis`)
1. **`per_person`:**
   - Base adult price multiplied by adult count.
   - Child (`3–11` years) rate: configurable per excursion (default `68%` of adult price per Wonders of Tunisia benchmark, or fixed `childPriceEur`, or `100%` if seat/activity fixed) `[source-verified]` / `[inferred-demo]`.
   - Infant (`0–2` years): Free (`€0`) on non-restricted cultural/coastal tours; blocked where minimum age applies (e.g., Sahara 2-day min age 2, Fishing min age 10, Horseback min age 12, Quad driver min age 18) `[source-verified]`.
   - Minimum party constraint: Supports `minGuests` (e.g., `minGuests: 3` on private-car heritage circuits when priced per person, or automatic single/couple surcharge toggle) `[requires-client-confirmation]`.
2. **`per_vehicle`:**
   - Fixed price covering a vehicle/unit regardless of headcount within `[1..maxCapacity]` (e.g., Private Sedan/MPV 1–4 pax `€80–€120`, Single Quad `€35`, Double Quad `€48`) `[source-verified]`.
   - Automatically steps up to minibus tier (`5–8 pax`) if `guests > 4` and a second tier exists `[inferred-demo]`.
3. **`per_group`:**
   - Fixed price for an entire private charter or tiered bracket (`1–2 pax`, `3–5 pax`, `6–9 pax`, or private Kuriat yacht `1–7 pax` at `€590–€690` depending on hub) `[source-verified]`.
4. **`city_tiered` Modifier:**
   - Supports hub-specific base prices or transfer supplements when departing farther from the attraction (e.g., Kuriat VIP boat: Monastir `€590`, Sousse/PEK `€610`, Mahdia `€650`, Hammamet `€690`; El Jem private: Mahdia `€84`, Monastir `€93`, Sousse `€101`, Hammamet `€127`) `[source-verified]`.

### 4.2 Rounding, Discounts & Currency Rules
- All internal calculations run in **integer cents** (`EUR * 100`) to avoid floating-point drift (never displaying awkward `.69` or `.34` conversion artifacts like SeePlaces' `€62.69`—display clean whole Euros or `.50`/`.00` commercial prices `[inferred-demo]`, subject to `[requires-client-confirmation]`).
- Optional multi-excursion bundle discount hook (e.g., 10% when booking 2+ excursions in one itinerary, matching Wonders of Tunisia) `[requires-client-confirmation]`.

---

## 5. Normalized Entity Requirements

Every entity below should live in typed schemas (`src/types/` & `data/`):

1. **`DepartureHub`:** `id` (`monastir | tunis | hammamet | mahdia | sousse | port-el-kantaoui`), `slug`, `name`, `region`, `isPrimary` (true for Monastir), `coordinates` (`lat`, `lng`), `pickupNotes`, `marinaOrMeetingPoint`, `featuredHotels[]`.
2. **`Excursion`:** `id`, `slug`, `title` (clean English), `subtitle`, `category` (`cultural-historical | sahara-desert | mediterranean-coastal | adventure-outdoor | family`), `durationLabel`, `durationHours`, `maxDays` (`<= 2` enforced), `departureHubs[]`, `primaryHub`, `destinations[]`, `tourTypes[]` (`group | private`), `pricingOptions[]` (each with `type`, `pricingBasis`, `basePriceEur`, `childPriceEur`, `minGuests`, `maxGuests`, `hubPrices` map), `pickupScheduleByHub` (map of `hubId -> { windowStart, windowEnd, returnEstimate }`), `itineraryStops[]`, `attractions[]`, `included[]`, `excluded[]`, `optionalExtras[]`, `languages[]`, `minAge`, `accessibilityNotes`, `cancellationPolicyHours` (`24` or `48`), `coordinates` (`lat`, `lng`), `mediaIds[]`, `verificationStatus` (`source-verified | inferred-demo | requires-client-confirmation`), `sourceUrls[]`.
3. **`ItineraryStop`:** `order`, `day` (`1` or `2`), `timeLabel`, `title`, `description`, `durationMinutes`, `coordinates` (`lat`, `lng`), `isOptionalStop`.
4. **`OptionalExtra`:** `id`, `title`, `description`, `priceEur`, `chargeBasis` (`per_person | per_booking`), `availableForTypes[]`.
5. **`MediaAsset`:** `id`, `path` (`/images/.../*.webp`), `category`, `subject`, `alt`, `caption`, `width`, `height`, `sourceUrl`, `license`, `author`.
6. **`Booking`:** `reference` (`TUN-...`), `createdAt`, `status` (`pending_confirmation | confirmed | cancelled | synced_travline`), `excursionId`, `tourType`, `departureHubId`, `date`, `adults`, `children`, `infants`, `guideLanguage`, `pickupLocation`, `traveler` (`fullName`, `email`, `phone`, `notes`), `selectedExtras[]`, `pricingBreakdown` (`currency`, `subtotalCents`, `extrasCents`, `discountCents`, `totalCents`), `travlineReservationId` (nullable).

---

## 6. SEO & Indexability Rules

- **Allowed Indexable Pages:** `/`, `/excursions`, `/excursions/[slug]`, `/departures`, `/departures/[hub]`, `/collections/[category]`, `/guides`, `/guides/[slug]`, `/about`, `/contact`.
- **Mandatory `noindex, nofollow`:** `/checkout`, `/booking/*`, `/api/*`, `/admin/*`, and any internal preview/draft routes.
- **Faceted Filter Protection:** Query-string variants like `/excursions?hub=monastir&sort=price&min=20` MUST emit `<meta name="robots" content="noindex, follow" />` and `<link rel="canonical" href="https://.../excursions" />`, while curated hub routes (`/departures/monastir`) hold self-referencing canonicals for high-intent organic ranking.
- **Structured Data (JSON-LD):**
  - `TouristTrip` + `Product` + `AggregateOffer` on `/excursions/[slug]`.
  - `BreadcrumbList` on all nested pages.
  - `FAQPage` on hub and guide pages.
  - `Organization` / `TravelAgency` on `/`.
- **Clean English Slugs:** Strictly English ASCII kebab-case slugs (never Polish or French leftovers like `sahara-2-jours` or `karawana-na-wielbladach`).

---

## 7. Multilingual-Ready & Currency-Ready Architecture

### 7.1 Multilingual Readiness (`en` Launch → `pl`, `bs`, `fr`, `de`, `it`)
- **Why these locales:** Polish (`pl`) captures Rainbow/SeePlaces charter demand in Monastir & Mahdia; Bosnian (`bs`) supports regional partner outreach `[inferred-demo]`; French (`fr`), German (`de`), and Italian (`it`) reflect Tunisia's core European coastal arrivals `[source-verified]`.
- **Technical Pattern:**
  - Isolate UI chrome strings in `messages/{locale}.json`.
  - Structure `Excursion` content fields so localized overrides can resolve via `locale` key without duplicating pricing, coordinates, or media IDs.
  - **Strict Quality Gate:** Zero untranslated French/Polish strings may leak into English routes (addressing a primary competitor flaw).

### 7.2 Currency Readiness (`EUR` Primary → `PLN`, `TND`)
- **Primary Currency:** `EUR` (`€`) for transparent European comparison.
- **Secondary Display Currencies:** `PLN` (`zł`, matching Rainbow's Polish resort travelers) and `TND` (`DT`, matching local Tunisian law / ClicToPay / The Landlord) `[source-verified]`.
- **FX & Settlement Rule:** All conversions use a centralized `ExchangeRateConfig` with clear disclaimer (*"Displayed in PLN/TND for convenience; settled in EUR / TND per payment gateway"* `[requires-client-confirmation]`).

---

## 8. Travline Boundary Summary

Tunaya is engineered with a clean adapter boundary so the presentation & configurator UI remains fast and independent while delegating authoritative inventory and PMS settlement to **Travline** (or an equivalent operator backend) `[requires-client-confirmation]`:

| Responsibility | Tunaya Web Platform (Frontend / BFF) | Travline / Operator Backend |
|---|---|---|
| Editorial copy, photography, GPS stops, guides | **Owns & serves** (static/CMS-cached) | Not stored |
| Reference pricing rules & instant quote calculation | **Computes UI preview** from synced rate cards | **Authoritative rate validation** on booking create |
| Departure schedule & capacity / allotments | Displays cached availability calendar | **Source of truth** for open dates & remaining seats/boats |
| Booking submission & idempotency | Validates form, generates `idempotencyKey`, calls `POST /api/bookings` | Creates reservation, returns `travlineReservationId` & status |
| Payment collection | Triggers configured checkout (Stripe / ClicToPay / Pay-on-arrival) | Reconciles payment webhook & confirms voucher |
| Notifications & day-before pickup time | Renders confirmation & voucher page | Dispatches WhatsApp/email exact pickup time (`T-24h`) |

**Fallback Strategy:** Until live Travline API credentials and endpoint contracts are confirmed `[requires-client-confirmation]`, `POST /api/bookings` must validate inputs strictly, persist/return a clean confirmation payload via a swappable `BookingAdapter` interface, and never hardcode fake external network calls.
