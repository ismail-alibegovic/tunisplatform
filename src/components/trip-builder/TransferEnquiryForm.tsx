"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, FileCheck2, Minus, Plus, Send } from "lucide-react";
import { TransferRouteFields } from "@/components/trip-builder/TransferRouteFields";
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
import { emptyRoute, routeErrors, routeText, type TransferRoute } from "@/lib/transfers";
import { quoteService } from "@/lib/services/quoteService";
import { addDaysToIsoDate, cn, toIsoDateString } from "@/lib/utils";
import {
  TransferRequestInputSchema,
  type TransferRequest,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface TransferEnquiryFormProps {
  compact?: boolean;
  className?: string;
}

const FIELD_CLASS =
  "field mt-1.5 min-w-0 max-w-full";

function getDefaultTransferDate(): string {
  return addDaysToIsoDate(toIsoDateString(new Date()), 5) ?? "2026-06-15";
}

function StepButton({
  label,
  ...props
}: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-ink/20 transition-colors hover:bg-linen disabled:cursor-default disabled:opacity-40"
      {...props}
    />
  );
}

export function TransferEnquiryForm({
  compact = false,
  className,
}: TransferEnquiryFormProps) {
  const { locale, messages } = useLocale();
  const tf = messages.tripBuilder.transferForm;
  const { isHydrated } = useTravelPreferences();

  const [route, setRoute] = useState<TransferRoute>(emptyRoute);
  const [missing, setMissing] = useState<("from" | "to")[]>([]);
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

  const getLocalizedError = (key: string, fallback: string): string => {
    switch (key) {
      case "date":
        return locale === "en"
          ? fallback
          : tx(locale, "Choose a valid date (YYYY-MM-DD).", "Wybierz prawidłową datę (RRRR-MM-DD).");
      case "time":
        return tx(locale, "Pickup or flight time is required", "Podaj godzinę lotu lub odbioru.");
      case "customerName":
        return tx(locale, "Full name is required", "Podaj imię i nazwisko.");
      case "email":
        return tx(locale, "Valid email address is required", "Podaj poprawny adres e-mail.");
      case "phone":
        return tx(locale, "Phone or WhatsApp number is required", "Podaj numer telefonu lub WhatsApp (min. 6 znaków).");
      default:
        return locale === "en" ? fallback : tx(locale, "Please check this field.", "Sprawdź to pole.");
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const open = routeErrors(route);
    setMissing(open);
    const payload = {
      direction: route.direction,
      ...routeText(route, locale),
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
    if (!parsed.success || open.length > 0) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error?.issues ?? []) {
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
    setRoute(emptyRoute());
    setFlightNumber("");
    setNotes("");
  };

  const directionLabel = {
    "airport-to-hotel": tf.directions.airportToHotel,
    "hotel-to-airport": tf.directions.hotelToAirport,
    "private-transfer": tf.directions.vipTransfer,
  }[receipt?.direction ?? route.direction];

  const formatLuggageCount = (count: number) =>
    locale === "pl"
      ? `${count} ${pluralizePl(count, "sztuka bagażu", "sztuki bagażu", "sztuk bagażu")}`
      : tx(locale, "{0, plural, one {# bag} other {# bags}}", undefined, count);

  return (
    <div className={cn("space-y-6", className)}>
      {receipt ? (
        <div
          data-testid="transfer-enquiry-receipt"
          className="rounded-[1.5rem] border border-petrol/25 bg-linen/75 p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-olive">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="tabular-nums text-xs font-semibold">
                {tf.successTitle}
              </span>
            </div>
            <Badge tone="petrol">
              {messages.terminology.priceOnRequest}
            </Badge>
          </div>

          <h3 className="font-display text-xl text-ink break-words">
            {tf.referenceLabel}:{" "}
            <span className="tabular-nums text-accent">
              {receipt.reference}
            </span>
          </h3>

          <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-xl bg-paper p-4 text-sm">
            <div>
              <dt className="tabular-nums text-slate">
                {tf.directionLabel}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{directionLabel}</dd>
            </div>
            <div>
              <dt className="tabular-nums text-slate">
                {tx(locale, "Date & Time", "Data i godzina")}
              </dt>
              <dd className="mt-0.5 tabular-nums font-medium text-ink">
                {formatDateLocalized(receipt.date, locale)} · {receipt.time}
              </dd>
            </div>
            <div>
              <dt className="tabular-nums text-slate">
                {receipt.direction === "private-transfer"
                  ? tx(locale, "Pickup Point", "Miejsce odbioru")
                  : tx(locale, "Airport", "Lotnisko")}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{receipt.airport}</dd>
            </div>
            <div>
              <dt className="tabular-nums text-slate">
                {tf.destinationLabel}
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                {receipt.destinationOrHotel}
              </dd>
            </div>
            <div>
              <dt className="tabular-nums text-slate">
                {tx(locale, "Travellers & Luggage", "Pasażerowie i bagaż")}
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
                <dt className="tabular-nums text-slate">
                  {tx(locale, "Flight Number", "Numer lotu")}
                </dt>
                <dd className="mt-0.5 tabular-nums font-medium text-ink">
                  {receipt.flightNumber}
                </dd>
              </div>
            )}
          </dl>

          <p className="rounded-2xl bg-aqua/45 p-4 text-sm text-ink/85 leading-relaxed">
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
              {tx(locale, "Submit Another Transfer Enquiry", "Wyślij kolejne zapytanie o transfer")}
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          data-testid="transfer-enquiry-form"
          className={cn(
            "overflow-hidden rounded-[1.75rem] bg-paper",
            className,
          )}
        >
          <div className="on-dark bg-petrol-deep px-5 py-5 text-ivory sm:px-8">
            <h2 className="font-display text-2xl tracking-[-0.03em] text-ivory sm:text-3xl">
              {tx(locale, "Your VIP transfer", "Twój transfer VIP")}
            </h2>
            <p className="mt-1.5 max-w-xl text-[15px] leading-snug text-ivory/85">
              {tx(
                locale,
                "A car only for your party, from the airport to your hotel, back again, or between two towns. We send you the price for your route.",
                "Samochód tylko dla Waszej grupy: z lotniska do hotelu, z powrotem albo między miastami. Przyślemy cenę za Waszą trasę.",
              )}
            </p>
          </div>

          <div
            className={cn(
              "space-y-5",
              compact ? "p-4 sm:p-6" : "p-5 sm:p-7",
            )}
          >
            <TransferRouteFields
              route={route}
              onChange={(next) => {
                setRoute(next);
                setMissing((open) => open.filter((end) => !next[end].town));
              }}
              missing={missing}
            />

            <div className="grid grid-cols-2 gap-4">
              {/* Date */}
              <div className="min-w-0">
                <label
                  htmlFor="transfer-date"
                  className="block tabular-nums text-[13px] text-slate"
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
                  <p role="alert" className="mt-1 text-xs text-accent">
                    {errors.date}
                  </p>
                )}
              </div>

              {/* Time */}
              <div className="min-w-0">
                <label
                  htmlFor="transfer-time"
                  className="block tabular-nums text-[13px] text-slate"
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
                  <p role="alert" className="mt-1 text-xs text-accent">
                    {errors.time}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-3">
              {(
                [
                  ["adults", tf.adultsLabel, adults, setAdults, 1],
                  ["children", tf.childrenLabel, children, setChildren, 0],
                  ["luggage", tf.luggageLabel, luggage, setLuggage, 0],
                ] as const
              ).map(([key, label, value, set, min]) => (
                <div
                  key={key}
                  role="group"
                  aria-label={label}
                  className="flex min-w-0 items-center justify-between gap-3"
                >
                  <span className="min-w-0 font-bold leading-tight">{label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    <StepButton
                      label={`${tx(locale, "Fewer", "Mniej")}: ${label}`}
                      disabled={value <= min}
                      onClick={() => set(value - 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </StepButton>
                    <output
                      data-testid={`transfer-${key}`}
                      className="w-8 text-center text-lg font-bold tabular-nums"
                    >
                      {value}
                    </output>
                    <StepButton
                      label={`${tx(locale, "More", "Więcej")}: ${label}`}
                      disabled={value >= 50}
                      onClick={() => set(value + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </StepButton>
                  </span>
                </div>
              ))}
            </div>

            {/* Flight Number + Contact Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-ink/10 pt-4">
              <div className="min-w-0">
                <label
                  htmlFor="transfer-flight"
                  className="block text-[13px] text-slate"
                >
                  {tf.flightLabel}
                </label>
                <input
                  id="transfer-flight"
                  type="text"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder={
                    tx(locale, "e.g. TU 721 / LO 531", "np. TU 721 / LO 531")
                  }
                  className={cn(FIELD_CLASS, "border-sand")}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-name"
                  className="block tabular-nums text-[13px] text-slate"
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
                    className="mt-1 text-xs text-accent"
                  >
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-email"
                  className="block tabular-nums text-[13px] text-slate"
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
                  <p role="alert" className="mt-1 text-xs text-accent">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="transfer-phone"
                  className="block tabular-nums text-[13px] text-slate"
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
                  <p role="alert" className="mt-1 text-xs text-accent">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="transfer-notes"
                className="block tabular-nums text-[13px] text-slate"
              >
                {tf.notesLabel}
              </label>
              <textarea
                id="transfer-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  tx(locale, "Share any child seat requests, oversized luggage, or pickup instructions…", "Wpisz np. zapotrzebowanie na fotelik dziecięcy, większy bagaż lub wskazówki odbioru…")
                }
                className={cn(FIELD_CLASS, "!min-h-[4.5rem] border-sand")}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-ink/10 pt-4">
              <p className="text-xs text-slate max-w-md leading-relaxed">
                <strong className="text-ink">
                  {messages.terminology.priceOnRequest}.
                </strong>{" "}
                {tx(locale, "Submitting saves a local preview enquiry in your browser — no email is sent to the operator.", "Wysłanie formularza zapisuje zgłoszenie wyłącznie lokalnie w tej przeglądarce — żadna wiadomość nie jest wysyłana do organizatora.")}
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
        <div className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 shrink-0 text-petrol" />
            <h3 className="font-display text-lg text-ink">
              {tx(locale, "Saved Local Transfer Enquiries ({0})", "Zapisane zapytania o Transfer VIP ({0})", savedTransfers.length)}
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {savedTransfers.slice(0, 4).map((req) => (
              <li
                key={req.id ?? req.reference}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="tabular-nums font-semibold text-ink">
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
