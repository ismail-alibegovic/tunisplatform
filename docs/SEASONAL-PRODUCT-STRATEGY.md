# Seasonal Product Strategy

Branch `feature/seasonal-multiday`, 15 December 2026. Demonstration mode. Nothing here is a confirmed operating rule.

## The idea in one paragraph

Holiday guests come in summer: they stay at a beach hotel and want trips that start and end at that hotel. Travellers who come between October and April come for the country: the Sahara, Roman Tunisia, the medinas. The site now changes **what it puts first**, by season. It does not change **what can be booked**. Every excursion and every journey can still be found in every season, with its own operating months.

| Season | Months | Focus | What the homepage puts first |
|---|---|---|---|
| Spring | Mar to May | Balanced | 2 journeys and 2 hotel excursions |
| Summer | Jun | Excursions | 4 hotel excursions: coast, boats, family, half and full days, 2-day Sahara |
| Peak summer | Jul to Aug | Excursions | as summer, shorter and cooler trips first |
| Autumn | Sep to Nov | Journeys | 3 journeys (one of 8 days or more, one of 5 to 7, one of 2 to 4) and 1 excursion |
| Winter | Dec to Feb | Journeys | as autumn |

Long journeys are not hidden in summer. They are simply not on the summer homepage list. The circuits page, the menu and the "Circuits" side of the homepage split stay the same all year.

## Four different things that must not be confused

| Term | Meaning on the site | Who decides |
|---|---|---|
| **Recommended season** | The months we suggest for a route (cooler Sahara, open sites). Shown as "Best in". | Marketing, from climate data. Operator to confirm. |
| **Operating season** | Months in which a trip runs at all (`availableSeasons`, `operatingMonths`). The 7-day camel expedition is set to October to April. | **Operator.** For the five proposed journeys these are proposals. |
| **Customer dates** | The holiday dates a guest types in the catalogue ("Holiday starts / ends"). | The guest. |
| **Commercial availability** | Whether a departure can actually be sold on a date. | **Operator.** The site never states it for a proposed journey: these show "Price on request" and lead to a quote request. |

## How the season is chosen

The rule is in `resolveTravelSeason` in [src/lib/seasonalStrategy.ts](../src/lib/seasonalStrategy.ts):

1. A season the guest picked on the homepage. It is remembered on that device (`adaymore_travel_season_v1`).
2. Otherwise, holiday dates typed in the excursion catalogue (`adaymore_travel_dates_v1`). Typing new dates clears an earlier manual choice, and the tab shows "your dates".
3. Otherwise, today's month. The tab shows "now".

The homepage is one page. The season planner and the order of the two "hotel / journey" cards change with the season. There are no separate seasonal homepages, and no section was added back.

## Where the seasonal emphasis appears

| Place | Change |
|---|---|
| Homepage, "When are you coming?" | Season tabs pick the trips, the headline line ("The season for journeys…") and the main button. In autumn and winter the button leads to `/circuits?season=…`; in summer to `/tours?city&season`. |
| Homepage, hotel / journey split | In autumn and winter, when the guest picked a season or gave dates, the journey card comes first. |
| Circuits page | A "Best in" season choice, and a note on each card when a date is entered ("Best time for your date" or "Runs on your date"). |
| Excursion catalogue | Unchanged; its season filter already existed. |

## What still needs a decision

See "Seasonal emphasis and longer journeys" in [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md).

## Known limits

- The hero photo and the "Handpicked" and theme rails are the same all year. Making them seasonal would need seasonal photography.
- The season is read in the browser, so the server-rendered page shows spring for a moment before switching to the guest's season.
- The climate figures are typical values, not forecasts.
