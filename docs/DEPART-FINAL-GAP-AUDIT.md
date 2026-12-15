# Départ Travel Services: final competitor gap audit

15 December 2026. Branch `feature/depart-gap-audit`, built on the UX simplification branch (`feature/ux-simplification`). Production (`main`) is unchanged.

This document replaces [COMPETITOR-PARITY-DEPART.md](COMPETITOR-PARITY-DEPART.md). That file described a 34-excursion baseline and listed features that have since been built.

## 1. Summary

Adaymore already covers more of what a hotel guest needs than Départ does. Its excursion pages show more facts, its booking flow runs on the site, and it publishes no claims it cannot back up. Départ's advantages are breadth of services (transfers sold at fixed prices, MICE, 8 to 11-day circuits, Djerba) and visible social proof (ratings and review counts).

The audit found **one real gap that was cheap and safe to close: searching across a hotel stay.** A guest could pick a single date. Now they can also give the last day of their holiday and see every excursion that runs on any day of the stay. This is built. Everything else is either already in place, depends on facts the operator must supply, or is a business decision. Those items are listed as recommendations.

| Built on this branch | Why |
| --- | --- |
| Holiday date range in the catalogue (optional "Holiday ends" date) | Guests plan a stay, not a single day. A Monday-to-Sunday stay in January now shows 32 excursions instead of the 22 that run on the Monday. |
| Optional operator credentials (legal entity, licence, liability insurance) | Lets the operator publish verified facts by setting them on the deployment. Nothing is shown until they are set. |

Nothing was copied from Départ: no text, prices, photos, code or branding.

## 2. How this audit was done

- **Départ pages read:** the `tours.` subdomain (home, /join, /private, two product pages), its public product API, and the main site `/eng/` (home, excursions, activities, circuits list, three circuit detail pages, a wine excursion page and the tailor-made form). Section 11 lists the URLs.
- **Adaymore inspected in the code, not assumed:** data files, catalogue filter and engine, excursion page, booking panel, checkout, transfer form, contact form, circuits, footer and brand config. Each row in the matrix names the file.
- **Docs reconciled:** [COMPETITOR-PARITY-DEPART.md](COMPETITOR-PARITY-DEPART.md), [COMPETITOR-RESEARCH.md](COMPETITOR-RESEARCH.md), [FEATURE-PRESERVATION-MATRIX.md](FEATURE-PRESERVATION-MATRIX.md), [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md) and [UX-AUDIT.md](UX-AUDIT.md).

Statuses used: **Full**, **Partial**, **Hidden** (built, but hard to find), **Missing**, **Excluded** (left out on purpose), **Operator** (needs operator confirmation before it can be shown).

## 3. Parity matrix

