# Tunezja.travel.pl — competitor audit

Prepared for the Adaymore operator. Evidence accessed **20 December 2026**. Every
price below was read from the competitor's own public price lists; nothing is
estimated. Structured evidence: `docs/competitor-evidence/tunezja-travel-2026.json`
(sources, dates, prices per region) and `docs/competitor-evidence/tunezja-price-mapping.json`
(product-to-product mapping). Generated tables: `docs/TUNEZJA-TRAVEL-PRODUCT-MATRIX.csv`
and `docs/TUNEZJA-TRAVEL-PRICE-COMPARISON.csv` (rebuild with
`node scripts/build-competitor-matrix.mjs`).

No competitor text, branding, maps or photos were copied into the Adaymore site.
Personal names and phone numbers seen on the competitor's pages are not recorded here.

## 1. Sources and access log

| Source | What it is | Date on the document | Used for |
|---|---|---|---|
| `https://tunezja.travel.pl/wycieczki/ceny/aktualny-cennik/` | Price-list page (embeds the PDFs) | published 2023-04-02, modified 2024-03-25 | Terms, payment, currency |
| Google Drive `1UYE4SaqF78uLKI3yLAq4gRYtqxHaaSOG` | Sousse – Kantaoui – Skanes – Monastir price list 2026, 5 pages | valid from 2026-04-08 | Prices, weekdays |
| Google Drive `1y506D1gUkrvSfXH46lXqiXmxxJRRB6Kc` | Hammamet – Nabeul price list 2026, 5 pages | valid from 2026-03-30 | Prices, weekdays |
| Google Drive `1X33TFI_AAR47VMAmR5DmKuvYy_ZljFIX` | Mahdia price list 2026, 5 pages | valid from 2026-04-08 | Prices, weekdays |
| Google Drive `1o8G5MWh1eE7PSiTlHhQr6rVKmdebccpi` | Djerba – Zarzis price list 2026, 5 pages | valid from 2026-03-30 | Out of scope (recorded only) |
| 25 product, booking, group, "why us" and "about" pages | Itineraries, inclusions, timings, booking form | various | Product matching, customer journey |

Access method: ordinary public HTTPS requests and the public "download" export of the
four Drive files. No login, paywall or access control was bypassed.

**2027 edition:** not published. The price-list page embeds only the 2026 PDFs on the
access date. The comparison therefore uses the 2026 lists; re-run the generator when a
2027 list appears.

## 2. How the competitor sells

* **One price per resort region.** Sousse, Port El Kantaoui, Skanes and Monastir share
  one price. Hammamet–Nabeul and Mahdia have their own lists. Tunis is not a departure.
  Adaymore prices Monastir, Sousse and Port El Kantaoui separately, so one competitor
  price is compared with each of them.
* **Weekday layout.** Each list is a weekly timetable (Thursday to Wednesday). Friday is
  kept for groups and private trips. Customers read "what runs on which day" at a glance.
* **Adult and child (to 12) prices.** No infant rule published.
* **Icons** show Polish-speaking guide, meals, entry tickets, tent night and 4x4.
* **Group by default.** Private departures and group discounts are "on request"; no
  private price is published.
* **Booking:** a web form (arrival and departure dates, hotel and resort, excursions per
  resort, adults and children counts, e-mail, preferred contact channel, tour operator,
  how they heard, coupon, notes, consent boxes). Price and confirmation come back by
  e-mail. Payment is cash in Tunisia by default; bank prepayment possible.
* **Price promise:** the list price is a maximum; a lower price from the guest's
  tour-operator representative is matched on proof.
* **Trust claims (not verified by us):** licensed Tunisian agency, activity since 2001,
  more than 10,000 Polish guests, accident insurance included. Reviews are comments under
  product pages, positive and negative.
* **Not found:** cancellation terms, refund rules, published private prices, an English
  or other-language version of the price lists.

## 3. Mainland products and prices (2026)

Prices in EUR, adult / child. "SOU" = Sousse–Kantaoui–Skanes–Monastir, "HAM" =
Hammamet–Nabeul, "MAH" = Mahdia.

