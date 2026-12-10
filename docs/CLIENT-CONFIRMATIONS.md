# Client Confirmation Register (Pre-Production Sign-Off)

**Operator:** Zohajr *(local Tunisian excursion operator)*  
**Platform Working Brand:** Tunaya *(temporary working brand; final commercial name to be confirmed by Zohajr)*  
**Purpose:** Track every commercial, operational, legal, and technical item currently running with illustrative demo assumptions or unconfirmed sample placeholders so Zohajr can sign off cleanly before public launch.

---

## Zohajr Pre-Launch Confirmation Checklist (12 Core Items)

Before switching Tunaya from demonstration mode to live guest bookings, Zohajr needs to review and confirm the **12 operational essentials** below:

| # | Area | What Zohajr Needs to Confirm | Current Demo Status | Status |
|---|---|---|---|---|
| **1** | **Excursions** | Confirm the exact final list of tours Zohajr actually operates (approving, editing, or removing any of the 24 illustrative tours, the 3 `sample-unconfirmed` additions, and any items from `docs/REFERENCE-AUDIT-AND-CANDIDATES.md`). | 24 illustrative + 3 `sample-unconfirmed` tours | `[ ] Pending` |
| **2** | **Departure Cities** | Confirm which of the 6 supported departure cities (**Monastir**, **Tunis**, **Hammamet**, **Mahdia**, **Sousse**, **Port El Kantaoui**) are active for each excursion and whether any city requires a minimum group size or private-only tier. | 6 cities mapped illustratively per tour | `[ ] Pending` |
| **3** | **Seasons & Months** | Confirm true operating seasons and opening/closing months per tour (especially Kuriat Islands & marine cruises, winter Sahara/heritage schedules, and weather cutoffs). | Illustrative meteorological seasons (see `docs/SEASONAL-ASSUMPTIONS.md`) | `[ ] Pending` |
| **4** | **Weekdays** | Confirm exact weekly departure days (Monday–Sunday) for shared group tours, Friday Nabeul market timing, museum closures (e.g., Bardo Monday closure), and any annual blackout dates. | Illustrative weekday schedules | `[ ] Pending` |
| **5** | **Pickup Times** | Confirm real hotel pickup windows, resort zones, and non-hotel / Airbnb meeting points for every departure city, plus how final pickup time is communicated the evening before. | Illustrative pickup windows | `[ ] Pending` |
| **6** | **Durations** | Confirm realistic door-to-door durations and departure/return times per departure city (accounting for highway transfer time from further cities and Day 1 / Day 2 desert pacing). | Consistency-checked illustrative durations | `[ ] Pending` |
| **7** | **Prices** | Confirm authoritative retail prices per excursion, departure city, and tour type (shared per-person vs private per-vehicle/per-group), currency (EUR/TND), optional extras, and which tours stay `"Price on request"`. | Illustrative EUR demo rates / `Price on request` for unconfirmed samples | `[ ] Pending` |
| **8** | **Child Rates** | Confirm exact child age brackets (e.g., 3–11 vs other cutoffs), infant free-travel rules, child seat availability, and minimum age/height rules for quads, buggies, horses, camels, and boats. | Illustrative child/infant rules | `[ ] Pending` |
| **9** | **Inclusions** | Confirm explicitly for every excursion and tier what is included vs optional/excluded: return transport, licensed multilingual guide, lunch/meals, bottled water, monument entry tickets, and activity gear. | Standardized demo assumptions; unconfirmed on sample tours | `[ ] Pending` |
| **10** | **Cancellation Terms** | Confirm binding guest cancellation deadlines (e.g., 24h vs 48h prior), no-show policy, partial deposit refund rules, and marine/desert bad-weather rescheduling or full-refund terms. | Marked subject to operator confirmation | `[ ] Pending` |
| **11** | **Contact Details** | Provide real public contact channels and legal details: phone number, WhatsApp Business number, booking/support email, registered Tunisian company name, ONTT/FTAV agency license number, tax ID, and office address. | No fabricated clickable `tel:` / `mailto:` links; awaiting real config | `[ ] Pending` |
| **12** | **Payment Arrangements** | Confirm how guests will pay at launch: online card/wallet (Stripe vs Tunisian ClicToPay/Flouci/Konnect), percentage deposit vs full payment vs pay-on-arrival cash/card, and settlement rules for private transfers & custom requests. | Demo-only booking simulation (no real charge processed) | `[ ] Pending` |

