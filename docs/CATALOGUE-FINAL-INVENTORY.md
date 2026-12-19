# Catalogue final inventory

Branch `feature/catalogue-ux-quality`, 16 December 2026. Generated from `data/excursions.json` and `data/collections.json`. Every product is a demonstration or proposal; none is a confirmed departure, price or availability.

> **Update, 19 December 2026 (commercial pricing revision):** four products were removed: `private-mediterranean-yacht-charter`, `mediterranean-catamaran-sailing`, `four-day-new-year-in-the-sahara` and `seven-day-sahara-camel-expedition`. The catalogue now has **52** products: **38** excursions and **14** circuits (the circuits page lists 18 routes, with the four two-day trips), and **4** VIP-only products. Rows for the removed products below are kept as history. Prices: see [COMMERCIAL-PRICING-REVISION.md](COMMERCIAL-PRICING-REVISION.md).

## Totals

| | Count |
|---|---|
| Products | **56** |
| Excursions (half-day, full-day, two-day) | **40** |
| Circuits of 3 days or more | **16** (the circuits page lists 20 routes, because it also shows the four two-day trips) |
| New on this branch | 1 circuit (`eight-day-roman-north-west-bizerte-dougga-sbeitla`); `five-day-troglodytes-ksour-and-grand-erg` was removed on 19 December 2026 (see [DJERBA-ZARZIS-REMOVAL.md](DJERBA-ZARZIS-REMOVAL.md)) |
| Circuits with a full day-by-day plan, accommodation and meals | 5 |
| Circuits with the beach-nights option | 4 |
| VIP-only products | 5 |
| Products offered in summer that last 2 days or less | 19 |
| Djerba or Zarzis stops, nights or departures | **0** (unit-tested) |

## Reconciliation of 57, 17 and 21 (acceptance review, 16 December 2026)

- **57 products** in `data/excursions.json`.
- **40 excursions**: 20 half-day or shorter (16 labelled "Half-Day" and 4 labelled "Short"), 16 full-day and 4 two-day Sahara trips, counted by their duration label. Earlier sections of this file used a fixed 5-hour cut-off and counted 17 half-day and 19 full-day trips; the products are the same.
- **17 circuits** of 3 days or more.
- **21 routes on the circuits page**: the 17 circuits plus the 4 two-day Sahara trips, which are sold as short journeys.
- No product was added in the acceptance round. The Djerba/FRAM re-review found no distinct experience missing.

On the circuits page the collections are now *First visit*, *Sahara*, *Heritage*, *Villages* and *Beach*, in an order that follows the travel season (`collectionsForSeason`). The 15 home-page collections below are separate and unchanged.

Every circuit card has its own cover photo. Five long titles were shortened in English and Polish: the two-day Star Wars, the two-day private desert camp, the five-day Star Wars, the eight-day Deep South and the ten-day grand tour.

## The eight product types

| # | Type | What it is | Products |
|---|---|---|---|
| 1 | Half-day excursion | Up to 5 hours, back at the hotel for lunch or the afternoon | 17 |
| 2 | Full-day excursion | One day, hotel to hotel | 19 |
| 3 | Two-day Sahara | One night in the south, from the hubs | 4 |
| 4 | Short circuit | 3 to 5 days, the south or the north | 8 |
| 5 | Long circuit | 7 to 11 days, north to south | 9 |
| 6 | Circuit from your own hotel | The guest keeps their beach room; nights on the road are added | 2 (`eight-day-coast-and-oasis-from-your-hotel`, `eight-day-roman-north-west-bizerte-dougga-sbeitla`) |
| 7 | Circuit + beach nights | Beach nights at a hub hotel after the route, up to 14 days in total, on request | 5 circuits carry the option |
| 8 | VIP private experience | Private car, guide or boat only, no group version | 5 (`two-day-private-desert-camp-starlight`, `private-mediterranean-yacht-charter`, `zaghouan-countryside-farm-culinary-day`, `sahel-family-leisure-centre-session`, `hammamet-medina-nabeul-korba-wetlands`) |

Types 6 to 8 overlap types 1 to 5: they describe how a product is sold, not a separate list. Most excursions and every circuit also have a VIP format beside the Standard one.

