# Operator PDF — acceptance matrix

Source: the operator's annotated PDF (3 pages, notes in Bosnian) with corrections to
the live Adaymore site. All corrections were implemented in the commercial release
(`d29ff1d`); this matrix proves they are still in place and records what stays open.

**Evidence**

* Unit (data and pricing engine): `src/lib/__tests__/operatorPdf.test.ts` — one test per
  row id below; plus the wider checks in `pricingRevision.test.ts`,
  `departureScope.test.ts`, `tripPlan.test.ts` and `availability.test.ts`.
* Browser (every enabled locale): `e2e/operator-pdf.spec.ts` — written prices on the
  catalogue card, detail page, saved, compare, planner and checkout; removed routes
  answer "not found"; Testour & Dougga from Hammamet only; packages page.
  `e2e/price-consistency.spec.ts` covers four revised prices across the same surfaces.
* Live production check after deployment: see `docs/FINAL-QUALITY-ACCEPTANCE.md`.

Status legend: **APPROVED** = written by the operator, applied; **PROPOSED** = derived,
indicative until the operator confirms; **REMOVED** = withdrawn by the operator;
**OPEN** = not applied, waiting for an answer (question number in the register,
`docs/RELEASE-COMMERCIAL-DEMO.md` Q1–Q17, `docs/COMPETITIVE-PRICING-PROPOSAL.md` Q18–Q24).

