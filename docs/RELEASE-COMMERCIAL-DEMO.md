# Release record: commercial demonstration version

Accepted on 20 December 2026 as the final commercial demonstration version. From here the work moves to commercial approval and preparation for the operational launch. This version has no new features, redesign or commercial changes.

## Production

| | |
|---|---|
| Site | https://tunaya-tunisia-demo.vercel.app/ |
| Release commit (application) | `d29ff1d`: Merge fix/pricing-review-corrections (planner turnaround fix and pricing review) |
| Production deployment | `dpl_EW5QoWBeEieHXKBsDe2HakXfFmL3` (Vercel, READY, built from `d29ff1d`) |
| Vercel project | `tunaya-tunisia-demo` (`prj_G95jMrBoME9zpmYatbl1rsRzHLE8`) |
| Mode | Demonstration: no real payments or booking submissions; requests and bookings stay in the browser |
| Search engines | Blocked: `robots.txt` is `Disallow: /`, and every page has `<meta name="robots" content="noindex, nofollow">` (checked live on 20 December 2026) |

Commits after `d29ff1d` change only documentation, screenshots and the read-only inventory exporter. Vercel redeploys them, but the site's code and data are identical.

## Rollback references

| Tag | Points at | Use |
|---|---|---|
| `rollback/pre-pricing-review-corrections` | `0c6596b` | The pricing revision before the review corrections (deployment `dpl_CHSXx3MpF7bxgydhSnULDZyrjjsh`) |
| `rollback/pre-pricing-revision` | `10ff5c0` | Before the pricing revision and packages (deployment `dpl_5tuoNDrg79A7eHZuvUin4pH2dmNf`) |
| `rollback/pre-djerba-zarzis-removal` | `afa9bea` | Before the Djerba/Zarzis removal (deployment `dpl_kzQB95oygdK9LEneKCQK3XkKMV4r`) |

To roll back, promote the matching earlier deployment in Vercel (instant), or revert on `main` to the tagged commit and push.

## Commercial documents

- [OPERATOR-PRICING-INVENTORY.md](OPERATOR-PRICING-INVENTORY.md): all 52 products and 7 packages, with Standard and VIP prices by town, night and lunch options, discounts, and an APPROVED / PROPOSED / ON REQUEST status. The spreadsheet version is [operator-pricing-inventory.csv](operator-pricing-inventory.csv). Regenerate both with `node scripts/export-operator-inventory.mjs`.
- [COMMERCIAL-PRICING-REVISION.md](COMMERCIAL-PRICING-REVISION.md): how each price was set, before/after per product, package review and statistics.
- Approved prices are only those the client wrote. Every calculated price, every VIP price not written by the client, and all packages are **PROPOSED** until the operator signs them off below.

## Operator confirmation questions

Every PROPOSED or unresolved item depends on one of these 24 questions (Q18–Q24 were added by the Tunezja.travel competitor review, see `docs/COMPETITIVE-PRICING-PROPOSAL.md`). Until they are answered, the site keeps showing the current value as indicative.