---

## Detailed Confirmation Register (`CC-01` to `CC-19`)

### 1. Brand, Domain & Legal Identity

| ID | Item | Current Working Assumption | Client Decision Needed | Priority |
|---|---|---|---|---|
| `CC-01` | **Final Brand Name** | Working brand **Tunaya** stored in central brand configuration, swappable for **Tuniway** or **Zayra**. | Confirm final commercial brand name, tagline, and domain (`.tn`, `.com`, `.eu`). | High |
| `CC-02` | **Legal Operator Entity & Licensing** | Storefront presents curated excursions; local execution attributed to licensed Tunisian DMC partner. | Provide registered Tunisian company name, ONTT / FTAV travel agency license number, tax ID (Matricule Fiscal), and registered Monastir/Sousse office address for footer & voucher legal disclosures. | High |
| `CC-03` | **Customer Support & Emergency Desk** | Placeholder Concierge phone / WhatsApp / email routes. | Confirm official WhatsApp Business number, Monastir dispatch phone, and support email (`concierge@...`). | High |

---

### 2. Commercial Pricing, Taxes & Currency Settlement

| ID | Item | Current Working Assumption | Client Decision Needed | Priority |
|---|---|---|---|---|
| `CC-04` | **Authoritative EUR Pricing & City Tiers** | Public competitor benchmarks (`€24–€260/person`, `€70–€120/vehicle`, `€590–€690/private Kuriat boat`) rounded to clean commercial EUR integers `[inferred-demo]`. | Confirm net/retail EUR tariffs per excursion across all 6 hubs (Monastir, Mahdia, Port El Kantaoui, Sousse, Hammamet, Tunis) for both Group and Private tiers. | Critical |
| `CC-05` | **Child, Infant & Minimum-Party Rules** | Children `3–11` at `68%` of adult fare (or excursion-specific rate); infants `0–2` free where safe; min `3` guests on private-car per-person heritage circuits (`Grand Heritage`, `El Jem private`) unless upgraded to `per_vehicle`. | Confirm exact child age cutoffs (`<3`, `3–11` vs. `<10` for camel rides), infant eligibility, and minimum passenger thresholds for private vs. group departures. | High |
| `CC-06` | **Entrance Fees & Lunch Standardization** | Competitor tiers diverge: SeePlaces/Wonders include El Jem/Kairouan tickets & lunch; Excursion Tunisie/Départ private vehicle base often excludes site tickets. | Confirm whether Tunaya standardizes **"All site entry tickets included"** or displays an explicit **"Tickets payable at monument (~12 TND)"** toggle per tier. | High |
| `CC-07` | **Multi-Excursion Bundle Discount** | Optional `10%` cart discount hook for `2+` excursions (benchmarked on Wonders of Tunisia). | Confirm whether multi-excursion discounts or promo codes should be active at launch. | Medium |
| `CC-08` | **Payment Gateway & Settlement Currency** | EUR display primary; online card/Apple Pay/Google Pay (Stripe) OR Tunisian ClicToPay (TND settlement) OR Pay-on-the-Day (`no deposit`) for private vehicle tours. | Confirm payment processor(s) (Stripe international entity vs. Tunisian ClicToPay / Flouci / Konnect) and whether deposits or pay-on-arrival apply to private cars vs. yachts/Sahara. | Critical |
| `CC-09` | **Future `PLN` & `TND` FX Policy** | Display-only FX conversion hook ready for future Polish (`PLN`) and local (`TND`) toggles. | Confirm whether `PLN` / `TND` rates use daily ECB/BCT feeds or fixed seasonal margin rates. | Low (Post-MVP) |

---

### 3. Operations: Pickups, Schedules & Cancellation Policies

