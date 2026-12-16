# Circuit photography register

Branch `feature/carrefour-circuits`, 16 December 2026. Every photo used by the four new journeys, where it comes from and what it may be used for. Generated from [data/media-manifest.json](../data/media-manifest.json); the full library ledger is [ASSET-SOURCES.md](ASSET-SOURCES.md).

## Rules followed

- Only photos already in Adaymore's licensed library (Wikimedia Commons, CC0, CC BY, CC BY-SA), plus **one new photo** (Korbous, CC0).
- No Carrefour, hotel or guesthouse photography. No AI-generated image of a real place.
- Every accommodation photo shows the town or the kind of stay, **not the property**, and carries an "Illustrative photo" label on the page. No photo represents a named hotel or guesthouse.
- Each journey uses its own set: the four covers are four different photos, and no journey reuses the generic Sahara hero.
- Sizes: originals are 1440 to 1800 px WebP; `scripts/build-image-sizes.mjs` writes 320, 640, 828 and 1200 px copies at build time, and pages request the size the layout needs (`sizes`), so phones and tablets get smaller files.
- CC BY and CC BY-SA require attribution: author and licence are stored with each image and shown in the gallery's full-screen view.

## New photo

| ID | Subject | Author | Licence | Source | Checked |
|---|---|---|---|---|---|
| `korbous-coast-sunset` | Cove at Korbous, Cap Bon | Smailtn | CC0 | [Commons](https://commons.wikimedia.org/wiki/File:Sunset_from_Korbous_Tunisia.jpg) | Viewed; 1440×960 WebP, 178 KB |

A second Korbous photo (Aïn Kanassira hot-spring beach, CC BY-SA 4.0) was downloaded and **rejected**: litter on the shore.

## 5-Day Authentic Tunisia: Zaghouan, Carthage & Cap Bon

| Photo ID | Subject | Used as | Author | Licence | Source |
|---|---|---|---|---|---|
| `zriba-village-above` | Zriba El Oulia | cover | KarimJerbi | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Zriba_Olia_village_from_an_adjacent_mountain.jpg) |
| `zaghouan-temple-nymphaeum` | Temple of the Waters | gallery, day 2 | Citizen59 | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:TempleEauxZaghouan.jpg) |
| `zaghouan-spring-fields` | Zaghouan countryside | gallery, day 2, stay (illustrative) | Smailtn | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Paysage_de_Zaghouan_au_Printemps.jpg) |
| `carthage-antonine-sea` | Antonine Baths | gallery, day 3 | Institute for the Study of the Ancient World | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Antonine_Baths_at_Carthage.jpg) |
| `sidi-bou-said-rooftops` | Sidi Bou Saïd | gallery, day 3 | Habib M'henni | CC BY 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Sidi_Bou_Said,_Tunisia,_19_March_2018_DSC_8004.jpg) |
| `tunis-medina-souks` | Tunis Medina Covered Souks | gallery, day 3 | Youssefbensaad | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Souk_el_berka_Tunis_01.JPG) |
| `korbous-coast-sunset` | Korbous coast, Cap Bon | gallery, day 4 | Smailtn | CC0 | [Commons](https://commons.wikimedia.org/wiki/File:Sunset_from_Korbous_Tunisia.jpg) |
| `nabeul-potter` | Nabeul pottery | gallery, day 4 | SouthAngel:) | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Potter_in_Nabeul.jpg) |
| `hammamet-medina-rooftops` | Hammamet medina | gallery, day 4 | Marc Ryckaert (MJJR) | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hammamet_Medina_R01.jpg) |
| `hammamet-beach` | Hammamet Mediterranean Beach | day 1, day 5 | Marc Ryckaert ( MJJR ) | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hammamet-Sud_beach_R01.jpg) |
| `hammamet-yasmine-marina` | Yasmine Hammamet Marina | day 1, day 4, stay (illustrative) | Kritzolina | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Jachthafen_von_Yasmine_Hammamet,_Januar_2015.jpg) |
| `zaghouan-mountain` | Djebel Zaghouan | day 2 | Smailtn | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Climb_Jbal_Zaghouan.jpg) |
| `zriba-evening-lane` | Zriba El Oulia | day 2 | Brahim Guedich | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:ZRIBA-2019_by_brahim_Guedich-0003.jpg) |
| `zaghouan-massif` | Djebel Zaghouan | day 3 | Nono vlf | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Djebel_Zaghouan_vu_de_Zriba.jpg) |

