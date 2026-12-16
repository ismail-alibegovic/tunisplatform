# Carrefour Voyages Tunisia circuits: catalogue audit

Branch `feature/carrefour-circuits`, 16 December 2026. Requested by the operator (Zouhaier) as the reference for expanding Adaymore's multi-day catalogue.

This is a **route and product-structure audit only**. No Carrefour text, photo, price, review or branding was copied into Adaymore. Descriptions below are paraphrased facts for the operator. Price amounts were deliberately not recorded.

## Method

| Step | What was done |
|---|---|
| Listings | The Tunisia circuit search (`/serp?...MCMA.TN`) claims **46 offers** ("Circuit (45)" in its facet). All four result pages were read, plus the per-destination listings for Djerba (2 pages), Sousse, Tunis, Tozeur, Monastir and Hammamet. |
| Product pages | **28 product pages** were read in detail (itinerary, hotels, meals, inclusions, options, transport, group size). The other 18 listings were identified from their cards as hotel, extension or listing variants of a route whose page was read. |
| Dead link | The Grand Tour link supplied in the brief (`s_pid=749384`) returns HTTP 404. Three live listings of the same 11-day route were read instead (`654119`, `658661`, `457853`). |
| Secondary | Départ Travel Services (`/eng/`, `/circuit-sur-mesure-en-tunisie/`, `/le-grand-tour-de-tunisie-2/`) was reviewed in the previous audit ([DEPART-FINAL-GAP-AUDIT.md](DEPART-FINAL-GAP-AUDIT.md), [MULTIDAY-CATALOGUE-EXPANSION.md](MULTIDAY-CATALOGUE-EXPANSION.md)); nothing new was found that changes the conclusions here. |
| Distances | Adaymore's own distances and times come from OSRM (OpenStreetMap) per departure hub, cached in `data/routes.json`. Carrefour's stated distances are quoted only where they reveal an inconsistency. |

Every page fetched returned part verbatim and part as an extracted summary; where they disagreed, the verbatim text was used.

## Totals

| Measure | Count |
|---|---|
| Carrefour products reviewed (distinct product IDs) | **46** |
| Product pages read in full | 28 |
| Unique routes after removing hotel, airport and listing duplicates | **17** |
| Routes already covered by an existing Adaymore circuit | **9** |
| New Adaymore programmes created | **4** (adapted from 6 Carrefour routes) |
| Routes flagged for client approval, not built (Djerba overnights or start) | **2** (R4, R9b); the Djerba-start versions of 7 covered routes are also flagged |
| Products that differ only in hotel or beach-extension hotel ("accommodation variants") | **16** |
| Listing duplicates (same route, different listing, operator or private label) | **13** |
| Check: 17 routes + 13 duplicates + 16 hotel variants | 46 |
| Unresolved questions added to [CLIENT-CONFIRMATIONS.md](CLIENT-CONFIRMATIONS.md) | **18** |

Common to all 46: flights from France, Belgium or Switzerland are part of the package; guides are French-speaking; hotels are "or similar"; drinks and tourist tax are excluded; a "from" price per person is shown. No product lists a single-room supplement amount; two list child rates (2 to 11 sharing with two adults).

## Route families

Each family lists every product ID found. "Equivalent" is the closest existing Adaymore circuit. "Decision" says what was done.

### R1. Authentic Tunisia, 5 days / 4 nights (the client's priority product)

| Product ID | Listing name | Notes |
|---|---|---|
| 665268 | Circuit Tunisie Authentique, départ garanti 2 personnes | The product the client sent. Unnamed 5-star hotel in Hammamet |
| 747834 | Circuit Tunisie authentique | Same route (another operator). Coach max 34, group 2 to 25, D1 dinner not included |
| 672769 | Circuit Vivre la Tunisie du Terroir | Same route (Kepler). Minibus |
| 679147 | Circuit Escapade Tunisienne | Same route. Names a 4-star Hammamet hotel; group 3 to 30 |

| Field | Facts |
|---|---|
| Arrival / departure | Tunis or Monastir airport, transfer to Hammamet (60 to 72 km) |
| Day 1 | Hammamet; free afternoon; welcome cocktail and dinner. Night: 5-star hotel, Hammamet |
| Day 2 | Zaghouan Water Temple, old town (Sidi Ali Azouz mausoleum, Roman gate). Check-in at a rural eco-guesthouse. Bread and pastry workshops, "living museums" (old cars, olive press turned by a dromedary, farm tools), herb distillation, a reconstructed barber's shop. Sunset at Zriba El Oulia. B, L, D. Night: guesthouse |
| Day 3 | Carthage (Antonine Baths, Punic quarter, Byrsa), tea at Sidi Bou Saïd, lunch in a traditional restaurant, Tunis medina souks. Back to the guesthouse. 140 to 150 km. B, L, D |
| Day 4 | Korbous hot springs (foot bath), Nabeul spice market and pottery, fish lunch, Hammamet medina, farewell dinner with music. 140 to 175 km. L, D. Night: 5-star hotel, Hammamet |
| Day 5 | Free morning, airport. B |
| Accommodation | 2 nights 5-star hotel Hammamet (or 4-star on 679147), 2 nights rural guesthouse near Zaghouan |
| Meals | Full board except D1 (half board) |
| Included | Flights, transfers, minibus or coach, licensed guide, programme activities |
| Optional | Hammam/spa at the guesthouse, quad, hike, horse riding, climbing, zip line, carriage, pottery wheel, hotel spa |
| Group | 2 to 25 or 3 to 30 depending on listing; "guaranteed from 2" in the title |