| ID | Item | Current Working Assumption | Client Decision Needed | Priority |
|---|---|---|---|---|
| `CC-10` | **Hub Pickup Windows & Hotel Lists** | Estimated pickup windows (`Monastir 08:30–09:15`, `Mahdia 08:00–08:15`, `Sousse/PEK 08:30–08:45`, `Hammamet 07:30–08:00`, `Tunis 07:30`) based on Wonders of Tunisia & Rainbow `[source-verified]` patterns. | Confirm exact pickup cutoff windows, meeting points for Airbnb/non-hotel guests, and curated hotel lists for all 6 hubs (Monastir, Mahdia, Port El Kantaoui, Sousse, Hammamet, Tunis). | Critical |
| `CC-11` | **Operating Days & Seasonal Cutoffs** | Daily availability assumed in demo except fixed-day markets/boats. | Confirm weekday schedules per excursion (e.g., Nabeul Friday market, Kuriat yacht weather season May–October, Bardo Museum Monday closures) and booking lead-time cutoff (e.g., `18:00` day prior). | High |
| `CC-12` | **Cancellation & Weather Refund Terms** | `Free cancellation up to 24h prior` (group/activities) or `48h prior` (private/2-day Sahara) `[source-verified]` competitor norm. | Confirm exact refund deadlines, no-show terms, and marine weather rescheduling policy for Kuriat Islands & Catamaran cruises. | High |
| `CC-13` | **Guide Languages per Departure** | `English`, `French`, `German`, `Polish`, `Italian`, `Spanish` mapped per competitor benchmarks. | Confirm which languages are guaranteed on shared group days (especially Polish `pl` and Bosnian `bs` availability) vs. private guide surcharges. | Medium |
| `CC-14` | **Kuriat Yacht & Boat Fleet Capacities** | Shared yacht (`max 55–60`), VIP private boat (`max 7`), private catamaran (`max 14`). | Confirm exact vessel names, harbor berth locations (Monastir Marina vs. Port El Kantaoui), lifejacket/safety certifications, and Notre Grand Bleu partnership permissions. | Medium |

---

### 4. Media, Content & SEO Rights

| ID | Item | Current Working Assumption | Client Decision Needed | Priority |
|---|---|---|---|---|
| `CC-15` | **Photography & Attribution Rights** | Real historical/geographic landmarks sourced from Wikimedia Commons under CC-BY / CC-BY-SA / Public Domain; non-landmark lifestyle editorial scenes generated/licensed locally and logged in `docs/ASSET-SOURCES.md`. | Confirm whether client will supply proprietary photography (vessels, vehicles, guides, Berber camp) to replace generic/generated activity scenes prior to commercial launch. | High |
| `CC-16` | **Landmark Access Disclosures** | Kairouan Great Mosque courtyard access (non-Muslims excluded from prayer hall); El Jem undergrounds access; Sidi Driss lunch setup. | Verify current monument opening statuses (especially Bardo Museum galleries and Carthage site pass fees) before launch. | Medium |

---

### 5. Travline API & Technical Integration Boundary

| ID | Item | Current Working Assumption | Client Decision Needed | Priority |
|---|---|---|---|---|
| `CC-17` | **Travline API Specifications** | Clean-room `BookingAdapter` boundary defined in `docs/PRODUCT-REQUIREMENTS.md` (`availability`, `pricing quote`, `booking create`, `webhook status`). | Provide Travline API documentation, sandbox credentials, webhook signing secret, excursion/hub mapping IDs, and rate-limit SLAs. | Critical (Pre-Integration) |
| `CC-18` | **Voucher & Notification Dispatch** | Platform generates `TUN-YYYY-XXXX` confirmation & printable voucher UI on `/booking/[reference]`. | Confirm whether Travline handles automated email/WhatsApp `T-24h` pickup time messages or if Tunaya's backend should trigger transactional notifications (Resend / WhatsApp Cloud API). | High |
| `CC-19` | **Multilingual Rollout Priority** | English (`en`) complete at launch; architecture ready for `pl`, `bs`, `fr`, `de`, `it`. | Confirm launch sequence for additional locales (`pl` and `fr` recommended first for Monastir/Mahdia demand). | Low (Phase 2) |
