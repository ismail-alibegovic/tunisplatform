# Customer experience enhancement: audit and plan

Branch `feature/customer-experience`, from production `main` at `da5d86d` (14 December 2026).
Rollback ref: `origin/rollback/pre-adaymore-2026-12-14` (`606ef55`). Production is not touched by this branch.

## Baseline

| Check | Result on `da5d86d` |
| --- | --- |
| TypeScript, ESLint, production build | pass |
| Unit tests | 81 of 81 |
| Browser tests | 58 of 59. `i18n-vip.spec.ts` 07-09 fails most runs (4 of 6 repeats), see A1 |
| Home page height at 390 px | 18,731 px |
| Planner height at 390 px | about 26,000 px, because all 40 excursions are listed at once |

Throttled mobile lab run (390 px, 4x CPU, median of 5):

| Page | LCP ms | CLS | Images KB | Total KB |
| --- | --- | --- | --- | --- |
| /en | 6084 | 0.000 | 1330 | 1933 |
| /en/tours | 5148 | 0.000 | 759 | 1362 |
| Excursion page | 4116 | 0.000 | 355 | 935 |
| Planner | 1284 | 0.111 | 393 | 943 |
| /en/vip | 3360 | 0.000 | 135 | 665 |

## Audit

S = already satisfied, P = partial, M = missing.

| # | Area | State | What exists, and what is missing |
| --- | --- | --- | --- |
| A1 | Catalogue delivery | P | The page awaits its filters but still wraps the list in `Suspense`. The server sends an empty fallback and a hidden copy, so visitors wait about 300 ms longer and the filter block exists twice for a moment. |
| A2 | Image delivery | P | `images.unoptimized` sends the full file to every phone. |
| A3 | Mobile navigation | P | Header and drawer only. No persistent navigation; Saved is hidden below 400 px. |
| A4 | Home | S/P | Strong identity. Long on phones, with three full-width card stacks. No theme shortcuts and no recently viewed. |
| A5 | Return-time search | M | Schedules hold a return time per departure town, but it cannot be searched. |
| A6 | Hotel area | P | Pickup zones exist per town and show on destination pages. They cannot be chosen anywhere else. |
| A7 | Comparison | M | Only Standard and VIP of one excursion can be compared. |
| A8 | Recommendations | P | Related excursions match category and town only. |
| A9 | Local memory | P | Saved excursions and collections persist and are shared by both languages. No history, shortlist or saved plans. |
| A10 | Excursion page | S/P | Gallery, prices, day line, route, season and booking are good. Place names do not lead to more about the place. |
| A11 | Map | P | Lazy, with town, season and length filters, and real roads separated from sketches. No page of its own, no place previews, no return filter. |
| A12 | Planner | P | Dates, town, places, reorder, replace, conflicts and totals work. Nothing survives a reload; no free days, map, share link, summary or PDF. Hotel sits behind a toggle. |
| A13 | VIP | S | Per-person prices, child prices and on-request states are clear. |
| A14 | Assistance | P | A contact form with five topics that does not know where the visitor came from. |
| A15 | Tunisia guide | M | 49 places with sources exist in data and are only used inside other pages. |
| A16 | Positioning | S | Short trips lead. Six circuits of 3 to 7 days are archived: kept in data, absent from public pages. |

## Decisions

1. **Archived circuits stay archived.** Existing tests require them to be absent from the public site. They get an enquiry topic instead of pages. The client can reverse this.
2. **No new data.** Every recommendation, theme and guide line comes from existing records. Nothing claims popularity.
3. **Return times are demo times.** The filter says so wherever it appears. A two-day trip never matches, because it does not return the same day.
4. **One pickup zone means "listed for this excursion"**, not a guarantee.
5. **Share links carry no hotel name or contact details.**
6. **No real messages.** WhatsApp appears only when `NEXT_PUBLIC_CONTACT_WHATSAPP` is set.

## Plan

| Priority | Step | Depends on | Main files |
| --- | --- | --- | --- |
| P0 | Fix A1; responsive image files (A2) | | `tours/page.tsx`, `scripts/build-image-sizes.mjs`, `next.config.ts` |
| P0 | Local memory: recent, compare, stay, plans | | `storage.ts`, `TravelPreferencesContext.tsx` |
| P0 | Return-by filter | | `catalogueEngine.ts`, `catalogueFilters.ts`, hero, catalogue |
| P0 | Mobile tab bar, coordinated with booking bars | | `MobileTabBar.tsx`, `globals.css` |
| P1 | Comparison | memory | `compare/`, `TourCard.tsx` |
| P1 | Recommendations and themes | return-by | `recommend.ts`, `themes.ts` |
| P1 | Home: themes, recent, stay area, rails | all above | `app/[lang]/page.tsx`, `components/home` |
| P1 | Map page with place previews | guide data | `map/page.tsx`, `TunisiaMasterMap.tsx` |
| P1 | Planner: draft, saved plans, free days, map, sharing, PDF | memory | `trip-builder`, `tripPlan.ts` |
| P2 | Tunisia guide | | `guide/`, `guideContent.ts` |
| P2 | Excursion page links, context-aware contact | guide, compare | `TourDetailClient.tsx`, `ContactFormClient.tsx` |
| P2 | Nine widths, two languages, performance, confirmations | all | `e2e`, `docs` |
