# Supplier inventory: Tours sans soucis on GetYourGuide (410907)

Checked on 21 December 2026. The data is in `data/supplier-inventory.json`; the tables
below are written from it, and `src/lib/__tests__/supplierInventory.test.ts` checks both.
Everything after "Earlier reviews" is history and no longer describes the site.

## Coverage

| What | Number |
|---|---|
| Cards shown by the supplier page | 65 |
| Unique IDs on those cards (t1054570 has two cards) | 64 |
| Seen earlier, gone on the check date (t1175598) | 1 |
| **IDs with a decision** | **65** |
| New product | 8 |
| Linked with existing | 28 |
| Variant of existing | 2 |
| Waits for the operator | 6 |
| Not for sale | 21 |

8 + 28 + 2 + 6 + 21 = 65.

How it was read: the supplier page was loaded twice in a normal browser and gave the same
65 cards both times. Programmes come from the export of 50 listings. The detail pages of
the other 15 answered 403; the block was not worked around, so for those rows only the card is
known and the cells say "not readable".

The offer belongs to another company. It was used to find products and compare prices. No
text or photo was copied, and no row means that the operator has agreed to sell the trip.
Departure times are not recorded as ours for any of them.

### New product (8)

| Listing | Title at the source | Kind | Departs from | Duration | Main stops | Included | Not included | Source price | Unconfirmed at the source | Adaymore product | Reason or question |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [t1068236](https://www.getyourguide.com/en-gb/djerba-l302/from-djerba-to-the-desert-day-trip-by-quad-bike-and-camel-with-sunset-t1068236/) | 4x4 Safari in Ksar Ghilane: Dunes, Oasis & Camel included | 4x4 day | Djerba | 12 hours | Ksar Hallouf, Ksar Ghilane oasis and hot spring, camel ride | hotel transfer, 4x4 with driver, local guide, camel ride | drinks, quad | €84 (promo €76) per person | price for our guests, departure time | `djerba-ksar-ghilane-hallouf-camel-day` | Ksar Hallouf and an included camel ride set it apart from the Matmata 4x4 day. |
| [t1051141](https://www.getyourguide.com/en-gb/tataouine-l143184/desert-adventure-2-days-in-a-private-4x4-and-a-magical-night-under-the-stars-t1051141/) | Sahara Dream Tour: Sunset, Matmata, Tataouine & Star Wars World in a 4x4 | 4x4 day | Djerba | 12 hours | Ksar Hadada, a cave village, Ksar Ghilane oasis and hot spring, desert sunset | hotel transfer, vehicle, guide, lunch in Ksar Hadada, dinner | drinks, camel ride, quad | €99 (promo €64) per person | price for our guests, departure time | `djerba-ksar-ghilane-oasis-dinner-4x4-day` | Twelve hours with lunch, the oasis and dinner; no published trip has all three. |
| [t1514286](https://www.getyourguide.com/en-gb/tataouine-governorate-l143185/day-trip-to-tataouine-chenini-and-tour-of-djerba-the-must-sees-t1514286/) | Day trip to Tataouine, Chenini and tour of Djerba: the must-sees | day trip | Djerba | 1 day | Ksar Hadada, Chenini, Guellala, El Ghriba, Houmt Souk | hotel transfer, vehicle, guide, lunch, Ksar Hadada and synagogue entry | drinks, local guide in Chenini | €59 (promo €44) per person | price for our guests, departure time | `djerba-tataouine-and-island-highlights-day` | Joins the mainland villages and the island in one day. |
| [t1355021](https://www.getyourguide.com/en-gb/tozeur-l115147/in-the-footsteps-of-star-wars-in-tunisia-3-day-tour-from-djerba-t1355021/) | In the footsteps of Star Wars in Tunisia: 3-day tour from Djerba | three-day circuit | Djerba | 3 days | Tataouine ksour, Chenini, Ksar Ghilane camp, Tozeur, Chebika, Tamerza, Ong Jemel, Matmata, Toujane | vehicle, licensed guide, camp night, night in Tozeur, 3 lunches, 2 dinners, 2 breakfasts | drinks, quad, camel ride | €299 per person | price for our guests, departure time | `djerba-star-wars-three-day-circuit` | The first three-day circuit from Djerba. |
| [t809885](https://www.getyourguide.com/en-gb/djerba-midun-l219564/desert-safari-3-days-2-nights-4x4-quad-camel-experience-t809885/) | Desert Safari 3 Days: 2 Nights, 4x4, Quad & Camel Experience | three-day circuit | Djerba | 3 days | Chahbania, Chenini, Ksar Ghilane camp, Matmata, sands near Douz, Tamezret, Toujane | transport, guide, tent camps, all meals | drinks, quad, camel ride | €350 (promo €280) per person | price for our guests, departure time | `djerba-desert-camps-three-day-circuit` | Two tent nights. The title counts the quad and camel ride in, the list of extras does not, so it is on request. |
| [t1054570](https://www.getyourguide.com/en-gb/djerba-l302/djerba-cooking-class-and-tasting-with-a-local-t1054570/) | Cooking class and food tasting with a local | cooking class | Djerba | 3 hours | a family home on the island | hotel transfer, cooking with a local host, the meal, tea | extra drinks, tips | €48 per person | price for our guests, departure time | `djerba-home-cooking-class` | Nothing like it was published from Djerba. The address is not known, so there is no map. |
| [t1058293](https://www.getyourguide.com/en-gb/tunis-l304/from-hammamet-day-in-tunis-medina-sidi-bou-said-lunch-t1058293/) | Carthage and Sidi Bou Saïd at dusk from Tunis, Hammamet and Sousse | evening trip | Tunis, Hammamet, Sousse | 6 hours | Carthage, Sidi Bou Said at sunset | transport, local guide, free time | Carthage entry, tips | €45 per person | price for our guests, departure time | `carthage-sidi-bou-said-at-dusk` | An evening trip; the published half day runs in daylight. |
| [t1058355](https://www.getyourguide.com/en-gb/tunis-l304/berber-takrouna-zriba-el-alia-excursion-from-tunis-or-hammamet-t1058355/) | Takrouna & Zriba El Alia Berber Day Trip from Tunis or Hammamet | day trip | Tunis, Hammamet | 4 hours - 1 day | Takrouna, Zriba El Oulia | hotel transfer, vehicle, certified local guide, lunch, entry fees | drinks, tips | €76 per person | price for our guests, departure time | `takrouna-zriba-el-oulia-lunch-day` | No published trip joins these two villages with lunch. |

### Linked with existing (28)

| Listing | Title at the source | Kind | Departs from | Duration | Main stops | Included | Not included | Source price | Unconfirmed at the source | Adaymore product | Reason or question |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [t804696](https://www.getyourguide.com/en-gb/adjim-l219512/full-day-star-wars-jeep-safari-ksar-ghilane-matmata-t804696/) | Full-Day Star Wars Jeep Safari: Ksar Ghilane & Matmata | 4x4 day | Djerba | 1 day | Tamezret, Matmata, Ksar Ghilane, Toujane | transport, guide, lunch, Sidi Driss entry | drinks, camel ride, quad | €69 (promo €59) per person | price for our guests, departure time | `djerba-ksar-ghilane-matmata-jeep-day` | Same programme as the published 4x4 day. |
| [t1058220](https://www.getyourguide.com/en-gb/djerba-l302/djerba-ksar-ghilane-2-days-1-night-in-a-private-tent-and-a-berber-show-t1058220/) | Djerba–Ksar Ghilane: 2-day Sahara adventure, Berber cave night | two-day trip | Djerba | 2 days | Chenini, Ksar Hadada, Matmata, Toujane, night in a cave room | vehicle, guide, cave room, dinner, breakfast, 2 lunches | drinks, camel ride, quad | €138 (promo €104) per person | price for our guests, departure time | `djerba-south-tunisia-two-day` | Same programme as the published two-day trip with a cave night. |
| [t869054](https://www.getyourguide.com/en-gb/midoun-l126473/djerba-crocodile-park-museum-tour-with-hotel-pick-up-t869054/) | Djerba Crocodile Park & Museum Tour with Hotel Pick-up | island half day | Djerba | 2.5 hours | crocodile park, Lalla Hadria museum | park and museum entry, hotel transfer, local assistance | tips | €24 per person | price for our guests, departure time | `djerba-crocodile-park-heritage-museum` | Same programme. The operator set EUR 45, which stays. |
| [t875556](https://www.getyourguide.com/en-gb/tozeur-l115147/from-djerba-2-day-tour-to-tozeur-the-mountain-oasis-matmata-t875556/) | 2-Day Tour to Tozeur, the Mountain Oasis Matmata | two-day trip | Djerba | 2 days | Matmata, Douz, Chott el Djerid, Tozeur, Chebika, Tamerza, Mides, Mos Espa, Ong Jemel | transport, guide, hotel in Tozeur, breakfast, 2 lunches, dinner | drinks, tips | €129 per person | price for our guests, departure time | `djerba-tozeur-matmata-douz-two-day` | Same programme as the published two-day trip to Tozeur. |
| [t812375](https://www.getyourguide.com/en-gb/chenini-l143183/djerba-full-day-tour-to-tataouine-chenini-villages-t812375/) | Tour to Tataouine, Chenini, Star Wars & ksours | day trip | Djerba | 9 hours | Roman causeway, salt lake, Ksar Hadada, Ksar Ouled Soltane, Chenini, desert sunset | hotel transfer, guide, lunch, two ksar entries | drinks, tips | €59 (promo €45) per person | price for our guests, departure time | `djerba-tataouine-chenini-berber-villages-day` | Same route as the published Tataouine and Chenini day. |
| [t805773](https://www.getyourguide.com/en-gb/houmt-souk-l142890/discover-djerba-s-hidden-gems-half-day-island-adventure-t805773/) | Discover Djerba's Hidden Gems: Half-Day Island Adventure | island half day | Djerba | 4 hours | El Ghriba, Djerbahood, Guellala pottery and museum, Houmt Souk | transport, guide, museum entry | drinks, tips | €35 per person | price for our guests, departure time | `djerba-hidden-gems-half-day` | Same programme as the published island half day. |
| [t1068195](https://www.getyourguide.com/en-gb/houmt-souk-l142890/explore-djerba-differently-cultural-and-berber-tour-private-excursion-t1068195/) | Explore Djerba Differently: Cultural and Berber Tour | island day | Djerba | 1 day | not readable | not readable | not readable | €49 per person | stops, included, excluded, departure time | `djerba-cultural-and-berber-heritage-day` | Same island day. The operator set EUR 35 without the crocodile park, which stays. |
| [t875481](https://www.getyourguide.com/en-gb/matmata-l142646/sahara-adventure-douz-matmata-toujane-from-djerba-by-jeep-t875481/) | Sahara Adventure: Douz, Matmata & Toujane from Djerba by jeep | 4x4 day | Djerba | 1 day | Tamezret, Douz, Matmata, Toujane | hotel transfer, lunch, guide, Sidi Driss entry | drinks, camel ride, quad | €59 (promo €50) per person | price for our guests, departure time | `djerba-douz-matmata-toujane-jeep-day` | Same programme as the published Douz day. |
| [t1135393](https://www.getyourguide.com/en-gb/matmata-l142646/matmata-toujane-and-the-mareth-museum-between-history-and-berber-traditions-t1135393/) | Matmata, Toujane and Star Wars: between history and Berber traditions | day trip | Djerba | 8 hours | not readable | not readable | not readable | €64 (promo €45) per person | stops, included, excluded, departure time | `djerba-matmata-toujane-berber-day` | Same route as the published Matmata and Toujane day. The link of the listing also names the Mareth museum; ask before adding it. |
| [t1378045](https://www.getyourguide.com/en-gb/houmt-souk-l142890/djerba-night-walk-sunset-souks-street-food-experience-t1378045/) | Djerba Night Walk: Sunset, Souks & Street Food Experience | evening walk | Djerba | 4 hours | Houmt Souk old town, rooftop, street-food stops | hotel transfer, driver, local assistant, mint tea, tasting | licensed guide, extra drinks | €29 per person | price for our guests, departure time | `djerba-houmt-souk-night-walk-street-food` | Same evening walk through Houmt Souk. |
| [t1067404](https://www.getyourguide.com/en-gb/guellala-l218363/cultural-immersion-in-djerba-introduction-to-pottery-museum-berber-sunset-t1067404/) | Introduction to Pottery, Museum and Berber Sunset | craft and museum | Djerba | 4 hours | not readable | not readable | not readable | €48 per person | stops, included, excluded, departure time | `djerba-guellala-pottery-museum-sunset` | Same pottery, museum and sunset afternoon. |
| [t1150153](https://www.getyourguide.com/en-gb/tataouine-governorate-l143185/lac-sale-and-douirette-nature-culture-adventure-in-the-heart-of-tunisia-t1150153/) | Lac Salé and Douirette: Nature & Culture Adventure in the Heart of Tunisia | day trip | Djerba | 9 hours | salt lake, Douiret | transport, guide, photo stops | food, drinks | €65 per person | price for our guests, departure time | `djerba-lac-sale-douiret-berber-day` | Same route. The listing leaves food out, so lunch is not promised. |
| [t813882](https://www.getyourguide.com/en-gb/djerba-l302/from-djerba-sunset-sunrise-desert-tour-with-tent-night-t813882/) | 2-Day Sahara Desert Tour, 4x4 trip & Overnight Desert Camp. | two-day trip | Djerba | 2 days | salt lake, Chenini, Ksar Ghilane camp, Matmata | 4x4, guide, tent camp, 2 lunches, dinner, breakfast, water | camel ride, quad, drinks | €124 (promo €105) per person | price for our guests, departure time | `djerba-sahara-camp-overnight-4x4` | Same tent night at Ksar Ghilane. |
| [t804674](https://www.getyourguide.com/en-gb/ksar-ghilane-l142645/djerba-ksar-ghilane-tataouine-chenini-desert-tour-t804674/) | Sunset, Matmata, Tataouine & Star Wars by 4x4 | 4x4 evening | Djerba | 10 hours | Ksar Hadada, Guermessa, desert sunset | transport, guide, dinner, visits | drinks, camel ride, quad | €79 per person | price for our guests, departure time | `djerba-ksar-ghilane-sunset-4x4` | Same evening route. The highlights also name Ksar Ghilane and Sidi Driss, but the programme gives no stop there, so neither is promised. |
| [t1514241](https://www.getyourguide.com/en-gb/tataouine-governorate-l143185/half-day-trip-to-tataouine-and-chenini-from-djerba-or-zarzis-t1514241/) | Half-day trip to Tataouine and Chenini from Djerba or Zarzis | half day | Djerba | 6 hours | salt lake, dunes, Tataouine, Ksar Hadada, Chenini | hotel transfer, vehicle, licensed guide | food, drinks | €39 (promo €35) per person | price for our guests, departure time | `djerba-tataouine-chenini-half-day` | Same six-hour route. The Zarzis pickup is not offered. |
| [t871495](https://www.getyourguide.com/en-gb/djerba-l302/chenini-tataouine-berber-villages-and-desert-sunset-t871495/) | Chenini & Tataouine: Berber villages and sunset in the desert | evening trip | Djerba | 8 hours | Sebkhet el Melah, Ksar Hadada, Chenini, desert sunset | hotel transfer, guide, Ksar Hadada entry, dinner | drinks, camel ride | €55 per person | price for our guests, departure time | `djerba-tataouine-chenini-sunset-dinner` | Same evening with dinner. |
| [t1134738](https://www.getyourguide.com/en-gb/guermassa-l244026/from-djerba-visit-to-3-tataouine-deserts-star-wars-berber-villages-t1134738/) | From Djerba, visit to 3 deserts of Tataouine, Star Wars & Berber villages | day trip | Djerba | 10 hours | Ksar Hadada, Guermessa, Douiret, Ksar Ouled Soltane, Chahbania | hotel transfer, driver, lunch, visits | drinks, tips | €52 (promo €44) per person | price for our guests, departure time | `djerba-three-deserts-tataouine-day` | Same three-deserts route. |
| [t869586](https://www.getyourguide.com/en-gb/chenini-l143183/djerba-star-wars-tour-to-tataouine-chenini-matmata-t869586/) | Star Wars Tour to Tataouine, Chenini & Matmata | private day | Djerba | 11 hours | Ksar Ouled Soltane, Chenini, Ksar Hadada, Hotel Sidi Driss | hotel transfer, guide, lunch, three entries | drinks, tips | €220 per group up to 2 | price for our guests, departure time | `djerba-star-wars-tataouine-matmata-private` | Same private loop. The price is for a group of two, so ours is on request. |
| [t873361](https://www.getyourguide.com/en-gb/hammamet-l303/from-djerba-star-wars-desert-adventure-sunset-and-a-night-in-a-tent-t873361/) | From Hammamet, Sousse & Tunis: 2-Day Sahara Express to Douz & Tozeur | two-day trip | Hammamet, Sousse, Tunis | 2 days | Kairouan, Matmata, Douz camp, Tozeur, Chebika | hotel transfer, vehicle, tent night, guide, breakfast, 2 lunches, dinner | drinks, tips | €99 per person | price for our guests, departure time | `two-day-sahara-express` | Same kind of two-day Sahara trip. EUR 99 buys transport only, so it is not compared with ours. |
| [t874709](https://www.getyourguide.com/en-gb/tunis-l304/from-tunissousse-medina-carthage-sidi-boussaid-tour-t874709/) | From Tunis/Sousse: Medina, Carthage, Sidi Bou Saïd Tour | day trip | Tunis, Sousse | 8 hours - 1 day | Tunis medina, Carthage, Sidi Bou Said | hotel transfer, van, guide and lunch by option | Carthage and Bardo entry, drinks | €39 per person | price for our guests, departure time | `tunis-medina-carthage-sidi-bou-said` | Same three stops. The operator's EUR 50 stays. |
| [t1058311](https://www.getyourguide.com/en-gb/hammamet-l303/from-hammamet-carthage-sidi-bou-said-half-day-discovery-tour-t1058311/) | Carthage & Sidi Bou Said – Half-day discovery tour | half day | Hammamet, Sousse, Tunis | 4 - 4.5 hours | Carthage, Sidi Bou Said | transport, certified guide, free time | Carthage entry, food | €39 (promo €27) per person | price for our guests, departure time | `carthage-sidi-bou-said-half-day` | Same half day. The operator's EUR 32 and EUR 45 stay. |
| [t1135500](https://www.getyourguide.com/en-gb/yasmine-hammamet-l231119/excursion-to-the-colosseum-of-el-jem-guided-tour-from-hammamet-sousse-tunis-t1135500/) | Excursion to the Colosseum of El Jem: Guided tour from Hammamet, Sousse, Tunis | half day | Hammamet, Sousse, Tunis | 4 hours | El Jem amphitheatre, museum by option | transport, driver, ticket and guide by option | drinks, tips | €29 per person | price for our guests, departure time | `el-jem-roman-amphitheatre-half-day` | Same visit to the amphitheatre. Our entry ticket is not confirmed. |
| [t873790](https://www.getyourguide.com/en-gb/kairouan-l2211/from-tunis-to-the-gates-of-the-sahara-tozeur-and-douz-t873790/) | From Tunis to the Gates of the Sahara: Tozeur and Douz in 3 days | three-day circuit | Tunis | 3 days | El Jem, Matmata, Douz camp, Tozeur, Chebika, Tamerza, Ong Jemel, Kairouan | transport, guide, drivers, camp night, hotel in Tozeur, full board, entries, 4x4 tour | drinks, quad, camel ride | €550 per person | price for our guests, departure time | `three-day-grand-sahara-tozeur-oases-circuit` | Same three-day loop from the north. |
| [t1353618](https://www.getyourguide.com/en-gb/kairouan-l2211/tunisia-2-days-1-night-in-the-desert-kairouan-matmata-ksar-ghilane-tataouine-t1353618/) | 2-day Sahara tour: night in the desert, Matmata and Ksar Ghilane | two-day trip | Tunis, Kairouan | 2 days | not readable | not readable | not readable | €129 (promo €97) per person | stops, included, excluded, departure time | `two-day-ksar-ghilane-matmata` | Same two-day trip by its title and link. Whether it can leave from Tunis is a question for the operator. |
| [t1365297](https://www.getyourguide.com/en-gb/tunisia-l169186/full-tour-of-djerba-heritage-villages-street-art-and-traditions-t1365297/) | Full tour of Djerba: heritage, villages, street art and traditions | island day | Djerba | 8 hours | not readable | not readable | not readable | €29 per person | stops, included, excluded, departure time | `djerba-cultural-and-berber-heritage-day` | A second listing of the island day. |
| [t1135082](https://www.getyourguide.com/en-gb/djerba-l302/from-djerba-star-wars-and-sunset-in-the-tataouine-desert-t1135082/) | Star Wars, Tataouine, Berber and Nomad Chenini | day trip | Djerba | 8.5 hours | Ksar Hadada, Ksar Ouled Soltane, Guermessa, Chenini, rocky and sandy desert | hotel transfer, vehicle, guide, lunch | tips | €60 (promo €45) per person | price for our guests, departure time | `djerba-three-deserts-tataouine-day` | The same villages and deserts as the three-deserts day. |
| [t813684](https://www.getyourguide.com/en-gb/ksar-ghilane-l142645/tataouine-chenini-star-wars-locations-tour-t813684/) | Tataouine & Chenini: Mythical Star Wars Locations Tour | day trip | Djerba | 9 hours | Tataouine, Chenini, Ksar Hadada, ksour | transport, guide, lunch, entries | drinks, tips | €49 (promo €44) per person | price for our guests, departure time | `djerba-tataouine-chenini-berber-villages-day` | A second listing of the Tataouine and Chenini day. |
| [t817137](https://www.getyourguide.com/en-gb/djerba-l302/2-day-desert-adventure-ksar-ghilane-matmata-from-djerba-t817137/) | Sahara Escape: Ksar Ghilane & Matmata with Camp Night | two-day trip | Djerba | 2 days | salt lake, Tataouine, Chenini, Ksar Ghilane camp, Matmata | transport, guide, camp night, full board | drinks, quad, camel ride | €129 (promo €103) per person | price for our guests, departure time | `djerba-sahara-camp-overnight-4x4` | The same camp trip with the days in another order. |

### Variant of existing (2)

| Listing | Title at the source | Kind | Departs from | Duration | Main stops | Included | Not included | Source price | Unconfirmed at the source | Adaymore product | Reason or question |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [t1051007](https://www.getyourguide.com/en-gb/tataouine-l143184/djerba-tataouine-chenini-4x4-desert-private-tour-lunch-t1051007/) | Tataouine & Chenini 4x4 Desert Private Tour & Lunch | private 4x4 day | Djerba | 8.5 hours | Chenini, Ksar Hadada, Ksar Ouled Soltane | hotel pickup, lunch, guide | drinks, tips | €270 per group up to 3 | price for our guests, departure time | `djerba-tataouine-chenini-berber-villages-day` | Kept as the private option djb-tataouine-priv, on request, because the price is for a group of three. |
| [t875987](https://www.getyourguide.com/en-gb/djerba-l302/djerba-zarzis-desert-bivouac-camel-ride-star-wars-adventure-t875987/) | Djerba & Zarzis: Desert Bivouac, Camel Ride & Star Wars Adventure | private two-day trip | Djerba, Zarzis | 2 days | not readable | not readable | not readable | €400 (promo €320) per group up to 2 | stops, included, excluded, departure time | `djerba-sahara-camp-overnight-4x4` | Kept as the private option djb-camp-2day-priv, on request, because the price is for a group of two. No Zarzis pickup. |

### Waits for the operator (6)

| Listing | Title at the source | Kind | Departs from | Duration | Main stops | Included | Not included | Source price | Unconfirmed at the source | Adaymore product | Reason or question |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [t1536147](https://www.getyourguide.com/en-gb/matmata-l142646/from-hammamet-sousse-tunis-oasis-sahara-matmata-jewels-of-the-south-in-one-day-t1536147/) | From Tunis, Hammamet and Sousse: Express safari to Ksar Ghilane & Matmata | long day trip | Sfax meeting point | 1 day | Ksar Ghilane, Matmata | transport, licensed guide, lunch, visits | drinks, camel ride, quad | €59 per person | price for our guests, departure time | none | The title names Tunis, Hammamet and Sousse, but guests meet in Sfax, which is not one of our towns. Can it leave from hotels, and how long is the day? |
| [t1051058](https://www.getyourguide.com/en-gb/houmt-souk-l142890/djerba-in-1-day-island-tour-authentic-sites-crocodile-park-t1051058/) | Djerba in 1 day: island tour, authentic sites & Crocodile Park | island day | Djerba | 8 hours | Houmt Souk, Djerbahood, pottery workshop, crocodile park | hotel transfer, guide, pottery and park entry, lunch | drinks, tips | €60 (promo €42) per person | price for our guests, departure time | none | At EUR 60 it conflicts with the set prices of EUR 35 and EUR 45. Is a day with the park and lunch for sale, and at what price? |
| [t876561](https://www.getyourguide.com/en-gb/tozeur-l115147/6-days-of-thrills-jeep-adventure-to-the-heart-of-the-desert-t876561/) | 6 Days of Thrills: Jeep Adventure to the Heart of the Desert | six-day circuit | Djerba | 6 days | not readable | not readable | not readable | €1820 per group up to 2 | stops, included, excluded, departure time | none | No programme could be read, and the price is for a group of two. Is it for sale, and what is the day-by-day plan? |
| [t1378063](https://www.getyourguide.com/en-gb/tunisia-l169186/djerba-seafood-experience-beachfront-fish-seafood-tasting-lunch-or-dinner-t1378063/) | Fish and seafood lunch or dinner by the sea | restaurant meal | Djerba | 2.5 hours | a seafood restaurant by the sea | hotel transfer, starters, seafood menu | tips | €39 per person | price for our guests, departure time | none | A meal, not an excursion. Is it for sale, and in which restaurant? |
| [t1150159](https://www.getyourguide.com/en-gb/hammamet-l303/sheherazade-dinner-show-in-hammamet-with-hotel-transfer-t1150159/) | Sheherazade Dinner Show in Hammamet with Hotel Transfer | dinner show | Hammamet | 3 hours | not readable | not readable | not readable | €75 per person | stops, included, excluded, departure time | none | Only the card could be read. Is it for sale, and what does the ticket include? |
| [t1375199](https://www.getyourguide.com/en-gb/zarzis-l189209/zarzis-and-hessi-jerbi-paradise-beaches-lunch-included-t1375199/) | Zarzis and Hessi Jerbi: paradisiacal beaches & lunch included | beach day | Djerba | 7 hours | Zarzis, Hessi Jerbi beach, short boat ride | hotel transfer, boat ride, beach, lunch | drinks, tips | €59 per person | price for our guests, departure time | none | It goes to Zarzis, which is switched off, and includes a boat. Should it be offered to guests on Djerba? |

### Not for sale (21)

| Listing | Title at the source | Kind | Departs from | Duration | Main stops | Included | Not included | Source price | Unconfirmed at the source | Adaymore product | Reason or question |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [t811692](https://www.getyourguide.com/en-gb/djerba-l302/pirate-boat-trip-in-djerba-adventure-to-flamingo-island-t811692/) | Pirate Boat Trip in Djerba – Adventure to Flamingo Island | boat trip | Djerba | 7 hours | Flamingo Island | transport, boat, lunch, entertainment | drinks, tips | €20 (promo €18) per person | price for our guests, departure time | none | Boat trip: a proposal only, until the operator approves boats from Djerba. |
| [t869617](https://www.getyourguide.com/en-gb/blue-lagoon-el-haddad-l223672/luxury-catamaran-sailing-crystal-clear-swimming-in-djerba-t869617/) | Luxury Catamaran Sailing & Crystal-Clear Swimming in Djerba | boat trip | Djerba | 3 hours | open sea | hotel transfer, water, fruit | tips | €70 per person | price for our guests, departure time | none | Catamaran: a proposal only, until the operator approves boats from Djerba. |
| [t1353415](https://www.getyourguide.com/en-gb/midoun-l126473/djerba-sunset-cruise-tour-dolphin-watching-drinks-t1353415/) | Sunset cruise tour, dolphin watching + drinks | boat trip | Djerba | 3.5 hours | coast by Borj el Kebir | boat, soft drinks, fruit, insurance, hotel transfer | tips | €89 per person | price for our guests, departure time | none | Sunset boat: a proposal only, until the operator approves boats from Djerba. |
| [t1346718](https://www.getyourguide.com/en-gb/djerba-l302/djerba-half-day-boat-trip-dolphin-watching-swimming-and-lunch-t1346718/) | Half-day boat trip, dolphin watching, swimming and lunch | boat trip | Djerba | 5 hours | open sea | boat, lunch, insurance, hotel transfer | extra drinks, tips | €99 per person | price for our guests, departure time | none | Boat trip: a proposal only, until the operator approves boats from Djerba. |
| [t1054655](https://www.getyourguide.com/en-gb/djerba-l302/digital-nomad-in-djerba-coworking-coliving-space-by-the-sea-t1054655/) | In search of dolphins – An unforgettable boat trip | boat trip | Djerba | 2 hours | not readable | not readable | not readable | €66 per person | stops, included, excluded, departure time | none | Dolphin boat: a proposal only, until the operator approves boats from Djerba. |
| [t1054623](https://www.getyourguide.com/en-gb/djerba-l302/djerba-dolphin-watching-boat-trip-t1054623/) | Dolphin-watching day trip by boat | boat trip | Djerba | 2.5 hours | not readable | not readable | not readable | €68 per person | stops, included, excluded, departure time | none | Dolphin boat: a proposal only, until the operator approves boats from Djerba. |
| [t1058014](https://www.getyourguide.com/en-gb/guellala-l218363/2-day-djerba-package-island-tour-pirate-boat-cruise-with-transfer-t1058014/) | 2-day Djerba Package: Island Tour & Pirate Boat Cruise with Transfer | tour and boat | Djerba | 2 days | island half day, pirate boat | hotel transfer, guide, entries, boat, lunch | extra drinks, tips, hotel night | €46 per person | price for our guests, departure time | none | The island tour is already published; the rest is a boat trip that is not approved. |
| [t810818](https://www.getyourguide.com/en-gb/djerba-l302/djerba-jet-ski-adventure-explore-the-coast-search-for-dolphins-t810818/) | Djerba Jet Ski Adventure – Explore the Coast & Search for Dolphins | jet ski | Djerba | 1.5 hours | coast | transport, jet ski, drinks and fruit | photos, tips | €110 per group up to 2 | price for our guests, departure time | none | Jet ski: a proposal only, until the operator approves it. |
| [t841243](https://www.getyourguide.com/en-gb/medenine-governorate-l143190/djerba-15h-buggy-tour-with-beach-ride-off-road-fun-t841243/) | 1.5h Buggy Tour with Beach Ride & Off-Road Fun | buggy | Djerba | 2 hours | beach and tracks | hotel transfer, buggy, guide | tips | €62 (promo €56) per group up to 2 | price for our guests, departure time | none | Buggy: a proposal only, until the operator approves it. |
| [t1048555](https://www.getyourguide.com/en-gb/djerba-midun-l219564/djerba-swincar-adventure-tour-with-hotel-pick-up-t1048555/) | Swincar Adventure Tour with Hotel Pick-up | swincar | Djerba | 1.5 hours | not readable | not readable | not readable | €120 per group up to 2 | stops, included, excluded, departure time | none | Off-road vehicle: a proposal only, until the operator approves it. |
| [t814992](https://www.getyourguide.com/en-gb/djerba-l302/djerba-quad-tour-with-blue-lagoon-stop-15-hour-adventure-t814992/) | Djerba Quad Tour 2-Hour Adventure to Pink Flamingo Island | quad | Djerba | 2 hours | dunes, palm groves, lagoon | hotel transfer, quad, local guide | food, drinks, tips | €30 per person | price for our guests, departure time | none | Quad: a proposal only, until the operator approves it. |
| [t804712](https://www.getyourguide.com/en-gb/midoun-l126473/explore-djerba-by-quad-half-day-adventure-t804712/) | Explore Djerba by Quad – Half-Day Adventure | quad | Djerba | 3.5 hours | not readable | not readable | not readable | €65 per group up to 2 | stops, included, excluded, departure time | none | Quad: a proposal only, until the operator approves it. |
| [t1336481](https://www.getyourguide.com/en-gb/ksar-hallouf-l239776/ksar-ghilane-sunset-with-quad-camel-ride-and-dinner-included-t1336481/) | Sunset with quad, camel ride and dinner included | quad and camel day | Djerba | 12 hours | not readable | not readable | not readable | €110 per person | stops, included, excluded, departure time | none | Built around a quad ride at Ksar Ghilane: a proposal only, until the operator approves quads. The dinner trip without it is published. |
| [t816473](https://www.getyourguide.com/en-gb/ksar-hadada-l143930/djerba-2h-horse-ride-on-beach-berber-trails-experience-t816473/) | 2h Horse Ride on Beach & Berber Trails Experience | horse riding | Djerba | 2.5 hours | lagoon and villages | hotel transfer, horse ride, guide | tips | €28 per person | price for our guests, departure time | none | Riding: a proposal only, until the operator approves it. |
| [t808314](https://www.getyourguide.com/en-gb/medenine-governorate-l143190/djerba-25-hour-horse-camel-riding-adventure-top-djerba-tour-t808314/) | Djerba 2.5-Hour Horse & Camel Riding Adventure – Top Djerba Tour | horse and camel riding | Djerba | 3 hours | not readable | not readable | not readable | €28 per person | stops, included, excluded, departure time | none | Riding: a proposal only, until the operator approves it. |
| [t816321](https://www.getyourguide.com/en-gb/blue-lagoon-el-haddad-l223672/djerba-half-day-carriage-ride-seafood-lunch-at-blue-lagoon-t816321/) | Djerba Half-Day Carriage Ride & Seafood Lunch at Blue Lagoon | carriage ride | Djerba | 5 hours | not readable | not readable | not readable | €65 per person | stops, included, excluded, departure time | none | Horse carriage and meal: a proposal only, until the operator approves it. |
| [t1048528](https://www.getyourguide.com/en-gb/djerba-l302/djerba-discover-scuba-diving-experience-with-instructor-t1048528/) | Discover Scuba Diving Experience with Instructor | scuba diving | Djerba | 2 hours | outer reef | equipment, theory, boat, guided dive | photos, tips | €70 per person | price for our guests, departure time | none | Diving: a proposal only, until the operator approves it. |
| [t1599784](https://www.getyourguide.com/en-gb/tataouine-l143184/from-djerba-2-day-tour-in-the-sahara-for-new-year-s-eve-t1599784/) | 2-day tour in the Sahara for New Year's Eve | New Year trip | Djerba, Zarzis | 2 days | Tataouine, Chenini, desert camp, Matmata, Toujane | 4x4, guide, camp night, New Year dinner, breakfast, lunch | drinks, tips | €236 (promo €118) per person | price for our guests, departure time | none | One date only, and the operator withdrew the New Year offer. |
| [t1608999](https://www.getyourguide.com/en-gb/hammamet-l303/from-tunis-sousse-hammamet-new-year-s-eve-day-trip-with-an-overnight-stay-in-a-tent-t1608999/) | From Tunis, Sousse & Hammamet: 2 days, New Year's Eve & night under canvas | New Year trip | Tunis, Sousse, Hammamet | 2 days | El Jem, desert camp, Chenini, Ksar Hadada, Matmata | transport, tent night, New Year dinner, breakfast, lunch | drinks, tips | €240 (promo €120) per person | price for our guests, departure time | none | One date only, and the operator withdrew the New Year offer. |
| [t1135058](https://www.getyourguide.com/en-gb/zarzis-l189209/authentic-walking-tour-in-the-heart-of-djerba-history-culture-t1135058/) | Private transfer: Airport-Hotel and Hotel-Airport in Djerba & Zarzis | transfer | Djerba, Zarzis | 1 hour | airport and hotel | vehicle, driver, parking | tips | €18 per person | price for our guests, departure time | none | A transfer, not an excursion. |
| [t1175598](https://www.getyourguide.com/djerba-l302/pub-crawl-in-djerba-bar-tour-unforgettable-evening-t1175598/) | Pub Crawl in Djerba: Bar Tour & Unforgettable Evening | bar tour | Djerba | 6 hours | four or five bars | local guide, entry to bars | drinks, tips | €49 per person | price for our guests, departure time | none | A night out with alcohol, not an excursion. The listing was gone on 21 December 2026. |

# Earlier reviews (history)

## Djerba: Tours Sans Soucis inventory, price comparison and hotel pickup coverage

> **Update, 21 December 2026 (Fourth review — Finalization on `main`).**
> Rebased PR #4 onto `main` (PR #3 already merged at `3330db0`). Using the full 50-listing
> GetYourGuide `supplier:410907` JSON/CSV export (full descriptions, inclusions, regular vs
> promotional EUR prices), Djerba is finalised at **18 distinct land excursions** (+ **4 VIP
> on-request variants** inside key excursions) and **7 Djerba packages** (1 existing + 6 new
> proposed packages, min 4 adults). Pricing now strictly applies the **EUR 10 rule against
> regular (non-promotional) supplier EUR prices** so temporary GYG flash discounts never
> erode margins; operator-confirmed **EUR 35** (cultural day) and **EUR 45** (crocodile park)
> remain preserved as `client-confirmed`. Every one of the 18 Djerba excursions has a unique,
> location-matched primary `.webp` cover photo.

## Fourth review, 21 December 2026 (Finalization: variants, duplicates, pricing, photos & packages)

### 1. Re-analysis of the 5 variant listings
| ID | Original Title | Duration & Price | Inclusions | Final Decision |
|---|---|---|---|---|
| `t1514241` | Half-Day Trip to Tataouine and Chenini | 6 h · €39 orig / €35 promo (pp) | Transport, guide, salt lake, dune stop, Tataouine, Ksar Hadada, Chenini (no lunch) | **Implemented as distinct product:** `djerba-tataouine-chenini-half-day` (proposed **€29** from €39 regular; Djerba-only pickup). |
| `t871495` | Chenini & Tataouine: Berber villages and desert sunset | 8 h · €55 orig (pp) | Transport, guide, Ksar Hadada entry, Chenini, dune sunset, **dinner under the stars** | **Implemented as distinct product:** `djerba-tataouine-chenini-sunset-dinner` (proposed **€45** from €55 regular). |
| `t869586` | Star Wars Tour to Tataouine, Chenini & Matmata | 11 h · €220 per group (up to 2) | Dedicated transport, guide, lunch, entries to Ksar Hadada, Ksar Ouled Soltane & Sidi Driss | **Implemented as distinct VIP product:** `djerba-star-wars-tataouine-matmata-private` (**on-request**, €210/group up to 2 proposal in note; never divided to per-person). |
| `t1051007` | Tataouine & Chenini 4x4 Desert Private Tour & Lunch | 8.5 h · €270 per group (up to 3) | Dedicated 4x4, guide, Berber lunch in Chenini | **Implemented as VIP variant** (`djb-tataouine-priv`, `on-request`) inside `djerba-tataouine-chenini-berber-villages-day`. |
| `t1051058` | Djerba in 1 Day: Island Tour, Authentic Sites & Crocodile Park | 8 h · €60 orig / €42 promo (pp) | Island tour + lunch + Crocodile Park entry | **Operator proposal (pending):** Zohajr explicitly confirmed €35 without Crocodile Park, €45 for Crocodile Park, and €72 for the 2-day combo package (`djerba-culture-and-crocodiles`). Held pending Zohajr's approval so we do not undercut his confirmed structure. |

Additional VIP `on-request` variants added where the supplier supports private 4x4 groups: `djb-jeep-priv` (Ksar Ghilane 4x4 day), `djb-tozeur2-priv` (2-Day Tozeur, explicit `Private group` on `t875556`), `djb-camp-2day-priv` (2-Day Sahara Camp).

### 2. Program-by-program re-check of the 8 duplicates & cooking class
| ID | Original Title | Full Program & Inclusions | Compared With | Decision |
|---|---|---|---|---|
| `t1134738` | Tour of 3 Deserts in Tataouine, Star Wars & Berber villages | 10 h · €52 orig / €44 promo · Lunch incl. · Explicitly links **3 desert terrains** (Salt Lake, **Guermassa rock desert**, **Chahbania sand dunes**) + Ksar Haddada, Douiret, Chenini, Ksar Ouled Soltane | `djerba-tataouine-chenini-berber-villages-day` (does not cover Guermassa + Douiret + 3-desert narrative) | **Promoted to New Product:** `djerba-three-deserts-tataouine-day` (proposed **€42** from €52 regular). |
| `t1514286` | Tataouine, Chenini and Djerba Day Trip: The Must-Sees | 1 day · €59 orig / €44 promo · Lunch + Ksar Hadada + Synagogue · Combines mainland Tataouine/Chenini AND island Guellala/Ghriba/Djerbahood/Houmt Souk in one rushed day | `djerba-essential-experience` package (splits island & Tataouine comfortably across separate days) | **Operator proposal / Duplicate combo:** Too rushed for a single day (and overlaps our separate island + Tataouine products and packages). |
| `t1051141` | Sahara Dream Tour: Sunset, Matmata, Tataouine & Star Wars by 4WD | 12 h · €99 orig / €64 promo · Ksar Hadada, Matmata, Ksar Ghilane oasis/hot spring, sunset, lunch + dinner | `djerba-ksar-ghilane-sunset-4x4` (`t804674`, 10 h, €79, Ksar Hadada, Guermassa, Matmata, Ksar Ghilane, sunset, dinner) | **Duplicate of `t804674`:** Same 4x4 sunset route; `t804674` has 164 reviews and cleaner pricing. |
| `t1068236` | 4WD Safari in Ksar Ghilane: Dunes, Oasis & Camel Ride Included | 12 h · €84 orig / €76 promo · Ksar Hallouf, Ksar Ghilane oasis/hot spring + bundled camel ride (no lunch listed) | `djerba-ksar-ghilane-matmata-jeep-day` (`t804696`, 930 reviews, lunch + Matmata + Ksar Ghilane) | **Duplicate of `t804696`:** Same Ksar Ghilane 4x4 day with camel ride pre-bundled (camel stays optional on site). |
| `t1135082` | Star Wars, Tataouine, Berber Chenini and Nomads | 8.5 h · €60 orig / €45 promo · Lunch incl. · Ksar Haddada, Ouled Soltane, Guermassa, salt lake, Chahbania dunes | `djerba-three-deserts-tataouine-day` (`t1134738`) & `djerba-tataouine-chenini-berber-villages-day` (`t812375`) | **Duplicate:** Same sites and identical €45 live price; fully covered by `t812375` and `t1134738`. |
| `t817137` | Sahara Escape: Ksar Ghilane & Matmata with Camp Night | 2 days · €129 orig / €103 promo · Full board + desert camp night · Day 1 Tataouine/Chenini/Ksar Ghilane, Day 2 Tamezret/Matmata/Toujane | `djerba-sahara-camp-overnight-4x4` (`t813882`, 620 reviews, exact reverse loop with camp night & full board) | **Duplicate of `t813882`:** Same stops, same tent camp + full board, reverse day order. |
| `t813684` | Tataouine & Chenini: Mythical Star Wars Locations Tour | 9 h · €49 orig / €44 promo · Lunch + entries · Ksar Haddada, Ksar Ouled Soltane, Chenini | `djerba-tataouine-chenini-berber-villages-day` (`t812375`, 524 reviews) | **Duplicate of `t812375`:** Identical 9 h route, lunch and entries. |
| `t1365297` | Full tour of Djerba: heritage, villages, street art and traditions | 8 h · €29 · Shared island cultural tour | `djerba-cultural-and-berber-heritage-day` (`t1068195`, operator confirmed **€35**) | **Duplicate of existing cultural day:** Operator confirmed €35 per adult for our full-day island tour without Crocodile Park. |
| `t1054570` | Djerba: Cooking Class and Food Tasting with a Local | 3 h · 4.8★ (20 reviews) · €48 (pp) · Homestay organic Djerban cooking + full meal + tea + transfers | Land cultural experience (no mainland equivalent on Djerba) | **Structured Operator Proposal (not yet published):** Land cultural experience proposed at **€38** (€48 − €10) pending Zohajr's confirmation of local host-family capacity and hygiene/insurance clearance. |

### 3. Pricing & Profitability Matrix (Regular vs Promotional vs Proposed vs Confirmed)
All proposed prices use **Regular Supplier EUR − €10** (never temporary GYG flash discounts), preserving healthy margins where lunch, site entries, 4x4 transport, or full-board overnight stays are included:

| Slug | GYG ID | Regular EUR | Promo EUR | Proposed EUR | Confirmed EUR | Key Inclusions Verified |
|---|---|---:|---:|---:|---:|---|
| `djerba-crocodile-park-heritage-museum` | `t869054` | €24 | — | — | **€45** | Transfers + Park & Lalla Hadria entries |
| `djerba-cultural-and-berber-heritage-day` | `t1068195` | €49 | — | — | **€35** | Full-day island tour without Crocodile Park |
| `djerba-hidden-gems-half-day` | `t805773` | €35 | — | **€25** | pending | Transfers + guide + Guellala museum entry |
| `djerba-ksar-ghilane-matmata-jeep-day` | `t804696` | €69 | €59 | **€59** | pending | 4x4 + guide + lunch + Sidi Idriss entry (+ VIP on request) |
| `djerba-south-tunisia-two-day` | `t1058220` | €138 | €104 | **€128** | pending | 4x4 + guide + Cave Suite w/ bath + 2 lunches + dinner + breakfast |
| `djerba-tozeur-matmata-douz-two-day` | `t875556` | €129 | — | **€119** | pending | Transport + guide + Tozeur hotel night + full board (+ VIP on request) |
| `djerba-tataouine-chenini-berber-villages-day` | `t812375` | €59 | €45 | **€49** | pending | Transport + guide + lunch + Ksar Hadada & Ouled Soltane entries (+ VIP `t1051007` on request) |
| `djerba-douz-matmata-toujane-jeep-day` | `t875481` | €59 | €50 | **€49** | pending | 4x4 + guide + lunch + Sidi Driss entry |
| `djerba-matmata-toujane-berber-day` | `t1135393` | €64 | €45 | **€54** | pending | Transport + guide + Matmata & Toujane visits |
| `djerba-houmt-souk-night-walk-street-food` | `t1378045` | €29 | — | **€19** | pending | Transfers + local assistant + rooftop mint tea + street food |
| `djerba-guellala-pottery-museum-sunset` | `t1067404` | €48 | — | **€38** | pending | Transfers + pottery workshop + Guellala museum + sunset |
| `djerba-lac-sale-douiret-berber-day` | `t1150153` | €65 | — | **€55** | pending | Transport + multilingual guide (food excluded) |
| `djerba-sahara-camp-overnight-4x4` | `t813882` | €124 | €105 | **€114** | pending | 4x4 + guide + tent camp night + 2 lunches + dinner + breakfast (+ VIP on request) |
| `djerba-ksar-ghilane-sunset-4x4` | `t804674` | €79 | — | **€69** | pending | 4x4 + guide + Ksar Hadada, Guermassa, Ksar Ghilane + sunset + dinner |
| `djerba-tataouine-chenini-half-day` | `t1514241` | €39 | €35 | **€29** | pending | 6h transport + licensed guide (no lunch) |
| `djerba-tataouine-chenini-sunset-dinner` | `t871495` | €55 | — | **€45** | pending | 8h transport + guide + Ksar Hadada entry + sunset + dinner under the stars |
| `djerba-three-deserts-tataouine-day` | `t1134738` | €52 | €44 | **€42** | pending | 10h transport + guide + 3 deserts + traditional lunch |
| `djerba-star-wars-tataouine-matmata-private` | `t869586` | €220/grp | — | **on-request** | pending | Per group up to 2 (€210/grp proposal in note); lunch + 3 entries |

### 4. Djerba Packages (7 total — all proposed, min 4 adults)
1. `djerba-culture-and-crocodiles` (existing, 2 days, 10% proposed)
2. `djerba-essential-experience` (new, 3 days: Hidden Gems + Tataouine & Chenini + Houmt Souk Night Walk, 8% proposed)
3. `djerba-culture-and-traditions` (new, 3 days: Guellala Pottery + Houmt Souk Night Walk + Matmata & Toujane, 7% proposed)
4. `djerba-family-discovery` (new, 3 short days: Crocodile Park + Guellala Pottery + Tataouine Express Half-Day, 7% proposed)
5. `djerba-sahara-adventure` (new, 3 days: 2-Day Sahara Camp 4x4 + Douz/Matmata/Toujane 4x4, 8% proposed)
6. `djerba-star-wars-experience` (new, 2 full days: Three Deserts of Tataouine + Sunset Matmata/Ksar Ghilane 4x4, 8% proposed)
7. `djerba-grand-discovery` (new, 5 days: Djerba Cultural Day + Chenini Sunset Dinner + 2-Day Tozeur & Oases + Houmt Souk Night Walk, 10% proposed)

---

> **Update, 21 December 2026 (full GetYourGuide `supplier:410907` catalogue audit).**
> Visible Google Chrome (Playwright `channel: 'chrome', headless: false`) loaded
> `https://www.getyourguide.com/en-gb/s/?q=supplier:410907` with HTTP 200 and retrieved
> **all 65 displayed results (62 unique GetYourGuide Activity IDs)** in EUR. Individual
> GetYourGuide detail pages and `tours-sans-soucis-s410907` returned HTTP 403 (WAF, not
> bypassed), and `tours-sans-soucis.com` failed DNS resolution (`ERR_NAME_NOT_RESOLVED`).
> Individual tour itineraries and inclusions were cross-checked against public GetYourGuide
> search-index summaries. Seven distinct new 1-day and 2-day Djerba land excursions were
> implemented (bringing Djerba from 7 to **14 land excursions**), the EUR 10 rule was
> applied to all 12 verified EUR per-person offerings as `proposed` prices, and the
> operator's two confirmed prices (**EUR 35** cultural day, **EUR 45** crocodile park)
> remain preserved as `client-confirmed`.

## Third review, 21 December 2026 (Complete 65-result / 62-unique-ID audit)

### Browser & source access log
- **Chrome DevTools MCP (`browser` subagent):** Failed to connect (`DevToolsActivePort` ENOENT — Chrome remote debugging not enabled on the host).
- **Playwright with local Google Chrome (`channel: 'chrome', headless: false`):**
  - `https://www.getyourguide.com/en-gb/s/?q=supplier:410907` → **HTTP 200**, clicked "Show more" twice → **65 raw results, 62 unique Activity IDs**, live EUR prices (original & discounted), durations, ratings, and direct URLs.
  - `https://www.getyourguide.com/en-gb/tours-sans-soucis-s410907/` → **HTTP 403** (not bypassed).
  - Individual GYG detail pages (`t804696`, `t804674`) → **HTTP 403** (stopped after 2 consecutive blocks; not bypassed).
  - `https://tours-sans-soucis.com/` and all four `/voyage/...` URLs → `net::ERR_NAME_NOT_RESOLVED`.
- **Public search-index corroboration:** Verified stops, itineraries, inclusions, and guide languages for all newly added Djerba land tours. Unconfirmed granular fields (exact seasonal departure timestamps, exact lunch/ticket bundling per date) remain explicitly noted as confirmed by the operator on booking.

### Complete 62-unique-ID classification matrix (`supplier:410907`)

Summary of all 62 unique Activity IDs (from 65 displayed cards; 3 duplicate card links on the search page):
- **Existing (7):** `t804696`, `t1058220`, `t869054`, `t875556`, `t812375`, `t805773`, `t1068195`
- **New product (7 implemented):** `t875481`, `t1135393`, `t1378045`, `t1067404`, `t1150153`, `t813882`, `t804674`
- **New variant (5 documented, awaiting operator confirmation):** `t869586`, `t1514241`, `t871495`, `t1051058`, `t1051007`
- **Duplicate (7):** `t1514286`, `t1051141`, `t1134738`, `t1068236`, `t1135082`, `t817137`, `t813684`, `t1365297` (8 listings overlapping existing/new routes)
- **Excluded (35):** boats/catamaran/dolphin cruises (7), quad/buggy/swincar/scuba/horse/carriage (9), mainland-only departures from Tunis/Hammamet/Sousse (9), Zarzis-anchored or NYE seasonal (4), 3+ day circuits outside Djerba 1–2 day scope (3), non-excursion services: cooking class, seafood meal, airport transfer (3)
- **Pending verification:** Unconfirmed granular inclusions (exact meal/ticket bundling per option) for all 12 proposed-price tours remain marked for operator approval before publishing as `client-confirmed`.

| # | Activity ID | Original Title (GYG `supplier:410907`) | Duration | GYG EUR (Orig → Live) | Unit | Classification | Concrete Reason / Mapped Slug |
|---|---|---|---|---|---|---|---|
| 1 | `t804696` | Full-Day Star Wars Jeep Safari: Ksar Ghilane & Matmata | 1 day | €69 → €59 | per-person | **Existing** | Mapped to `djerba-ksar-ghilane-matmata-jeep-day`; proposed €49 (€59 − €10). |
| 2 | `t1599784` | 2-day tour in the Sahara for New Year's Eve | 2 days | €236 → €118 | per-person | **Excluded** | One-off seasonal NYE event; lists Zarzis origin. |
| 3 | `t811692` | Pirate Boat Trip in Djerba – Adventure to Flamingo Island | 7h | €20 → €18 | per-person | **Excluded** | Boat / pirate ship excursion (excluded by brief). |
| 4 | `t1608999` | From Tunis, Sousse & Hammamet: 2 days, New Year's Eve & night under canvas | 2 days | €240 → €120 | per-person | **Excluded** | Mainland departure (Tunis/Sousse/Hammamet) + seasonal NYE event. |
| 5 | `t804674` | Sunset, Matmata, Tataouine & Star Wars by 4x4 | 10h | €79 | per-person | **New product** | Implemented as `djerba-ksar-ghilane-sunset-4x4`; distinct afternoon-to-sunset 4x4 route; proposed €69. |
| 6 | `t869617` | Luxury Catamaran Sailing & Crystal-Clear Swimming in Djerba | 3h | €70 | per-person | **Excluded** | Catamaran / boat excursion (excluded by brief). |
| 7 | `t1058220` | Djerba–Ksar Ghilane: 2-day Sahara adventure, Berber cave night | 2 days | €138 → €104 | per-person | **Existing** | Mapped to `djerba-south-tunisia-two-day`; proposed €94 (€104 − €10). |
| 8 | `t810818` | Djerba Jet Ski Adventure – Explore the Coast & Search for Dolphins | 1.5h | €110 | per group (up to 2) | **Excluded** | Water/jet-ski specialist activity (excluded by brief). |
| 9 | `t869054` | Djerba Crocodile Park & Museum Tour with Hotel Pick-up | 2.5h | €24 | per-person | **Existing** | Mapped to `djerba-crocodile-park-heritage-museum`; operator price **€45 preserved**. |
| 10 | `t875556` | 2-Day Tour to Tozeur, the Mountain Oasis Matmata | 2 days | €129 | per-person | **Existing** | Mapped to `djerba-tozeur-matmata-douz-two-day`; proposed €119 (€129 − €10). |
| 11 | `t869586` | Star Wars Tour to Tataouine, Chenini & Matmata | 11h | €220 | per group (up to 2) | **New variant** | Private per-group (up to 2) variant of Tataouine/Chenini/Matmata; kept pending operator approval (per-group unit cannot be compared to per-person). |
| 12 | `t1514286` | Day trip to Tataouine, Chenini and tour of Djerba: the must-sees | 1 day | €59 → €44 | per-person | **Duplicate** | Overlapping repackaging of `t812375` (Tataouine & Chenini day). |
| 13 | `t1058355` | Takrouna & Zriba El Alia Berber Day Trip from Tunis or Hammamet | 4h–1d | €76 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet), not Djerba. |
| 14 | `t1051141` | Sahara Dream Tour: Sunset, Matmata, Tataouine & Star Wars World in a 4x4 | 12h | €99 → €64 | per-person | **Duplicate** | Overlapping sunset 4x4 listing duplicating `t804674`. |
| 15 | `t1355021` | In the footsteps of Star Wars in Tunisia: 3-day tour from Djerba | 3 days | €299 | per-person | **Excluded** | 3-day multi-day circuit; Djerba departure scope is restricted to 1-day and 2-day excursions (`departureScope.test.ts`). |
| 16 | `t1054570` | Cooking class and food tasting with a local | 3h | €48 | per-person | **Excluded** | Specialist culinary workshop, not a land sightseeing excursion. |
| 17 | `t874709` | From Tunis/Sousse: Medina, Carthage, Sidi Bou Saïd Tour | 8h–1d | €39 | per-person | **Excluded** | Mainland departure (Tunis/Sousse), not Djerba. |
| 18 | `t812375` | Tour to Tataouine, Chenini, Star Wars & ksours | 9h | €59 → €45 | per-person | **Existing** | Mapped to `djerba-tataouine-chenini-berber-villages-day`; proposed €35 (€45 − €10). |
| 19 | `t873361` | From Hammamet, Sousse & Tunis: 2-Day Sahara Express to Douz & Tozeur | 2 days | €99 | per-person | **Excluded** | Mainland departure (Hammamet/Sousse/Tunis), not Djerba. |
| 20 | `t1134738` | From Djerba, visit to 3 deserts of Tataouine, Star Wars & Berber villages | 10h | €52 → €44 | per-person | **Duplicate** | Overlapping Tataouine/Chenini/Star Wars full-day route (`t812375`). |
| 21 | `t813882` | 2-Day Sahara Desert Tour, 4x4 trip & Overnight Desert Camp. | 2 days | €124 → €105 | per-person | **New product** | Implemented as `djerba-sahara-camp-overnight-4x4`; distinct tent-camp overnight (620 reviews) vs cave stay; proposed €95. |
| 22 | `t1514241` | Half-day trip to Tataouine and Chenini from Djerba or Zarzis | 6h | €39 → €35 | per-person | **New variant** | Shorter 6h variant of `djerba-tataouine-chenini-berber-villages-day`; pending operator confirmation (Zarzis pickups excluded). |
| 23 | `t871495` | Chenini & Tataouine: Berber villages and sunset in the desert | 8h | €55 | per-person | **New variant** | Sunset-ending variant of `djerba-tataouine-chenini-berber-villages-day`; pending operator confirmation. |
| 24 | `t1536147` | From Tunis, Hammamet and Sousse: Express safari to Ksar Ghilane & Matmata | 1 day | €59 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet/Sousse), not Djerba. |
| 25 | `t1068236` | 4x4 Safari in Ksar Ghilane: Dunes, Oasis & Camel included | 12h | €84 → €76 | per-person | **Duplicate** | Same Ksar Ghilane 4x4 day route as `t804696` with bundled camel add-on. |
| 26 | `t873790` | From Tunis to the Gates of the Sahara: Tozeur and Douz in 3 days | 3 days | €550 | per-person | **Excluded** | Mainland departure (Tunis), 3-day circuit. |
| 27 | `t809885` | Desert Safari 3 Days: 2 Nights, 4x4, Quad & Camel Experience | 3 days | €350 → €280 | per-person | **Excluded** | Zarzis origin + quad activity + 3-day circuit. |
| 28 | `t841243` | 1.5h Buggy Tour with Beach Ride & Off-Road Fun | 2h | €62 → €56 | per group (up to 2) | **Excluded** | Buggy specialist activity (explicitly excluded). |
| 29 | `t1353618` | 2-day Sahara tour: night in the desert, Matmata and Ksar Ghilane | 2 days | €129 → €97 | per-person | **Excluded** | Mainland departure (Tunis/Kairouan), not Djerba. |
| 30 | `t1135058` | Private transfer: Airport-Hotel and Hotel-Airport in Djerba & Zarzis | 1h | €18 | per-person | **Excluded** | Airport transfer service, not an excursion (also includes Zarzis). |
| 31 | `t1058311` | Carthage & Sidi Bou Said – Half-day discovery tour | 4–4.5h | €39 → €27 | per-person | **Excluded** | Mainland departure (Hammamet), not Djerba. |
| 32 | `t1135500` | Excursion to the Colosseum of El Jem: Guided tour from Hammamet, Sousse, Tunis | 4h | €29 | per-person | **Excluded** | Mainland departure (Hammamet/Sousse/Tunis), not Djerba. |
| 33 | `t1058014` | 2-day Djerba Package: Island Tour & Pirate Boat Cruise with Transfer | 2 days | €46 | per-person | **Excluded** | Bundles excluded pirate boat cruise. |
| 34 | `t1135082` | Star Wars, Tataouine, Berber and Nomad Chenini | 8.5h | €60 → €45 | per-person | **Duplicate** | Overlapping Tataouine/Chenini Star Wars day (`t812375`). |
| 35 | `t1051058` | Djerba in 1 day: island tour, authentic sites & Crocodile Park | 8h | €60 → €42 | per-person | **New variant** | Combined cultural day + Crocodile Park; kept pending because operator confirmed €35 without park, €45 park separately, and €72 combo package. |
| 36 | `t875481` | Sahara Adventure: Douz, Matmata & Toujane from Djerba by jeep | 1 day | €59 → €50 | per-person | **New product** | Implemented as `djerba-douz-matmata-toujane-jeep-day`; distinct western Sahara route to Douz; proposed €40. |
| 37 | `t1353415` | Sunset cruise tour, dolphin watching + drinks | 3.5h | €89 | per-person | **Excluded** | Boat / dolphin cruise (excluded by brief). |
| 38 | `t1048528` | Discover Scuba Diving Experience with Instructor | 2h | €70 | per-person | **Excluded** | Specialist diving activity (excluded by brief). |
| 39 | `t1058293` | Carthage and Sidi Bou Saïd at dusk from Tunis, Hammamet and Sousse | 6h | €45 | per-person | **Excluded** | Mainland departure (Tunis/Hammamet/Sousse), not Djerba. |
| 40 | `t1135393` | Matmata, Toujane and Star Wars: between history and Berber traditions | 8h | €64 → €45 | per-person | **New product** | Implemented as `djerba-matmata-toujane-berber-day`; distinct 8h Matmata/Toujane cultural day; proposed €35. |
| 41 | `t1346718` | Half-day boat trip, dolphin watching, swimming and lunch | 5h | €99 | per-person | **Excluded** | Boat / dolphin trip (excluded by brief). |
| 42 | `t1150153` | Lac Salé and Douirette: Nature & Culture Adventure in the Heart of Tunisia | 9h | €65 | per-person | **New product** | Implemented as `djerba-lac-sale-douiret-berber-day`; distinct salt-lake + Douiret cliff-village route; proposed €55. |
| 43 | `t876561` | 6 Days of Thrills: Jeep Adventure to the Heart of the Desert | 6 days | €1,820 | per group (up to 2) | **Excluded** | 6-day circuit; outside Djerba 1–2 day excursion scope. |
| 44 | `t1378063` | Fish and seafood lunch or dinner by the sea | 2.5h | €39 | per-person | **Excluded** | Beachfront restaurant meal, not a sightseeing excursion. |
| 45 | `t817137` | Sahara Escape: Ksar Ghilane & Matmata with Camp Night | 2 days | €129 → €103 | per-person | **Duplicate** | Overlapping 2-day Ksar Ghilane camp tour (`t813882` / `t1058220`). |
| 46 | `t813684` | Tataouine & Chenini: Mythical Star Wars Locations Tour | 9h | €49 → €44 | per-person | **Duplicate** | Overlapping Tataouine & Chenini Star Wars day (`t812375`). |
| 47 | `t805773` | Discover Djerba's Hidden Gems: Half-Day Island Adventure | 4h | €35 | per-person | **Existing** | Mapped to `djerba-hidden-gems-half-day`; proposed €25 (€35 − €10). |
| 48 | `t875987` | Djerba & Zarzis: Desert Bivouac, Camel Ride & Star Wars Adventure | 2 days | €400 → €320 | per group (up to 2) | **Excluded** | Zarzis departure + per-group duplicate of 2-day camp. |
| 49 | `t1051007` | Tataouine & Chenini 4x4 Desert Private Tour & Lunch | 8.5h | €270 | per group (up to 3) | **New variant** | Private per-group (up to 3) variant of Tataouine & Chenini; pending operator confirmation. |
| 50 | `t1378045` | Djerba Night Walk: Sunset, Souks & Street Food Experience | 4h | €29 | per-person | **New product** | Implemented as `djerba-houmt-souk-night-walk-street-food`; distinct evening souk & street-food walk; proposed €19. |
| 51 | `t816473` | 2h Horse Ride on Beach & Berber Trails Experience | 2.5h | €28 | per-person | **Excluded** | Horse riding specialist activity (excluded by brief). |
| 52 | `t1067404` | Introduction to Pottery, Museum and Berber Sunset | 4h | €48 | per-person | **New product** | Implemented as `djerba-guellala-pottery-museum-sunset`; distinct Guellala craft & sunset immersion; proposed €38. |
| 53 | `t1054655` | In search of dolphins – An unforgettable boat trip | 2h | €66 | per-person | **Excluded** | Boat / dolphin excursion (excluded by brief). |
| 54 | `t1054623` | Dolphin-watching day trip by boat | 2.5h | €68 | per-person | **Excluded** | Boat / dolphin excursion (excluded by brief). |
| 55 | `t1365297` | Full tour of Djerba: heritage, villages, street art and traditions | 8h | €29 | per-person | **Duplicate** | Shared full-day island tour overlapping `djerba-cultural-and-berber-heritage-day` (`t1068195`, operator confirmed at €35). |
| 56 | `t1068195` | Explore Djerba Differently: Cultural and Berber Tour | 1 day | €49 | per-person | **Existing** | Mapped to `djerba-cultural-and-berber-heritage-day`; operator price **€35 preserved**. |
| 57 | `t1048555` | Swincar Adventure Tour with Hotel Pick-up | 1.5h | €120 | per group (up to 2) | **Excluded** | Off-road Swincar specialist vehicle activity (excluded by brief). |
| 58 | `t808314` | Djerba 2.5-Hour Horse & Camel Riding Adventure – Top Djerba Tour | 3h | €28 | per-person | **Excluded** | Horse & camel riding specialist activity (excluded by brief). |
| 59 | `t1375199` | Zarzis and Hessi Jerbi: paradisiacal beaches & lunch included | 7h | €59 | per-person | **Excluded** | Zarzis destination / departure (Zarzis not activated). |
| 60 | `t816321` | Djerba Half-Day Carriage Ride & Seafood Lunch at Blue Lagoon | 5h | €65 | per-person | **Excluded** | Horse carriage specialist activity (excluded by brief). |
| 61 | `t814992` | Djerba Quad Tour 2-Hour Adventure to Pink Flamingo Island | 2h | €30 | per-person | **Excluded** | Quad specialist activity (excluded by brief). |
| 62 | `t804712` | Explore Djerba by Quad – Half-Day Adventure | 3.5h | €65 | per group (up to 2) | **Excluded** | Quad specialist activity (excluded by brief). |

---

> **Update, 21 December 2026 (final operator update).** Seven products now: the operator set
> EUR 45 for the crocodile park and EUR 35 for the cultural day (no crocodile park, no
> longer "private"), and a Tataouine & Chenini day was added on request. The current decision
> matrix is in `docs/FINAL-OPERATOR-UPDATE-2026-12.md`; the tables below are the earlier snapshot.

## Second review, 21 December 2026 (acceptance audit)

**Decision: no new Djerba product, variant or price.** The catalogue stays at seven Djerba
products. The inventory still cannot be proven complete.

**Sources tried.** `tours-sans-soucis.com`: DNS failure, then HTTP 502. GetYourGuide
supplier page 410907 and its listings: HTTP 403. easyJet holidays: 404. Musement: redirects
to a general page. Expedia: HTTP 429. No block was bypassed. What follows comes from
public search-index snapshots, which sometimes contradict each other.

| Listing | What the snapshots show | Compared with our product | Decision | Missing |
|---|---|---|---|---|
| t812375 Tataouine, Chenini & sunset at desert | Names Tours sans soucis. Causeway, salt lake, Ksar Hadada, lunch, sunset ending | Same route as `djerba-tataouine-chenini-berber-villages-day`; the sunset ending differs | Pending as a variant | Departure and return time, EUR adult price |
| t871495 Berber villages and desert sunset | 8 h, dinner under the stars, optional camel ride. Provider differs between snapshots | Different: evening programme with dinner | Pending | Provider, stops, times, EUR price |
| t804674 Sunset, Matmata, Tataouine & Star Wars 4x4 | Provider named once. 10 h, from USD 115 | Different from the Ksar Ghilane 4x4 day (about 13 h): other route and time of day | Pending | Stops, meals, EUR price and unit |
| t813882 Sunset & sunrise desert tour with tent night | Provider named. 4.8 (373 reviews), from USD 115 to 144 | Different from both two-day trips: one tent night, sunset to sunrise | Pending | Departure time, dinner and breakfast, accommodation, EUR price |
| t1135082 Star Wars and sunset | 10 h | Probably the same service as t804674 | Pending | Provider, stops |
| t1362227; t1051007 (private 4x4 with lunch) | Title only | Unknown | Pending | Provider and programme |
| t1065335 | Benneji Travel Djerba | - | Excluded: other operator | - |
| Musement 489673, 489426, 494810, 489319, 494812, 494808, 489501, 489504 | From GBP 70 to EUR 118, 9 to 24 h | Overlap with the southern routes | Pending | Provider is not named |
| Expedia a51911532, a51770382, a52581772, a52127827, a52153567 | EUR 49 to 99 where in euro | Overlap with the southern routes | Pending | Provider is not named |
| Expedia a51690995 (pirate boat); quad, buggy, jet ski, SUP, dolphin boat and Swin-car listings | - | - | Excluded by the brief | - |

The earlier report called the sunset 4x4 and the tent night "variants". The snapshots do not
support that: their times, length and meals differ. They are separate services that wait for
the supplier's programme.

**Prices.** No EUR adult price from the supplier could be confirmed, so the "EUR 10 less"
rule was applied to nothing. EUR 49, 80, 89 and 108 stay unapproved candidates. The only
Djerba prices on the site are the operator's own: EUR 35 (cultural day) and EUR 45
(crocodile park).

## First review

Prepared 21 December 2026 for the "Djerba offer completion and hotel pickup system"
release (baseline `7b411a7`). It supersedes the three-product list in
`docs/DJERBA-SUPPLIER-RESEARCH.md`.

## What could and could not be verified

* The supplier's profile page, `https://www.getyourguide.com/en-gb/tours-sans-soucis-s410907/`,
  and every listing page return **HTTP 403** to automated access. That is bot protection,
  and it was **not** bypassed (no browser spoofing, no proxy rotation, no scraping service).
* The listings below were therefore identified from public search-index snapshots of the
  listing pages, which show the activity provider, itinerary, duration and review counts.
  Snapshots show **USD**, never EUR, and the pricing unit is often unstated.
* Consequences:
  1. **The inventory cannot be proven complete.** The profile page's pagination, variants
     and any listing that never appeared in a search snapshot could not be enumerated.
  2. **No EUR price was verified**, so no EUR 10 reduction was computed. Every Djerba
     product is **on request** and shows no price. This follows the rule "do not invent
     prices; if a price cannot be verified, document the missing information".
* The operator can unblock both points by supplying the profile's listing table and the
  EUR prices (with unit, group size, date and inclusions), or by granting the site's
  permission for a read.

## Included (six products)

Provider evidence is the activity-provider line in the index snapshot. Prices are the
unverified USD snapshots, for reference only.

| Slug | Listing | Type | Duration | Unit | Provider evidence | USD snapshot |
|---|---|---|---|---|---|---|
| `djerba-crocodile-park-heritage-museum` | t869054 | Sightseeing, group | 3 h 30 m window | per person | Names Tours sans soucis (4.9, 34 reviews) | 26 to 29 |
| `djerba-hidden-gems-half-day` | t805773 | Cultural half day, group | 5 h 30 m window | per person | Names Tours sans soucis | 41 |
| `djerba-cultural-and-berber-heritage-day` | t1068195 | Cultural day, **private** | 8 h | unit to confirm | Names Tours sans soucis | 103 to 141 (snapshots disagree) |
| `djerba-ksar-ghilane-matmata-jeep-day` | t804696 | Desert 4x4 day, group | about 13 h | per person | "Activity provider: Tours sans soucis" (4.8, 313 reviews) | 67 to 79 |
| `djerba-south-tunisia-two-day` | t1058220 | Two days, one night, group | 2 d / 1 n | per person | Names Tours sans soucis (4.8, 23 reviews) | 133 to 158 |
| `djerba-tozeur-matmata-douz-two-day` | t875556 | Two days, one night, group | 2 d / 1 n | per person | Names Tours sans soucis | none found |

The durations of the two half-day products are the full pickup-to-return window of the
timetable (earliest pickup to latest return), not the length of the activity itself.

## Excluded, with the reason

| Listing | Reason |
|---|---|
| t841243 buggy on beach and off-road | Specialist activity (excluded by the brief). **Removed from every customer-facing surface**, data and translations |
| t804712 quad bike | Specialist activity |
| t811692 pirate boat | Boat trip |
| t1378063 seafood experience | Boat and food activity |
| t817137 Sahara Escape | Provider unverified: one snapshot attributes it to another operator |
| t813882 sunset and sunrise tent night | Provider not verified |
| t875987 Djerba and Zarzis bivouac | Zarzis pickups; Zarzis is not activated |
| t871495 Chenini and Tataouine | Provider not verified |
| t809885 Desert Safari, 3 days | Provider not verified; also a circuit (three days or more) |
| t875481 Douz, Matmata, Toujane jeep | Provider not verified |
| t804674 Sunset, Matmata, Tataouine | Provider not verified |
| t598629, t725203, t1335902, t351936 island tours | Operator unknown |
| t364335, t1382521, t1264708 "Djerba Explore" listings | Other operators |
| t1054570 cooking class | Not an excursion in scope; provider not verified |

A listing is included only when a snapshot **names Tours Sans Soucis as the provider**.
A listing with no provider line, or with another operator's name, is excluded until the
profile page can be read. Additional corroboration of the operator's identity: a tourHQ
profile and registered address in Houmt Souk.

## Price comparison (EUR 10 rule)

The rule: Adaymore price = verified EUR price of the equivalent Tours Sans Soucis unit
minus EUR 10, same unit, same inclusions, same group size and accommodation, never zero
or negative (`src/lib/djerbaPricing.ts`).

| Product | Verified supplier price | Adaymore price | Status | Exact missing information |
|---|---|---|---|---|
| Crocodile Park and museum | none | on request | pending | Adult price in EUR and date from `getyourguide.com/midoun-l126473/djerba-crocodile-park-museum-tour-with-hotel-pickup-t869054/` |
| Hidden gems half day | none | on request | pending | Adult price in EUR and date from `getyourguide.com/houmt-souk-l142890/discover-djerba-s-hidden-gems-half-day-island-adventure-t805773/` |
| Cultural and Berber day (private) | none | on request | pending | EUR price, **unit (per person or per private group) and group size**, from `getyourguide.com/souk-de-houmt-l142890/explorez-djerba-autrement-tour-culturel-et-berbere-excursion-privee-t1068195/` |
| Ksar Ghilane and Matmata 4x4 day | none | on request | pending | Adult price in EUR; lunch and entry inclusions, from `getyourguide.com/matmata-l142646/full-day-star-wars-jeep-safari-ksar-ghilane-matmata-t804696/` |
| South Tunisia two days | none | on request | pending | Adult price in EUR; the night's accommodation (cave dwelling or private tent differ between snapshots), from `getyourguide.com/djerba-l302/djerba-ksar-ghilane-2-day-1-night-tour-in-a-private-tent-with-a-berber-show-t1058220/` |
| Djerba to Tozeur two days | none (no snapshot shows any price) | on request | pending | Any price, in EUR, from `getyourguide.com/tozeur-l115147/from-djerba-2day-tour-to-tozeur-the-mountain-oasis-matmata-t875556/` |

Per-person amounts are never compared with per-group amounts: `proposeDjerbaPrice`
returns "pending / unit-mismatch" for a unit mismatch, and a unit test pins it.

## Hotel pickup system

Source: the operator's `PIKEUP TIME S 2025.doc`, heading "PICK UP TIME DES EXCURSIONS",
footer "PICK UP TIME 2025 / PRIMA TOURS DJERBA". Data: `data/djerba-pickup.json`; loader
and search: `src/lib/djerbaPickup.ts`. The timetable is labelled 2025 and is treated as
operator-supplied reference data, **unconfirmed for the coming season**, so every time is
shown as a *planned* pickup that the guide reconfirms.

* 14 columns of hotels; each hotel takes the time of the column it is printed in. Nothing
  is inferred from geography. The full 9 by 14 matrix is pinned in
  `src/lib/__tests__/djerbaPickup.test.ts`, typed independently from the rendered document.
* **Active: columns 1 to 10, 35 hotels.** The hotel-to-column mapping is preserved
  verbatim (`sourceLabel`), with a display name and spelling variants for search.
* **Held, not offered: columns 11 to 14 (9 hotels).** Columns 11 and 14 contain hotels with
  Zarzis in their names, so Zarzis stays inactive pending explicit authorisation. Columns 12
  and 13 sit in the same contiguous block marked in red in the document and are held with
  them. That grouping is an inference to confirm. Held hotels cannot be searched or chosen.
* **Boat excursion row: never offered.** Kept in the data for completeness only.
* A hotel that is not listed gets **no time**: "your guide will confirm", never a guess.
  A near name (for example "vincci") is suggested, never auto-selected.

### Timetable row to product

| Timetable row | Product | Confidence |
|---|---|---|
| Island Tour, morning and afternoon | `djerba-hidden-gems-half-day` | Probable. The listing mentions pickup in Midoun while the timetable covers every island hotel |
| Djerba Explore, morning and afternoon | `djerba-crocodile-park-heritage-museum` | Itinerary-named (the Lalla Hadria complex) |
| South Tunisia, two days | `djerba-south-tunisia-two-day` | Probable |
| Matmata and Douz | `djerba-tozeur-matmata-douz-two-day` | Probable |
| Ksar Ghilane | `djerba-ksar-ghilane-matmata-jeep-day` | Probable |
| Djerbian Evening | none | No supplier listing found, so **no product was created** |
| Boat excursion | none | Excluded |

The first three early rows (South Tunisia, Matmata and Douz, Ksar Ghilane) carry identical
times, so a row ambiguity cannot change what a guest sees. The private cultural day has no
timetable row: its pickup is arranged with the guide.

### Where the pickup appears

Tour detail (key facts, quick facts, pickup section with a finder), the booking module
(searchable hotel selector, morning or afternoon choice, time card), checkout and the
payment summary, the booking page, the voucher and its downloadable HTML, the regional
price list and weekly schedule (a range, with "exact time for your hotel"), Plan Your Own
(hotel selector, then each excursion's pickup, also written into the request), and the
Djerba page (a pickup finder). All text exists in English, Polish, French, German,
Italian and Bosnian. Circuits of three days or more keep guide-coordinated logistics and
show no hotel times.

## Open confirmations for the operator

1. The profile page's full listing table and the EUR price, unit, group size and date of
   each of the six products (the only way to apply the EUR 10 rule).
2. Whether the listings still excluded for an unverified provider belong to Tours Sans
   Soucis, and whether the profile has listings that never appeared in a snapshot.
3. The footer of the timetable reads "PRIMA TOURS DJERBA", a different name from Tours
   Sans Soucis. Confirm that the schedule applies to this supplier's excursions.
4. Confirm the 2025 times for the coming season.
5. Confirm the row-to-product matches marked "probable", in particular the island tour.
6. Confirm the hotel groupings where the document's layout was read from paragraph breaks
   (for example the Meninx names in column 4). The times do not depend on it.
7. Authorise or keep held columns 11 to 14 (Zarzis hotels), and say why some times in those
   columns are red.
8. A "Djerbian Evening" excursion exists in the timetable but not in the supplier's
   inventory. Say whether to add it.

## Verification results (release candidate)

- `tsc --noEmit`, `eslint`: clean. `vitest`: 19 files, 270 tests passed. `npm audit --omit=dev`: 0 vulnerabilities. `npm run build`: passed.
- Playwright Chromium (desktop): 212/212. Playwright iPhone project (mobile emulation, WebKit-based viewport suite): all passed after `journeys.spec.ts` was updated so the two-day count excludes Djerba island trips.
- Playwright WebKit (djerba, djerba-pickup, catalogue-ux-quality, language-selector): passed. `hydration-locales` on WebKit: 6 of 7 locales pass.
- **Known pre-existing issue, not caused by this release:** WebKit shows React hydration error #418 for the Italian (`it`) locale. It reproduces identically on the previous production build (`7b411a7`). The server HTML and the hydrated page differ in season-dependent homepage content. It is not yet fixed; Chromium shows no hydration errors. WebKit also logs RSC prefetch "access control checks" errors that are filtered in the hydration spec, and they also occur on the previous build.
