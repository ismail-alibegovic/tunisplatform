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
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatDateLocalized,
  pluralizePl,
} from "@/lib/i18n/formatting";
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

const CUSTOM_PICKUP_VALUE = "__custom__";

const FIELD_CLASS =
  "mt-1.5 w-full min-w-0 max-w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2 text-base sm:text-sm text-ink transition-colors focus:border-petrol";

function getDefaultTransferDate(): string {
  return addDaysToIsoDate(toIsoDateString(new Date()), 5) ?? "2026-06-15";
}

export function TransferEnquiryForm({
  compact = false,
  className,
}: TransferEnquiryFormProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const tf = messages.tripBuilder.transferForm;
  const { isHydrated } = useTravelPreferences();

  const directionOptions: {
    id: TransferDirection;
    label: string;
  }[] = useMemo(
    () => [
      { id: "airport-to-hotel", label: tf.directions.airportToHotel },
      { id: "hotel-to-airport", label: tf.directions.hotelToAirport },
      { id: "private-transfer", label: tf.directions.vipTransfer },
    ],
    [tf],
  );

  const airportPresets = useMemo(
    () =>
      isPl
        ? [
            "Lotnisko Monastir Habib Bourguiba (MIR)",
            "Lotnisko Enfidha-Hammamet (NBE)",
            "Lotnisko Tunis-Kartagina (TUN)",
          ]
        : [
            "Monastir Habib Bourguiba (MIR)",
            "Enfidha-Hammamet (NBE)",
            "Tunis-Carthage (TUN)",
          ],
    [isPl],
  );

  const [direction, setDirection] =
    useState<TransferDirection>("airport-to-hotel");
  const [airportSelect, setAirportSelect] = useState<string>(airportPresets[0]);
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

  const resolvedAirportSelect = airportPresets.includes(airportSelect)
    ? airportSelect
    : airportSelect === CUSTOM_PICKUP_VALUE
      ? CUSTOM_PICKUP_VALUE
      : airportPresets[0];

  const usesCustomPickup =
    direction === "private-transfer" ||
    resolvedAirportSelect === CUSTOM_PICKUP_VALUE;

  const handleDirectionChange = (next: TransferDirection) => {
    setDirection(next);
    if (next === "private-transfer") {
      setAirportSelect(CUSTOM_PICKUP_VALUE);
    } else if (airportSelect === CUSTOM_PICKUP_VALUE) {
      setAirportSelect(airportPresets[0]);
    }
  };

  const getLocalizedError = (key: string, fallback: string): string => {
    if (!isPl) return fallback;
    switch (key) {
      case "airport":
        return "Podaj lotnisko lub miejsce odbioru.";
      case "destinationOrHotel":
        return "Podaj miasto docelowe lub nazwę hotelu.";
      case "date":
        return "Wybierz prawidłową datę (RRRR-MM-DD).";
      case "time":
        return "Podaj godzinę lotu lub odbioru.";
      case "customerName":
        return "Podaj imię i nazwisko.";
      case "email":
        return "Podaj poprawny adres e-mail.";
      case "phone":
        return "Podaj numer telefonu lub WhatsApp (min. 6 znaków).";
      default:
        return fallback;
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const resolvedAirport = usesCustomPickup
      ? customPickup.trim()
      : resolvedAirportSelect;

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
      locale,
    };

    const parsed = TransferRequestInputSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = getLocalizedError(key, issue.message);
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
    directionOptions.find((d) => d.id === (receipt?.direction ?? direction))
      ?.label ?? tf.directions.vipTransfer;

  const formatLuggageCount = (count: number) =>
    isPl
      ? `${count} ${pluralizePl(count, "sztuka bagażu", "sztuki bagażu", "sztuk bagażu")}`
      : `${count} bag${count === 1 ? "" : "s"}`;

  return (
    <div className={cn("space-y-6", className)}>
      {receipt ? (
        <div
          data-testid="transfer-enquiry-receipt"
          className="rounded-[3px] border border-petrol/25 bg-linen/70 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-olive">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em]">
                {tf.successTitle}
              </span>
            </div>
            <Badge tone="petrol">
              {messages.terminology.priceOnRequest}
            </Badge>
          </div>

          <h3 className="font-serif text-2xl text-ink break-words">
            {tf.referenceLabel}:{" "}
            <span className="font-mono text-terracotta-hover">
              {receipt.reference}
            </span>
          </h3>

          <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-[3px] border border-sand bg-ivory p-4 text-xs">
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {tf.directionLabel}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{directionLabel}</dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {isPl ? "Data i godzina" : "Date & Time"}
              </dt>
              <dd className="mt-0.5 font-mono font-medium text-ink">
                {formatDateLocalized(receipt.date, locale)} · {receipt.time}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {receipt.direction === "private-transfer"
                  ? isPl
                    ? "Miejsce odbioru"
                    : "Pickup Point"
                  : isPl
                    ? "Lotnisko"
                    : "Airport"}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{receipt.airport}</dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {tf.destinationLabel}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                {receipt.destinationOrHotel}
              </dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                {isPl ? "Pasażerowie i bagaż" : "Travellers & Luggage"}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                {formatAdultsCount(receipt.adults, locale)}
                {receipt.children > 0
                  ? `, ${formatChildrenCount(receipt.children, locale)}`
                  : ""}{" "}
                · {formatLuggageCount(receipt.luggage)}
              </dd>
            </div>
            {receipt.flightNumber && (
              <div>
                <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                  {isPl ? "Numer lotu" : "Flight Number"}
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-ink">
                  {receipt.flightNumber}
                </dd>
              </div>
            )}
          </dl>

          <p className="rounded-[3px] border border-petrol/25 bg-ivory p-3.5 text-xs text-ink/85 leading-relaxed">
            <strong>{tf.successTitle}:</strong> {tf.successBody}
          </p>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={resetForm}
              className="min-h-[44px]"
            >
              {isPl
                ? "Wyślij kolejne zapytanie o transfer"
                : "Submit Another Transfer Enquiry"}
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          data-testid="transfer-enquiry-form"
          className={cn(
            "overflow-hidden rounded-[3px] border border-sand bg-ivory",
            className,
          )}
        >
          {/* Deep Petrol Header Strip */}
          <div className="bg-petrol px-5 py-4 sm:px-7 sm:py-5 text-ivory flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                <Car className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>{messages.terminology.vipTransfer}</span>
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-[1.75rem] text-ivory">
                {isPl ? "Zapytanie o Transfer VIP" : "VIP Transfer Enquiry"}
              </h2>
              <p className="mt-1 text-xs text-ivory/80 leading-relaxed max-w-xl">
                {isPl
                  ? "Zamów odbiór z lotniska, dowóz na lotnisko lub indywidualny Transfer VIP między miastami w Tunezji. Wszystkie transfery wyceniane są indywidualnie (Cena na zapytanie) i potwierdzane przez lokalnego organizatora."
                  : "Request an airport pickup, airport drop-off, or city-to-city VIP transfer in Tunisia. All transfers are priced on request and confirmed directly by the local operator."}
              </p>
            </div>
            <Badge
              tone="aqua"
              className="bg-petrol-deep text-aqua border-aqua/35"
            >
              {messages.terminology.priceOnRequest}
            </Badge>
          </div>

          <div
            className={cn(
              "space-y-5",
              compact ? "p-4 sm:p-6" : "p-5 sm:p-7",
            )}
          >
            {/* Transfer Type Selector */}
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                {tf.directionLabel} *
              </span>
              <div
                role="radiogroup"
                aria-label={tf.directionLabel}
                className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {directionOptions.map((opt) => {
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
                          ? "border-petrol bg-petrol text-ivory"
                          : "border-sand bg-linen/50 text-ink hover:bg-linen",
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
                    ? isPl
                      ? "Miasto odbioru lub lotnisko *"
                      : "Pickup City or Airport *"
                    : `${tf.airportLabel} *`}
                </label>
                {direction !== "private-transfer" && (
                  <select
                    id="transfer-airport"
                    value={resolvedAirportSelect}
                    onChange={(e) => setAirportSelect(e.target.value)}
                    className={cn(
                      FIELD_CLASS,
                      errors.airport ? "border-terracotta" : "border-sand",
                    )}
                  >
                    {airportPresets.map((ap) => (
                      <option key={ap} value={ap}>
                        {ap}
                      </option>
                    ))}
                    <option value={CUSTOM_PICKUP_VALUE}>
                      {isPl
                        ? "Inne lotnisko / własne miejsce odbioru"
                        : "Other airport / custom pickup point"}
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
                    placeholder={tf.airportPlaceholder}
                    aria-label={tf.airportLabel}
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
                    ? isPl
                      ? "Hotel lub kurort odbioru *"
                      : "Pickup Hotel or Resort *"
                    : `${tf.destinationLabel} *`}
                </label>
                <input
                  id="transfer-destination"
                  type="text"
                  value={destinationOrHotel}
                  onChange={(e) => setDestinationOrHotel(e.target.value)}
                  placeholder={tf.destinationPlaceholder}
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
                  {tf.dateLabel} *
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
                  {tf.timeLabel} *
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
              <div className="min-w-0">
                <label
                  htmlFor="transfer-adults"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  {tf.adultsLabel} *
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    disabled={adults <= 1}
                    aria-label={
                      isPl ? "Zmniejsz liczbę dorosłych" : "Decrease adults"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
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
                    className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(50, a + 1))}
                    disabled={adults >= 50}
                    aria-label={
                      isPl ? "Zwiększ liczbę dorosłych" : "Increase adults"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-children"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  {tf.childrenLabel}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    disabled={children <= 0}
                    aria-label={
                      isPl ? "Zmniejsz liczbę dzieci" : "Decrease children"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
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
                    className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(50, c + 1))}
                    disabled={children >= 50}
                    aria-label={
                      isPl ? "Zwiększ liczbę dzieci" : "Increase children"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-luggage"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  {tf.luggageLabel}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLuggage((l) => Math.max(0, l - 1))}
                    disabled={luggage <= 0}
                    aria-label={
                      isPl ? "Zmniejsz liczbę bagaży" : "Decrease luggage count"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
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
                    className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-2 py-2 text-center font-mono text-base sm:text-sm font-medium text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setLuggage((l) => Math.min(50, l + 1))}
                    disabled={luggage >= 50}
                    aria-label={
                      isPl ? "Zwiększ liczbę bagaży" : "Increase luggage count"
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-ink hover:bg-linen disabled:opacity-40 cursor-pointer"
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
                  <Plane className="h-3.5 w-3.5 text-petrol" />
                  <span>{tf.flightLabel}</span>
                </label>
                <input
                  id="transfer-flight"
                  type="text"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="np. TU 721 / LO 531"
                  className={cn(FIELD_CLASS, "border-sand")}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-name"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  {tf.customerNameLabel} *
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
                  {tf.emailLabel} *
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
                  {tf.phoneLabel} *
                </label>
                <input
                  id="transfer-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+48 / +44 / +216…"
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
                {tf.notesLabel}
              </label>
              <textarea
                id="transfer-notes"
                rows={compact ? 2 : 3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isPl
                    ? "Wpisz np. zapotrzebowanie na fotelik dziecięcy, większy bagaż lub wskazówki odbioru…"
                    : "Share any child seat requests, oversized luggage, or pickup instructions…"
                }
                className={cn(FIELD_CLASS, "min-h-[84px] border-sand")}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-sand pt-4">
              <p className="text-xs text-slate max-w-md leading-relaxed">
                <strong className="text-ink">
                  {messages.terminology.priceOnRequest}.
                </strong>{" "}
                {isPl
                  ? "Wysłanie formularza zapisuje zgłoszenie wyłącznie lokalnie w tej przeglądarce — żadna wiadomość nie jest wysyłana do organizatora."
                  : "Submitting saves a local preview enquiry in your browser — no email is sent to the operator."}
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                data-testid="transfer-enquiry-submit"
                className="min-h-[48px] w-full sm:w-auto shrink-0"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{tf.submitBtn}</span>
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Previously saved local transfer enquiries */}
      {savedTransfers.length > 0 && (
        <div className="rounded-[3px] border border-sand bg-linen/60 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 shrink-0 text-petrol" />
            <h3 className="font-serif text-lg text-ink">
              {isPl
                ? `Zapisane zapytania o Transfer VIP (${savedTransfers.length})`
                : `Saved Local Transfer Enquiries (${savedTransfers.length})`}
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {savedTransfers.slice(0, 4).map((req) => (
              <li
                key={req.id ?? req.reference}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-ink">
                    {req.reference}
                  </span>
                  <span className="ml-2 text-slate">
                    {req.airport} → {req.destinationOrHotel} ·{" "}
                    {formatDateLocalized(req.date, locale)}
                  </span>
                </div>
                <Badge tone="petrol">
                  {messages.terminology.priceOnRequest}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
