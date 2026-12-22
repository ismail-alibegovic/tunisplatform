# Acceptance audit and final corrections, 21 December 2026

Brief: `Adaymore_Claude_Code_Prompt.md`. Branch: `feature/acceptance-corrections`, from
`main` at `e798983` (production before this release, and the **rollback reference**).
Demo mode, `noindex` and the robots restrictions are kept.

Statuses: **confirmed** (evidence exists), **partial**, **missing**, **waits for the
operator**, **blocked by an external source**. "Before" is the state of `e798983`.

## Matrix

| § | Requirement | Before | Now | Evidence |
|---|---|---|---|---|
| 1 | "EUR X per person, all N excursions included", names, sum, saving, town and one CTA on home, catalogue, detail and planner | Confirmed | Confirmed | `packages.spec.ts` |
| 1 | The same facts in the request and its confirmation, and package rows in the price list | Missing | Confirmed | `PackageRecap.tsx`; `acceptance.spec.ts` "the request and its confirmation repeat…" |
| 1 | Minimum of 4 adults shown as a proposal in the planner and the request; children do not count | Partial (the planner hid the "proposed" status) | Confirmed; the number **waits for the operator** | `acceptance.spec.ts`, `pricingRevision.test.ts` |
| 1 | No package price for hand-mixed departure towns | **Missing**: the engine priced them | Confirmed: quote, plus a "one town" button | `mixed-cities` in `src/lib/packages.ts`; `acceptance.spec.ts` "a town changed by hand…" |
| 1 | No package price when a date, option or price does not work; discount once | Partial | Confirmed | `date` issue in `pricePlan`; `pricingRevision.test.ts` |
| 1 | Family land combination | Missing | **Delivered**: Family Days on Land (Friguia, El Jem half day, camel caravan). 7% is a proposal, copied from Family Getaway | `data/packages.json` |
| 1 | Djerba Island + South Heritage | Missing | **Pending, not shown.** The days fit from Djerba, but no southern tour has a price, so no sum, saving or package price can be stated. Guests can plan both and ask for a quote | below, question 3 |
| 2 | EUR 35 and EUR 45 per person on every surface; no private transport promise; no fixed 09:30 pickup | Confirmed | Confirmed | `acceptance.spec.ts` "Djerba: EUR 35 and EUR 45…". 09:30 is only a stop time inside the cultural day |
| 2 | Crocodile park: about 2 h 30 visit, 3 h 30 with transfers | Confirmed | Confirmed | product data |
| 2 | Supplier inventory with a decision per item | Partial | Partial, **blocked by an external source** (403, DNS/502, 404, 429) | `docs/DJERBA-SUPPLIER-INVENTORY.md`, second review |
| 2 | EUR 10 less than a verified EUR price | No verified price | Blocked by an external source: applied to nothing, "price on request" stays | same |
| 2 | Unpriced group tours are not called VIP | **Missing**: their button said "Request VIP quote" | Confirmed: "Request a quote" in six languages | `acceptance.spec.ts` |
| 3 | Hotel selector and exact time in the price list and weekly schedule | **Missing** (a range only) | Confirmed | `PriceListClient.tsx`; `acceptance.spec.ts` "one hotel, one time" |
| 3 | One time from the list to the detail page, checkout, payment, voucher and manage booking | Partial | Confirmed (Habib, Monastir, El Jem & Kairouan: 05:45) | same test |
| 3 | The hotel survives a language change and a reload, and is cleared with the town | Partial | Confirmed | `acceptance.spec.ts` "another town clears the hotel" |
| 3 | Printed cells, Mahdia times, one sheet for Sousse and Port El Kantaoui | Confirmed | Confirmed | `hotelPickup.test.ts` |
| 3 | Zarzis and held Djerba columns not shown; Meliá names not merged. Blue Beach is a Monastir hotel and is shown since 22 December 2026 | Confirmed | Confirmed; Meliá names wait for the operator | `hotelPickup.test.ts` |
| 4 | Circuit calendar: 3, 4, 7 and 11 days, whole trip ends by 30 April, date and party kept across languages | Confirmed | Confirmed (these tests also pass on the old production) | `acceptance.spec.ts`, `circuit-calendar.spec.ts`, unit tests |
| 4 | Protected prices (52, 48, 79, 120/140, 32/45) | Confirmed | Confirmed, unchanged | `operatorPdf.test.ts`, `catalogue.test.ts` |
| 4 | The 19 Tunezja.travel.pl proposals | Open | Reviewed, still proposals: 13 rest on an exact product match, 2 on a close one, 1 on a partial one and 3 only on the competitor's web page. None reaches a booking total | below |
| 4 | Sahara Express: El Jem photo stop | Partial | Partial, **waits for the operator**. Départ's page says "First stop: El Jem" and SeePlaces includes it, but both are other companies' programmes. The stop stays | question 6 |
| 4 | Sahara Express: night | Text promised a camp night on both options | Confirmed: "hotel or, as an option, camp" | `data/excursions.json` |
| 4 | Polish workflow | Partial: a pull request could loosen its own check | Prepared, **not usable yet**. Rules now come from `main`; changed prices and times are refused; packages are editable | trial below |
| 4 | "Over 20 years" is the team's experience | Partial: both guides claimed it | Confirmed | `data/guides.json` |
| 4 | Italian React #418 in WebKit; pages opened days after the build | Confirmed | Confirmed: clock set 9 days later, now with the price list and a package page | `hydration-locales.spec.ts` |

