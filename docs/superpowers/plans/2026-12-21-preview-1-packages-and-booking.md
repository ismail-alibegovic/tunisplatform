# Preview 1: Packages, Homepage and Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A guest sees discounted packages on the homepage, books one on its own page at the advertised price, and sends a demo request in two steps.

**Architecture:** Start from PR #7 and add two commits from PR #6. Package rules stay in `src/lib/packages.ts`; a new client component on the package page collects town, stay, party and contact and submits through the existing `quoteService`. The planner loses package discounts and only links to a matching package.

**Tech Stack:** Next.js 16.5.1 (read `node_modules/next/dist/docs/` before using an API), React 19, TypeScript, Tailwind 4, zod 4, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-adaymore-packages-booking-catalogue-design.md`. The catalogue part (spec section 8, pickup in 9) gets its own plan after this preview.

## Global Constraints

- Demo mode stays: no production deploy, indexing, payment, real request or e-mail. Work only on `claude/quirky-archimedes-jqhupy`. No pull request.
- The repository is public: no private chat or PDF content, no competitor text or photos.
- Six languages for every new string: EN, PL, BS, FR, DE, IT. `node scripts/i18n/extract.mjs --check` passes.
- Children up to and including 12 pay 50%, with no lower age exception and no "to be confirmed" label.
- The package cannot be edited: no swapping excursions, no VIP, no overnight choice inside it.
- Four people is the minimum for a departure, not for a price. It covers Standard excursions of one or two days and packages. VIP is exempt.
- Never promise another date or free cancellation. Existing cancellation text is unchanged.
- No optional extras in any price.
- Existing saved bookings, plans and requests stay readable.

## Review Focus

1. Stay shorter than the package, or outside its months: say so and offer what works, never a dead button. (Task 4)
2. `?city=` names a town the package does not leave from: fall back to its first town and say which towns work. (Task 4)
3. Old link or saved plan with a package: the link opens the package page; the saved plan opens at normal prices without crashing. (Task 6)
4. Guest changes town, dates or party after typing contact details, or uses browser Back: nothing typed is lost. (Task 4)
5. One traveller, or two adults with children: price per person unchanged, child half, note about four people shown. (Tasks 3, 4)

---

### Task 1: Combined base

**Files:** merge of `origin/feature/tours-sans-soucis-catalogue` (`0f3802e`); cherry-picks `5ac3b03`, `5987798`.

- [ ] Merge PR #7, then `git cherry-pick -x 5ac3b03 5987798`. On conflicts keep the PR #7 catalogue and tests, and the PR #6 components and copy. Do not take `181fa67`.
- [ ] `npm ci`, then run `npm run typecheck`, `npm run lint`, `npm test`, `node scripts/i18n/extract.mjs --check`. Expected: all pass; fix only what the merge broke.
- [ ] Confirm the six Djerba excursions (`djerba-matmata-toujane-berber-day`, `djerba-ksar-ghilane-sunset-4x4`, `djerba-tataouine-chenini-half-day`, `djerba-tataouine-chenini-sunset-dinner`, `djerba-three-deserts-tataouine-day`, `djerba-star-wars-tataouine-matmata-private`) are in `data/excursions.json`.
- [ ] Run the Playwright suite once with `--trace off` and save the list of failures as the baseline.
- [ ] Commit.

### Task 2: Children up to 12 pay half

**Files:** Modify `src/lib/pricing.ts`, `src/lib/packages.ts` (`pricePlan`), `data/excursions.json`, `src/types/domain.ts`, places that print "child rates are confirmed with your quote". Test `src/lib/__tests__/childPrice.test.ts`.

**Interfaces produced:** `CHILD_RATES_CONFIRMED = true`; `childPriceOf(adult: number): number`; `pricePlan({ …, children: number })` where `party` includes children at half.

- [ ] Failing tests:

```ts
expect(calculatePrice({ priceRule: rule(58), adults: 2, children: 2, childAges: [0, 12] }).total).toBe(174);
expect(calculatePrice({ priceRule: rule(58), adults: 2, children: 1, childAges: [13] }).total).toBe(174);
for (const v of allPricedPerPersonVariants) expect(v.priceRule.childPrice).toBe(v.priceRule.adultPrice / 2);
for (const v of allVariants) expect(v.priceRule.freeUnderAge).toBeUndefined();
```

- [ ] Run, see them fail, implement, run `npm test`. Update older tests that asserted a pending child rate; note the reason in the commit.
- [ ] Commit.

### Task 3: Package price, stay and the four-person rule

**Files:** Modify `src/lib/packages.ts`, `data/packages.json`, `src/lib/i18n/packages.ts`, i18n catalogs. Create `src/lib/departureRule.ts`. Test `src/lib/__tests__/packageBooking.test.ts`.

**Interfaces produced:**

```ts
// packages.ts (minGuests, meetsMinimum and PackageMinimum are removed)
packagePartyTotal(quote: PackageQuote, adults: number, children: number): { perAdult: number; perChild: number; total: number }
type PackageFit = { ok: true; days: { slug: string; date: string }[] } | { ok: false; reason: "short" | "season" | "days" }
fitPackage(pkg: ExcursionPackage, tours: Map<string, Tour>, city: DepartureHubSlug, from: string, to: string): PackageFit
matchingPackage(tourSlugs: string[]): ExcursionPackage | undefined
// departureRule.ts
export const DEPARTURE_MINIMUM = 4
needsDepartureMinimum(input: { tier: Tier; durationDays: number }): boolean
getDepartureRuleCopy(locale): { line: string; below: string }
```

`fitPackage` places excursions in order on free operating days, multi-day trips on consecutive days, backtracking when a later one does not fit. `line`: "Departures need at least 4 people. Other travellers may join you in the vehicle." `below`: "If fewer than 4 people book, the trip can go for a supplement or is cancelled."

- [ ] Failing tests: `packagePartyTotal(q202, 2, 1)` is `{ perAdult: 202, perChild: 101, total: 505 }`; the quote is identical for 1, 2 and 4 adults; `fitPackage` returns `short` for a two-day stay, `season` for `short-escapes` in January, and non-overlapping dates inside a ten-day January stay for `essential-tunisia`; `matchingPackage` finds a package only when all its excursions are present; the minimum applies to Standard one and two-day trips, not VIP or three-day trips.
- [ ] Run, fail, implement, pass, commit.

### Task 4: Booking on the package page

**Files:** Create `src/components/packages/PackageBooking.tsx`. Modify `src/app/[lang]/packages/[slug]/page.tsx`, `src/types/domain.ts` (`packageOffer` gains optional `perChild`, `total`), `src/components/journeys/RequestReceipt.tsx` if needed. Test `e2e/package-booking.spec.ts`.

**Interfaces:** Consumes Task 3, `useContact`, `ContactFields`, `RequestReceipt`, `HotelPickupPicker`, `quoteService.submitCustomTripRequest`. Produces test ids `package-booking`, `package-city`, `package-from`, `package-to`, `package-adults`, `package-children`, `package-total`, `package-continue`, `package-send`, `package-receipt`.

- [ ] Failing E2E on a 390 px viewport: open `/en/packages/essential-tunisia?city=monastir`; total for 2 adults is €404; add a child, €505; choose a ten-day January stay; continue; fill contact; change the town and see the price follow while the name stays; send; the receipt shows the total and says it is a demo that was not sent. Second test: two-day stay shows the longer-stay message. Third: `?city=djerba` falls back to an offered town.
- [ ] Implement: step 1 selection, step 2 contact on one screen with optional hotel ("I don't know my hotel yet") and note; both steps stay mounted so nothing is lost; the page itself lists the excursions, the discount and the four-person line; on phones a bottom bar shows the amount until the form is in view.
- [ ] Pass, commit.

### Task 5: Homepage sells packages

**Files:** Modify `src/components/packages/PackageCard.tsx`, `src/app/[lang]/page.tsx`, `src/components/home/HomeHero.tsx`, `src/lib/packagesServer.ts`, copy. Create `src/components/home/HomePackages.tsx` (client: Coast/Djerba switch). Tests `e2e/home-packages.spec.ts`, `src/lib/__tests__/homePackages.test.ts`.

**Interfaces produced:** `homePackageOrder(slugs: string[], month: number): string[]`: coast starts `essential-tunisia`, `roman-tunisia`, then `short-escapes` for months 4–10 or `sahara-and-beyond` otherwise.

- [ ] Failing tests: the order above; the packages section starts within 1.5 viewport heights at 390×844; the hero's primary action leads to it and names the largest configured discount and lowest package price; every active package of the chosen region is shown, withdrawn ones never; each card has exactly one link button, to `/packages/<slug>`, and its price equals the page's price.
- [ ] Implement, pass, check desktop and phone screenshots, commit.

### Task 6: Planner without packages

**Files:** Modify `TripBuilderClient.tsx`, `src/app/[lang]/build-your-trip/page.tsx`, `src/lib/packages.ts` (`pricePlan` drops package input), `src/lib/planDocument.ts`, `PriceListClient.tsx`, `price-list/page.tsx`. Delete `PackageRecap.tsx`. Tests: `pricingRevision.test.ts`, `packages.spec.ts`, `acceptance.spec.ts`.

- [ ] Failing tests: `/en/build-your-trip?package=essential-tunisia&city=monastir` ends on `/en/packages/essential-tunisia?city=monastir`; an unknown or withdrawn package opens the planner; a plan with the three excursions shows €225 per adult and a link "Available as a package for €202"; a stored plan with `package` opens at normal prices.
- [ ] Implement, pass, commit.

### Task 7: Four-person line on Standard excursions

**Files:** Create `src/components/ui/DepartureRuleNote.tsx`. Modify `StickyBookingModule.tsx`, `CheckoutFlow.tsx`, planner request sheet. Test `e2e/departure-rule.spec.ts`.

- [ ] Failing E2E: a Standard day trip shows `line`; its checkout for 2 people also shows `below`, for 4 people only `line`; VIP and a circuit show neither.
- [ ] Implement, pass, commit.

### Task 8: Booking walk-through

- [ ] On a phone viewport walk an excursion, a circuit, Plan your own and the header button from card to confirmation, including Back and changing the selection. Check: departure, date, party and tier carry over; hotel can wait; on-request shows what is sent and what the team confirms; no optional extra enters a price, also from old saved data; an action to send is always reachable in the planner once it has a trip.
- [ ] For each fault: failing test, fix, commit.

### Task 9: Verification and preview

- [ ] Compare Playwright failures with the Task 1 baseline. Classify each as defect, outdated assumption or flaky; fix the cause; record the list in `docs/PREVIEW-1-REPORT.md`.
- [ ] Run typecheck, lint, i18n check, unit, build and the full E2E suite.
- [ ] One fresh review of the whole branch diff against the spec; fix what it finds.
- [ ] Push. Confirm the Vercel deployment's commit equals `HEAD`, then repeat the package walk on the preview. State separately what was checked only locally.
