# Tunaya Seasonal Assumptions & Demo Operating Rules

> **Scope & Status:** All seasonal operating windows, illustrative schedules, reference prices, and sample itineraries documented here are **demo-only assumptions** created for the Tunaya platform preview (built for local Tunisia operator Zohajr). None of these seasonal boundaries or schedules should be treated as operator-confirmed commitments until Zohajr reviews and signs off on `docs/CLIENT-CONFIRMATIONS.md`.

---

## 1. Meteorological Season Mapping

Tunaya uses standard Northern Hemisphere meteorological seasons in `src/lib/availability.ts` (`getSeasonForDate` / `getSeasonForMonth`):

| Season (`Season`) | Months | Calendar Span | Guest-Facing Label |
|---|---|---|---|
| `summer` | June, July, August (`[6, 7, 8]`) | Jun 1 – Aug 31 | Summer (Jun–Aug) |
| `peak-summer` | July, August (`[7, 8]`), also part of `summer` | Jul 1 – Aug 31 | Peak Summer (Jul–Aug) |
| `autumn` | September, October, November (`[9, 10, 11]`) | Sep 1 – Nov 30 | Autumn (Sep–Nov) |
| `winter` | December, January, February (`[12, 1, 2]`) | Dec 1 – Feb 28/29 | Winter (Dec–Feb) |
| `spring` | March, April, May (`[3, 4, 5]`) | Mar 1 – May 31 | Spring (Mar–May) |

---

## 2. Separation of Operational Availability vs Editorial Suitability

Every excursion in `data/excursions.json` separates three distinct concepts so guests are never confused about whether an experience is *unavailable* versus simply *better suited to another season*:

1. **Operational Availability (`availableSeasons` & `operatingMonths`):**
   * Governs whether a tour can be booked/requested on a given date or appears under a season filter.
   * Selecting a date outside `availableSeasons`, `operatingMonths`, or `seasonStart`–`seasonEnd` returns canonical status `out-of-season` (`"Not operating in this season"`).
2. **Editorial Suitability (`recommendedSeasons`):**
   * Highlights when weather, light, harvest rhythms, or crowd levels make an experience especially enjoyable.
   * **Never restricts booking** — a year-round heritage or Sahara excursion recommended for `["autumn", "winter", "spring"]` remains bookable in `summer` (with a clear weather note about heat and early starts).
3. **Weather Dependency (`weatherDependency.level` & `note`):**
   * `low`: Cultural/urban/indoor-supported routes that run in most conditions.
   * `moderate`: Desert, mountain ridge, outdoor trail, or exposed wetland/coastal rampart itineraries that may adapt pacing or stops in storms, mud, or peak summer heat.
   * `high`: Marine crossings, catamaran sails, fishing trips, and island snorkeling that depend directly on daily sea state, wind, and harbour clearance.

---

### How the two are combined

`getSeasonSuitability` gives each trip one of four results for a season or a date:

| Result | Meaning | Effect |
|---|---|---|
| `ideal` | Recommended for that time of year | Listed first |
| `available` | Runs comfortably | Listed after the ideal trips |
| `heat-caution` | Runs, but July and August are very hot: the Sahara, trips of two days or more, and long or active days inland | Listed last, with a heat note on the card and in the booking panel |
| `out-of-season` | Does not run | Not offered |

The season planner on the homepage opens on the current season and shows four `ideal` trips from the chosen town, one of each kind first. It never puts a `heat-caution` trip forward. The temperatures it shows are typical daytime ranges written for this preview, not a forecast.

---

## 3. Demo Seasonal Operating Windows by Category

### A. Warm-Season Marine & Boat Excursions (Closed in Winter — Demo Assumption)
The following 6 coastal/marine excursions are modelled as **not operating in winter (`Dec–Feb`)**:

| Excursion Slug | Demo Operating Months | Demo `availableSeasons` | Demo `recommendedSeasons` | Weather Dependency |
|---|---|---|---|---|
| `kuriat-islands-sea-escape` | May–Oct (`[5..10]`) | Spring, Summer, Autumn | Summer, Spring, Autumn | High |
| `private-mediterranean-yacht-charter` | May–Oct (`[5..10]`) | Spring, Summer, Autumn | Summer, Autumn | High |
| `family-pirate-ship-calm-water-snorkeling` | May–mid Oct (`[5..10]`) | Spring, Summer, Autumn | Summer | High |
| `sahel-pirate-boat-coastal-cruise` | mid Apr–Oct (`[4..10]`) | Spring, Summer, Autumn | Summer, Spring, Autumn | High |
| `mediterranean-catamaran-sailing` | Apr–Oct (`[4..10]`) | Spring, Summer, Autumn | Summer, Spring, Autumn | High |
| `mahdia-traditional-fishing-cove-swim` | mid Apr–Oct (`[4..10]`) | Spring, Summer, Autumn | Summer, Autumn | High |