**Inconsistencies in the reference, and how Adaymore resolves them**

| Inconsistency | Resolution |
|---|---|
| 665268's inclusions list "night 2 full board at the hotel" while the itinerary places night 2 at the guesthouse | Follow the itinerary: hotel nights 1 and 4, guesthouse nights 2 and 3. It is the only order that works geographically (Zaghouan is the base for the Carthage day) |
| 747834 says "guesthouse D2 to D4" while D4 ends in Hammamet | Same resolution |
| 747834 includes "full board from D1 dinner" but says D1 dinner is free | D1 dinner marked "to be confirmed" on Adaymore |
| D4 breakfast is not mentioned | Marked included (the guest wakes at the guesthouse); listed for confirmation |
| Day distances differ by listing (D3 140 vs 150 km, D4 140 vs 175 km) | Adaymore uses its own OSRM distances per hub |
| The guesthouse is named in the reference | Adaymore shows "rural guesthouse near Zaghouan", **not the property name**, until the operator confirms a partner |

**Equivalent:** none (the Zaghouan day trip exists, but not a guesthouse stay).
**Decision: new programme** `five-day-authentic-tunisia-zaghouan-carthage-cap-bon`.

### R2. Grand Tour of Tunisia, 11 days / 10 nights

| Product ID | Listing | Notes |
|---|---|---|
| 654119 | Circuit Le Grand Tour De La Tunisie | Arrives Tunis, leaves Tunis or Monastir; group 3 to 40; departures Thursday or Friday |
| 658661 | Circuit Le Grand Tour de Tunisie | Salaün; Mouradi 4-star hotels named; group 2 to 27; its visit list puts Dougga on D3 and mentions Tabarka, which the itinerary does not |
| 457853 | Le Grand Tour de Tunisie, départ garanti dès 2 personnes | Kepler; flights optional; hotels unnamed |
| 749384 | (link in the brief) | HTTP 404 |

Days: Hammamet (D1) · Tunis medina, Carthage, Sidi Bou Saïd (D2) · Cap Bon: Nabeul, Kelibia, Kerkouane (D3) · Dougga, then a rural guesthouse near Zaghouan (D4) · Zaghouan Water Temple, farm, Berber dinner (D5) · Kairouan to Tozeur (D6) · 4x4 to Tamerza and Chebika, Tozeur (D7) · Chott el Jerid to Douz (D8) · Matmata, Gabès market, El Jem to Sousse (D9) · Sousse, Port El Kantaoui (D10) · departure (D11).
Nights: Hammamet 3, Zaghouan 2, Tozeur 2, Douz 1, Sousse 2. 4-star "or similar". Full board (10 B, 8 to 9 L, 10 D). Coach; 4x4 on D7.

**Equivalent:** Adaymore's 10-day Grand Tour covers the same country but camps at Douz, adds Ksar Ghilane and Tataouine and skips Cap Bon and Sousse; the 11-day road trip covers the north-west.
**Decision: new programme** `eleven-day-classic-grand-tour-cap-bon-zaghouan`, a hotel-and-guesthouse version with no camp. The longest day (D6, about 6 h on the road) is stated on the page.

### R3. Trésors de Tunisie 3*, 8 days / 7 nights — 407684

Hammamet (D1) · Tunis medina, Carthage, Sidi Bou Saïd (D2) · El Jem, Matmata, Douz (D3) · dunes ride, Chott, Tozeur (D4) · 4x4 Chebika, Tamerza, Kairouan, Monastir (D5) · Monastir mausoleum and ribat, Sousse, Port El Kantaoui, Hammamet (D6) · Nabeul and Hammamet (D7) · departure. 3-star hotels: Hammamet 4 nights, Douz, Tozeur and Monastir 1 each. Full board. Group 6 to 50. Inconsistency: the Monastir hotel has two different names on the same page.
**Equivalent:** 7-day north-to-south circuit, plus the hub day trips. **Decision: covered.**

### R4. Balade Tunisienne / Douceur Tunisien, 8 days, with Djerba overnights

