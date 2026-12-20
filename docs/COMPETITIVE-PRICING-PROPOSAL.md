# Competitive pricing proposal (Tunezja.travel.pl, 2026 lists)

**Status: PROPOSED — nothing here is live.** The live catalogue, checkout, planner and
package totals keep using the current prices in `data/excursions.json`. The proposals
live in a separate dataset, `data/pricing-proposals.json`, and appear in the demo only
on the Price List page as a clearly labelled "proposed price" next to the current price
(every enabled locale). Nothing is activated without the operator's written approval.

Rebuild: `node scripts/build-competitor-matrix.mjs` (reads the evidence files, the
catalogue and `docs/pricing-inventory.json`; writes both CSVs and the proposal dataset).

## Rules followed

* Target 3–7% below a like-for-like competitor price: EUR 1–3 on a half day, EUR 2–5 on
  a full day, EUR 5–10 on a two-day trip, 3–5% on circuits.
* Never lower a price that is already cheaper than the competitor.
* Operator-written prices (the operator PDF) are never overridden: where competition
  suggests a different number, it is a **proposed alternative** with an open question.
* VIP (private) prices stay **per person**; none is proposed here because the
  competitor publishes no private price.
* The EUR 52 Zaghouan hike and EUR 48 Zriba stay unchanged (operator: "leave these two").
* Costs are not in the repository, so every margin is **unknown**.
* Packages are recalculated from the actual per-tour prices with the package's own
  discount, applied once (no double discount).

## Result

| | Cheaper | Equal | Higher |
|---|---|---|---|
| Today (45 comparable points) | 27 | 3 | 15 |
| With all 19 proposals | 44 | 0 | 1 |

## The 19 proposals (Standard / group, adult, EUR)

| # | Product | Town | Current (status) | Competitor | Proposed | Diff vs competitor | Comparability | Note |
|---|---|---|---|---|---|---|---|---|
| P1 | Tunis, Carthage & Sidi Bou Saïd | Monastir | 60 (approved) | 60 | **58** | −2 (−3.3%) | close | Town price derived from the operator's EUR 50 base |
| P2 | Tunis, Carthage & Sidi Bou Saïd | Mahdia | 64 (approved) | 65 | **62** | −3 (−4.6%) | close | Same |
| P3–P5 | 2-Day Ksar Ghilane (camp) | Monastir, Sousse, Port El Kantaoui | 140 (approved rule) | 110 | **105** | −5 (−4.5%) | exact | **Conflicts** with the operator's "camp 140 for all two-day Sahara" rule — Q20 |
| P6–P7 | 2-Day Ksar Ghilane (camp) | Hammamet, Mahdia | 140 (approved rule) | 115 | **109** | −6 (−5.2%) | exact | Same conflict — Q20 |
| P8 | El Jem & Monastir | Hammamet | 50 (approved) | 50 | **48** | −2 (−4%) | partial | Only meaningful once entry tickets are confirmed — Q19 |
| P9 | Friguia Animal Park | Monastir | 40 (approved) | 35 | **33** | −2 (−5.7%) | exact | Alternative to the operator's EUR 35 — Q21 |
| P10–P11 | Friguia Animal Park | Sousse, Port El Kantaoui | 38 (approved) | 35 | **33** | −2 (−5.7%) | exact | Same |
| P12 | Friguia Animal Park | Hammamet | 35 (operator-written) | 30 | **29** | −1 (−3.3%) | exact | Conflicts with the operator's EUR 35 — Q21 |
| P13 | Kuriat Islands | Monastir | 49 (proposed) | 50 | **47** | −3 (−6%) | exact | Keeps the departure town cheapest when Sousse/PEK move to 48 |
| P14–P15 | Kuriat Islands | Sousse, Port El Kantaoui | 55 (proposed) | 50 | **48** | −2 (−4%) | exact | |
| P16 | El Jem half day | Mahdia | 25 (proposed) | 25 | **24** | −1 (−4%) | exact | |
| P17–P18 | El Jem half day | Monastir, Sousse | 29 (proposed) | 25* | **24** | −1 (−4%) | page evidence | *Price from the product page, not the Sousse PDF — Q23 |
| P19 | El Jem half day | Port El Kantaoui | 35 (proposed) | 25* | **24** | −1 (−4%) | page evidence | A 31% cut; costs unknown — Q23 |