## Seasonal strategy

What the site puts first changes with the season; what can be booked does not. The rules are in [SEASONAL-PRODUCT-STRATEGY.md](SEASONAL-PRODUCT-STRATEGY.md).

| Season | Put first | Why |
|---|---|---|
| Summer (June to September) | Half-day and full-day excursions, sea trips, the two-day Sahara | Guests are on a beach holiday and want short trips back to the hotel; the Sahara is very hot |
| Autumn and winter (October to March) | Circuits, the Sahara, Roman sites, the New Year journey | Cooler days suit long drives and desert nights |
| Spring (April and May) | A mix: circuits and full days, the north-west, the new troglodyte programme | Mild weather everywhere |

The 19 summer products of two days or less keep summer search results useful. The two new circuits are recommended outside the peak summer months.

## Products by type

### Half-day excursions (up to 5 h) (17)

| Product | Slug | Length | Best seasons | Formats | Status |
|---|---|---|---|---|---|
| Monastir Ribat, Bourguiba Mausoleum & Old Medina Walk | `monastir-ribat-medina-half-day` | 3.5 h | spring, summer, peak-summer, autumn, winter | Standard + VIP | demo-illustrative |
| El Jem Roman Amphitheatre & Mosaic Museum Half-Day | `el-jem-roman-amphitheatre-half-day` | 5 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Mahdia Fatimid Medina, Skifa El Kahla & Cape Africa Lighthouse | `mahdia-fatimid-medina-cape-africa` | 4 h | spring, summer, peak-summer, autumn | Standard + VIP | demo-illustrative |
| Sahel Coast Wooden Pirate Boat Cruise & Open-Sea Swim | `sahel-pirate-boat-coastal-cruise` | 4 h | summer, peak-summer | Standard | demo-illustrative |
| Mediterranean Catamaran Sailing & Dolphin Watch | `mediterranean-catamaran-sailing` | 2.5 h | summer, peak-summer | Standard + VIP | demo-illustrative |
| Mahdia Traditional Sea Fishing & Cove Swim | `mahdia-traditional-fishing-cove-swim` | 5 h | summer, peak-summer | Standard + VIP | demo-illustrative |
| Sahel Olive Groves & Chott Mariem Quad Bike Safari | `sahel-olive-groves-quad-safari` | 2.5 h | spring, summer, autumn | Standard | demo-illustrative |
| Camel Caravan Sunset Experience & Tabouna Bread Tasting | `camel-caravan-sunset-experience` | 2.5 h | spring, summer, peak-summer, autumn | Standard | demo-illustrative |
| Coastal Horseback Riding Along Sahel Pines & Shoreline | `coastal-horseback-riding` | 2.5 h | spring, summer, autumn | Standard + VIP | demo-illustrative |
| Friguia Animal Park Family Safari & Marine Presentations | `friguia-animal-park-family-safari` | 5 h | spring, summer, peak-summer, autumn | Standard + VIP | demo-illustrative |
| Family Pirate Ship & Calm-Water Snorkeling Morning | `family-pirate-ship-calm-water-snorkeling` | 3.5 h | summer, peak-summer | Standard | demo-illustrative |
| Sahel Family Outdoor Leisure Centre & Tunisian Craft Session | `sahel-family-leisure-centre-session` | 3.5 h | spring, summer, peak-summer, autumn | VIP | sample-unconfirmed |
| Hammamet Kasbah, Nabeul Ceramics & Korba Flamingo Wetlands | `hammamet-medina-nabeul-korba-wetlands` | 5 h | spring, autumn, winter | VIP | sample-unconfirmed |
| Hammamet & Nabeul | `hammamet-nabeul-cap-bon` | 4 h | spring, summer, peak-summer, autumn | Standard + VIP | demo-illustrative |
| Market & Home Cooking in Sousse | `market-to-table-tunisian-home-cooking-class` | 4.5 h | spring, summer, peak-summer, autumn, winter | Standard + VIP | demo-illustrative |
| Buggy Ride through the Olive Groves | `sahel-buggy-offroad-olive-safari` | 3.4167 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Parasailing & Jet Ski at Port El Kantaoui | `mediterranean-watersports-jetski-parasail-bay` | 3.6667 h | summer, peak-summer | Standard + VIP | demo-illustrative |