| Product ID | Listing |
|---|---|
| 658820 | Circuit Balade Tunisienne (Tunis listing) |
| 534341 | Circuit la balade Tunisienne (Djerba listing) |
| 514120 | Circuit Douceur Tunisien, Carrefour exclusive (same skeleton, no guide named) |
| 697006, 696999 | + extension One Resort Aqua & Spa 4* (Monastir), 13 days |
| 697008 | + extension Eldorador The Mirage 5*, 13 days |
| 697000, 697001 | + extension Monarque Club Rivage 4*, 11 days |

Hammamet (D1) · Tunis, Carthage, Sidi Bou Saïd (D2) · Kairouan, Gafsa, Tozeur (D3) · Tozeur, Nefta, optional 4x4 oases (D4) · Chott, Douz, Matmata to **Djerba** (D5) · **Djerba** island (D6) · Gabès, El Jem, Hammamet (D7) · departure. Group 2 to 34. 658820's hotel list (Hammamet 1, Tozeur 2, Djerba 3, Monastir 1) contradicts its itinerary (Hammamet 3, Tozeur 2, Djerba 2).
**Equivalent:** without Djerba, this is the 7-day north-to-south circuit. **Decision: flagged.** Djerba is out of Adaymore's scope by an earlier decision ([DEPART-FINAL-GAP-AUDIT.md](DEPART-FINAL-GAP-AUDIT.md), item 15). The **beach extension** (5 nights in Monastir or Hammamet) is inside the hubs and was implemented as a "beach nights" option on every circuit, up to the 14-day maximum (for example 7-day circuit + 6 nights = 13 days).

### R5. Mer & Oasis, 8 days — 414325, 423173 (private)

Hammamet base 5 nights, with a 3-day 4x4 loop: El Jem, Gabès, Matmata, Douz (D3) · Douz dunes, Nouil, Zaafrane, Chott, Tozeur or Nefta (D4) · Chebika, Tamerza, Mides, Gafsa, back by Kairouan (D5). Free days D2, D6, D7. Group from 4; 5 to 6 per 4x4. Children "not recommended".

### R6. Ôcircuit Essentiel, 8 days — 660614

Sousse base 5 nights; El Jem, Gabès, Matmata, Douz (D3, about 400 km) · Kebili, Chott, Tozeur (D4) · Gafsa, Kairouan, Sousse (D5, about 350 km). Free days D2, D6, D7. Group 5 to 50. Child rates 2 to 11.

### R7. Découverte de la Tunisie, hotel-based, 8 days — ten hotel variants

612762 Royal Thalassa Monastir 5* · 370933 El Mouradi Skanès 4* · 411112 Iberostar Kuriat Palace 5* · 370934 El Mouradi Palace 5* · 370932 El Mouradi Palm Marina 5* · 411107 Occidental Sousse Marhaba 4* · 411110 Iberostar Diar El Andalous 5* · 411109 Iberostar Kantaoui Bay 5* · 411741 JAZ Tour Khalef 5* · 411108 Mövenpick Sousse 5*.

One beach hotel all week, all inclusive; a 2-day desert loop (El Jem, Matmata, Douz; Chott, Tozeur, Chebika, Tamerza, Kairouan), a Tunis, Carthage and Sidi Bou Saïd day, a Hammamet and Nabeul day, free days. The thalassotherapy centre at the Royal Thalassa is a separate paid service.

**R5 to R7 equivalent:** the 3-day Grand Sahara circuit covers the desert loop; the day trips exist separately. Nothing combined them into one week around the guest's hotel.
**Decision: one new programme** `eight-day-coast-and-oasis-from-your-hotel` (R5, R6 and R7 merged). It keeps the guest's own hotel in one of the six hubs and does not name or claim any of these hotels. Thalassotherapy is an optional experience. The desert loop is 2 nights (Douz, Tozeur), as in R5 and R6, because R7's one-night version needs a 600 km day.

### R8. Tunisie, terre de civilisations millénaires, 8 days — 717468

Hammamet · Utica, Bizerte, Sejnane, Tabarka · Aïn Draham, Bulla Regia, Dougga, El Kef · Makthar, Sbeitla · Kairouan, El Jem, Monastir · Monastir, Sousse, Hammamet · Bardo, Tunis, Carthage, Sidi Bou Saïd. Group from 4. Inconsistencies: night 7 is not stated; a 2-star hotel at El Kef against a "3 or 4-star" claim; D3 packs three sites into one day.
**Equivalent:** 9-day UNESCO journey and 11-day road trip. **Decision: covered.** Utica and Bizerte remain a gap; customers can ask for them through "Customize this journey" ("places you would like to add").

### R9a. Réveillon au cœur du désert, from Sousse, 5 days — 700318

