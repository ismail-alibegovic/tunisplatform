# Tunaya Mobile Responsiveness & Mobile UX Overhaul — QA Report

**Project:** Tunaya — Curated Tunisia Excursions & Private Journeys (`/Users/ismailalibegovic/Documents/Tuniway`)  
**Stack:** Next.js 16.5.1 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Leaflet, Playwright  
**Production URL:** https://tunaya-tunisia-demo.vercel.app  
**QA Scope:** Full mobile UX overhaul across all public routes, verified on 12 viewports (320px–1920px + landscape 844x390), preserving desktop layouts, brand identity (Editorial Mediterranean Craft), and all simulated booking/payment flows.

---

## 1. Baseline Issues Found (Phase A Audit)

Auditing the live pre-overhaul deployment (`https://tunaya-tunisia-demo.vercel.app`) at `320x568`, `360x800`, and `390x844` surfaced concrete mobile defects across all five product areas:

| Area | Baseline Defects Identified |
| --- | --- |
| **Global Shell & Primitives** | Mobile header controls were undersized (`32×32` menu button, `43×32` saved link, `101×30` hub switcher, `109×31` logo); mobile drawer was clipped by header `backdrop-filter`; TourCard save icon was `32×32`; footer links were `18px` tall with cramped language pills; no `viewportFit: "cover"` or safe-area utilities. |
| **Discovery (`/`, `/tours`, `/experiences`, `/sahara`)** | Homepage was **23,681px** tall on 390px and `/tours` was **16,524px** tall; homepage hero had 5 `<16px` inputs (triggering iOS Safari auto-zoom) and pushed the search widget below the fold; `/tours` quick hub pills were `26px` tall with inline desktop filters; discovery map labels (`Kuriat Islands Reserve`) bled `+21–36px` past viewport right edge and trapped touch scrolling. |
| **Excursion Detail (`/tours/[slug]`)** | Compressed 2×2 bento grid on 390px instead of a swipeable carousel; sticky mobile booking bar overlapped the hero gallery mid-scroll; hero city pills (`26px`) and Save button (`76×30`) were under 44px; route map trapped touch scrolling and lacked fullscreen mobile mode; booking sheet lacked a sticky total/CTA footer and landscape auto-fullscreen behavior. |
| **Checkout & Booking (`/checkout`, `/checkout/payment`, `/booking/*`)** | 5-column horizontal stepper was cramped at 390px/320px; itemized price breakdown sat at the very bottom instead of a collapsible top summary + sticky bottom CTA; passenger steppers and voucher action buttons (`Print`, `Download`, `Manage Booking`) were `42px` (`<44px`); downloaded HTML voucher lacked mobile-responsive CSS. |
| **Planning & Info (`/destinations/*`, `/collections/*`, `/build-your-trip`, `/saved`, `/about`, `/contact`, `/faq`, `/terms`)** | Monastir corridor table (`min-w-[540px]`) overflowed its container by `191px`; `/build-your-trip` had 16 `<16px` inputs, `34px` transport toggles, no mobile sticky summary/submit bar, and no non-drag day reordering; `/collections/[slug]` had `16px` select-all/clear buttons and no sticky selection bar; `/terms` cancellation table and `/contact` form needed mobile tuning. |

---

## 2. Improvements Delivered

### Global Shell & Shared UI Primitives
- **Viewport & CSS Foundations (`layout.tsx`, `globals.css`):** Added `viewportFit: "cover"` and `themeColor: "#F7F3EB"`; safe-area utilities (`.pt-safe`, `.pb-safe`, `.pb-safe-plus`, `.px-safe`); `--mobile-bar-h` + `.has-mobile-bar` bottom-space reservation; fluid `clamp()` display heading utilities; `overflow-x: clip` (preserving `position: sticky`); `touch-action: manipulation`; global `<768px` `16px+` rule on inputs/selects/textareas to prevent iOS zoom; iOS-safe ref-counted scroll lock (`useScrollLock`) and focus trap (`useFocusTrap`).
- **Reusable `BottomSheet` & `Modal`:** New mobile-first bottom sheet with drag handle, `100dvh`/`92dvh` + `visualViewport` keyboard-safe height (auto-switches to fullscreen on landscape/short screens `≤460px`), internal `overscroll-contain` scroll, safe-area sticky footer slot, Escape/backdrop dismiss, and 44px close button.
- **Header, Footer & TourCard:** Compact 56px mobile header with 44px controls and a sibling-mounted editorial fullscreen mobile drawer (fixing `backdrop-filter` clipping) featuring a 6-hub switcher, all navigation sections, saved count, and safe-area Book CTA. Footer converted to mobile accordion columns with 44px links and a 2-column language grid. `TourCard` supports editorial and 2-col-ready compact layouts with 44px Save buttons and tuned `sizes` + lazy loading.