| # | Capability | Départ (evidence) | Adaymore (evidence) | Status | Action |
| --- | --- | --- | --- | --- | --- |
| 1 | Search by single date | Main site hero has a date range field; `tours.` site has none | Catalogue date filter, with "not running on this date" list and next date ([catalogueEngine.ts](../src/components/tours/catalogueEngine.ts)) | Full | None |
| 2 | Search across a holiday | Date range in the main site hero | **Built:** optional "Holiday ends" date, shown only once a start date is chosen ([CatalogueFilterFields.tsx](../src/components/tours/CatalogueFilterFields.tsx)) | Full (new) | Review on preview |
| 3 | Search by area / town | Main site: city field | "From" town filter, prices and times follow the town | Full | None |
| 4 | Adults / children in search | Main site: one passenger count | Adults and children carried from search to the booking panel | Full | None |
| 5 | Private vs group type | Three tabs: Private / Join / Build | Standard (group) and VIP (private) option filter, "Plan your own" planner | Full | None |
| 6 | Group departures with dates and seats | API has `fixedDepartureDates` and `availableSpots`; not shown on site; dates seen were in the past | Weekly operating days and seasons per departure; date checked in the booking panel with the next running date suggested ([StickyBookingModule.tsx](../src/components/tour-detail/StickyBookingModule.tsx)) | Partial | No seat counts: inventing them is forbidden. Needs the operator's real departure calendar (Travline) |
| 7 | Operating days visible as text | Not shown | Validated in the date picker; listed as text only in circuit comparison | Hidden | Recommend a short "Runs Mon, Tue, Thu, Sat" line on the excursion page (small change, kept out of this branch to avoid adding to the page before review) |
| 8 | Airport transfers | Fixed TND prices per vehicle in the API (Sedan, SUV, Microbus); records seen were Djerba–Tunis and Zarzis–Tunis | Transfer request form with Monastir (MIR), Enfidha-Hammamet (NBE) and Tunis-Carthage (TUN), direction, date, party, luggage ([TransferEnquiryForm.tsx](../src/components/trip-builder/TransferEnquiryForm.tsx)); reachable from the homepage trip paths, contact page tab and VIP page | Full as a request | No dedicated page needed. Prices and vehicles: Operator |
| 9 | MICE and corporate events | Menu entry and page (unreadable, JS only) | "Group or company outing" link to the contact form ([discover.ts](../src/lib/i18n/discover.ts)) | Partial | Recommendation and checklist in section 6. Not to be presented as a service before approval |
| 10 | Tailor-made trips | WhatsApp form, 7 fields | Planner with day plan, realism advice and quote request; "Customise this journey" on circuits | Full | None |
| 11 | Excursion facts | Overview, highlights, included/excluded, meeting point, not suitable for, 2 FAQs, price | Times out and back, pickup windows per hotel zone, included/excluded, optional extras, FAQs (46/46), cancellation policy (46/46), languages, difficulty, weather dependence, child prices, route map | Full (richer) | None. Return time, cancellation and age rules are things Départ lacks |
| 12 | "Not suitable for" | Explicit list | Pace, difficulty, children and weather notes in "Good to know" | Full | None |
| 13 | Circuit detail | Day by day, hotel class ("4★ or similar"), board basis, price by group size and season | Day by day, nights and meals counted (e.g. 6 nights, 6 breakfasts, 6 dinners), 4x4 sections, Standard vs VIP, customise | Partial | Hotel class and group-size pricing: Operator. Not invented |
| 14 | 8 to 11-day circuits | Five: 8, 9, 10, 10 and 11 days, most via Djerba | Longest is 7 days | Missing | Section 5. Not added: catalogue expansion needs approval |
| 15 | Djerba / Zarzis | Office and most products in Djerba | None, by decision | Excluded | Keep excluded |
| 16 | Ratings and reviews | 4.8/5 from 463 and 4.6/5 from 88 on different pages | None. No fake rating schema ([tours/[slug]/page.tsx](../src/app/[lang]/tours/[slug]/page.tsx)) | Excluded until real | Collect verified reviews after launch |
| 17 | Years of experience | "7+ years" (company) | "Over 20 years" stated for the team, not the company ([site.ts](../src/lib/i18n/site.ts), [places.ts](../src/lib/i18n/places.ts)) | Full | Already worded correctly |
| 18 | Licence and insurance | "ONTT-approved", "professional liability insurance", no number or insurer | **Built:** optional legal entity, licence and insurance line, hidden until set ([brand.ts](../src/config/brand.ts), [Footer.tsx](../src/components/layout/Footer.tsx)) | Operator | Operator supplies the values |
| 19 | 24/7 assistance, "best price guaranteed" | Claimed | Not claimed | Excluded | Keep out unless the operator commits to it |
| 20 | Phone / WhatsApp | Several numbers that do not match | Shown only when configured; demo notice otherwise ([brand.ts](../src/config/brand.ts)) | Operator | Operator supplies verified channels |
| 21 | Online payment | External payment link per product | Simulated checkout with full, deposit or pay-later (demo) | Full (demo) | Real payments out of scope |
| 22 | Polish language | English and French | English and Polish | Full | None |

## 4. Built but poorly presented

1. **Operating weekdays** are enforced but not written out on the excursion page (row 7). A guest learns them by trying dates. Recommended: one line under the times, from `availability.availableDaysOfWeek`. Low risk; kept for the next round so this branch stays small.
2. **Group and company outings** have only a contact-form link. That is the right size until the operator decides on MICE (section 6).
3. **The date filter** sat inside the filter bar with no hint that a stay could be searched. The new "Holiday ends" field appears next to it as soon as a date is chosen.

## 5. Catalogue gaps (8 to 11 days)

Départ's long circuits are mostly built around Djerba, which is out of scope. Adaymore's longest trip is the 7-day north-to-south circuit. Possible additions, **for the operator to decide**. None were added; the 46-record catalogue is unchanged.

| Concept | Length | Based on | Feasible without Djerba | Operator must supply |
| --- | --- | --- | --- | --- |
| Grand tour of Tunisia | 9–10 days | Extend the 7-day circuit with Cap Bon, Bizerte and a second desert night | Yes | Hotels by night, board, vehicle, guide, real price by group size and season |
| North and UNESCO sites | 8 days | Carthage, Dougga, Bulla Regia, Kairouan, El Jem, Sousse medina | Yes | As above, plus site entry fees included or not |
| Desert and mountain oases | 8 days | Tozeur, Chebika, Tamerza, Douz, Ksar Ghilane, Matmata, Tataouine | Yes | Camp operator, 4x4 supplier, winter-only or year-round |
| Cap Bon and the north coast | 4–5 days (not long, but missing) | Nabeul, Kelibia, El Haouaria, Bizerte, Tabarka | Yes | Whether demand exists |
| Food and wine | 3–5 days | Cooking class, Cap Bon wineries, olive oil, markets | Yes | Partners and licences for wine tastings |

