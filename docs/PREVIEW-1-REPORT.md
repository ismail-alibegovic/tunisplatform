# Preview 1: packages and booking

Superseded by `PREVIEW-2-REPORT.md`.

Branch `claude/quirky-archimedes-jqhupy`, checked on 22 December 2026 against a
production build on this branch. Bookings, payment, e-mails, indexing and the
domain stay in demo mode.

## What changed for the guest

- The homepage leads with the packages: headline offer, "See the packages" as
  the main action, and all packages from the coast or from Djerba with price,
  normal price and saving.
- A package is booked on its own page: town, holiday dates and party, then
  contact, hotel and note on one screen. Its excursions cannot be changed. An
  old `?package=` link to the planner leads to the package page.
- Plan your own stays separate, at normal prices. A plan with the same
  excursions as a package links to that package.
- Children up to 12 pay half, everywhere.
- A shared departure needs 4 people in total. It is written where guests book,
  with what happens below 4: a supplement or cancellation.
- The hotel can follow later in every request, also in the excursion checkout,
  which used to refuse an empty hotel field.
- Contact details stay typed while the guest moves between pages, until the page
  is reloaded. Nothing personal is stored for this.
- On a phone, Back closes the booking sheet and stays on the page.
- On a laptop, a Circuit keeps its total and button on screen. They used to
  appear only near the end of the page.
- Three supplier titles say VIP instead of Private.

## Browser tests

Chromium, whole suite, on the production build. Before this work 222 of 236
passed. The last full run passed 254 of 255; the one failure was a race in the
image check, fixed after it and passing on its own. Unit tests: 422 passed.
The 14 old failures, each now passing:

| Test | Kind | Cause and change |
|---|---|---|
| i18n-vip 10-11 and 21 | Defect | A Polish title said "Prywatna wycieczka". Titles now say VIP. |
| acceptance, Djerba prices | Outdated | Our Djerba excursions got prices, so none asks for a quote. The test now looks at the whole Djerba list. |
| catalogue-ux-quality, two Djerba tests | Outdated | Circuits from Djerba joined the offer. The test now checks that only those name the island and start there. |
| djerba, list (en, pl) | Outdated | The list was fixed at 18; the offer now has 38. The test reads the current offer. |
| home-booking, circuits and excursions (en, pl) | Outdated | Counted our own trips without the supplier's. |
| journeys, circuits by length (en, pl) | Outdated | The same, and a six-day Circuit now exists. |
| header-fit with a plan | Unstable | Sixty page loads in one test ran out of time. One load per language, every width. |
| holiday-range | Unstable | Typed a date before the page was interactive. |
| trip-paths, VIP and planner links | Unstable | Failed once under load, passed in both later runs. Not changed. |

Three more tests acted before the page was interactive and now wait for it: the
map's return time, the proposed Circuit request, and the image check.

Not run: WebKit and the iPhone project, because this environment has Chromium
only. Phone sizes were checked in Chromium. Map tiles are blocked here, so the
map background was not seen.

## Waiting for the operator

- The supplement when fewer than 4 people are booked.
- The package discounts, still marked as proposed.
