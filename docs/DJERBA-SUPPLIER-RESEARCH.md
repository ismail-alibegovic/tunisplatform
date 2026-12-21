# Djerba supplier research: Tours Sans Soucis

> **Superseded on 21 December 2026** by `docs/DJERBA-SUPPLIER-INVENTORY.md`. The offer is
> now six excursions, not three. The buggy product described below was **removed**: buggy,
> quad, horse, jet-ski, parasailing and boat activities need contractors the operator has
> not secured and are no longer offered. The text below is kept as the record of the first
> research round.

Researched 20 December 2026 for the operator update that authorises Djerba
**only** on the basis of the Tours Sans Soucis offer on GetYourGuide
(<https://www.getyourguide.com/en-gb/tours-sans-soucis-s410907/>).
Zarzis stays excluded. No product from any other supplier (Carrefour, FRAM,
Départ Travel or others) is used, and nothing removed on 19 December
(`docs/DJERBA-ZARZIS-REMOVAL.md`) is restored.

## How the pages were read, and what could not be

| Source | Result |
| --- | --- |
| Supplier profile page, headless Chromium | **HTTP 403**: GetYourGuide's bot protection. Not bypassed. |
| Supplier profile page, scraping service with proxy rotation | Not run: it would have bypassed the bot protection. |
| Scraping service search | Not run: the account had no credits on 20 December. |
| Public web search (index snapshots of the listing pages) | Used. Listing titles, IDs, durations, inclusions and price snapshots below come from it. |
| Musement / easyJet holidays resellers | Redirected to generic lists or 404; no supplier-specific data. |

Because the listing pages themselves could not be opened, **every price below is
an index snapshot, not a verified price**. The snapshots are in US dollars
(the search runs from the US), disagree with each other, and carry no capture
date. The operator brief requires a verified competitor price in euros before
the EUR 10 reduction is applied, so **no Djerba price is published**: the
products are bookable on request and the proposals stay pending.

## Listings attributed to Tours Sans Soucis

Attribution means the snapshot names Tours Sans Soucis as the provider, or the
listing is linked from the supplier profile in the search index.

| # | Listing (GetYourGuide ID) | Category | Duration | Format | What the listing states | Price snapshots (unverified) | Used |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Djerba Crocodile Park & Museum Tour with Hotel Pickup (t869054) | Family / culture | 2.5 h | Group | Entry to the crocodile park and the Lalla Hadria museum (both at Djerba Explore, Midoun); round-trip hotel pickup in Djerba | From USD 26, 28, 29 per person | **Yes**, on request |
| S3 (removed 21 Dec) | Djerba: 1.5h Buggy Tour with Beach Ride & Off-Road Fun (t841243) | Adventure | 1.5 h | Per buggy (up to 2) | Hotel pickup and drop-off, buggy, guide; children ride as passengers from 6 | USD 64, 65, 76 **per group up to 2** | **Yes**, on request; priced per buggy, never per person |
| S4 | Explore Djerba Differently: Cultural and Berber Tour (t1068195) | Culture | 1 day | Private | Pickup; Guellala pottery with a local artisan, Guellala museum, an old caravanserai, Djerbahood street art, El Ghriba synagogue, an underground mosque, sunset | From USD 103, 106, 107, 141 | **Yes**, on request, VIP (private) only |

## Listings not implemented

| Listing | Reason |
| --- | --- |
| S2 Pirate boat to Flamingo Island (t811692) | The ID did not resolve to a page naming Tours Sans Soucis on 20 December; other pirate-boat listings belong to other operators. Not implemented until the operator confirms it is theirs. |
| S5 Two-day Sahara (Ksar Ghilane) from Djerba | Mentioned in the supplier profile snapshot; no listing ID could be tied to Tours Sans Soucis (t1058220 has no named provider). Not implemented. |
| S6 Jet ski | Mentioned in the profile snapshot; no listing found. Not implemented. |
| Comprehensive 8-hour island tour (t1365297), Chenini & Tataouine (t871495) | No named provider: not attributable. |

## Competitor price → Adaymore price

The rule: Adaymore price = verified competitor price in EUR − EUR 10, for the
same pricing unit (per person against per person, per buggy against per buggy),
never zero or negative, no second discount. Implemented in
`src/lib/djerbaPricing.ts` and covered by `src/lib/__tests__/djerba.test.ts`.

| Product | Competitor URL | Verified EUR price | Unit | Proposed Adaymore price | Status |
| --- | --- | --- | --- | --- | --- |
| Djerba Crocodile Park & museum | getyourguide.com/…-t869054/ | none | per person | none | **Pending**: needs a EUR price read on the listing |
| Djerba buggy, palm grove and beach | getyourguide.com/…-t841243/ | none | per buggy (2) | none | **Pending** |
| Djerba cultural and Berber day, private | getyourguide.com/…-t1068195/ | none | per person, private | none | **Pending** (snapshots disagree by 35%) |

To publish a price, the operator (or anyone with a normal browser) opens each
listing with the currency set to EUR, records the adult price, unit and date in
`data/djerba-pricing.json`, and the price list shows the proposal for approval.

## Original content

Titles, descriptions, itineraries and highlights on Adaymore were written for
Adaymore from the facts above. No competitor description, photo, review,
rating, review count or guarantee is used, and nothing suggests a partnership
with GetYourGuide or Tours Sans Soucis. Photos come from Unsplash under the
Unsplash License (five Djerba photos, plus two illustrative activity photos
captioned as not taken on the tour); each is listed in
`data/media-manifest.json` and `docs/ASSET-SOURCES.md`.

## How it is built

- `scripts/add-djerba-products.mjs` writes the Djerba hub, its three pickup
  zones and the first excursions, with Polish text. It is history: the data files
  were corrected later, so it stops unless given `--overwrite-corrections`.
- `data/djerba-pricing.json` holds the listing URL, unit, verified EUR price
  and date of each product. When a verified price is filled in and the script
  is run again, a per-person product gets a proposed price exactly EUR 10
  lower, marked "proposed" for operator approval. A per-buggy or per-group
  price is never turned into a per-person price: the proposal is written in
  the price note and the product stays on request.
- `src/lib/djerbaPricing.ts` holds the same rule for the site and tests
  (`src/lib/__tests__/djerba.test.ts`).
- `src/lib/hubRegion.ts` splits hubs into island (Djerba) and mainland. The
  recommendations, the planner list and the planner's conflict check use it.

## Geography

Djerba is an island 300+ km south of the mainland towns. Djerba products leave
only from Djerba hotels; mainland guests are not offered them (no confirmed
transfer exists), the planner refuses mixing a Djerba pickup with a mainland
one (an error that blocks checkout), and no Djerba product is added to a
mainland package. Djerba is not a circuit start. No airport transfer
is added. Zarzis stays out of every list.

## Open questions for the operator

1. EUR adult prices for S1, S3 and S4 as shown on GetYourGuide on a given date.
2. Is the pirate-boat listing (t811692) a Tours Sans Soucis product?
3. Which two-day Sahara listing from Djerba, if any, is theirs?
4. Guide languages for S1, S3 and S4 (the snapshots do not list them).
5. Seasonal limits, if any (the snapshots show none).
