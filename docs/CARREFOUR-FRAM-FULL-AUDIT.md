# Carrefour and FRAM full audit

Branch `feature/catalogue-ux-quality` (from `feature/carrefour-circuits`), 16 December 2026.
Row-by-row evidence: [COMPETITOR-PRODUCT-MATRIX.md](COMPETITOR-PRODUCT-MATRIX.md). Earlier pass: [CARREFOUR-CATALOGUE-AUDIT.md](CARREFOUR-CATALOGUE-AUDIT.md).

## Summary

| | Count |
|---|---|
| Carrefour Voyages Tunisia product pages opened and read | **46** (all HTTP 200) |
| FRAM Tunisia circuit pages opened and read | **14** (all HTTP 200) |
| Départ Travel Services multi-day pages re-read | **13** (all HTTP 200) |
| Route families across Carrefour and FRAM | **16**, of which **15** distinct itineraries (the two New Year pages differ only in where they start) |
| Pages that differ from another page only by hotel | **19** (10 *Découverte* variants, 5 circuit + beach extension pages, 4 *Combiné* Djerba hotel pages) |
| Pages with an existing adaymore equivalent | **44** (18 same route, 10 accommodation variants, 16 same route once Djerba or the flight is removed) |
| Pages covered by the beach-nights option on an existing circuit | **5** |
| Pages that led to a new programme | **5 pages → 2 new programmes** |
| Pages excluded | **6** (Djerba resort stays or a Djerba departure) |
| adaymore catalogue after this pass | **57 products: 40 excursions (17 half-day, 19 full-day, 4 two-day) and 17 circuits of 3 days or more** |

The earlier review counted 17 unique routes from Carrefour alone. On rereading every page against our own day-by-day plans, two families had been merged too eagerly, and two Carrefour families were really one route sold from two start points. The figures above replace the earlier ones.

## Method

1. The Carrefour Tunisia circuit listing was paged through, then the monthly listings from February to December 2027, to catch seasonal products. All returned the same 46 products.
2. FRAM has no working Tunisia country page (`fram.fr/tunisie/` and `fram.fr/circuit/tunisie/` return 404). The 14 FRAM Tunisia circuits were found through site search and opened one by one.
3. Each page was saved as text. For each, the length, places, each day's plan and the kind of accommodation were noted in our own words, then compared with the day plans of the 21 adaymore products of two days or more.
4. A page was counted as an *existing equivalent* only when the same places come in a workable order with the same kind of nights. Where only the hotel differs, it is an *accommodation variant*. Where the page differs only by a Djerba start, Djerba nights or the flight from France, it is *adapted*.
5. The flight-inclusive retail prices on these pages were not used.

## Deduplication, reassessed

| Family | Earlier decision | Now | Why |
|---|---|---|---|
| *Tunisie, Terre de civilisation millénaires* (Carrefour 717468, FRAM 82770) | Merged with the 4-day northern Roman circuit and the 11-day road trip | **New programme** | No existing product combines Bizerte, the north-west, Sbeitla and El Jem in a hotel-week format with three nights on the road |
| *Sensations dans le sud en 4x4* and *Les Trésors du Sud* (Carrefour 551324, 685322; FRAM 71502) | Merged with the 4-day Berber ksour and the 8-day deep south | **New programme, adapted** | The guest buys the kinds of night: underground house, village guesthouse, nomad camp. No existing route sleeps this way. The Djerba start is replaced by pickup at a hub |
| *Découverte de la Tunisie* (10 Carrefour pages) | One route | One route, ten hotel variants | Confirmed: identical days, different hotels |
| *Balade Tunisienne* + beach extension (5 pages) | Not handled | Beach-nights option on `seven-day-north-to-south-grand-circuit` | The extension is in Djerba; ours adds nights at a mainland hub hotel, up to 14 days in total |

## The two new programmes

Both are **proposed, price on request**. Every hotel, guesthouse and camp is described by kind only, with no name. Neither has a Djerba or Zarzis stop or night; a unit test checks this for every circuit.

### 8-Day Roman North-West: Bizerte, Dougga & Sbeitla (`eight-day-roman-north-west-bizerte-dougga-sbeitla`)

- 8 days / 7 nights. Nights 1 and 5–7 at the guest's own hotel (not included and stated as such); nights on the road in Tabarka, El Kef and Sbeitla.
- Day plan: welcome; Utica, Bizerte and Tabarka; Bulla Regia and Dougga; El Kef, Makthar and Sbeitla; Kairouan and El Jem back to the coast; half day in Monastir and Sousse; free day; departure.
- Beach-night option on nights 1–6 of the coast stay.
- Sources: Carrefour 717468, FRAM 82770.
- New photo: Bizerte old port (Wikimedia Commons, CC BY-SA 4.0, see [ASSET-SOURCES.md](ASSET-SOURCES.md)).

### 5-Day Troglodytes, Ksour & the Grand Erg (`five-day-troglodytes-ksour-and-grand-erg`)

- 5 days / 4 nights: traditional underground house in Matmata; stone guesthouse in the Dahar (Ksar Zammour area); nomad camp in the Grand Erg reached by camel; hotel in Tozeur.
- Day plan: El Jem and Matmata; Tamezret, Toujane, Chenini and Guermessa; Ksar Zammour, Douz and the camel ride; Chott el Jerid, Chebika and Tamerza; Kairouan and back.
- Four-wheel drives with driver-guides, six seats in each. Groups of 2 to 12. Suited to older children. Runs January–May and October–December.
- Sources: Carrefour 685322 and 551324, FRAM 71502.
- New photos: Tamezret village (CC BY-SA 3.0), Ksar Zammour (CC BY-SA 4.0).

All text is original, in English and Polish.

## Djerba and Zarzis

Djerba appears on 21 of the 60 pages: as a start, as beach nights, as a resort stay, or only as the listing category. Zarzis appears on none as a stop.

- Resort stays and the Djerba New Year departure: **excluded** (6 pages).
- Loops that start or end in Djerba: the same villages are reached from the six mainland hubs; the Djerba nights are not reproduced.
- Two Carrefour pages (679147, 747834) are filed under Djerba but never go there; they match the 5-day Authentic Tunisia journey.

Open question CC-C16 in [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md) stays open: whether a Djerba night inside a hub-to-hub loop would ever be acceptable. Nothing is built on that assumption.

## Six-day programmes and 12–14-day circuit + beach

- **Six-day "La Tunisie millénaire"**: not in the Carrefour catalogue on 16 December 2026, including the monthly listings. Other agencies sell programmes under this name; they were not part of this review.
- **Six-day "Découverte de la Tunisie"**: Carrefour sells *Découverte* only as 8 days / 7 nights.
- **12- to 14-day circuit + beach**: five Carrefour pages pair an 8-day circuit with 3–5 Djerba resort nights. adaymore covers this with the beach-nights option on five circuits, at a hub hotel, up to 14 days in total and quoted on request.

## Départ Travel Services

All 13 multi-day pages map to existing products (table in the matrix). Four end in, start from or pass a night in Djerba; those nights are not reproduced. The "3 jours 3 déserts" guesthouse and tent nights informed the night types of the new troglodyte programme.

## Pages not accessible or not found

- `fram.fr/tunisie/` and `fram.fr/circuit/tunisie/`: 404.
- Six-day *La Tunisie millénaire* and six-day *Découverte de la Tunisie*: not found at Carrefour.

No product page that was found failed to load. This audit does **not** claim to cover products that appear only inside a booking engine, products added after 16 December 2026, or other agencies' catalogues.