## 8-Day Coast & Oasis from Your Hotel

| Photo ID | Subject | Used as | Author | Licence | Source |
|---|---|---|---|---|---|
| `douz-desert-dunes` | Douz Sahara Sand Dunes | cover, day 2 | McKay Savage from London, UK | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia_10-12_-_121_-_Douz_Sahara_Trek_(6609312913).jpg) |
| `el-jem-exterior` | El Jem Amphitheatre Exterior | gallery, day 2 | Skander zarrad | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Amphitheatre_El_Jem_-_vue_exterieur.jpg) |
| `matmata-troglodyte-pit` | Matmata Troglodyte Cave Dwellings | gallery, day 2 | Yamen | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Buildings_in_caves_Matmata_006.jpg) |
| `chebika-mountain-oasis` | Chebika Mountain Oasis & Waterfall | gallery, day 3 | Dennis G. Jarvis | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia-4025_-_Waterfall_of_the_Oasis_(7849938786).jpg) |
| `tamerza-canyon` | Tamerza Canyon & Mountain Oasis | gallery, day 3 | Pa681998 | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Canyons_of_Tamerza.jpg) |
| `kairouan-great-mosque` | Great Mosque of Kairouan Courtyard | gallery, day 4 | Keith Roper | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Courtyard_and_minaret_of_the_Great_Mosque_of_Kairouan,_Tunisia.jpg) |
| `carthage-antonine-baths` | Antonine Baths of Carthage | gallery, day 6 | Dennis G. Jarvis | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia-2963_-_Antonine_Baths_(7846402382).jpg) |
| `sidi-bou-said-streets` | Sidi Bou Saïd Blue and White Streets | gallery, day 6 | Mstyslav Chernov | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Streets_of_Sidi_Bou_Said._Northern_Tunisia,_Mediterranean_Sea,_Northern_Africa.Streets_of_Sidi_Bou_Said._Northern_Tunisia,_Mediterranean_Sea,_Northern_Africa.jpg) |
| `monastir-coast` | Monastir Mediterranean Coastline | gallery, day 1, day 4, day 5, day 6, day 7, day 8, stay (illustrative) | Monastir | CC0 | [Commons](https://commons.wikimedia.org/wiki/File:Monastir-_Al_Qurayyah_beach.jpg) |
| `chott-el-jerid-salt-lake` | Chott El Jerid Salt Lake | day 3 | Benmahjoub mohamed | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Chott_el_jerid.jpg) |
| `tozeur-medina-bricks` | Tozeur Ouled El Hadef Brick Medina | day 3 | Tsaag Valren | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Medina_de_Tozeur_04.jpg) |
| `tunis-medina-souks` | Tunis Medina Covered Souks | day 6 | Youssefbensaad | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Souk_el_berka_Tunis_01.JPG) |
| `hammamet-kasbah-medina` | Hammamet Kasbah & Medina | day 7 | Marc Ryckaert ( MJJR ) | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hammamet_Kasba_R03.jpg) |
| `nabeul-ceramic-painter` | Nabeul ceramics | day 7 | SouthAngel:) | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Ceramist_in_Nabeul_painting_a_plate.jpg) |
| `douz-desert-gateway` | Douz Gateway to the Sahara | stay (illustrative) | LBM1948 | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Douz_1992_05.jpg) |
| `tozeur-oasis-palms` | Tozeur Date Palm Oasis | stay (illustrative) | Cyril Romier | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tozeur_Oasis_at_sunset.jpg) |