Samar Offer: reviewed on 22 December 2026; its nine items are in the catalogue.

## Mainland proposals

`data/pricing-proposals.json` was re-read, not re-collected. Three groups need separate answers:

- **Conflict with a price the operator wrote:** Ksar Ghilane camp (EUR 140 against 105 to 109, five
  towns) and Friguia from Hammamet (EUR 35 against 29).
- **Derived town prices that could move:** Tunis & Carthage from Monastir and Mahdia, Friguia from
  Monastir, Sousse and Port El Kantaoui, Kuriat, El Jem half day from Mahdia, El Jem & Monastir from
  Hammamet (entry tickets first).
- **Weak evidence:** El Jem half day from Monastir, Sousse and Port El Kantaoui. The EUR 25 is only on
  the competitor's web page, not in its price list.

## Polish check trial

Five throwaway branches in a separate clone, run with the real command:

| Change | Result |
|---|---|
| A package summary reworded | Passed |
| A clock time changed in an excursion text | Refused |
| A discount changed in `data/packages.json` | Refused |
| A `{0}` placeholder removed | Refused |
| The rule file itself edited | Refused |

## Counts

| | Before | After |
|---|---|---|
| Products (excursions and circuits) | 59 | 59 |
| of which Djerba | 7 | 7 |
| Packages | 8 | 9 |

## Test results

Run on the final code of this branch, against a local production build.

| Check | Result |
|---|---|
| `tsc --noEmit`, ESLint | Pass |
| Vitest | 391 of 391 |
| `npm run build` | Pass |
| Playwright, Chromium desktop | 227 passed |
| Playwright, WebKit desktop | 226 passed, 1 skipped (clipboard test, not possible in WebKit) |
| Playwright, iPhone 15 emulation | 66 passed |
| 320, 390, 768, 1024 and 1440 px: price list, week, packages, package page, planner, request | No sideways scrolling, no page errors |

The new acceptance tests were also run against the old production: the package, pickup and
Djerba tests failed there, and the four circuit-date tests passed.

Phone results come from Playwright's iPhone 15 emulation (WebKit). No physical iPhone was used.

## Questions for Zohajr

1. **Package minimum.** Is 4 adults right for each of the nine packages, and do children count?
2. **Package discounts.** Approve or change: Essential 10%, Roman 8%, Family Getaway 7%, Family Days on
   Land 7%, Authentic 7%, Sahara & Beyond 8%, Short Escapes 5%, Grand Tunisia 10%, Djerba 10%.
3. **Djerba prices.** Adult price in EUR, with inclusions, for the five tours on request: Hidden Gems half
   day, Ksar Ghilane & Matmata 4x4, South Tunisia two days, Tozeur, Matmata & Douz two days, Tataouine &
   Chenini. With these the Djerba Island + South package can be priced.
4. **Djerba supplier list.** Please send Tours Sans Soucis' full list with programmes. In particular: do
   the Tataouine sunset, the Matmata and Star Wars sunset 4x4 and the tent night run, with what departure
   time, meals and price?
5. **Cultural day (EUR 35).** Shared or private, and from how many people?
6. **Sahara Express.** Does the bus stop at El Jem, and for how long?
7. **Blue Beach pickup sheet.** Answered: Monastir.
8. **Mahdia.** Are Melia El Mansour and Melia Mahdia two hotels?
9. **Pickup columns.** Which tours do "SUD 2J" and "MIR" cover? Are Friguia Zulu, Oudhna/Uthina and
   Bizerte products to sell?
10. **Djerba timetable.** Are the 2025 times valid for the coming season, and may the held hotels
    (columns 11 to 14, some in Zarzis) be used?
11. **Tunezja.travel.pl.** Yes or no to each of the 19 proposals, first of all Ksar Ghilane camp (140 or
    105 to 109) and Friguia from Hammamet (35 or 29).
12. **Entry tickets.** Are they included in El Jem & Monastir and El Jem & Kairouan?

For Ismail: name and GitHub username of the Polish translator; protection of `main`; whether the
repository should stay public, since it holds the pricing documents.
