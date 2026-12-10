"use client";

import { useMemo, useState } from "react";
import {
  Car,
  CheckCircle2,
  FileCheck2,
  Minus,
  Plane,
  Plus,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { quoteService } from "@/lib/services/quoteService";
import { addDaysToIsoDate, cn, toIsoDateString } from "@/lib/utils";
import {
  TransferRequestInputSchema,
  type TransferDirection,
  type TransferRequest,
} from "@/types/domain";

export interface TransferEnquiryFormProps {
  compact?: boolean;
  className?: string;
}

const DIRECTION_OPTIONS: {
  id: TransferDirection;
  label: string;
  shortLabel: string;
}[] = [
  {
    id: "airport-to-hotel",
    label: "Airport to hotel",
    shortLabel: "Airport → Hotel",
  },
  {
    id: "hotel-to-airport",
    label: "Hotel to airport",
    shortLabel: "Hotel → Airport",
  },
  {
    id: "private-transfer",
    label: "Private transfer enquiry",
    shortLabel: "Private transfer",
  },
];

const AIRPORT_PRESETS = [
  "Monastir Habib Bourguiba (MIR)",
  "Enfidha-Hammamet (NBE)",
  "Tunis-Carthage (TUN)",
] as const;

const CUSTOM_PICKUP_VALUE = "__custom__";

const FIELD_CLASS =
  "mt-1.5 w-full min-w-0 max-w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal transition-colors focus:border-mediterranean";

function getDefaultTransferDate(): string {
  return addDaysToIsoDate(toIsoDateString(new Date()), 5) ?? "2026-06-15";
}

export function TransferEnquiryForm({
  compact = false,
  className,
}: TransferEnquiryFormProps) {
  const { isHydrated } = useTravelPreferences();

  const [direction, setDirection] =
    useState<TransferDirection>("airport-to-hotel");
  const [airportSelect, setAirportSelect] = useState<string>(
    AIRPORT_PRESETS[0],
  );
  const [customPickup, setCustomPickup] = useState<string>("");
  const [destinationOrHotel, setDestinationOrHotel] = useState<string>("");
  const [date, setDate] = useState<string>(() => getDefaultTransferDate());
  const [time, setTime] = useState<string>("14:30");
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [luggage, setLuggage] = useState<number>(2);
  const [flightNumber, setFlightNumber] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<TransferRequest | null>(null);
  const [listVersion, setListVersion] = useState(0);

  const savedTransfers = useMemo(() => {
    void listVersion;
    if (!isHydrated) return [];
    return quoteService.listTransferRequests();
  }, [isHydrated, listVersion]);

  const usesCustomPickup =
    direction === "private-transfer" || airportSelect === CUSTOM_PICKUP_VALUE;

  const handleDirectionChange = (next: TransferDirection) => {
    setDirection(next);
    if (next === "private-transfer") {
      setAirportSelect(CUSTOM_PICKUP_VALUE);
    } else if (airportSelect === CUSTOM_PICKUP_VALUE) {
      setAirportSelect(AIRPORT_PRESETS[0]);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const resolvedAirport = usesCustomPickup
      ? customPickup.trim()
      : airportSelect;

    const payload = {
      direction,
      airport: resolvedAirport,
      destinationOrHotel: destinationOrHotel.trim(),
      date,
      time: time.trim(),
      adults,
      children,
      luggage,
      flightNumber: flightNumber.trim() || undefined,
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      notes: notes.trim() || undefined,
    };

    const parsed = TransferRequestInputSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    const created = quoteService.submitTransferRequest(parsed.data);
    setReceipt(created);
    setListVersion((v) => v + 1);
  };

  const resetForm = () => {
    setReceipt(null);
    setErrors({});
    setDestinationOrHotel("");
    setFlightNumber("");
    setNotes("");
  };

  const directionLabel =
    DIRECTION_OPTIONS.find((d) => d.id === (receipt?.direction ?? direction))
      ?.label ?? "Private transfer enquiry";

  return (
    <div className={cn("space-y-6", className)}>
      {receipt ? (
        <div
          data-testid="transfer-enquiry-receipt"
          className="rounded-[4px] border border-sand bg-linen/70 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-olive">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em]">
                Local Demo Transfer Enquiry Saved
              </span>
            </div>
            <Badge tone="mediterranean">Price on request</Badge>
          </div>

          <h3 className="font-serif text-2xl font-medium text-charcoal break-words">
            Reference:{" "}
            <span className="font-mono text-terracotta">
              {receipt.reference}
            </span>
          </h3>

          <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-[3px] border border-sand bg-ivory p-4 text-xs">
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                Transfer Type
              </dt>
              <dd className="mt-0.5 font-medium text-charcoal">
                {directionLabel}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                Date &amp; Time
              </dt>
              <dd className="mt-0.5 font-mono font-medium text-charcoal">
                {receipt.date} · {receipt.time}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {receipt.direction === "private-transfer"
                  ? "Pickup Point"
                  : "Airport"}
              </dt>
              <dd className="mt-0.5 font-medium text-charcoal">
                {receipt.airport}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                Destination / Hotel
              </dt>
              <dd className="mt-0.5 font-medium text-charcoal">
                {receipt.destinationOrHotel}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                Travellers &amp; Luggage
              </dt>
              <dd className="mt-0.5 font-medium text-charcoal">
                {receipt.adults} adult{receipt.adults === 1 ? "" : "s"}
                {receipt.children > 0
                  ? `, ${receipt.children} child${receipt.children === 1 ? "" : "ren"}`
                  : ""}{" "}
                · {receipt.luggage} bag{receipt.luggage === 1 ? "" : "s"}
              </dd>
            </div>
            {receipt.flightNumber && (
              <div>
                <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                  Flight Number
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-charcoal">
                  {receipt.flightNumber}
                </dd>
              </div>
            )}
          </dl>

          <p className="rounded-[3px] border border-mediterranean/30 bg-ivory p-3.5 text-xs text-charcoal/85 leading-relaxed">
            <strong>Demo enquiry saved locally in this browser</strong> — no
            email or message has been sent to the operator. Private transfer
            pricing and availability are always quoted on request by the local
            operator.
          </p>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={resetForm}
              className="min-h-[44px]"
            >
              Submit Another Transfer Enquiry
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          data-testid="transfer-enquiry-form"
          className={cn(
            "rounded-[4px] border border-sand bg-ivory space-y-5",
            compact ? "p-4 sm:p-6" : "p-5 sm:p-7",
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
                <Car className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Private Transfers</span>
              </p>
              <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                Private Transfer Enquiry
              </h2>
              <p className="mt-1 text-xs text-slate leading-relaxed max-w-xl">
                Request an airport pickup, airport drop-off, or city-to-city
                private transfer in Tunisia. All transfers are priced on request
                and confirmed directly by the local operator.
              </p>
            </div>
            <Badge tone="mediterranean">Price on request</Badge>
          </div>

          {/* Transfer Type Selector */}
          <div>
            <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
              Transfer Type *
            </span>
            <div
              role="radiogroup"
              aria-label="Transfer type"
              className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {DIRECTION_OPTIONS.map((opt) => {
                const active = direction === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleDirectionChange(opt.id)}
                    data-testid={`transfer-type-${opt.id}`}
                    className={cn(
                      "min-h-[44px] rounded-[3px] border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer text-center",
                      active
                        ? "border-terracotta bg-terracotta text-ivory"
                        : "border-sand bg-linen/60 text-charcoal hover:bg-linen",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Route & Airport Fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="transfer-airport"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                {direction === "private-transfer"
                  ? "Pickup City or Airport *"
                  : "Airport *"}
              </label>
              {direction !== "private-transfer" && (
                <select
                  id="transfer-airport"
                  value={airportSelect}
                  onChange={(e) => setAirportSelect(e.target.value)}
                  className={cn(
                    FIELD_CLASS,
                    errors.airport ? "border-terracotta" : "border-sand",
                  )}
                >
                  {AIRPORT_PRESETS.map((ap) => (
                    <option key={ap} value={ap}>
                      {ap}
                    </option>
                  ))}
                  <option value={CUSTOM_PICKUP_VALUE}>
                    Other airport / custom pickup point
                  </option>
                </select>
              )}

              {usesCustomPickup && (
                <input
                  id={
                    direction === "private-transfer"
                      ? "transfer-airport"
                      : "transfer-airport-custom"
                  }
                  type="text"
                  value={customPickup}
                  onChange={(e) => setCustomPickup(e.target.value)}
                  placeholder="e.g. Monastir hotel, Tunis city centre, or port"
                  aria-label="Pickup city, hotel, or airport"
                  className={cn(
                    FIELD_CLASS,
                    direction !== "private-transfer" && "mt-2",
                    errors.airport ? "border-terracotta" : "border-sand",
                  )}
                />
              )}
              {errors.airport && (
                <p
                  role="alert"
                  className="mt-1 text-xs text-terracotta-hover"
                >
                  {errors.airport}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="transfer-destination"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                {direction === "hotel-to-airport"
                  ? "Pickup Hotel or Resort *"
                  : "Destination or Hotel *"}
              </label>
              <input
                id="transfer-destination"
                type="text"
                value={destinationOrHotel}
                onChange={(e) => setDestinationOrHotel(e.target.value)}
                placeholder="e.g. Skanes hotel, Yasmine Hammamet, Sousse"
                aria-invalid={errors.destinationOrHotel ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.destinationOrHotel
                    ? "border-terracotta"
                    : "border-sand",
                )}
              />
              {errors.destinationOrHotel && (
                <p
                  role="alert"
                  className="mt-1 text-xs text-terracotta-hover"
                >
                  {errors.destinationOrHotel}
                </p>
              )}
            </div>

            {/* Date */}
            <div className="min-w-0">
              <label
                htmlFor="transfer-date"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Transfer Date *
              </label>
              <input
                id="transfer-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={errors.date ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.date ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-terracotta-hover">
                  {errors.date}
                </p>
              )}
            </div>

            {/* Time */}
            <div className="min-w-0">
              <label
                htmlFor="transfer-time"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Pickup / Flight Time *
              </label>
              <input
                id="transfer-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                aria-invalid={errors.time ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.time ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.time && (
                <p role="alert" className="mt-1 text-xs text-terracotta-hover">
                  {errors.time}
                </p>
              )}
            </div>
          </div>

          {/* Passengers & Luggage Steppers (44px tap targets) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Adults */}
            <div className="min-w-0">
              <label
                htmlFor="transfer-adults"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Adults *
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdults((a) => Math.max(1, a - 1))}
                  disabled={adults <= 1}
                  aria-label="Decrease adults"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="transfer-adults"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={adults}
                  onChange={(e) =>
                    setAdults(
                      Math.min(50, Math.max(1, Number(e.target.value) || 1)),
                    )
                  }
                  className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                />
                <button
                  type="button"
                  onClick={() => setAdults((a) => Math.min(50, a + 1))}
                  disabled={adults >= 50}
                  aria-label="Increase adults"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="min-w-0">
              <label
                htmlFor="transfer-children"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Children
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChildren((c) => Math.max(0, c - 1))}
                  disabled={children <= 0}
                  aria-label="Decrease children"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="transfer-children"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={50}
                  value={children}
                  onChange={(e) =>
                    setChildren(
                      Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                    )
                  }
                  className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                />
                <button
                  type="button"
                  onClick={() => setChildren((c) => Math.min(50, c + 1))}
                  disabled={children >= 50}
                  aria-label="Increase children"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Luggage */}
            <div className="min-w-0">
              <label
                htmlFor="transfer-luggage"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Luggage Pieces
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLuggage((l) => Math.max(0, l - 1))}
                  disabled={luggage <= 0}
                  aria-label="Decrease luggage count"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="transfer-luggage"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={50}
                  value={luggage}
                  onChange={(e) =>
                    setLuggage(
                      Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                    )
                  }
                  className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                />
                <button
                  type="button"
                  onClick={() => setLuggage((l) => Math.min(50, l + 1))}
                  disabled={luggage >= 50}
                  aria-label="Increase luggage count"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal hover:bg-linen disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Flight Number + Contact Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-sand pt-4">
            <div className="min-w-0">
              <label
                htmlFor="transfer-flight"
                className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                <Plane className="h-3.5 w-3.5 text-mediterranean" />
                <span>Flight Number (Optional)</span>
              </label>
              <input
                id="transfer-flight"
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="e.g. TU 721 or LH 1322"
                className={cn(FIELD_CLASS, "border-sand")}
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="transfer-name"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Full Name *
              </label>
              <input
                id="transfer-name"
                type="text"
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                aria-invalid={errors.customerName ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.customerName ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.customerName && (
                <p
                  role="alert"
                  className="mt-1 text-xs text-terracotta-hover"
                >
                  {errors.customerName}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="transfer-email"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Email Address *
              </label>
              <input
                id="transfer-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={errors.email ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.email ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.email && (
                <p role="alert" className="mt-1 text-xs text-terracotta-hover">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="transfer-phone"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Phone / WhatsApp *
              </label>
              <input
                id="transfer-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+44 / +49 / +216…"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={errors.phone ? "true" : undefined}
                className={cn(
                  FIELD_CLASS,
                  errors.phone ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.phone && (
                <p role="alert" className="mt-1 text-xs text-terracotta-hover">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="transfer-notes"
              className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
            >
              Notes (Optional — child seat, extra bags, accessibility)
            </label>
            <textarea
              id="transfer-notes"
              rows={compact ? 2 : 3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share any child seat requests, oversized luggage, or pickup instructions…"
              className={cn(FIELD_CLASS, "min-h-[84px] border-sand")}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-sand pt-4">
            <p className="text-xs text-slate max-w-md leading-relaxed">
              <strong className="text-charcoal">Price on request.</strong>{" "}
              Submitting saves a local preview enquiry in your browser — no
              email is sent to the operator.
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              data-testid="transfer-enquiry-submit"
              className="min-h-[48px] w-full sm:w-auto shrink-0"
            >
              <Send className="h-4 w-4 shrink-0" />
              <span>Save Transfer Enquiry</span>
            </Button>
          </div>
        </form>
      )}

      {/* Previously saved local transfer enquiries */}
      {savedTransfers.length > 0 && (
        <div className="rounded-[4px] border border-sand bg-linen/60 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 shrink-0 text-mediterranean" />
            <h3 className="font-serif text-lg font-medium text-charcoal">
              Saved Local Transfer Enquiries ({savedTransfers.length})
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {savedTransfers.slice(0, 4).map((req) => (
              <li
                key={req.id ?? req.reference}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-charcoal">
                    {req.reference}
                  </span>
                  <span className="ml-2 text-slate">
                    {req.airport} → {req.destinationOrHotel} · {req.date}
                  </span>
                </div>
                <Badge tone="mediterranean">Price on request</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
