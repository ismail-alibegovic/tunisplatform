# adaymore — Codebase Audit, Visual Synthesis & Design Concepts

**Workspace:** `/Users/ismailalibegovic/Documents/Tuniway`  
**Target Brand:** `adaymore` (`adaymore.com`)  
**Taglines:** EN `"Make more of every day."` · PL `"Wykorzystaj każdy dzień w pełni."`  
**Scope:** Complete UI/UX transformation on branch `redesign/adaymore` (created from `main` at `606ef55`) while preserving 100% of functional modules, bilingual EN/PL parity, dataset integrity, Travline adapter boundaries, and `data-testid` regression hooks.

---

## 1. Baseline ("Before") Evidence & Visual Critique

Before beginning the `adaymore` transformation, baseline desktop (`1440×900`) and mobile (`390×844`) screenshots were captured under the legacy `Tunaya` identity in `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/`. Key inspected baseline frames include:

| Baseline Frame | Viewport | Absolute Path | Key Visual Observations |
| :--- | :--- | :--- | :--- |
| EN Home (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/01-en-home-desktop.png` | Stacked `TUNAYA / TUNISIA EXCURSIONS` logo; crowded 11-item top navigation bar; centered/left-aligned `Fraunces` hero over darkened Ribat stone with a rectangular white search box and dark quick-duration bar stacked immediately underneath. |
| EN Home (Mobile) | `390×844` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/01-en-home-mobile.png` | Compact top bar (`TUNAYA`, wishlist `0`, menu drawer button); tall stacked vertical search inputs consume the lower fold of the `390×844` viewport. |
| PL Home (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/02-pl-home-desktop.png` | Full Polish hero translation (*"Małe przygody. Niezapomniane wspomnienia."*), identical boxed search bar and quick-duration strip; Polish nav labels (`Odkrywaj`, `Destynacje`, `Kategorie`, `Sahara`, `• VIP`, `Kolekcje`, `Zaplanuj podróż`, `Z: Monastir`, `EN/PL`, `0`, `Moje rezerwacje`, `Rezerwuj`) fill the header edge-to-edge. |
| EN Catalogue (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/04-en-catalogue-desktop.png` | Uniform `#F7F3EB` ivory canvas with `1px` `#DCC9AA` sand-bordered filter box above a left sidebar + 3-column grid of rounded rectangular cards; high density of rectangular pill chips (`CULTURAL`, `FULL DAY`, city/duration/season pills). |
| PL Tour Detail (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/06-pl-tour-detail-day-at-glance-desktop.png` | Clean functional information (`Plan wycieczki w skrócie`, 4 key-fact tiles, route checkpoints `01–03`, sticky booking panel on right), but all sections sit inside identical `1px` bordered boxes on a flat `#F7F3EB`/`#EFE9DC` background. |
| EN VIP Page (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/07-en-vip-desktop.png` | Split headline + two vertical photos, followed by a uniform 3-card row (`Dedicated Vehicles & Boat Charters`, `Custom Departure Times`, `Transparent On-Request Quotes`) with rounded icon boxes — reads closer to a SaaS feature grid than a luxury editorial travel monograph. |
| PL Standard vs VIP (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/08-pl-standard-vs-vip-selection-desktop.png` | Functional right-rail Standard (`59 € za osobę`) vs VIP (`165 € Stała stawka za pojazd`) radio cards and 2-column metadata grid; visually uniform sand borders throughout. |
| PL Checkout (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/13-pl-checkout-desktop.png` | 5-step checkout baseline (`1. Sprawdź i dostosuj szczegóły wycieczki`) inside boxed card containers; no promo-code/discount field; right summary box shows 30% deposit breakdown (`35,40 €`). |
| PL Confirmation (Desktop) | `1440×900` | `/Users/ismailalibegovic/.gemini/antigravity/brain/5f15c62b-6802-4ba2-a2c2-dac449490819/screenshots/14-pl-booking-confirmation-desktop.png` | 5-step completed stepper (`Przegląd wycieczki` -> `Potwierdzenie i voucher`), `TNY-2026-7GJJ4` reference, print & HTML voucher download buttons, preview disclaimer banner, and card-wrapped voucher sections. |

### Why the Previous Layout Looked Uniform & Boxed
1. **Repetitive Bordered Containers:** `src/app/globals.css` (`--bg-ivory: #F7F3EB`, `--bg-linen: #EFE9DC`, `--border-sand: #DCC9AA`) paired with `1px` `border-sand` panels across almost every card, sidebar, quick-fact tile, and section created a uniform boxed grid across home, catalogue, VIP, and detail pages.
2. **Low Tonal Contrast Between Chapters:** `src/app/[lang]/page.tsx` alternated solely between `bg-ivory` (`#F7F3EB`) and `bg-linen` (`#EFE9DC`) for 11 of its 12 sections, using dark `bg-charcoal` (`#242723`) only once for Sahara. There was no deep coastal/petrol editorial stage (`#073D45`) or warm terracotta-aqua contrast rhythm.
3. **Static Typography Without Editorial Tension:** `Fraunces` was used at uniform upright weights without italic emphasis, drop-scale editorial contrast, or tight editorial pairing against `Manrope` and `JetBrains Mono`.
4. **Crowded Header & Pill Proliferation:** 11 desktop header items plus dense badge rows on cards and filter headers diluted visual hierarchy.
5. **Map & Checkout Gaps vs. Target Experience:**
   - Homepage discovery relied on a standard Leaflet tile map (`src/components/home/HomeDiscoveryMapInner.tsx`) rather than a custom branded geographic discovery canvas of Tunisia.
   - Checkout (`src/components/checkout/CheckoutStepper.tsx`) implemented 5 steps instead of a granular 7-step progression, and `src/lib/pricing.ts` had no promo code / discount line-item support.

---

## 2. Codebase Audit & Complete Feature Inventory

### 2.1 Verified Dataset & Localization Footprint
Inspected directly from `data/*.json`, `public/images/`, and `data/i18n/pl/`:
- **Excursions (`data/excursions.json`):** **27 excursions** total:
  - **23** single-day or shorter (`durationDays <= 1`), **4** two-day Sahara circuits (`durationDays === 2`), **0** circuits exceeding 2 days.
  - **7** short excursions (`durationHours <= 3.5`), **5** categories (`cultural-historical`, `sahara-desert`, `mediterranean-coastal`, `adventure-outdoor`, `family`).
  - **2** tour types (`group` -> customer-facing **Standard**, `private` -> customer-facing **VIP**), **21** excursions offering native VIP options.
  - Verification honesty flags: `23` `inferred-demo`, `4` `requires-client-confirmation` (zero fabricated claims).
- **Departure Cities (`data/destinations.json`):** **6 cities only** — `monastir` (Primary), `tunis`, `hammamet`, `mahdia`, `sousse`, `port-el-kantaoui` (zero Djerba or Zarzis excursions).
- **Collections (`data/collections.json`):** **12 active collections**: `summer-in-tunisia`, `tunisia-beyond-summer`, `into-the-sahara`, `mediterranean-escapes`, `through-the-centuries`, `authentic-tunisia`, `family-adventures`, `adventure-seekers`, `the-vip-collection`, `perfect-for-your-hotel-holiday`, `best-of-monastir`, `tunisia-essentials`.
- **Media Assets (`data/media-manifest.json`, `public/images/`):** **80 local WebP images** across 4 category folders with full EN & PL alt text and captions (`data/i18n/pl/media.pl.json`).
- **Bilingual Parity (`src/config/locales.ts`, `src/lib/i18n/`):** Active locales `en` and `pl` (extensible registry includes `bs`, `fr`, `de`, `it` disabled), full structural parity between `messages.en.ts` and `messages.pl.ts`, plus `data/i18n/pl/` overlays (`excursions.pl.json`, `destinations.pl.json`, `collections.pl.json`, `media.pl.json`, `editorial.pl.json`).

### 2.2 Complete App Route Map (`src/app/[lang]/` + Root Infrastructure)
- **Root / Routing:** `src/proxy.ts` (Next.js 16 proxy redirecting unprefixed paths via cookie/`Accept-Language` and mapping legacy `/private`, `/private-tours`, `/collections/private-experiences` to `/<lang>/vip` & `/<lang>/collections/the-vip-collection`), `src/app/sitemap.ts`, `src/app/robots.ts`.
- **17 Localized Page Routes under `src/app/[lang]/`:**
  1. `/[lang]` — Editorial Homepage (`page.tsx`, currently 12 `<section>` blocks; expanding to 17 curated chapters)
  2. `/[lang]/tours` — Full Searchable & 10-Filter Excursion Catalogue (`ExploreCatalogue.tsx`)
  3. `/[lang]/tours/[slug]` — Excursion Detail, Lightbox Gallery, Interactive Route Map, Day 1/2 Timeline, Sticky Booking Module (`TourDetailClient.tsx`, `StickyBookingModule.tsx`)
  4. `/[lang]/destinations` — 6 Departure Cities Overview (`DestinationsOverviewGrid.tsx`)
  5. `/[lang]/destinations/[slug]` — Individual Departure City Hub Landing Page + Leaflet Hub Map (`DestinationMap.tsx`, `DestinationToursExplorer.tsx`)
  6. `/[lang]/experiences` & `/[lang]/experiences/[slug]` — 5 Experience Category Editorial Hubs (`categoryEditorial.ts`)
  7. `/[lang]/sahara` — Dedicated Sahara (`<= 2 days / 1 night`) Showcase & Route Map (`SaharaRouteOverview.tsx`)
  8. `/[lang]/vip` — Dedicated VIP Experiences & Custom Quotes Hub (`VipTourBrowser.tsx`, `VipEnquiryForm.tsx`)
  9. `/[lang]/collections` & `/[lang]/collections/[slug]` — 12 Curated & Seasonal Collections (`CollectionsIndexClient.tsx`, `CollectionPlannerClient.tsx`)
  10. `/[lang]/build-your-trip` — Multi-Excursion Trip Planner with Conflict Detection & VIP Transfer Form (`TripBuilderClient.tsx`, `TransferEnquiryForm.tsx`)
  11. `/[lang]/saved` — Local Wishlist & Send-to-Builder (`SavedWishlistClient.tsx`)
  12. `/[lang]/checkout` — Checkout Details & Customisation (`CheckoutFlow.tsx`, `CheckoutStepper.tsx`)
  13. `/[lang]/checkout/payment` — Simulated Payment (Full / 30% Deposit / Pay on Arrival + Success / Decline / Retry) (`SimulatedPayment.tsx`)
  14. `/[lang]/booking/confirmation/[reference]` — Confirmation & Printable / Downloadable HTML Voucher (`BookingVoucher.tsx`)
  15. `/[lang]/booking/manage` — Local Booking Lookup, Reschedule, Cancel & Demo Reset (`ManageBookingClient.tsx`)
  16. `/[lang]/about`, `/[lang]/contact`, `/[lang]/faq`, `/[lang]/terms` — Operations Story, Honest Preview Contact & VIP Transfer Tabs, FAQ Accordion, Terms & Cancellation Policy.

### 2.3 All 14 Functional Modules
1. **Locale & Routing Context (`src/context/LocaleContext.tsx`, `src/lib/i18n/formatting.ts`):** Preserves current route & query parameters when switching `EN <-> PL`; handles `EUR` formatting without unintended currency conversion; Polish 3-form pluralization (`pluralizePl`).
2. **Travel Preferences Context (`src/context/TravelPreferencesContext.tsx`, `src/lib/storage.ts`):** Persists active departure hub (default `monastir`), saved tour/collection slugs, planned trip items, and active checkout draft in `localStorage`.
3. **Brand & Terminology Layer (`src/config/brand.ts`, `src/lib/terminology.ts`):** Central brand config + `normalizeVipDisplayCopy` / tier helpers converting internal `"group"`/`"private"` to customer-facing `Standard` / `VIP`. *(Must be updated from `tunaya` to `adaymore` with `ADM-YYYY-XXXXX` booking refs while keeping legacy `tunaya_*` localStorage migration compatibility if needed.)*
4. **Hero Discovery & Quick Filters (`HeroSearchWidget.tsx`):** Departure city, date, season, experience type, and guest count controls syncing directly to `/tours` query params.
5. **Catalogue Filter & Sort Engine (`ExploreCatalogue.tsx`, `catalogueFilters.ts`):** Keyword search + 10 structured filters (city, season, travel date, category, duration, Standard/VIP format, max EUR price + include on-request toggle, difficulty, guide language, family-friendly) + sort (`featured`, `price-asc`, `price-desc`, `duration-asc`) + grid/list toggle + date-season contradiction resolver + out-of-season fallback list.
6. **Departure City & Route Maps (`HomeDiscoveryMap.tsx`, `DestinationMap.tsx`, `InteractiveRouteMap.tsx`, `LeafletRouteCanvas.tsx`, `ItineraryTimeline.tsx`):** Bidirectional checkpoint selection between Leaflet route pins and Day 1 / Day 2 timeline stops.
7. **Gallery & Lightbox (`PhotoGallery.tsx`):** Multi-photo strip, zoom trigger, touch swipe, keyboard arrow/Escape navigation, localized captions.
8. **Availability & Conflict Engine (`src/lib/availability.ts`):** Seasonal month windows (`summer`, `autumn`, `winter`, `spring`), weekday operating schedules, blackout dates, date exceptions, lead-time checks, next-available-date suggestions, and multi-day Sahara overlap detection (`detectTripConflicts`).
9. **Pricing Engine (`src/lib/pricing.ts`, `src/lib/currency.ts`):** Deterministic `per-person` (adult/child/free-under-age), `per-vehicle`, `per-group`, `on-request` (`null`, never `€0`), optional extras (`per-person` / `per-booking`), deposit/full/pay-later breakdown, and multi-item trip totals (`calculateTripSummaryTotal`). *(Extended in Wave 1/2 to support promo codes & discount computation cleanly.)*
10. **Tour Configurator & Mobile Booking Sheet (`StickyBookingModule.tsx`, `BottomSheet.tsx`):** Live hub switching, Standard vs VIP variant switch, VIP Quote modal (`vip-request-modal`), date picker with instant availability feedback, pax steppers, pickup zone selector, optional extras, and mobile sticky bottom bar + bottom sheet.
11. **Checkout & Simulated Payment (`CheckoutFlow.tsx`, `SimulatedPayment.tsx`, `checkoutSession.ts`):** Form validation via `react-hook-form` + `zod`, hotel pickup zone + custom hotel input, simulated payment outcome controls (Approve / Decline / Retry), deterministic confirmation generation. *(Upgraded to 7-step stepper + promo code step/input.)*
12. **Voucher & Booking Management (`BookingVoucher.tsx`, `ManageBookingClient.tsx`):** Localized printable and downloadable standalone HTML voucher, plus Manage Booking search/filter, reschedule, cancellation, and demo seed reset.
13. **Collections, Trip Builder & Enquiries (`CollectionPlannerClient.tsx`, `TripBuilderClient.tsx`, `VipEnquiryForm.tsx`, `TransferEnquiryForm.tsx`, `ContactFormClient.tsx`):** Local-storage quote submission and conflict checking.
14. **Travline Service Boundaries (`src/lib/services/catalogService.ts`, `catalogServer.ts`, `bookingService.ts`, `quoteService.ts`, `travlineAdapter.ts`):** Clean interface decoupling static JSON / `localStorage` preview implementations from future Travline REST/webhook adapters.

---

## 3. Visual Reference Synthesis (70% Meridia / 20% Norway / 10% Tripset)

| Reference Influence | Weight | Concrete Elements Adopted for `adaymore` | Anti-Patterns Explicitly Avoided |
| :--- | :---: | :--- | :--- |
| **Meridia** | **70%** | • High-contrast editorial serif (`Instrument Serif`) mixing **upright and italic** within headlines (*"Make **more** of every day."* / *"Wykorzystaj **każdy dzień** w pełni."*).<br>•Signature color tension: **Warm Ivory `#F5F0E6`** alternating with **Deep Petrol `#073D45`** (and `#042A30` deep night) stages, accented by **Terracotta `#E16B42`**, **Mediterranean Aqua `#82BFC0`**, **Limestone `#EDE5D6`**, and **Deep Ink `#202521`**.<br>• Asymmetric magazine spreads, hairline rules instead of heavy boxes, generous whitespace, and a monumental full-width footer wordmark (`adaymore`). | • Generic rounded SaaS cards with uniform borders.<br>• Glassmorphism, floating blur pills, or neon gradients.<br>• Fake trust metrics, fabricated review scores, or "black-and-gold/crown" VIP clichés. |
| **Norway (Visit Norway)** | **20%** | • **Custom branded interactive geographic discovery map of Tunisia** anchored inside a Deep Petrol `#073D45` stage (vector coastline, Sahara dunes contour, 6 clickable/keyboard-accessible departure cities + 6 iconic landmarks with live editorial dossier card).<br>• Full-bleed panoramic chapters for coastal and Sahara (`<= 2 days`) storytelling. | • Cluttered third-party tile map styling on the homepage hero/discovery stage where editorial brand control belongs.<br>• Multi-week circuit assumptions (strictly capped at `<= 2 days`). |
| **Tripset** | **10%** | • Effortless conversion clarity for hotel tourists: scannable **1–3h / Half-Day / Full-Day / 2-Day Sahara** duration filters, transparent EUR pricing badges (`per person`, `flat vehicle`, `flat group`, `Price on request`), promo code support, and an unambiguous **7-step checkout** progression. | • Aggressive countdown timers, fake urgency banners, or multi-domain checkout redirects. |

---

## 4. Three Distinct Homepage Compositions Explored

To validate the strongest structural direction for hotel tourists in Tunisia while supporting future multi-country scaling, three genuinely distinct homepage compositions were evaluated:

### Concept A — Editorial Asymmetric Magazine & Petrol Discovery Stage **[SELECTED]**
- **Structure (17 Curated Sections):**
  1. Minimal Editorial Header (5 core links + active Departure City / Country badge + `EN | PL` + Saved + Primary `Book` CTA)
  2. Full-Bleed Panoramic Hero (`Instrument Serif` upright + italic display headline, integrated floating search bar, and clean quick-duration filters `1–3h`, `Half Day`, `Full Day`, `Two-Day Sahara`)
  3. Editorial Brand Manifesto & Country/Region Positioning Strip (`Tunisia · Monastir & 5 Coastal/Capital Hubs`, extensible country selector hook)
  4. Hotel-Friendly Short Experiences (`1–3 Hours & Half Day`) — asymmetric 1-lead + staggered editorial rail
  5. Featured Excursions — 2-column magazine spread + numbered editorial index
  6. Popular Excursions from Active Departure City (live hub switcher: Monastir default, Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui)
  7. **Deep Petrol `#073D45` Custom Branded Tunisia Interactive Discovery Map** (SVG coastline & desert relief, 6 departure cities + 6 landmarks, keyboard/mouse/touch selection + live preview dossier)
  8. Standard vs. VIP Editorial Comparison Spread (calm limestone/petrol split, zero crown clichés)
  9. Seasonal Editorial Spotlight (`Summer in Tunisia` vs. `Tunisia Beyond Summer`)
  10. Curated Hotel & Lifestyle Collections (`Perfect for Your Hotel Holiday`, `The VIP Collection`, `Best of Monastir`, `Tunisia Essentials`)
  11. Experience Categories Architectural Index (`01–05` interactive editorial rows with hover imagery)
  12. Deep Night `#042A30` Sahara (`<= 2 Days / 1 Night`) Panoramic Feature
  13. How It Works — 4-Step Editorial Rhythm (`Pick Hotel City`, `Choose Pace`, `Confirm Window`, `Meet at Lobby`)
  14. Build Your Trip & VIP Transfers Dual Editorial Invitation
  15. Editorial Field Notes / Seasonal Timing Guidance (`JetBrains Mono` telemetry + concise hotel meal-window assurance)
  16. FAQ Accordion & Honest Preview Contact Notice
  17. Monumental Petrol/Night Footer with full-width `adaymore` editorial wordmark
- **Pros:** Achieves the 70/20/10 synthesis effortlessly; gives hotel tourists immediate 1-click access to short excursions (`1–3h`) and Monastir departures above the fold while elevating the rest of the scroll into a high-trust editorial journey; keeps the Deep Petrol map stage focused without crowding the hero.
- **Cons:** Longer page scroll (17 sections) requires disciplined vertical rhythm, restrained card counts per band, and lightweight CSS/Framer Motion reveals so mobile (`390×844`) never feels heavy.

### Concept B — Split-Viewport Interactive Map Hero *(Rejected)*
- **Structure:** Desktop `100vh` split screen: left 50% scrollable booking/search stream, right 50% sticky interactive map of Tunisia pinned from top to bottom.
- **Pros:** Immediate geographic orientation for visitors unfamiliar with Tunisia's Sahel coastline (Monastir vs. Sousse vs. Mahdia vs. Hammamet).
- **Cons:** Compresses editorial photography and `Instrument Serif` headline impact into a narrow half-column; on mobile (`390px`) the split collapses into either a hidden map or pushed-down search bar; poorly suited for future multi-country expansion (`Country -> Region`) where a single-country map shouldn't monopolize the entire above-the-fold viewport.

### Concept C — Seasonal Monograph Stream *(Rejected)*
- **Structure:** Long-form chronological photo-essay organized strictly into three seasonal chapters (*Summer Coast*, *Shoulder-Season Heritage*, *Sahara Winter-Spring*), placing booking search controls inside a collapsible top drawer.
- **Pros:** Purest magazine aesthetic; strong storytelling for cultural travelers.
- **Cons:** Buries practical hotel-guest discovery (`From Monastir`, `1–3 Hours`, date/guest search) behind extra clicks; hurts Tripset-style conversion clarity for tourists browsing poolside on mobile.

### Comparative Evaluation Matrix

| Criterion | Concept A: Editorial Magazine & Petrol Map **[SELECTED]** | Concept B: Split-Viewport Map Hero | Concept C: Seasonal Monograph Stream |
| :--- | :---: | :---: | :---: |
| **70/20/10 Meridia–Norway–Tripset Balance** | **Optimal** | Over-indexes on map utility | Under-indexes on booking utility |
| **Hotel Guest Short-Excursion Conversion** | **High** (hero search + duration strip + section 4) | Moderate | Low (booking controls hidden) |
| **Mobile (`320px–390px`) Clarity** | **High** (natural vertical chapters) | Weak (sticky map collision) | Moderate (long scroll before search) |
| **Multi-Country Scalability** | **High** (Country selector in Hero/Header + Map stage swaps cleanly per country) | Low (hardcoded Tunisia viewport) | Moderate |

---

## 5. Multi-Country Scalability Architecture

To guarantee `adaymore` can expand beyond Tunisia without rewriting routes, URLs, or booking logic, the information architecture follows a strict 6-tier domain hierarchy:

```text
Country (tunisia [active] | future countries via country registry)
  └── Departure Region / City (monastir [primary], tunis, hammamet, mahdia, sousse, port-el-kantaoui)
        └── Excursion (27 Tunisia tours; <= 2 days cap enforced per market rule)
              └── Departure Option (city-specific schedule, pickup zones, operating months & weekdays)
                    └── Experience Variant (Standard [group] | VIP [private], pricing rule & capacity)
                          └── Booking / Quote (ADM-YYYY-XXXXX, 7-step checkout, promo discount, voucher)
```

- **Current URL Preservation:** All existing `/[lang]/tours`, `/[lang]/destinations/[slug]`, `/[lang]/collections/[slug]`, `/[lang]/vip`, `/[lang]/sahara`, `/[lang]/checkout`, and `/[lang]/booking/*` routes remain intact and backward-compatible so zero links or tests break.
- **Country Architecture Hook:** A clean `Country` configuration (`src/config/countries.ts` / header & catalogue awareness) sets `Tunisia` (`TN`) as the active destination today while clearly surfacing `"More Mediterranean & North African destinations coming soon"` in an unobtrusive country selector without cluttering navigation or inventing fake tours.

---

## 6. Locked `adaymore` Design Tokens & Motion System

### 6.1 Color Tokens (`src/app/globals.css`)
| Token | Hex | Semantic Role |
| :--- | :--- | :--- |
| `--bg-ivory` | `#F5F0E6` | Primary warm paper canvas |
| `--bg-limestone` / `--bg-linen` | `#EDE5D6` | Subtle editorial contrast bands & surfaces |
| `--bg-petrol` | `#073D45` | Signature deep petrol stage (Tunisia discovery map, VIP contrast moments, monumental footer) |
| `--bg-petrol-night` | `#042A30` | Deepest nocturnal stage (Sahara `<= 2 days` chapter, footer base) |
| `--accent-terracotta` | `#E16B42` | Primary warm CTA & active highlights (accessible text-contrast pairing on ivory/petrol) |
| `--accent-aqua` | `#82BFC0` | Mediterranean blue/aqua secondary highlights on petrol/night surfaces |
| `--text-ink` | `#202521` | Primary deep ink text on ivory/limestone (`> 12:1` contrast on `#F5F0E6`) |
| `--border-sand` | `#D9CEBC` | Subtle `1px` architectural hairlines (used sparingly, never heavy grids) |

### 6.2 Typography Tokens (`src/app/[lang]/layout.tsx`)
- **Display Serif:** `Instrument Serif` (`weight: ["400"]`, `style: ["normal", "italic"]`, subsets `latin`, `latin-ext`, CSS var `--font-instrument-serif`) — headline contrast via upright + italic span emphasis.
- **UI & Body Sans:** `Manrope` (`subsets: ["latin", "latin-ext"]`, CSS var `--font-manrope`) — crisp humanist readability at `15px–17px`, full Polish diacritics (`ą ć ę ł ń ó ś ź ż`).
- **Operational Telemetry Mono:** `JetBrains Mono` (`--font-jetbrains-mono`) — reserved strictly for GPS coordinates, pickup windows, duration telemetry, and `ADM-YYYY-XXXXX` references.

### 6.3 Motion Rules & Accessibility
- **GPU-Composited Properties Only:** Animate `transform` and `opacity` exclusively (no layout-thrashing `width`/`height`/`top`/`margin` animations).
- **Easing & Durations:** Calm editorial curves (`cubic-bezier(0.22, 1, 0.36, 1)`), `180ms–260ms` interactive micro-transitions, `420ms–600ms` section reveals (`viewport={{ once: true, amount: 0.15 }}`).
- **Reduced Motion Compliance:** Global `@media (prefers-reduced-motion: reduce)` CSS overrides + Framer Motion `<MotionConfig reducedMotion="user">` ensure zero unwanted motion for sensitive users.
- **Test Hook Preservation:** All existing `data-testid` attributes across search, catalogue filters, tour detail, `day-at-a-glance`, VIP modal/form, checkout, and voucher views remain intact and verified.
