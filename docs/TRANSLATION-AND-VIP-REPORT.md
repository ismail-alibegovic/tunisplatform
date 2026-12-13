# Tunaya Full EN/PL Localization, Short-Excursion Positioning & VIP Experiences Report

## 1. Architecture Summary

Tunaya uses Next.js 16 App Router (`next@16.5.1`) with `[lang]` dynamic segment routing (`en` | `pl`) powered by a lightweight, type-safe localization and data-overlay architecture:

- **Locale Configuration (`src/config/locales.ts`)**: `ACTIVE_LOCALES = ["en", "pl"]`, `LOCALE_REGISTRY` with `en` and `pl` active and `bs`, `fr`, `de`, `it` preserved as disabled/coming-soon entries, `LOCALE_COOKIE_NAME = "tunaya_locale"`, `isActiveLocale()`, and `parseAcceptLanguageLocale()`.
- **Next.js 16 Proxy Routing (`src/proxy.ts`)**: Exports `proxy(request: NextRequest)` (replacing legacy `middleware.ts`), redirecting unprefixed URLs to `/en/...` or `/pl/...` using cookie preference followed by `Accept-Language` (HTTP 307), while redirecting legacy `/private`, `/private-tours`, and `/collections/private-experiences` aliases to `/<lang>/vip` and `/<lang>/collections/the-vip-collection`.
- **Locale Context & Link Preservation (`src/context/LocaleContext.tsx`, `src/components/ui/LocaleLink.tsx`)**:
  - `LocaleProvider` & `useLocale()` expose `locale`, `messages`, `t()`, `switchLocale()`, and `buildLocalizedPath()`.
  - Switching `EN <-> PL` via the desktop or mobile language switcher preserves the exact current pathname and query string while updating both the `tunaya_locale` cookie and `localStorage`.
  - `LocaleLink` automatically prefixes internal routes with the active locale.
- **UI Dictionary & Formatting (`src/lib/i18n/`)**:
  - `messages.en.ts` (`Messages` interface) and `messages.pl.ts` (`plMessages`) maintain 100% structural key parity.
  - `formatting.ts` handles locale-aware dates (`formatDateLocalized`), EUR currency display (`formatPriceEur` — preserving EUR without EUR→PLN conversion), Polish 3-form noun pluralization (`pluralizePl`), and localized durations, seasons, and availability status reasons (`localizeAvailabilityResult`).
- **Structured Content Localization (`src/lib/localizeData.ts`, `data/i18n/pl/`)**:
  - Server-side overlay helpers (`getLocalizedTours`, `getLocalizedTourBySlug`, `getLocalizedTourFaqs`, `getLocalizedDestinations`, `getLocalizedCollections`, `getLocalizedMediaMap`, `getLocalizedEditorial`, `getLocalizedCatalogService`) merge translated Polish JSON overlays cleanly onto the canonical dataset without duplicating numeric pricing, schedules, coordinates, or images.

## 2. Translation & Dataset Coverage

- **Excursions**: 27 / 27 excursions localized in EN and PL (`data/excursions.json` + `data/i18n/pl/excursions.pl.json`), including titles, subtitles, summaries, editorial descriptions, highlights, itineraries/checkpoints, included/excluded lists, optional extras, pickup notes, cancellation notes, and FAQs.
- **Departure Cities**: 6 / 6 cities localized in EN and PL (`data/destinations.json` + `data/i18n/pl/destinations.pl.json`): Monastir (primary), Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui (no Djerba or Zarzis).
- **Collections**: 12 / 12 active EN collections covered in PL (`data/collections.json` + `data/i18n/pl/collections.pl.json`, 13 PL entries including legacy key compatibility), featuring `the-vip-collection` (*Kolekcja VIP*), `perfect-for-your-hotel-holiday` (*Idealne uzupełnienie wakacji*), `summer-in-tunisia` (*Lato w Tunezji*), and `tunisia-beyond-summer` (*Tunezja poza latem*).
- **Media Captions & Alt Text**: 80 / 80 media items localized in EN and PL (`data/media-manifest.json` + `data/i18n/pl/media.pl.json`).
- **Editorial & Informational Pages**: About, FAQ, Terms, Sahara overview, Experience categories, and VIP editorial sections localized via `data/i18n/pl/editorial.pl.json` and `messages.pl.ts`.
- **Polish Typography & Integrity**: Verified native Polish diacritics (`ą ć ę ł ń ó ś ź ż`), natural Polish tourism phrasing, zero raw translation keys, zero mixed English headings on Polish detail pages, and EUR prices preserved across both languages.