*Note:* `kuriat-islands-sea-escape` also includes illustrative demo date exceptions (`2026-06-25`, `2026-07-14`, `2026-08-20`) to exercise blackout-date handling in checkout and the trip planner.

### B. 2-Day Sahara & Desert Excursions (<= 2 Days / 1 Night)
* `two-day-sahara-express`, `two-day-ksar-ghilane-matmata`, and `two-day-star-wars-desert-oases` are modelled as **year-round (`[1..12]`)** with editorial recommendation **`autumn`, `winter`, `spring`** (highlighting early departures in summer and warm layers for cool winter desert nights).
* `two-day-private-desert-camp-starlight` (on-request private camp) is modelled as **March–November (`[3..11]`)** excluding mid-August peak heat (`2026-08-10` through `2026-08-15`), with `recommendedSeasons: ["spring", "autumn"]`.

### B2. Circuits of 3 to 7 Days (added December 2026)
* Five circuits run **year-round** and are recommended outside the hottest months. `three-day-sahara-camel-bivouac-trek` runs **October–April** only, because walking in the dunes is not safe in summer heat.
* `mediterranean-watersports-jetski-parasail-bay` runs **May–October**, like the boats in section A.

### C. Cultural, Heritage, Countryside & Land Outdoor Excursions
* All 8 cultural/historical tours, 5 land adventure tours, and `friguia-animal-park-family-safari` are modelled as **year-round (`[1..12]`)**.
* Major heritage and hiking routes (`el-jem-kairouan-monastir-heritage`, `tunis-medina-carthage-sidi-bou-said`, `dougga-testour-heritage-day`, `zaghouan-zriba-el-oulia-mountain-hike`, etc.) carry **`recommendedSeasons: ["autumn", "winter", "spring"]`** to actively showcase **Tunisia Beyond Summer**.

### D. Sample Unconfirmed Additions (`confirmationStatus: "sample-unconfirmed"`)
Three vetted non-duplicate sample experiences inspired by public Tunisia tourism patterns were added strictly as **Price on request** (`basis: "on-request"`, `instantConfirmation: false`, `sourceUrls: []`):
1. `zaghouan-countryside-farm-culinary-day` — Year-round demo availability; recommended `autumn`, `winter`, `spring`.
2. `sahel-family-leisure-centre-session` — Year-round demo availability; recommended `spring`, `summer`, `autumn`.
3. `hammamet-medina-nabeul-korba-wetlands` — Year-round demo availability; recommended `spring`, `autumn`, `winter` (noting that natural migratory bird sightings at Korba Lagoon are seasonal and not guaranteed).

---

## 4. Canonical Availability Statuses & Honesty Rules

All date checks in `src/lib/availability.ts` return one of six canonical statuses and guest-facing labels:

| Status Code | Exact Guest-Facing Label | When Returned |
|---|---|---|
| `available` | `"Available"` | City, season/months, weekday, and exception checks pass with instant demo schedule |
| `out-of-season` | `"Not operating in this season"` | Date falls outside `seasonStart`/`seasonEnd`, `operatingMonths`, or `availableSeasons` |
| `no-scheduled-departure` | `"No scheduled departure on this date"` | Unsupported city, non-operating weekday, blackout/date exception, invalid/past date, or advance-window miss |
| `on-request` | `"On request"` | All variants for that departure city use `basis: "on-request"` (or explicit override) |
| `to-be-confirmed` | `"Availability to be confirmed"` | `sample-unconfirmed` experience or `instantConfirmation: false` |
| `sold-out` | `"Sold out"` | **ONLY** when real operator capacity data exists (`capacityByDate[date]` or live `remainingSeats`) and equals `0` |

### Date vs Season Filter Contradictions
When a guest selects both a season filter (e.g. `Winter`) and an explicit travel date in a different season (e.g. `2026-07-15`, `Summer`), `checkDateSeasonContradiction()` flags the mismatch cleanly **without silently altering or clearing the guest's date**.

---

## 5. Schedule, Pricing & Contact Honesty Assumptions

* **Door-to-Door Schedule Consistency:** Every departure option across all 46 trips has `schedule.durationHours` strictly equal to the elapsed time from `departureTime` to `returnTime` (including Day 1 -> Day 2 continuity and on to the last day for multi-day itineraries), and the primary departure city matches `tour.durationHours`, `tour.durationLabel`, and first/last itinerary checkpoints.
* **No Unverified Claims:** All `"source-verified"` badges, fixed competitor cancellation guarantees, and unverified insurance claims have been removed from catalog data; cancellation and weather-reschedule terms explicitly note operator confirmation prior to booking.
* **No Fabricated Contact Channels:** `src/config/brand.ts` defaults `supportPhone`, `supportEmail`, and `whatsappNumber` to `null` (`hasConfiguredContact: false`) unless real environment variables (`NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_WHATSAPP`) are provided.