## 11-Day Classic Grand Tour: Cap Bon, Zaghouan & the Oases

| Photo ID | Subject | Used as | Author | Licence | Source |
|---|---|---|---|---|---|
| `dougga-capitol-front` | Dougga | cover, day 4 | Monaam Ben Fredj | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:The_Capitole_of_Dougga,_Tunisia.jpg) |
| `cap-bon-kerkouane-ruins` | Kerkouane UNESCO Punic Ruins | gallery, day 3 | Kritzolina | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Kerkouane,_Tunesien_Januar_2015_03.JPG) |
| `zaghouan-temple-nymphaeum` | Temple of the Waters | gallery, day 5 | Citizen59 | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:TempleEauxZaghouan.jpg) |
| `kairouan-mosque-courtyard` | Great Mosque of Kairouan | gallery, day 6 | Yamen | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Medina_of_Kairouan_17042022_010.jpg) |
| `tamerza-canyon` | Tamerza Canyon & Mountain Oasis | gallery, day 7 | Pa681998 | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Canyons_of_Tamerza.jpg) |
| `douz-desert-dunes` | Douz Sahara Sand Dunes | gallery, day 8 | McKay Savage from London, UK | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia_10-12_-_121_-_Douz_Sahara_Trek_(6609312913).jpg) |
| `matmata-berber-interior` | Matmata Underground Berber Courtyard | gallery, day 9 | Habib M'henni | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:H%C3%B4tel,_Sidi_Driss,_Star_Wars,_mars_2022,_DSC_2269.jpg) |
| `el-jem-arena` | El Jem Amphitheatre Arena Floor | gallery, day 9 | Mrabet.amir | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Interior_view_of_the_amphitheatre.jpg) |
| `sousse-ribat-medina` | Ribat & Medina of Sousse | gallery, day 10 | Sharon Hahn Darlin | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Medina_of_Sousse,_Sousse_Governorate,_Tunisia,_January_2024_-_Ribat_Fortress.jpg) |
| `sidi-bou-said-door` | Sidi Bou Saïd | gallery, day 2 | Bernard Gagnon | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Door_Sidi_Bou_Said.jpg) |
| `hammamet-beach` | Hammamet Mediterranean Beach | day 1, day 11 | Marc Ryckaert ( MJJR ) | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hammamet-Sud_beach_R01.jpg) |
| `hammamet-yasmine-marina` | Yasmine Hammamet Marina | day 1, day 2, stay (illustrative) | Kritzolina | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Jachthafen_von_Yasmine_Hammamet,_Januar_2015.jpg) |
| `tunis-medina-souks` | Tunis Medina Covered Souks | day 2 | Youssefbensaad | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Souk_el_berka_Tunis_01.JPG) |
| `carthage-antonine-sea` | Antonine Baths | day 2 | Institute for the Study of the Ancient World | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Antonine_Baths_at_Carthage.jpg) |
| `cap-bon-nabeul-pottery` | Nabeul Traditional Ceramics & Pottery | day 3 | SouthAngel:) | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Potteries_in_Nabeul.jpg) |
| `cap-bon-kelibia-fort` | Kelibia Fortress, Cap Bon | day 3 | Majbri wael | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Fort_de_K%C3%A9libia_08.jpg) |
| `hammamet-kasbah-medina` | Hammamet Kasbah & Medina | day 3 | Marc Ryckaert ( MJJR ) | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hammamet_Kasba_R03.jpg) |
| `zaghouan-spring-fields` | Zaghouan countryside | day 4, stay (illustrative) | Smailtn | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Paysage_de_Zaghouan_au_Printemps.jpg) |
| `zriba-village-above` | Zriba El Oulia | day 5 | KarimJerbi | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Zriba_Olia_village_from_an_adjacent_mountain.jpg) |
| `zaghouan-massif` | Djebel Zaghouan | day 5 | Nono vlf | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Djebel_Zaghouan_vu_de_Zriba.jpg) |
| `tozeur-oasis-palms` | Tozeur Date Palm Oasis | day 6, stay (illustrative) | Cyril Romier | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tozeur_Oasis_at_sunset.jpg) |
| `chebika-mountain-oasis` | Chebika Mountain Oasis & Waterfall | day 7 | Dennis G. Jarvis | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia-4025_-_Waterfall_of_the_Oasis_(7849938786).jpg) |
| `tozeur-medina-bricks` | Tozeur Ouled El Hadef Brick Medina | day 7 | Tsaag Valren | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Medina_de_Tozeur_04.jpg) |
| `chott-el-jerid-horizon` | Chott El Jerid Desert Horizon | day 8 | Nagaboussi | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Chott_El_Jerid_(site_Ramsar)_04.jpg) |
| `sousse-boujaffar-coast` | Boujaffar Coastline, Sousse | day 9, day 10, stay (illustrative) | Manuel G. O. | CC BY 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Sousse_beach_-_panoramio.jpg) |
| `port-el-kantaoui-marina` | Port El Kantaoui Marina | day 10 | Tony Hisgett | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Port_El_Kantaoui_Marina,_Sousse.jpg) |
| `douz-desert-gateway` | Douz Gateway to the Sahara | stay (illustrative) | LBM1948 | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Douz_1992_05.jpg) |