## 6. MICE and groups: recommendation

**Recommendation:** do not open a MICE section yet. Keep the "Group or company outing" request link and add a group size and purpose to that form only if the operator wants group requests.

Checklist before any MICE page is published:

- [ ] Operator confirms it runs corporate groups, and the largest group it can serve.
- [ ] Coaches and drivers available (own or partner), with capacity.
- [ ] Venues and hotels it works with, named with their agreement.
- [ ] Guides for large groups, and languages.
- [ ] How quotes are priced (per person, per vehicle, packages).
- [ ] Deposit, payment and cancellation terms for groups.
- [ ] Insurance that covers groups and events.
- [ ] Two or three real past events it can describe, with permission.

## 7. Trust signals: what the operator must supply

The site is ready to show each of these as soon as it is known. Until then nothing is claimed.

| Item | Where it goes | How to switch it on |
| --- | --- | --- |
| Registered company name | Footer | `NEXT_PUBLIC_OPERATOR_LEGAL_ENTITY` |
| Tourism licence number | Footer | `NEXT_PUBLIC_OPERATOR_LICENCE` |
| Liability insurer and policy | Footer | `NEXT_PUBLIC_OPERATOR_INSURANCE` |
| Phone, WhatsApp, email | Contact page, footer | `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_WHATSAPP`, `NEXT_PUBLIC_CONTACT_EMAIL` (existing) |
| Reviews | Not built | Only verified reviews from real bookings; decide the source (Google, Tripadvisor or own) |
| Support hours | Not shown | Real hours only; no "24/7" unless staffed |
| "Licensed guide" in inclusions | Already in copy | Confirm (register item 9 in CLIENT-CONFIRMATIONS.md) |

## 8. Priority and effort

| Item | Priority | Effort | Status |
| --- | --- | --- | --- |
| Holiday date range | High | Small | Built |
| Operator credentials line | High | Small | Built, waits for values |
| Operating weekdays as text on the excursion page | Medium | Small | Recommended |
| Real departure calendar and seats | Medium | Large (needs Travline) | Out of scope |
| Transfer prices and vehicles | Medium | Small once known | Operator |
| 8 to 10-day circuits | Medium | Medium per circuit | Operator decision |
| MICE page | Low | Medium | Not recommended yet |
| Reviews | Medium | Medium | After launch |

## 9. Left out on purpose

Djerba and Zarzis departures. Ratings, reviews, seat counts, departure dates, transfer prices, vehicles, hotel partners and hotel categories that the operator has not confirmed. "24/7" and "best price" claims. Real payments, bookings, emails, admin, CRM and Travline. Any change to the homepage search widget.

## 10. Checks on this branch

- Unit tests for the stay range: every day of the stay counted, both ends included; invalid or over-long ranges fall back to the single date; the result equals the union of the single-day results, town included. Credentials: nothing shown when unset.
- Browser test [e2e/holiday-range.spec.ts](../e2e/holiday-range.spec.ts): the field is absent by default, appears after a date, widens the list, links each card to a date inside the stay, clears with the chip; Polish at 390 px with no sideways scrolling.
- Screenshots: [docs/screenshots/depart-gap/](screenshots/depart-gap/).

## 11. Sources and pages that could not be read

Read (accessed 15 December 2026):

- `https://tours.depart-travel-services.com/` (home), `/join`, `/private`, product pages `friguia-park-hammamet-sousse` and `quad-hammamet`, and the public `/api/tours` and part of `/api/properties` (about 180 KB of 3.2 MB)
- `https://depart-travel-services.com/eng/` (home), `/excursion-en/`, `/activities/` and `/tours-en` (circuits), the Grand Tour, 10-Day North to South and 11-day Road Trip circuit pages, the wine-tasting excursion page (French) and the tailor-made form

Could not be read (JavaScript only, or failed to load): `tours.` `/build`, `/transfers` and `/mice-events`; the `tours.` product pages for Kairouan/El Jem and the half-day Sidi Bou Saïd; the UNESCO circuit page on both domains; the 10-day page on the `tours.` subdomain. Nothing in this audit is based on those pages.

Départ's data has contradictions (two different ratings, several phone numbers, a headline price that differs from the circuit's own price table, a "ferry" on a road route). They are noted only to explain why none of it was used as a reference for facts.