### Full-day excursions (19)

| Product | Slug | Length | Best seasons | Formats | Status |
|---|---|---|---|---|---|
| El Jem Amphitheatre, Kairouan Great Mosque & Monastir Ribat | `el-jem-kairouan-monastir-heritage` | 9.5 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Sahel Tri-City Heritage: Monastir, Sousse Medina & Port El Kantaoui | `sahel-tricity-monastir-sousse-kantaoui` | 6 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Tunis, Carthage & Sidi Bou Saïd | `tunis-medina-carthage-sidi-bou-said` | 11 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Testour & Dougga | `dougga-testour-heritage-day` | 9.5 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Cap Bon Peninsula: Nabeul Pottery, Kerkouane & Kelibia Fort | `cap-bon-punic-coast-nabeul-kelibia` | 7.5 h | spring, summer, autumn | Standard + VIP | demo-illustrative |
| Kuriat Islands Marine Reserve Boat & Snorkeling Day | `kuriat-islands-sea-escape` | 7.5 h | summer, peak-summer | Standard | demo-illustrative |
| VIP Yacht Day to the Kuriat Islands | `private-mediterranean-yacht-charter` | 7 h | summer, peak-summer | VIP | demo-illustrative |
| Zaghouan Water Temple, Zriba El Oulia Ridge Hike & Takrouna | `zaghouan-zriba-el-oulia-mountain-hike` | 7.5 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Port El Kantaoui, Hergla Cliff, Camel & Quad Coastal Combo | `quad-camel-coastal-hergla-combo` | 5.5 h | spring, summer, autumn | Standard | demo-illustrative |
| Zaghouan Countryside Eco-Farm, Olive Groves & Culinary Heritage | `zaghouan-countryside-farm-culinary-day` | 6.5 h | spring, autumn, winter | VIP | sample-unconfirmed |
| Kairouan Half-Day Discovery | `kairouan-half-day-discovery` | 5.75 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Kairouan & Monastir | `kairouan-monastir-day` | 8.75 h | spring, autumn | Standard + VIP | demo-illustrative |
| El Jem & Monastir | `el-jem-monastir-day` | 6.75 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| El Jem & Kairouan | `el-jem-kairouan-day` | 9 h | spring, autumn, winter | Standard + VIP | demo-illustrative |
| Hergla & Zriba El Oulia | `hergla-zriba-el-oulia` | 7.5 h | spring, autumn | Standard + VIP | demo-illustrative |
| Zriba El Oulia & Zaghouan | `zriba-el-oulia-zaghouan` | 8.75 h | spring, autumn | Standard + VIP | demo-illustrative |
| Carthage & Sidi Bou Saïd | `carthage-sidi-bou-said-half-day` | 8.8333 h | spring, summer, peak-summer, autumn | Standard + VIP | demo-illustrative |
| Dougga, Bulla Regia & Testour | `dougga-bulla-regia-testour-roman-day` | 9 h | spring, autumn | Standard + VIP | demo-illustrative |
| Cap Bon Vineyards & Barbecue Lunch | `bou-argoub-cap-bon-wine-barbecue-day` | 7.8333 h | spring, autumn | Standard + VIP | demo-illustrative |

### Two-day Sahara (4)

| Product | Slug | Length | Best seasons | Formats | Status |
|---|---|---|---|---|---|
| 2-Day Sahara Express: El Jem, Matmata, Douz Dunes & Chott El Jerid | `two-day-sahara-express` | 2 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 2-Day Ksar Ghilane Oasis, Matmata & Berber Ksour | `two-day-ksar-ghilane-matmata` | 2 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 2-Day Star Wars Filming Locations, Tozeur & Mountain Oases | `two-day-star-wars-desert-oases` | 2 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 2-Day VIP Desert Camp & Starlight Experience | `two-day-private-desert-camp-starlight` | 2 days | spring, autumn | VIP | demo-illustrative |

### Multi-day circuits (3 days and more) (17)

