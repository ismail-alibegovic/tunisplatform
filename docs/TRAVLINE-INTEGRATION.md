# Travline CRM & Reservation Integration Architecture

This document defines the clean integration boundaries between the **Tunaya** (configurable working brand) storefront and **Travline** (or a PostgreSQL/Supabase intermediate backend) so the frontend can launch immediately on normalized JSON/localStorage adapters and later switch to live operator inventory and reservation sync without rewriting UI components.

---

## 1. Architectural Boundary Overview

All data access and mutation flows pass through four explicit service contracts under `src/lib/services/`:

| Service / Adapter | Responsibility | Preview Implementation | Production Target |
| :--- | :--- | :--- | :--- |
| `CatalogService` (`src/lib/services/catalogService.ts` + `catalogServer.ts`) | Excursion search, departure hub filtering, collection queries, pickup zones | Validated `data/*.json` loaded on server via Zod | Travline Product Catalog Sync -> Postgres/Supabase cache |
| `BookingService` (`src/lib/services/bookingService.ts`) | Booking validation, pricing computation, confirmation refs, cancel/reschedule | `localStorage` (`tunaya_bookings_v1`) + deterministic engines | Server API (`/api/bookings`) -> Travline Reservation API |
| `QuoteService` (`src/lib/services/quoteService.ts`) | Custom multi-day / private group trip requests | `localStorage` (`tunaya_custom_trip_quotes_v1`) | Server API (`/api/quotes`) -> Travline CRM Lead Pipeline |
| `TravlineAdapter` (`src/lib/services/travlineAdapter.ts`) | Payload mapping, booking push, live seat availability, lead sync | `MockTravlineAdapter` | `HttpTravlineAdapter` (authenticated REST + webhooks) |

---

## 2. Core Adapter Contracts

Defined in `src/lib/services/travlineAdapter.ts`:

- `TravlineAdapter.syncBooking(booking: Booking): Promise<TravlineSyncReceipt>`
- `TravlineAdapter.syncCustomQuoteLead(quote: CustomTripRequest): Promise<TravlineSyncReceipt>`
- `TravlineAdapter.checkLiveAvailability(tourSlug, departureHub, date): Promise<TravlineAvailabilitySlot>`
- `mapBookingToTravlinePayload(booking: Booking): TravlineReservationPayload`

### Domain-to-Travline Mapping

| Tunaya Domain Field | Travline Payload Field | Notes |
| :--- | :--- | :--- |
| `booking.reference` | `externalReference` | Format `TNY-YYYY-XXXXX`; used as idempotency key |
| `booking.tourSlug` | `productCode` | Mapped via Travline external product code table in prod |
| `booking.departureCitySlug` | `departureHub` | Constrained to 6 hubs: `monastir`, `tunis`, `hammamet`, `mahdia`, `sousse`, `port-el-kantaoui` |
| `booking.variantId` | `variantCode` | Distinguishes group coach vs. private SUV/van/charter |
| `booking.date` | `serviceDate` | ISO `YYYY-MM-DD` local date |
| `booking.adults / children / infants` | `pax.{adults,children,infants}` | Infant/child age rules enforced in `src/lib/pricing.ts` |
| `booking.pickupHotel` | `pickupHotel` | Paired with `pickupLocationId` for hotel zone routing |
| `booking.payment.amountDueNow` | `amountCollected` | Supports `full` (100%), `deposit` (30% default), and `pay-later` (`0`) |
| `booking.selectedExtras` | `extras[]` | Line-level `per-person` or `per-booking` add-ons |

---

## 3. Target Production Endpoints & Webhooks

When Travline API credentials and endpoint URLs are finalized (tracked in `docs/CLIENT-CONFIRMATIONS.md`):

### Outbound (Next.js Server Route Handlers -> Travline)
1. `POST /api/bookings`
   - Re-validates payload with `BookingSchema` (`src/types/domain.ts`) and re-computes authoritative pricing on the server via `calculateBookingPrice`.
   - Calls `travlineAdapter.checkLiveAvailability(...)` before payment capture.
   - Calls `travlineAdapter.syncBooking(...)` with `Idempotency-Key: booking.reference`.
2. `POST /api/quotes`
   - Validates `CustomTripRequestSchema`.
   - Calls `travlineAdapter.syncCustomQuoteLead(...)` to create a CRM inquiry in Travline.
3. `PATCH /api/bookings/[reference]`
   - Handles cancellation or reschedule sync to Travline reservation status.

### Inbound (Travline Webhooks -> Next.js `/api/webhooks/travline`)
1. `reservation.confirmed` / `reservation.pickup_assigned`
   - Updates booking status from `pending-confirmation` -> `confirmed` and sets exact hotel pickup time (`pickupWindowStart`).
2. `reservation.cancelled` / `availability.blackout_added`
   - Updates excursion `blackoutDates` and notifies affected bookings.
3. `catalog.price_updated`
   - Refreshes cached `TourPriceRule` values in EUR (and optional PLN/TND display rates).

---

## 4. Security & Reliability Guardrails

- **Never trust client-submitted totals:** Even though the preview UI computes totals deterministically in `src/lib/pricing.ts`, production `/api/bookings` must re-run `calculateBookingPrice` server-side from authoritative catalog rules before initiating Stripe/payment capture or Travline reservation commit.
- **No Travline secrets in `NEXT_PUBLIC_*`:** API keys, bearer tokens, and webhook HMAC secrets must live strictly in server-side environment variables (`TRAVLINE_API_BASE_URL`, `TRAVLINE_API_TOKEN`, `TRAVLINE_WEBHOOK_SECRET`).
- **Idempotent retries:** Outbound `syncBooking` calls use `booking.reference` as an idempotency key with exponential backoff and a dead-letter queue for failed syncs so customer confirmations are never duplicated.
- **On-request quotes:** Any variant with `priceRule.basis === "on-request"` sets `total = null` and routes to `status: "on-request"` instead of `0 EUR`, preventing accidental zero-cost checkouts.