Kept on purpose (already cheaper, or not like-for-like):
Sahara Express and Star Wars hotel nights (EUR 120 vs 130–135), the three UNESCO sites
(EUR 49–55 vs 60–65), 3-day Grand Sahara (EUR 229–245 vs 250), Tunis–Carthage from
Sousse, Port El Kantaoui and Hammamet, El Jem & Monastir outside Hammamet, and the
Hammamet Carthage & Sidi Bou Saïd half day (EUR 37 vs 35, Adaymore adds Carthage).

## Packages recalculated (Standard, from each package's town price)

Only packages that contain a proposed product change. Discounts stay as published
(5–10%), applied once to the sum of the actual prices.

| Package | Town | Current | With proposals | Change |
|---|---|---|---|---|
| Essential Tunisia (10%) | Monastir | 202 | 201 | −1 |
| Essential Tunisia (10%) | Mahdia | 206 | 204 | −2 |
| Family Getaway | Monastir | 84 | 77 | −7 |
| Family Getaway | Sousse | 86 | 81 | −5 |
| Family Getaway | Port El Kantaoui | 89 | 85 | −4 |
| Sahara & Beyond | Monastir | 197 | 165 | −32 |
| Sahara & Beyond | Sousse | 202 | 170 | −32 |
| Sahara & Beyond | Port El Kantaoui | 203 | 171 | −32 |
| Sahara & Beyond | Mahdia | 197 | 168 | −29 |
| Short Escapes | Monastir | 75 | 70 | −5 |
| Short Escapes | Sousse | 79 | 74 | −5 |
| Short Escapes | Port El Kantaoui | 85 | 74 | −11 |
| Short Escapes | Mahdia | 75 | 74 | −1 |
| Grand Tunisia Experience | Monastir | 268 | 260 | −8 |
| Grand Tunisia Experience | Sousse | 270 | 265 | −5 |
| Grand Tunisia Experience | Port El Kantaoui | 275 | 271 | −4 |
| Grand Tunisia Experience | Mahdia | 277 | 275 | −2 |

Full per-town table (all 7 packages, separately / saving / package, current and
proposed): `data/pricing-proposals.json` → `packages`.

## Question 1 insight (EUR 50 or 55 for Tunis, Carthage & Sidi Bou Saïd)

The competitor sells the comparable day at EUR 60 from Sousse and Hammamet and EUR 65
from Mahdia. With the EUR 50 base the derived town prices are EUR 55–64, already at or
below the competitor. With a EUR 55 base, Sousse would reach about EUR 63 — above the
competitor. **Competition supports keeping EUR 50**; the decision stays the operator's.

## New operator questions (added to the register as Q18–Q24)

| # | Question |
|---|---|
| Q18 | Approve, reject or amend each competitive proposal P1–P19 (one answer per line is enough). |
| Q19 | Do El Jem & Monastir and El Jem & Kairouan include entry tickets? The competitor's "3 in 1" does; ours says "unless the operator confirms". |
| Q20 | Ksar Ghilane camp: keep EUR 140 (your two-day camp rule) or match the competitor's EUR 110–115 with EUR 105–109? |
| Q21 | Friguia: keep EUR 35 (your note) or EUR 29 in Hammamet and EUR 33 in the Sousse region? |
| Q22 | Add candidate products for the competitor's gaps: one-day Sahara (about 20 hours) and Sidi Bou Said + El Jem in one day? They stay unavailable until you confirm itinerary, price and the rest rule. |
| Q23 | El Jem half day from the Sousse region: the competitor's EUR 25 appears only on its product page. Accept EUR 24, or keep EUR 29 / 35? |
| Q24 | Guide languages: which languages can you actually provide per product (group and private)? The site shows them as "to be confirmed". |