| Competitor product (English description) | Duration | Weekdays | SOU | HAM | MAH | Includes |
|---|---|---|---|---|---|---|
| Safari Express — Sahara in one day | ~20 h (04:00 to after midnight) | Mon, Thu | 90 / 65 | 95 / 70 | 90 / 65 | Polish guide, lunch |
| Sahara Explorer — two days, hotel night | 2 days | Mon, Thu | 130 / 85 | 135 / 90 | 135 / 90 | 4★ hotel half board |
| Sahara and Ksour — two days, Berber tent at Ksar Ghilane | 2 days | Mon, Thu (only a few times a year) | 110 / 75 | 115 / 80 | 115 / 80 | Tent night, meals |
| Tunis, Carthage, Sidi Bou Said + new medina | 1 day | Tue, Sat | 60 / 45 | 60 / 45 | 65 / 50 | Lunch, entry tickets |
| 3 in 1: El Jem, Monastir, Sousse | 1 day | Sun, Wed | 45 / 35 | 50 / 40 | 50 / 40 | Entry tickets; lunch extra |
| Three UNESCO sites: El Jem, Kairouan, Sousse | 1 day | Sun, Wed | 60 / 45 | 65 / 50 | 65 / 50 | Entry tickets, lunch |
| Sidi Bou Said + El Jem ("Instagram" day) | 1 day | Sun, Wed | 65 / 50 | 65 / 50 | 65 / 50 | Entry tickets |
| Sidi Bou Said half day | ½ day | Sun, Wed | — | 35 / 25 | — | — |
| Friguia animal park | ½ day | Sun | 35 / 25 | 30 / 20 | — | Entry, English attendant |
| Catamaran | ½ day | Sun | 35 / 25 | 35 / 25 | — | Unsuitable (product removed by operator) |
| Yacht cruise to Kuriat | 1 day, ~07:30–17:00 | Tue | 50 / 25 | — | — | Lunch |
| Three-day 4x4 jeep safari | 3 days | Flexible, few times a year | 250 / 200 | 250 / 200 | 250 / 200 | Hotel + tent night |
| El Jem amphitheatre half day | ½ day | Mahdia: Tue, Thu (PDF) | page only: 25 / 15 | — | 25 / 15 | Entry |

Djerba–Zarzis products (11) are recorded in the evidence file as out of scope:
Adaymore keeps Djerba and Zarzis excluded from departures, pickups and itineraries.

## 4. Product parity (summary of `TUNEZJA-TRAVEL-PRODUCT-MATRIX.csv`)

| Classification | Count | Notes |
|---|---|---|
| Exact equivalent | 4 | Ksar Ghilane camp, Friguia, Kuriat, El Jem half day |
| Close equivalent | 2 | Tunis–Carthage–SBS, three UNESCO sites |
| Partial equivalent | 4 | Sahara Express & Star Wars (hotel night) vs Sahara Explorer; El Jem & Monastir vs 3-in-1; 3-day Grand Sahara vs 3-day jeep safari; SBS half day vs Carthage & SBS |
| Genuine gap | 2 | One-day Sahara (~20 h); Sidi Bou Said + El Jem in one day |
| Unsuitable | 12 | Catamaran (removed by the operator) and 11 Djerba–Zarzis products |
| Unique to Adaymore | 41 | Every circuit, Dougga, Zaghouan, Testour, Bizerte, Cap Bon, private tiers, Tunis departures |

**Gaps are not added for sale.** Both gaps are listed as *candidate products* for the
operator (question register Q22). A one-day Sahara return of about 20 hours also
conflicts with the planner's rest rule, so it would need an explicit operator decision.

## 5. Price position

45 regional price points are comparable (same product type, same departure region,
group tier, matching option). Positions are measured on the adult group price.

| | Cheaper | Equal | Higher |
|---|---|---|---|
| Before proposals (current live data) | 27 | 3 | 15 |
| After the 19 competitive proposals (preview only) | 44 | 0 | 1 |

The one remaining "higher" point is the Hammamet Carthage & Sidi Bou Saïd half day
(EUR 37 vs 35). It stays: Adaymore adds Carthage, the competitor visits Sidi Bou Said
only. Details per point: `TUNEZJA-TRAVEL-PRICE-COMPARISON.csv`; proposals:
`docs/COMPETITIVE-PRICING-PROPOSAL.md`.

## 6. What could not be verified

* Costs and margins (no cost data in the repository): every margin is "unknown".
* Whether the competitor actually runs each trip on the listed weekdays; "few times a
  year" trips (tent night, jeep safari) depend on a group forming.
* Licence, insurance, years of activity and guest numbers (claims only).
* El Jem half day for the Sousse region: the price appears on the product page but not
  on the Sousse PDF. Proposals based on it are flagged "page evidence" (Q23).
* Whether the "3 in 1" includes the same entry tickets as Adaymore's El Jem & Monastir
  (ours excludes tickets unless the operator confirms) — Q19.

## 7. Lessons applied to Adaymore

1. **A compact price list by region and weekday** — implemented as the Price List and
   weekly schedule pages (`/[lang]/price-list`), with print/PDF and share link.
2. **Clear inclusion icons** — entry tickets, meals and guide language shown per product
   where the data confirms them; never claimed where unknown.
3. **Published private (VIP) per-person prices** — a real advantage over the
   competitor's "on request"; kept per person, never per vehicle.
4. **Multilingual** — the competitor is Polish-only; Adaymore serves English, Polish,
   French, German, Italian and Bosnian, without promising a guide in every language.
5. **No cash-only or "lowest price" promise** copied: Adaymore stays a demo with no
   payment collection; such commercial terms are operator decisions.