Sousse (2 nights) · Matmata, Douz (2 nights): New Year's Eve dinner in a Bedouin tent with music, camel or carriage at sunset, optional tent night · Chott, Tozeur, Chebika, Tamerza, Mides, back to Sousse (about 400 km). French- and English-speaking guide. Single supplement compulsory when alone. Child rates 2 to 11.
**Decision: new programme** `four-day-new-year-in-the-sahara` (30 Dec to 2 Jan), with a night in Tozeur instead of a 400 km return day. Shown as a proposed, not guaranteed, departure.

### R9b. Réveillon au cœur du désert, from Djerba, 5 days — 700317

Djerba · Tataouine, Chenini, Douz (2 nights, New Year's Eve) · Matmata, Tamezret, Toujane, Djerba. **Decision: flagged** (Djerba start); R9a covers the product from the hubs.

### R10. Southern 4x4 circuits from Djerba, 8 days

| Route | Product IDs | Nights | Notes |
|---|---|---|---|
| La Saharienne en 4x4 | 422654; 423704 (private); 744826 Couleurs du sud (private, D4 Ong Jemel instead of Nefta) | Djerba 4, Ksar Ghilane camp 1, Douz 1, Tozeur 1 | Max 5 adults per 4x4; group from 4; "not recommended for children" |
| Désert Intense / Rose des Sables | 654114; 651391 (4*); 658821 Rose des Sables; 685536 Combiné Djerba et désert en 4x4 | Djerba 4, Ksar Ghilane camp 1, Tozeur 2 | 658821's hotel list gives 6 nights against 7; 685536 max 6 per group |
| Aventure en 4x4 entre oasis et ksour | 224149 | Djerba or Zarzis 3, Ksar Ghilane camp 1, Douz 1, Tozeur 2 | Ksar Hadada, Douiret, Ksar Hallouf, Toujane |
| Sensations dans le sud tunisien en 4x4 | 551324 | Djerba 3, Ksar Ghilane camp 1, Tozeur 2, **troglodyte house in Matmata** 1 | Max 6 per 4x4 |
| Les Trésors du Sud Tunisiens | 685322 | Djerba 2, troglodyte house Zammour 1, **nomad camp by camel** 1, Tozeur 1, troglodyte house Matmata 1 | Group 2 to 20; camel ride included |

**Equivalent:** 8-day Deep South (Matmata, Tataouine ×2, Ksar Ghilane, Douz camp, Tozeur ×2), 4-day Berber ksour, 3-day and 7-day camel treks. **Decision: covered** from the hubs; the Djerba-start versions are **flagged**. The troglodyte-house night is a real gap; it can be requested through "Traditional houses where possible" in the request and noted for the operator (CC-C9).

### R11. Djerba beach hotel with a short desert loop, 8 days

| Route | Product IDs | Notes |
|---|---|---|
| Circuit plage + désert de Tozeur | 698166 Framissima Djerba Holiday Beach; 413707 Framissima Royal Karthago; 413708 Framissima Golf Beach | 4 beach days in Djerba, then Medenine, Toujane, Matmata, Kebili, Chott, Tozeur · Chebika, Tamerza, Mides by 4x4, Douz · El Hamma, Tataouine, Chenini, Djerba |
| Séjour Djerba + excursion Tozeur | 745718 El Mouradi Djerba Menzel | 6 beach nights; a 2-day trip: Gabès, Chott, Tozeur, Tamerza, Chebika, Mides · Tozeur, Douz, Matmata |

**Equivalent:** 2-day Sahara Express and 3-day Grand Sahara from the hubs, plus beach nights. **Decision: covered**; the Djerba versions are flagged. The new 8-day Coast & Oasis is the hub-based equivalent.

## What Carrefour offers that Adaymore did not

| Gap | Now |
|---|---|
| A rural guesthouse stay | Added (5-day Authentic, 11-day Classic Grand Tour) |
| A week built around the guest's own beach hotel | Added (8-day Coast & Oasis) |
| Circuit followed by beach nights (11 to 13-day packages) | Added as a "beach nights" option on every circuit, within 14 days |
| A dated New Year's departure | Added (4-day New Year in the Sahara) |
| Airport arrival and departure | Every circuit now shows Monastir, Enfidha-Hammamet and Tunis-Carthage on request (not on the dated New Year departure) |
| Meal plan per day, accommodation per night | Shown on every circuit; older circuits say "to be confirmed" |
| Night in a troglodyte house | Not built: needs a named property; request option and open question |
| Utica and Bizerte | Not built: request option ("places to add") |
| Djerba, Zarzis | Out of scope by decision; flagged |

## Not taken from the reference

Flights inside the price; French as the only guide language; hotel and guesthouse names; prices, discounts and "from" figures; "guaranteed departure" wording; reviews; photos; descriptions.