| Product | Slug | Length | Best seasons | Formats | Status |
|---|---|---|---|---|---|
| 3-Day Grand Sahara: Douz, Chott El Jerid & the Tozeur Oases | `three-day-grand-sahara-tozeur-oases-circuit` | 3 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 4-Day Berber Villages, Tataouine & Ksar Ghilane | `four-day-berber-ksour-tataouine-ghilane-circuit` | 4 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 4-Day Green North: Dougga, Bulla Regia & the Tabarka Coast | `four-day-northern-roman-coral-coast-unesco-circuit` | 4 days | spring, summer, autumn | Standard + VIP | demo-illustrative |
| 5-Day Grand Tunisia: Star Wars Sites & UNESCO Cities | `five-day-star-wars-unesco-grand-tunisia-circuit` | 5 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 7-Day Tunisia from North to South | `seven-day-north-to-south-grand-circuit` | 7 days | spring, autumn | Standard + VIP | demo-illustrative |
| 3-Day Sahara Walk with Camels & Dune Camps | `three-day-sahara-camel-bivouac-trek` | 3 days | spring, autumn, winter | Standard + VIP | demo-illustrative |
| 7-Day Sahara Camel Expedition | `seven-day-sahara-camel-expedition` | 7 days | autumn, winter | Standard + VIP | sample-unconfirmed |
| 8 Days in the Deep South: Ksour, Dunes and Mountain Oases | `eight-day-deep-south-ksour-and-oases` | 8 days | autumn, winter, spring | Standard + VIP | sample-unconfirmed |
| 9-Day UNESCO Heritage Journey | `nine-day-unesco-heritage-journey` | 9 days | spring, autumn, winter | Standard + VIP | sample-unconfirmed |
| 10-Day Grand Tour of Tunisia | `ten-day-grand-tour-of-tunisia` | 10 days | spring, autumn | Standard + VIP | sample-unconfirmed |
| 11-Day Coast-to-Coast Road Trip | `eleven-day-coast-to-coast-road-trip` | 11 days | spring, autumn | Standard + VIP | sample-unconfirmed |
| 5-Day Authentic Tunisia: Zaghouan, Carthage & Cap Bon | `five-day-authentic-tunisia-zaghouan-carthage-cap-bon` | 5 days | spring, autumn, winter | Standard + VIP · beach nights 1–9 | sample-unconfirmed |
| 8-Day Coast & Oasis from Your Hotel | `eight-day-coast-and-oasis-from-your-hotel` | 8 days | spring, autumn, winter | Standard + VIP · beach nights 1–6 | sample-unconfirmed |
| 11-Day Classic Grand Tour: Cap Bon, Zaghouan & the Oases | `eleven-day-classic-grand-tour-cap-bon-zaghouan` | 11 days | spring, autumn | Standard + VIP · beach nights 1–3 | sample-unconfirmed |
| 4-Day New Year in the Sahara | `four-day-new-year-in-the-sahara` | 4 days | winter | Standard + VIP | sample-unconfirmed |
| 8-Day Roman North-West: Bizerte, Dougga & Sbeitla | `eight-day-roman-north-west-bizerte-dougga-sbeitla` | 8 days | spring, autumn, winter | Standard + VIP · beach nights 1–6 | sample-unconfirmed |

### Collections (15)

- `summer-in-tunisia`: Summer Experiences (9 products)
- `tunisia-beyond-summer`: Tunisia Beyond Summer (6 products)
- `into-the-sahara`: Into the Sahara (4 products)
- `mediterranean-escapes`: Mediterranean Escapes (4 products)
- `through-the-centuries`: Culture & History (6 products)
- `authentic-tunisia`: Authentic Tunisia (5 products)
- `family-adventures`: Family Adventures (4 products)
- `adventure-seekers`: Adventure Seekers (4 products)
- `the-vip-collection`: The VIP Collection (4 products)
- `perfect-for-your-hotel-holiday`: Perfect for Your Hotel Holiday (6 products)
- `best-of-monastir`: Best of Monastir (6 products)
- `tunisia-essentials`: Tunisia Essentials (4 products)
- `short-experiences`: Short Experiences (9 products)
- `multi-day-mainland-circuits`: Multi-day Circuits (6 products)
- `culinary-artisan-tunisia`: Food, Wine & Craft (4 products)