### Discovery Pages (`/`, `/tours`, `/experiences`, `/sahara`)
- **Homepage:** Portrait-reframed hero (`min-h-[78svh]`, fluid `text-balance` headline) bringing the stacked 44px/16px search widget (with `−`/`+` guests stepper) cleanly above the fold. Tightened vertical rhythm with horizontal scroll-snap carousels (visible peek, zero page overflow), reducing 390px page height by **36%** (`23,681px → 15,080px`).
- **Catalogue (`/tours`):** Sticky mobile toolbar with `Filters` trigger (active badge count), 16px `Sort` select, and Grid/List toggle; advanced filters moved into `BottomSheet` with draft editing, live result count on sticky `Apply Filters (N)`, and `Clear All`; horizontally scrollable 44px hub strip and removable active filter chips; URL + `preferredDepartureCity` persistence.
- **Interactive Maps (`/`, `/sahara`):** Lazy-mounted near viewport via `IntersectionObserver`, `ResizeObserver` `invalidateSize()`, `overflow-hidden` label clipping, and touch scroll-guard (`dragging`/`touchZoom` locked until 44px "Tap to pan & zoom" button).

### Excursion Detail (`/tours/[slug]`)
- **Gallery & Lightbox:** Full-bleed 4:3/3:2 swipeable scroll-snap carousel on `<768px` with live `X / N` counter, dot indicators, and 44px Fullscreen trigger; pinch-friendly safe-area fullscreen lightbox with 44px controls and desktop keyboard navigation preserved.
- **Mobile Information & Itinerary:** Full-bleed gallery first, followed by title, priority key-facts strip, 2-column QuickFacts, expandable overview/important-info sections, stacked Included vs. Excluded cards, vertical timeline with zero rail overlap, and sticky Day 1 / Day 2 / All Days 44px tabs.
- **Route Map & Booking Sheet:** Lazy-mounted route map with touch scroll-guard, 44px markers, and fullscreen `BottomSheet` map mode. `<1024px` persistent safe-area bottom bar (`mobile-booking-bar`) opens `BottomSheet` (`mobile-booking-sheet`) with 16px inputs, 44px steppers/extras, and a sticky footer always showing live total + Book CTA.

### Checkout, Simulated Payment & Confirmation
- **Compact Progress & Summary:** `<md` renders `"Step X of 5"` + progress bar instead of the cramped 5-column stepper; collapsible `"Show summary · €XXX"` panel at top; safe-area sticky bottom CTA bar with reserved page bottom padding.
- **Mobile Forms & Persistence:** Proper `type`, `inputMode`, `autoComplete`, and `enterKeyHint`; 16px+ inputs; inline `role="alert"` validation with `aria-describedby` + `aria-invalid` and auto-scroll/focus to first invalid field; session persistence across refresh/back.
- **Simulated Payment, Voucher & Manage Booking:** Large tappable payment-mode cards, 2-column mobile demo card visual, clear decline/retry/pay-later states, 44px confirmation buttons, responsive `@media (max-width: 600px)` CSS inside downloaded HTML vouchers, and mobile-friendly `/booking/manage` lookup.

### Destinations, Collections, Trip Builder & Info Pages
- **Destinations (`/destinations`, `/destinations/[slug]`):** Portrait heroes, stacked mobile cards replacing the overflowing Monastir corridor table on `<md`, `BottomSheet` mobile excursion filters, and lazy touch-safe Leaflet maps.
- **Collections (`/collections`, `/collections/[slug]`):** Whole-card tappable excursion selection with 44px checkboxes and a safe-area sticky selection bar (`"N selected · Send to Trip Builder"`).
- **Build Your Trip (`/build-your-trip`):** Stacked 16px date/form inputs, 44px Adults/Children steppers, non-drag mobile itinerary reordering (`Move to Day` select + 44px `Up`/`Down`/`Swap`/`Remove`), readable conflict banners, and an auto-hiding safe-area sticky estimate + Submit bar.
- **Info & Saved (`/saved`, `/about`, `/contact`, `/faq`, `/terms`):** 16px+ reading rhythm, 44px targets, validated `/contact` form with focus-first-invalid, scrollable `/faq` chips, stacked `/terms` cancellation rows, and stacked `/saved` wishlist cards.

---

## 3. Pages & Viewports Tested

**18 Routes Verified:**  
`/`, `/tours`, `/tours/two-day-sahara-express`, `/tours/kuriat-islands-sea-escape`, `/tours/two-day-private-desert-camp-starlight`, `/destinations`, `/destinations/monastir`, `/experiences`, `/experiences/sahara-desert`, `/sahara`, `/collections`, `/collections/into-the-sahara`, `/build-your-trip`, `/checkout`, `/checkout/payment`, `/booking/confirmation/TNY-2026-MON01`, `/booking/manage`, `/saved`, `/about`, `/contact`, `/faq`, `/terms`.