## 3. Commercial Positioning & VIP Experiences Upgrade

- **Hotel-Friendly Short-Excursion Hero & Discovery**:
  - EN Hero: *"Small adventures. Unforgettable memories."* with Short Experiences section (*"A little adventure. Plenty of time to relax."*) and quick duration filter pills (`1–3 Hours`, `Half Day`, `Full Day`, `Two-Day Sahara`).
  - PL Hero: *"Małe przygody. Niezapomniane wspomnienia."* with *"Odrobina przygody. Mnóstwo czasu na relaks."* and quick duration filter pills (`1–3 godziny`, `Pół dnia`, `Cały dzień`, `Dwudniowa wyprawa na Saharę`).
  - Excursion detail pages prominently feature the **`Your day at a glance` / `Plan wycieczki w skrócie`** schedule summary card (`data-testid="day-at-a-glance"`).
- **Customer-Facing VIP Terminology (`src/lib/terminology.ts`)**:
  - Replaced customer-facing `"Private Tour"`, `"Private Option"`, `"Private Booking"`, and `"Private Transfer"` strings with:
    - **Standard Experience** (*Wycieczka standardowa*) / **Standard Option** (*Opcja standardowa*)
    - **VIP Experience** (*Wycieczka VIP*) / **VIP Option** (*Opcja VIP*)
    - **VIP Transfer** (*Transfer VIP*)
  - Preserved internal data identifiers (`tourType: "private"`, `privateTransport`, `private_price`) and legacy URL redirects (`/private-tours` -> `/<lang>/vip`, `/collections/private-experiences` -> `/<lang>/collections/the-vip-collection`).
  - Note: Two legacy strings remain in the raw EN source data (`data/excursions.json` checkpoint `"Private Transfer & Monastir Marina Boarding"` and `data/destinations.json` Tunis FAQ `"Can I book a private excursion from Tunis Airport..."`); their Polish overlays and all UI badges/selectors use VIP terminology.
- **Dedicated `/vip` Page (`src/app/[lang]/vip/page.tsx`, `src/components/vip/*`)**:
  - EN: *"Your journey. Your way."* / PL: *"Twoja podróż. Na Twoich zasadach."*
  - Editorial Mediterranean aesthetic (warm ivory, Mediterranean teal, terracotta — free of black-and-gold/crown clichés).
  - City-filtered browser across the 21 excursions offering native VIP variants, transparent Standard vs VIP comparison, honest `"Price on request"` / `"Cena na zapytanie"` handling (never `€0`), and interactive local-preview VIP Quote & Transfer enquiry form (`data-testid="vip-enquiry-form"`).
  - Booking modules (`StickyBookingModule.tsx`) support switching between Standard and VIP variants or opening the localized VIP Quote Request modal (`data-testid="vip-request-modal"`) on excursions without fixed VIP rates.

## 4. Verification & Test Coverage

- **Static & Unit Checks**:
  - `npm run lint`: 0 errors / 0 warnings
  - `npx tsc --noEmit`: 0 TypeScript errors
  - `npm run test` (Vitest): 4 test files, 59 / 59 tests passing (including `src/lib/__tests__/localization.test.ts` and `catalogue.test.ts`)
  - `npm run build`: Production Turbopack build succeeded cleanly (`138/138` static pages generated + dynamic routes)
- **Playwright End-to-End Suites (`e2e/`)**:
  - `e2e/platform.spec.ts` (12 tests)
  - `e2e/mobile.spec.ts` (5 tests across 12 viewports including `320px`–`1920px`)
  - `e2e/seasonal-and-audit.spec.ts` (15 tests)
  - `e2e/i18n-vip.spec.ts` (10 comprehensive multi-scenario tests covering all 21 required EN/PL, short-excursion, VIP, checkout, downloadable voucher, responsive, image, and link checks)
- **Visual Inspection**:
  - Captured and inspected 27 desktop (`1440×900`) and mobile (`390×844`) screenshots across EN and PL homepage, short experiences, catalogue, tour details (`Plan wycieczki w skrócie`), `/en/vip`, `/pl/vip`, Standard vs VIP selector, VIP quote modal, `/pl/sahara`, mobile drawer language switcher, Polish mobile booking sheet, Polish checkout, and Polish booking confirmation.
  - Visual inspection caught and resolved two UI polish issues in checkout/confirmation (`CheckoutFlow.tsx` inline VIP option eyebrow badge and `BookingVoucher.tsx` mobile reference code wrapping), re-verified in fresh screenshots.
