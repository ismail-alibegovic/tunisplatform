# Planner corrections

Branch `feature/catalogue-ux-quality`, 16 December 2026. Page: `/[lang]/trip-builder`. The design is unchanged; only scheduling, layout and pricing were changed.

## What was wrong, and what changed

| # | Problem found | Change | Where |
|---|---|---|---|
| 1 | Adding a trip could quietly move the holiday's end date to fit it | The holiday dates are never changed by adding a trip. A trip goes on the first free day inside the stay on which it runs. If none fits, it goes on the first open date after the stay, with a note and an **"Extend my stay to …"** button; the guest decides | `placeNewTrip` in `src/lib/planEdit.ts`; item notes in `TripBuilderClient.tsx` |
| 2 | Multi-day trips were placed without checking the following days, so a 2-day Sahara could overlap a full-day excursion | Placement checks every day of the trip's span | `placeNewTrip` |
| 3 | The departure city could fall back to one the trip does not leave from | The guest's city is used when the trip leaves from it; otherwise the first city it does leave from, with a note | `placeNewTrip`, city note per item |
| 4 | "Next free date" suggestions could fall outside the stay and ignored the item's own days | Suggestions look inside the stay first, need the whole span free, and ignore the item's own days | `findNextFreeDateSuggestion` in `src/lib/availability.ts` |
| 5 | Conflict alternatives could offer an unrelated trip (a jet ski for an El Jem visit) | An alternative must have the same length (one-day trips within four hours) and share a category or a site | `isRelatedAlternative` in `src/lib/availability.ts` |
| 6 | Conflicts were listed in one block far from the items | Each item shows its own placement, city and conflict notes, with fix buttons, beside the item | `tb-item-notes-*`, `tb-item-conflict-*`, `tb-item-fix-*` |
| 7 | The day-by-day view did not say what each day is | Each day is labelled: Arrival, Departure, Excursion, Multi-day (1/2, 2/2), Free, Open, or Outside the stay | `getDayKind` in `VisualTripReview.tsx` |
| 8 | Children 0–12 were all charged 50%; there was no way to enter an infant | Separate **Under 3** stepper. Each excursion's own rule applies: free on the 21 Standard excursions marked free for under-3s, half price elsewhere. The children label now reads "3–12 · half price". The request carries the infant count | `TripBuilderClient.tsx`, `CustomTripRequestSchema.infants` |
| 9 | The picker lists scrolled inside a fixed-height box, a scroll inside a scroll on phones | Lists show 8 and a "Show all N" button; no nested scroll | `ShowWholeList` |
| 10 | The sticky plan column could be taller than the screen, hiding the request button | The column is sticky only when it fits the screen; otherwise it scrolls with the page. The request button sits directly under the estimated total, and no saving is needed first | `tb-plan-column`, `data-sticky` |
| 11 | Badges read "Check Schedule First" and "Operator Quote Required" | "Check the dates first" and "Needs a quote" | `TripBuilderClient.tsx` |
| 12 | Two items of the same trip could share an ID | IDs are unique per added item | `addTourToTrip` |

Nothing is booked or charged. The request remains a request; prices remain estimates and "price on request" where the operator has not set one.

## Verified run (production build, 1440 px)

Default stay dates, desktop 1440 px and mobile 390 px. Added in this order: El Jem, Kairouan & Monastir full day; 2-day Sahara Express; Monastir Ribat half day; Tunis, Carthage & Sidi Bou Saïd. Then one infant.

| Trip | Placed on | Note shown |
|---|---|---|
| El Jem, Kairouan & Monastir | Thu 24 Dec | "added on … the first free day of your stay when it runs" |
| 2-day Sahara Express | Sat 26 – Sun 27 Dec | same; both days were free |
| Monastir Ribat | Wed 23 Dec | same |
| Tunis, Carthage & Sidi Bou Saïd | Tue 29 Dec | "does not run on a free day of your stay … change the day or extend your stay", with the extend button |

The end date did not move. The day view read: Excursion · Arrival, Excursion, Open, Multi-day 1/2, Multi-day 2/2, Departure, Outside your dates. No horizontal overflow at either width; the request button was on screen directly under the total. The plan column was not sticky on mobile.

## Tests

- Unit (`src/lib/__tests__/tripPlan.test.ts`): placement inside the stay, after the stay for a 2-day trip when the days are busy, a compatible city, `isRelatedAlternative` rejecting a jet ski for heritage, `getDayKind`.
- End to end (`e2e/catalogue-ux-quality.spec.ts`): placement and unchanged end date, multi-day labels, the extend button, the request button under the total, no overflow, infant pricing, no unrelated alternatives.

## Acceptance round, 16 December 2026

- The layout is now two columns: a catalogue on the left that sticks and scrolls on its own, and the plan on the right. The empty third column, the top conflict banner and the second quote form are removed.
- Each trip has one day selector. Busy days, days the trip does not run and days after the stay are disabled, with the reason given (`dayChoicesFor` in `src/lib/planEdit.ts`).
- Trips from the guest's town come first; other towns are behind a toggle. A trip that does not run during the stay cannot be added.
- Pickup zone, hotel and interests are asked once, in the request form.
- The summary shows the price per person, a party total that names who it covers, the number of trips on request, the VIP comparison per person, and child rates "with your quote".
- The mobile sticky bar is now two lines, which fixes the truncated Polish text.
- Screenshots: `docs/screenshots/acceptance/before/planner-*` and `after/planner-*`.

## Still open

- The under-3 rule per excursion is a demo assumption; see CC-U1 in [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md).
- Placement uses illustrative weekly operating days, not real departures.