| # | Topic | What the site shows now | Decision needed |
|---|---|---|---|
| 1 | Tunis, Carthage & Sidi Bou Saïd | €50 Standard from Tunis (client-confirmed) | The PDF says "50 eur grupno" (p.1) and "55 eura grupna putovanja" (p.3) for the same product. Which is it: €50 or €55? |
| 2 | Sahara Express | Hotel night €120, camp night €140 (client); VIP €179 / €209 (proposed) | Confirm the VIP prices. |
| 3 | Ksar Ghilane & Matmata | Camp night only, €140 | Is a hotel night offered? If yes, at €120? |
| 4 | Star Wars & Desert Oases | Hotel night only, €120 | Is a camp night offered? If yes, at €140? |
| 5 | "Shah" (−€20: camp €120, hotel €100) | Not applied | Which product is "Shah"? It matches no title in the catalogue. |
| 6 | Private desert camp (2 days) | On request | Should the camp €140 rule apply to it, or does it stay on request? |
| 7 | Sousse Médina, Kantaoui et Hergla, €39 | Not applied | Which route is this? No product has this itinerary. |
| 8 | Circuit Culturel Sousse et Monastir, €80 | Not applied | Which route is this? Is it the tri-city tour (Monastir, Sousse, Port El Kantaoui)? |
| 9 | Authentic Monastir half-day, €49 | Monastir Ribat VIP €49 (proposed; was €39) | Confirm the match and the VIP rise. |
| 10 | Zaghouan eco-farm, €55 | €55, private version only | Confirm it is a private (VIP) price, since the product has no group version. |
| 11 | 8-day circuits (Deep South, Roman North-West) | €950 Standard (proposed) | Confirm €950. The PDF names only the Coast & Oasis 8-day, with the rule "7 to 8 days: 900 to 950". |
| 12 | 3-day Grand Sahara | €229–255 (proposed, about 12.5% off) | The PDF links it with no price. Confirm or set one. |
| 13 | Page-1 activity list (parasailing, fishing, horseback, camel caravan, buggy, quad) | About 12.5% off each (proposed) | Did the list mean anything other than the general reduction? |
| 14 | All other VIP prices | Proposed, at each product's own VIP/Standard ratio | Confirm or replace. |
| 15 | Seven packages and their 5–10% discounts | Proposed | Approve the line-up and discounts. |
| 16 | Sahara Express title | "El Jem, Matmata, Douz Dunes & Chott El Jerid" | The itinerary has no El Jem stop. Rename, or add the stop? |
| 17 | Circuit VIP prices for the 8-, 10- and 11-day circuits | On request | Provide VIP prices or keep on request. |
| 18 | Competitive proposals P1–P19 | Current prices; the proposals appear only on the Price List page with "Show proposed competitive prices" ticked, labelled "Proposed" and never used in booking totals | Approve, reject or amend each proposal (one answer per line is enough). |
| 19 | Entry tickets, El Jem & Monastir and El Jem & Kairouan | "Unless the operator confirms" | Are entry tickets included, as in the competitor's "3 in 1"? |
| 20 | Ksar Ghilane camp night | €140 (your two-day camp rule); proposal €105 | Keep €140 or match the competitor's €110–115 with €105–109? |
| 21 | Friguia | €35 note; €38 from the Sousse region in the data; proposals €29 / €33 | Keep €35, or €29 from Hammamet and €33 from the Sousse region? |
| 22 | Candidate products: one-day Sahara (about 20 hours), Sidi Bou Saïd + El Jem in one day | Not on sale | Add them? They stay unavailable until itinerary, price and rest rule are confirmed. |
| 23 | El Jem half day from the Sousse region | €29; proposal €24 | The competitor's €25 is on its product page only. Accept €24, or keep €29 / €35? |
| 24 | Guide languages per product (group and private) | The draft programme languages, marked "to be confirmed" on the Price List and confirmed with each booking | Which languages can you actually provide per product? |

**How to record an answer:** note the decision next to the question number. Prices are then changed in `scripts/apply-pricing-revision.mjs`, re-run from the base data, checked by the unit tests, and the inventory is regenerated.

## Visual verification (live production)

Screenshots of production taken on 20 December 2026 at desktop 1440 px, tablet 768 px and mobile 390 px are in [pricing-revision/live/](pricing-revision/live/):
- the packages page, in English and Polish
- the Essential Tunisia and Family Getaway package pages
- the homepage packages section
- the Sahara Express hotel/camp choice
- Carthage with and without lunch
- the Plan Your Own price breakdown with a package

Earlier screenshots of the local build are in [pricing-revision/](pricing-revision/).

## Test status at release

| Suite | Result |
|---|---|
| TypeScript, ESLint | Clean |
| Vitest (unit) | 193 passed |
| Playwright, local build (Chromium, WebKit, iPhone) | 418 passed, 1 intermittent WebKit timeout (below) |
| Playwright against production | 417 passed, 2 intermittent WebKit timeouts (below) |

### Intermittent WebKit timeouts

These failures appear only in WebKit, only in full parallel runs, and pass when re-run. No application error was found, and the tests were **not** relaxed or changed.

| Test | Where | Failure | Re-run | Likely cause |
|---|---|---|---|---|
| `customer-experience.spec.ts:142`, "recently viewed keeps the order…" | Local build, full run | `locator.click: Test timeout of 30000ms exceeded` on `recent-clear` | Passed 5 of 5 in isolation | WebKit worker starved under full parallel load |
| `i18n-vip.spec.ts:543`, "All images load…" | Production | "Broken images on /en": four lazy images (`zaghouan-zriba-el-oulia`, `tabarka-bay`, `kairouan-great-mosque`, `activity-desert-camp-stars`) not finished within the test's 2-second-per-image wait | Passed once the image cache was warm. The same images return HTTP 200 from `/_next/image` (first request 0.6–1.3 s). | Cold Vercel image optimisation after a fresh deployment |
| `customer-experience.spec.ts:345`, "new pages fit nine widths…" | Production | `page.goto: Test timeout of 120000ms exceeded` | Passed on retry | Many remote page loads in one WebKit test over the network |

Recommendation for the launch pipeline (not applied, so the tests stay as they are): run WebKit with fewer parallel workers, and warm the image cache (request the homepage once) before testing a fresh production deployment. Any timeout that repeats in a calm, isolated run should be investigated as a real defect.
