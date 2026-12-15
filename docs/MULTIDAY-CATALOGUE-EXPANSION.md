# Multi-Day Catalogue Expansion

Branch `feature/seasonal-multiday`, 15 December 2026. The five new journeys are **proposed demonstration products**. They are not offered. The operator must approve the routes, hotels, camps, vehicles, meals, dates and prices before any of them goes on sale.

## Totals

| | Before | After |
|---|---|---|
| Records in `data/excursions.json` | 46 | 51 |
| Day excursions in the public catalogue | 40 (incl. four 2-day Sahara trips) | 40 (unchanged) |
| Circuits (3 days or more) | 6 | 11 |
| Routes on the circuits page (2-day trips + circuits) | 10 | 15 |
| Lengths offered | 2, 3, 4, 5, 7 days | 2, 3, 4, 5, 7, 8, 9, 10, 11 days |

There is no 6-day route, so there is no 6-day choice. A link asking for 6 days opens an empty result that leads to a tailor-made request.

## Coverage before the expansion

| Days | Route | Status |
|---|---|---|
| 2 | Sahara Express; Ksar Ghilane & Matmata; Star Wars desert & oases; private desert camp | demo-illustrative, priced |
| 3 | Grand Sahara & Tozeur oases; Sahara camel bivouac trek | demo-illustrative, priced |
| 4 | Berber ksour, Tataouine & Ksar Ghilane; Northern Roman, coral coast & UNESCO | demo-illustrative, priced |
| 5 | Star Wars, UNESCO & grand Tunisia | demo-illustrative, priced |
| 7 | North-to-south grand circuit | demo-illustrative, priced |

## The fourteen candidates

| Candidate from the brief | Decision | Why |
|---|---|---|
| 3-day South & Sahara | Already covered | 3-day Grand Sahara circuit |
| 3-day Three Deserts | Already covered | Same route family as the 3-day Grand Sahara circuit |
| 4-day Grand Desert | Already covered | 4-day Berber ksour circuit |
| 4-day Cap Bon | Already covered | 4-day northern circuit and the Cap Bon day trip; Kerkouane and Kelibia are now also on the 9- and 11-day journeys |
| 5-day Berber | Already covered | 4-day Berber ksour circuit |
| 5-day Star Wars | Already exists | 5-day Star Wars circuit |
| 6-day North | Folded in | The north is covered by the new 9-day UNESCO and 11-day journeys; a 6-day route would duplicate both |
| 7-day Cultural | Already covered | 7-day north-to-south circuit |
| **7-day Sahara camel expedition** | **Added** | Only a 3-day trek existed; a week on foot is a different product |
| **8-day Deep South, ksour & oases** | **Added** | Nothing covered Tataouine, Ksar Ghilane, Douz and the mountain oases together |
| **9-day UNESCO** | **Added** | No route reached all seven mainland UNESCO cultural sites |
| 10-day Grand Tour / 10-day Wonders | **Merged, added once** | Two competitor ten-day tours cover the same ground |
| **11-day coast-to-coast road trip** | **Added** | The longest; adds Tabarka, Bulla Regia, El Kef, Makthar |

## The five proposed journeys

All five start and end at the guest's hotel in one of the six hubs: Monastir, Sousse, Port El Kantaoui, Mahdia, Hammamet, Tunis. Djerba and Zarzis are not hubs. Each has Standard and VIP, both **price on request**. Children's ages follow the site rule (0 to 12). Booking needs at least 14 days' notice and is never instantly confirmed.