## 4-Day New Year in the Sahara

| Photo ID | Subject | Used as | Author | Licence | Source |
|---|---|---|---|---|---|
| `activity-desert-camp-stars` | Sahara Desert Camp | cover, day 2, stay (illustrative) | cattan2011 | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Berber_camp,_Erg_Chebbi,_Sahara_Desert,_Morocco.jpg) |
| `douz-desert-dunes` | Douz Sahara Sand Dunes | gallery, day 1 | McKay Savage from London, UK | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia_10-12_-_121_-_Douz_Sahara_Trek_(6609312913).jpg) |
| `activity-camel-caravan` | Camel Caravan in the Sahara | gallery, day 2 | McKay Savage from London, UK | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia_10-12_-_123_-_Douz_Sahara_Trek_(6609314611).jpg) |
| `el-jem-exterior` | El Jem Amphitheatre Exterior | gallery, day 1 | Skander zarrad | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Amphitheatre_El_Jem_-_vue_exterieur.jpg) |
| `matmata-troglodyte-pit` | Matmata Troglodyte Cave Dwellings | gallery, day 1 | Yamen | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Buildings_in_caves_Matmata_006.jpg) |
| `chott-el-jerid-horizon` | Chott El Jerid Desert Horizon | gallery, day 2 | Nagaboussi | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Chott_El_Jerid_(site_Ramsar)_04.jpg) |
| `chebika-mountain-oasis` | Chebika Mountain Oasis & Waterfall | gallery, day 3 | Dennis G. Jarvis | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tunisia-4025_-_Waterfall_of_the_Oasis_(7849938786).jpg) |
| `kairouan-great-mosque` | Great Mosque of Kairouan Courtyard | gallery, day 4 | Keith Roper | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Courtyard_and_minaret_of_the_Great_Mosque_of_Kairouan,_Tunisia.jpg) |
| `douz-desert-gateway` | Douz Gateway to the Sahara | day 1, stay (illustrative) | LBM1948 | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Douz_1992_05.jpg) |
| `tozeur-oasis-palms` | Tozeur Date Palm Oasis | day 3, stay (illustrative) | Cyril Romier | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Tozeur_Oasis_at_sunset.jpg) |
| `monastir-coast` | Monastir Mediterranean Coastline | day 4 | Monastir | CC0 | [Commons](https://commons.wikimedia.org/wiki/File:Monastir-_Al_Qurayyah_beach.jpg) |