**12 Viewports Verified (Zero Horizontal Overflow on All 216 Route × Viewport Pairs):**  
- Portrait phones: `320×568`, `360×800`, `375×667`, `390×844`, `393×852`, `430×932`  
- Landscape phone: `844×390`  
- Tablets: `768×1024`, `1024×768`  
- Desktops (regression): `1280×800`, `1440×900`, `1920×1080`

---

## 4. Performance & Media Observations

Measured against the production `next start` build at `390×844`:

| Route | Document Height (390px) | Horizontal Overflow | Total `<img>` (Lazy) | Initial Image Transfer |
| --- | --- | --- | --- | --- |
| `/` (Home) | 15,080px *(down from 23,681px, -36%)* | 0px | 20 (19 lazy) | 1,219 KB |
| `/tours` | 15,572px | 0px | 24 (24 lazy) | 186 KB |
| `/tours/two-day-sahara-express` | 9,946px | 0px | 17 (15 lazy) | 162 KB |
| `/destinations/monastir` | 22,544px | 0px | 35 (34 lazy) | 0 KB *(cached)* |
| `/collections/into-the-sahara` | 6,403px | 0px | 5 (4 lazy) | 486 KB |
| `/build-your-trip` | 5,432px | 0px | 0 | 0 KB |
| `/checkout` | 3,600px | 0px | 1 (1 lazy) | 0 KB |
| `/booking/confirmation/TNY-2026-MON01` | 3,626px | 0px | 1 (1 lazy) | 0 KB |

- **Image Assets:** All photography is served in WebP format (`public/images` total `15 MB`; largest single file is `244 KB`), with tuned responsive `sizes` attributes on `next/image` and lazy loading on 95%+ of below-the-fold media.
- **Deferred Map Hydration:** All Leaflet map canvases (`HomeDiscoveryMap`, `SaharaRouteOverview`, `InteractiveRouteMap`, `DestinationMap`) are dynamically imported (`ssr: false`) and lazy-mounted via `IntersectionObserver`, avoiding upfront map tile and Leaflet initialization work during initial above-the-fold load.
- **JS Bundle:** Total `.next/static/chunks` across the entire app is `1.8 MB` uncompressed (code-split per route; 65/65 static/SSG pages pre-rendered at build time in `460ms`).

---

## 5. Automated Verification Results

| Check | Command | Result |
| --- | --- | --- |
| ESLint | `npm run lint` | **PASS** (0 errors, 0 warnings) |
| TypeScript | `npx tsc --noEmit` | **PASS** (0 errors) |
| Unit Tests | `npm run test` (Vitest) | **PASS** (3 files, 32/32 tests) |
| Production Build | `npm run build` | **PASS** (65/65 static pages generated) |
| E2E Suite | `npx playwright test` | **PASS** (15/15 tests in 21.7s — `e2e/platform.spec.ts` 10/10 + `e2e/mobile.spec.ts` 5/5) |

`e2e/mobile.spec.ts` covers:
1. Full 10-step mobile booking journey on **iPhone 14 (390×844)** and **Android Compact (360×800)**: Homepage → Monastir search → `/tours` mobile filter sheet → `/tours/two-day-sahara-express` gallery swipe + lightbox → itinerary checkpoint expansion + Day tab switch → map touch-unlock + marker selection → mobile booking sheet (city switch, travellers, extras, live price update) → `/checkout` collapsible summary + 3-step form → `/checkout/payment` decline + retry + success → `/booking/confirmation/*` + responsive HTML voucher download.
2. `/build-your-trip` smartphone flow with 44px steppers, non-drag reordering (`Up`/`Down` + `Move to Day` select), sticky bar, and quote submission.
3. Mobile fullscreen navigation drawer across major pages.
4. Zero-overflow sweep across 18 routes × 12 viewports (216 checks).

---

## 6. Remaining Limitations & Notes

- **Simulated Payments & Demo Persistence:** Payments remain 100% simulated (no real payment gateways or card collection); bookings and wishlists persist in browser `localStorage`/`sessionStorage` for preview purposes.
- **External Map Tiles:** Interactive Leaflet maps depend on OpenStreetMap tile servers; offline or rate-limited networks may delay tile rendering while route polylines and markers remain interactive.
- **Long Catalogue/Hub Pages:** `/tours` and `/destinations/monastir` list 23–24 excursions on a single page; pagination or "Load more" could further trim total scroll height on mobile if the catalogue expands beyond 24 routes.