| Journey | Route (overnights) | Recommended | Proposed operating season | Map |
|---|---|---|---|---|
| 7-Day Sahara Camel Expedition | Matmata, Douz, four nights in dune camps, Ksar Ghilane | autumn, winter | October to April | schematic (off-road) |
| 8-Day Deep South: Ksour & Oases | El Jem, Matmata, Toujane/Hadada, Tataouine ×2, Ksar Ghilane, Douz camp, Tozeur ×2, Kairouan | autumn, winter, spring | all year, best outside summer | road |
| 9-Day UNESCO Heritage Journey | Kairouan, Makthar, El Kef, Bulla Regia, Dougga, Tunis ×2, Carthage, Cap Bon, Sousse, El Jem | spring, autumn, winter | all year | road |
| 10-Day Grand Tour of Tunisia | Zaghouan, Tunis ×2, Dougga, Kairouan, Sbeitla, Tozeur ×2, Douz camp, Ksar Ghilane, Tataouine, Matmata, El Jem | spring, autumn | all year | road |
| 11-Day Coast-to-Coast Road Trip | Cap Bon, Sidi Bou Saïd, Tunis ×2, Bulla Regia, Tabarka, Dougga, El Kef, Makthar, Kairouan, Sbeitla, Tozeur ×2, Douz camp, Matmata, El Jem | spring, autumn | all year | road |

Each page has a photo gallery, introduction, days and nights, start and end, map, day-by-day plan with checkpoints, highlights, included and excluded, season note, practical notes, Standard/VIP, price or "on request", quote request beside the price, save, compare and "change this journey". Text exists in English and Polish.

Hotels, camps, vehicles and meals are described in general terms only ("a hotel in Tozeur", "a fixed desert camp"). No named partner is claimed.

## Travel times

Road distances and times come from the public OSRM router (`scripts/build-routes.mjs`, cached in `data/routes.json`), per hub. The day plans add 10% to the driving time, a lunch hour, and an arrival time of at least 15:00 on overnight days. Times shown on the site are illustrative.

Daily driving from Monastir, hours:minutes:

| Journey | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 | D10 | D11 | Total km |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 8-day Deep South | 4:11 | 2:16 | 2:45 | 2:54 | 3:06 | 2:30 | 4:16 | 6:02 | | | | 1,528 |
| 9-day UNESCO | 1:10 | 2:51 | 2:08 | 1:58 | 0:20 | 0:48 | 2:30 | 2:14 | 1:56 | | | 1,001 |
| 10-day Grand Tour | 2:52 | 0:49 | 4:49 | 5:13 | 3:44 | 2:31 | 3:01 | 4:00 | 2:18 | 4:08 | | 1,889 |
| 11-day Road Trip | 3:04 | 2:26 | 0:48 | 3:09 | 3:35 | 2:51 | 5:13 | 3:44 | 2:31 | 2:41 | 4:08 | 2,135 |
| 7-day Camel Expedition | ~5:25 | walking about 4:30 a day on days 2 to 6 | | | | | ~5:06 | | | | | estimate |

Notes for the operator:

- The 8-day journey's last day (Tozeur to Kairouan, then the hotel) is the longest at about 6 hours. This is stated on the page. An extra night in Kairouan would shorten it.
- The camel route has no road route. Its map is a schematic and its times are straight-line estimates.

## Sources

Competitor pages were read for route structure, length and season only. No text, photos or prices were copied.

- depart-travel-services.com: `/eng/`, `/tours-en/`, the `tours.` subdomain, `le-grand-tour-de-tunisie-2`, `circuit-sur-mesure`
- xperiencetunisia.com/multidaytours/
- UNESCO World Heritage List, Tunisia (for the seven mainland cultural sites)
- OSRM public routing (OpenStreetMap data) for distances and driving times

Observations: competitors sell 3- to 14-day private tours, list hotels only in general terms, recommend spring and autumn, often skip desert camps from June to September, and usually end long tours in Djerba. Our journeys end back at the guest's hotel instead.

## Pricing assumptions

- Standard and VIP prices stay per person. Where a price exists, VIP is higher than Standard (tested). Child pricing logic is unchanged.
- The five new journeys are on request. No competitor price, supplement, discount or availability was copied or invented.

## What was kept

UX simplification (homepage length, checkout, bottom navigation on mobile), Départ gap work (holiday range, operator credentials), request beside the price, request without saving, plan-your-own and tailor-made kept separate, VIP page, demo mode, noindex.

## Limitations

- No confirmed dates, prices, hotels, camps or vehicles for the five new journeys.
- Photos reuse the existing licensed library (see [ASSET-SOURCES.md](ASSET-SOURCES.md)). There is no new photography.
- The camel route map is schematic.