| ID | Page | Instruction (translated) | Product ID | Current behaviour | Expected | Approval | Test evidence | Open question |
|---|---|---|---|---|---|---|---|---|
| PDF-01 | 1 | "Prices e.g. 1500, ours 1350" — packages about 10% below the sum | 7 packages (`data/packages.json`) | 7 packages, 5–10% off the sum of actual prices, discount once | Same | PROPOSED (line-up and %) | unit `PDF-01/33 packages`; `pricingRevision › packages` | Q15 |
| PDF-02 | 1 | Remove the Port El Kantaoui 2h30 10:00–12:30 half day (catamaran) | `mediterranean-catamaran-sailing` | Absent from data, overlays, routes, collections; URL is 404 | Same | REMOVED | unit `PDF-02`; e2e removed routes | — |
| PDF-03 | 1 | Activity list (parasailing/jet ski, Mahdia fishing, horseback, camel caravan, buggy, quad) | `mediterranean-watersports-jetski-parasail-bay`, `mahdia-traditional-fishing-cove-swim`, `coastal-horseback-riding`, `camel-caravan-sunset-experience`, `sahel-buggy-offroad-olive-safari`, `sahel-olive-groves-quad-safari` | Withdrawn from the starting offer on 21 December 2026 | Pages return 404; no optional extras refer to them | DONE | unit `PDF-03` | Q13 |
| PDF-04 | 1 | Tunis, Carthage & Sidi Bou Saïd EUR 50 group | `tunis-medina-carthage-sidi-bou-said` | EUR 50 from Tunis; other towns 55–64 | Same | APPROVED (base); town prices derived | unit `PDF-04`; e2e written prices | Q1 |
| PDF-05 | 1 | Remove VIP Yacht Day Kuriat | `private-mediterranean-yacht-charter` | Absent everywhere; URL is 404. The separate group Kuriat boat day stays | Same | REMOVED | unit `PDF-05`; e2e removed routes | — |
| PDF-06 | 1 | El Jem & Kairouan EUR 55 → 45 | `el-jem-kairouan-day` | EUR 45 from Monastir, Sousse, Mahdia | Same | APPROVED | unit `PDF-06`; e2e | Q19 (entry tickets) |
| PDF-07 | 1 | Carthage & Sidi Bou Saïd EUR 32 without food, 45 with food | `carthage-sidi-bou-said-half-day` | Two options in every town and tier: without lunch 32 (Tunis), with lunch +13 | Same | APPROVED | unit `PDF-07` (2 tests); `pricingRevision › Carthage`; e2e price-consistency | — |
| PDF-08 | 1 | Kairouan & Monastir EUR 53 → 45 | `kairouan-monastir-day` | EUR 45 from Monastir and Sousse | Same | APPROVED | unit `PDF-08`; e2e price-consistency | — |
| PDF-09 | 1 | El Jem & Monastir EUR 44 → 40 | `el-jem-monastir-day` | EUR 40 from Monastir and Mahdia | Same | APPROVED | unit `PDF-09`; e2e | Q19 (entry tickets) |
| PDF-10 | 1 | Testour & Dougga EUR 89 → 79, Hammamet departure only | `dougga-testour-heritage-day` | EUR 79, Hammamet only (data, overlays, pickup selector) | Same | APPROVED | unit `PDF-10` (2 tests); e2e town selector | — |
| PDF-11 | 1 | Zaghouan eco-farm EUR 55 | `zaghouan-countryside-farm-culinary-day` | EUR 55 per person, private (VIP) only — the product has no group version | Same | APPROVED (price); mapping to confirm | unit `PDF-11` | Q10 |
| PDF-12 | 2 | Zaghouan Water Temple hike EUR 52 — leave as is | `zaghouan-zriba-el-oulia-mountain-hike` | EUR 52 from Hammamet, unchanged since before the revision | Same | APPROVED (unchanged) | unit `PDF-12`; `pricingRevision › unchanged` | — |
| PDF-13 | 2 | Zriba El Oulia & Zaghouan EUR 48 — leave as is; agreed price changed to EUR 40 (21 Dec 2026) | `zriba-el-oulia-zaghouan` | EUR 40 per adult, Standard group tour from Hammamet (confirmed; the page opens on Hammamet). Other towns are proposals until confirmed: Tunis 41, Port El Kantaoui 43, Sousse 44, Monastir 46 (the old transfer difference). VIP is a proposal (Standard x 1.5: 60–69). Child price is half. | Same | APPROVED (agreed price) | unit `PDF-13`; `pricingRevision` | — |
| PDF-14 | 2 | Sahara night camp 140, night hotel 120, for all two-day Sahara | `two-day-sahara-express`, `two-day-ksar-ghilane-matmata`, `two-day-star-wars-desert-oases` | Express: camp 140 / hotel 120; Ksar Ghilane camp-only 140; Star Wars hotel-only 120; private desert camp on request | Same; no invented night | APPROVED | unit `PDF-14` (3 tests); `pricingRevision › two-day Sahara` | Q3, Q4, Q6; competitive alternative Q20 |
| PDF-15 | 2 | "For Shah EUR 20 less" | — (no product named "Shah") | Not applied | Not guessed | OPEN | unit `PDF-15` | Q5 |
| PDF-16 | 2 | 4-day Berber Ksour EUR 350 | `four-day-berber-ksour-tataouine-ghilane-circuit` | EUR 350 from the Sahel towns | Same | APPROVED | unit `PDF-16` | — |
| PDF-17 | 2 | 4-day Green North EUR 360 | `four-day-northern-roman-coral-coast-unesco-circuit` | EUR 360 from Tunis | Same | APPROVED | unit `PDF-17` | — |
| PDF-18 | 2 | Remove the New Year Sahara | `four-day-new-year-in-the-sahara` | Absent everywhere; URL is 404 | Same | REMOVED | unit `PDF-18`; e2e removed routes | — |
| PDF-19 | 2 | 5-day Desert South & Carthage EUR 440 | `five-day-star-wars-unesco-grand-tunisia-circuit` | EUR 440 | Same | APPROVED | unit `PDF-19` | — |
| PDF-20 | 2 | 7-day North South EUR 900 | `seven-day-north-to-south-grand-circuit` | EUR 900 | Same | APPROVED | unit `PDF-20` | — |
| PDF-21 | 2 | Remove the seven-day camel expedition | `seven-day-sahara-camel-expedition` | Absent everywhere; URL is 404 | Same | REMOVED | unit `PDF-21`; e2e removed routes | — |
| PDF-22 | 2 | 8-day Coast & Oasis EUR 950 | `eight-day-coast-and-oasis-from-your-hotel` | EUR 950 | Same | APPROVED | unit `PDF-22` | Q17 (VIP) |
| PDF-23 | 2 | "From 7 to 8 days: 900 to 950" | `eight-day-deep-south-ksour-and-oases`, `eight-day-roman-north-west-bizerte-dougga-sbeitla` | EUR 950, proposed | Same | PROPOSED | unit `PDF-23` | Q11 |
| PDF-24 | 2 | 10-day Grand Tour EUR 1150 | `ten-day-grand-tour-of-tunisia` | EUR 1150 | Same | APPROVED | unit `PDF-24` | Q17 (VIP) |
| PDF-25 | 2 | 11-day Coast-to-Coast EUR 1250 | `eleven-day-coast-to-coast-road-trip` | EUR 1250 | Same | APPROVED | unit `PDF-25` | Q17 (VIP) |
| PDF-26 | 2 | 11-day Classic Grand Tour EUR 1250 | `eleven-day-classic-grand-tour-cap-bon-zaghouan` | EUR 1250 | Same | APPROVED | unit `PDF-26` | Q17 (VIP) |
| PDF-27 | 2 | 3-day Grand Sahara (link, no price) | `three-day-grand-sahara-tozeur-oases-circuit` | EUR 229–255 proposed | No operator price invented as approved | PROPOSED | unit `PDF-27` | Q12 |
| PDF-28 | 2 | "Private excursion Tunis: Medina, Carthage & SBS — EUR 55 group trips" | `tunis-medina-carthage-sidi-bou-said` | EUR 50 kept (conflicts with PDF-04) | EUR 50 until the operator decides | OPEN | unit `PDF-28` | Q1 (competition supports 50) |
| PDF-29 | 3 | Sousse Medina, Kantaoui & Hergla EUR 39 | — (no matching itinerary) | Not applied | No product invented | OPEN | unit `PDF-29/30` | Q7 |
| PDF-30 | 3 | Sousse & Monastir cultural circuit EUR 80 | — (no matching itinerary) | Not applied | No product invented | OPEN | unit `PDF-29/30` | Q8 |
| PDF-31 | 3 | Authentic Monastir half day EUR 49 | `monastir-ribat-medina-half-day` (VIP) | VIP EUR 49 per person from Monastir, indicative | Same | PROPOSED | unit `PDF-31` | Q9 |
| PDF-32 | 3 | Friguia EUR 35 new price | `friguia-animal-park-family-safari` | EUR 35 from Hammamet; other towns 38–44 | Same | APPROVED | unit `PDF-32`; e2e | Q21 (competitive alternative) |
| PDF-33 | 3 | Screenshot of a competitor's packs page (−15%, −10%) | 7 packages | Packages stay at 5–10%; no 15% copied | Same | PROPOSED | unit `PDF-01/33 packages` | Q15 |

## Cross-cutting requirements checked with the PDF

| Requirement | Evidence |
|---|---|
| Djerba and Zarzis excluded from departures, pickups and itineraries | `departureScope.test.ts` (data, every locale overlay, application code) |
| Planner never puts an early departure (≤ 07:30) on the morning after a late return (≥ 19:00) | `tripPlan.test.ts › never puts an early departure…`; `availability.test.ts › tight turnaround` |
| VIP always per person, never per vehicle | `pricingRevision › Standard and VIP`; unit `PDF-11`, `PDF-31` |
| Unknown prices never shown as EUR 0 | `pricing.test.ts`; e2e price-consistency |
| Removed product URLs end gracefully (404 page, saved lists drop them) | e2e `operator-pdf.spec.ts` |
