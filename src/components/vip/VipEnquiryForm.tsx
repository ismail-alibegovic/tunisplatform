"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  FileCheck2,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { DepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { quoteService } from "@/lib/services/quoteService";
import { addDaysToIsoDate, cn, toIsoDateString } from "@/lib/utils";
import {
  CustomTripRequestSchema,
  TransferRequestInputSchema,
  type CustomTripRequest,
  type DepartureHubSlug,
  type Tour,
  type TransferDirection,
  type TransferRequest,
} from "@/types/domain";

export interface VipEnquiryFormProps {
  vipTours: Tour[];
  hubs: DepartureHubMeta[];
}

type EnquiryMode = "vip-quote" | "vip-transfer";

const INPUT_CLASS =
  "mt-1.5 w-full min-w-0 max-w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-ink transition-colors focus:border-petrol";

function getDefaultStartDate(): string {
  return addDaysToIsoDate(toIsoDateString(new Date()), 7) ?? "2026-06-15";
}

export function VipEnquiryForm({ vipTours, hubs }: VipEnquiryFormProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [mode, setMode] = useState<EnquiryMode>("vip-quote");

  // VIP Custom Quote state
  const [citySlug, setCitySlug] = useState<DepartureHubSlug | null>(null);
  const [selectedTourSlug, setSelectedTourSlug] = useState<string>(
    vipTours[0]?.slug ?? "",
  );
  const [preferredStartDate, setPreferredStartDate] = useState<string>(
    getDefaultStartDate,
  );
  const [durationDays, setDurationDays] = useState<number>(1);
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [preferredStyle, setPreferredStyle] = useState<
    "private-standard" | "private-luxury"
  >("private-standard");
  const [pickupHotel, setPickupHotel] = useState<string>("");
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // VIP Transfer state
  const [transferDirection, setTransferDirection] =
    useState<TransferDirection>("airport-to-hotel");
  const [airport, setAirport] = useState<string>(
    isPl
      ? "Lotnisko Monastir Habib Bourguiba (MIR)"
      : "Monastir Habib Bourguiba Airport (MIR)",
  );
  const [destinationOrHotel, setDestinationOrHotel] = useState<string>("");
  const [transferDate, setTransferDate] = useState<string>(getDefaultStartDate);
  const [transferTime, setTransferTime] = useState<string>("14:00");
  const [luggage, setLuggage] = useState<number>(2);
  const [flightNumber, setFlightNumber] = useState<string>("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quoteReceipt, setQuoteReceipt] = useState<CustomTripRequest | null>(
    null,
  );
  const [transferReceipt, setTransferReceipt] =
    useState<TransferRequest | null>(null);
  const [listVersion, setListVersion] = useState<number>(0);

  const activeCitySlug: DepartureHubSlug =
    citySlug ?? (isHydrated ? preferredDepartureCity : "monastir");

  useEffect(() => {
    const handlePreselect = (event: Event) => {
      const custom = event as CustomEvent<{
        tourSlug?: string;
        citySlug?: DepartureHubSlug;
      }>;
      if (custom.detail?.tourSlug) {
        setMode("vip-quote");
        setSelectedTourSlug(custom.detail.tourSlug);
        setQuoteReceipt(null);
      }
      if (custom.detail?.citySlug) {
        setCitySlug(custom.detail.citySlug);
      }
    };
    window.addEventListener("adaymore:vip-preselect", handlePreselect);
    return () => {
      window.removeEventListener("adaymore:vip-preselect", handlePreselect);
    };
  }, []);

  const recentQuotes = useMemo(() => {
    void listVersion;
    if (!isHydrated) return [];
    return quoteService.listQuotes().slice(0, 3);
  }, [isHydrated, listVersion]);

  const validateAndSubmitQuote = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) {
      nextErrors.firstName = messages.checkout.validation.firstNameRequired;
    }
    if (!lastName.trim()) {
      nextErrors.lastName = messages.checkout.validation.lastNameRequired;
    }
    if (!email.trim()) {
      nextErrors.email = messages.checkout.validation.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = messages.checkout.validation.emailInvalid;
    }
    if (phone.trim().length < 6) {
      nextErrors.phone = messages.checkout.validation.phoneRequired;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredStartDate)) {
      nextErrors.preferredStartDate = messages.checkout.validation.dateRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const selectedTour = vipTours.find((t) => t.slug === selectedTourSlug);
    const payload = {
      departureCitySlug: activeCitySlug,
      preferredStartDate,
      durationDays,
      adults,
      children,
      preferredStyle,
      interests: selectedTour ? [selectedTour.category] : [],
      selectedTourSlugs: selectedTourSlug ? [selectedTourSlug] : [],
      budgetBand:
        preferredStyle === "private-luxury"
          ? ("bespoke" as const)
          : ("signature" as const),
      pickupHotel: pickupHotel.trim() || undefined,
      leadTraveller: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        type: "adult" as const,
      },
      notes: notes.trim() || undefined,
      locale,
    };

    const parsed = CustomTripRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors({ form: messages.checkout.validation.fixErrors });
      return;
    }

    const created = quoteService.submitCustomTripRequest(parsed.data);
    setQuoteReceipt(created);
    setTransferReceipt(null);
    setListVersion((v) => v + 1);
  };

  const validateAndSubmitTransfer = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const nextErrors: Record<string, string> = {};
    if (!airport.trim()) {
      nextErrors.airport = isPl
        ? "Podaj lotnisko lub punkt odbioru."
        : "Please enter an airport or pickup point.";
    }
    if (!destinationOrHotel.trim()) {
      nextErrors.destinationOrHotel = messages.checkout.validation.hotelRequired;
    }
    if (!firstName.trim()) {
      nextErrors.firstName = messages.checkout.validation.firstNameRequired;
    }
    if (!lastName.trim()) {
      nextErrors.lastName = messages.checkout.validation.lastNameRequired;
    }
    if (!email.trim()) {
      nextErrors.email = messages.checkout.validation.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = messages.checkout.validation.emailInvalid;
    }
    if (phone.trim().length < 6) {
      nextErrors.phone = messages.checkout.validation.phoneRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const parsed = TransferRequestInputSchema.safeParse({
      direction: transferDirection,
      airport: airport.trim(),
      destinationOrHotel: destinationOrHotel.trim(),
      date: transferDate,
      time: transferTime.trim() || "14:00",
      adults,
      children,
      luggage,
      flightNumber: flightNumber.trim() || undefined,
      customerName: fullName,
      email: email.trim(),
      phone: phone.trim(),
      notes: notes.trim() || undefined,
      locale,
    });

    if (!parsed.success) {
      setErrors({ form: messages.checkout.validation.fixErrors });
      return;
    }

    const created = quoteService.submitTransferRequest(parsed.data);
    setTransferReceipt(created);
    setQuoteReceipt(null);
    setListVersion((v) => v + 1);
  };

  const localDemoNotice = isPl
    ? "Zapisano lokalnie w tej przeglądarce (tryb podglądu) — żadne środki nie zostały pobrane, a zgłoszenie nie zostało wysłane do zewnętrznego serwera."
    : "Saved locally in this browser (preview mode) — no payment was charged and no request was sent to an external server.";

  return (
    <section
      id="vip-enquiry"
      className="bg-linen/50 py-14 sm:py-20 border-t border-sand"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Editorial Dossier Column */}
          <div className="lg:col-span-4 space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
              {messages.terminology.priceOnRequest}
            </p>
            <h2 className="type-display-section text-ink">
              {messages.vip.enquiryTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate leading-relaxed">
              {messages.vip.enquirySubtitle}
            </p>

            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label={messages.vip.enquiryTitle}
              className="grid grid-cols-1 gap-2 pt-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "vip-quote"}
                onClick={() => {
                  setMode("vip-quote");
                  setErrors({});
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-[2px] border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-left",
                  mode === "vip-quote"
                    ? "border-petrol bg-petrol text-ivory"
                    : "border-sand bg-ivory text-ink hover:bg-linen",
                )}
              >
                <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{messages.terminology.requestVip}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "vip-transfer"}
                onClick={() => {
                  setMode("vip-transfer");
                  setErrors({});
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-[2px] border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-left",
                  mode === "vip-transfer"
                    ? "border-petrol bg-petrol text-ivory"
                    : "border-sand bg-ivory text-ink hover:bg-linen",
                )}
              >
                <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{messages.terminology.vipTransfer}</span>
              </button>
            </div>

            <div className="border-t border-sand pt-4 text-xs text-slate leading-relaxed space-y-2">
              <p>{messages.brand.demoDisclaimer}</p>
            </div>
          </div>

          {/* Right Form / Receipt Surface */}
          <div className="lg:col-span-8">
            {(quoteReceipt || transferReceipt) && (
              <div
                data-testid="vip-enquiry-receipt"
                className="rounded-[2px] border border-olive/40 bg-ivory p-5 sm:p-8 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] bg-olive/12 text-olive">
                      <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <div>
                      <Badge tone="olive">
                        {quoteReceipt
                          ? messages.tripBuilder.customQuoteForm.successTitle
                          : messages.tripBuilder.transferForm.successTitle}
                      </Badge>
                      <h3 className="mt-2 font-serif text-xl sm:text-2xl font-normal text-ink">
                        {quoteReceipt
                          ? `${messages.tripBuilder.customQuoteForm.referenceLabel}: ${quoteReceipt.reference}`
                          : `${messages.tripBuilder.transferForm.referenceLabel}: ${transferReceipt?.reference}`}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="border-l-2 border-petrol bg-linen/60 px-4 py-3 text-xs sm:text-sm text-ink leading-relaxed">
                  {localDemoNotice}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuoteReceipt(null);
                      setTransferReceipt(null);
                    }}
                  >
                    {isPl ? "Wyślij kolejne zapytanie" : "Submit another enquiry"}
                  </Button>
                  <LocaleLink
                    href="/build-your-trip"
                    className={buttonVariants({
                      variant: "petrol",
                      size: "sm",
                    })}
                  >
                    {messages.nav.buildTrip}
                  </LocaleLink>
                </div>
              </div>
            )}

            {!quoteReceipt && !transferReceipt && (
              <form
                data-testid="vip-enquiry-form"
                onSubmit={
                  mode === "vip-quote"
                    ? validateAndSubmitQuote
                    : validateAndSubmitTransfer
                }
                noValidate
                className="rounded-[2px] border border-sand bg-ivory p-5 sm:p-8 space-y-6"
              >
                {errors.form && (
                  <p
                    role="alert"
                    className="rounded-[2px] border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-terracotta-hover"
                  >
                    {errors.form}
                  </p>
                )}

                {mode === "vip-quote" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vip-city"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.departureCityLabel}
                      </label>
                      <select
                        id="vip-city"
                        value={activeCitySlug}
                        onChange={(e) => {
                          const next = e.target.value as DepartureHubSlug;
                          setCitySlug(next);
                          setPreferredDepartureCity(next);
                        }}
                        className={INPUT_CLASS}
                      >
                        {hubs.map((hub) => (
                          <option key={hub.slug} value={hub.slug}>
                            {hub.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-tour"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.addTourLabel}
                      </label>
                      <select
                        id="vip-tour"
                        value={selectedTourSlug}
                        onChange={(e) => setSelectedTourSlug(e.target.value)}
                        className={INPUT_CLASS}
                      >
                        <option value="">
                          {isPl
                            ? "Trasa indywidualna / kilka przystanków"
                            : "Custom / multi-stop itinerary"}
                        </option>
                        {vipTours.map((tour) => (
                          <option key={tour.slug} value={tour.slug}>
                            {tour.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-start-date"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.customQuoteForm.preferredStartDate}
                      </label>
                      <input
                        id="vip-start-date"
                        type="date"
                        value={preferredStartDate}
                        onChange={(e) => setPreferredStartDate(e.target.value)}
                        className={INPUT_CLASS}
                      />
                      {errors.preferredStartDate && (
                        <p className="mt-1 text-xs text-terracotta-hover">
                          {errors.preferredStartDate}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="vip-duration"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {isPl ? "Dni" : "Days"}
                        </label>
                        <input
                          id="vip-duration"
                          type="number"
                          min={1}
                          max={14}
                          value={durationDays}
                          onChange={(e) =>
                            setDurationDays(
                              Math.min(14, Math.max(1, Number(e.target.value) || 1)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vip-adults"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {messages.common.adults}
                        </label>
                        <input
                          id="vip-adults"
                          type="number"
                          min={1}
                          max={50}
                          value={adults}
                          onChange={(e) =>
                            setAdults(
                              Math.min(50, Math.max(1, Number(e.target.value) || 1)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vip-children"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {messages.common.children}
                        </label>
                        <input
                          id="vip-children"
                          type="number"
                          min={0}
                          max={50}
                          value={children}
                          onChange={(e) =>
                            setChildren(
                              Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-style"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.customQuoteForm.styleLabel}
                      </label>
                      <select
                        id="vip-style"
                        value={preferredStyle}
                        onChange={(e) =>
                          setPreferredStyle(
                            e.target.value as "private-standard" | "private-luxury",
                          )
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="private-standard">
                          {messages.tripBuilder.customQuoteForm.styleOptions.vipStandard}
                        </option>
                        <option value="private-luxury">
                          {messages.tripBuilder.customQuoteForm.styleOptions.vipCustom}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-hotel"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.checkout.hotelLabel}
                      </label>
                      <input
                        id="vip-hotel"
                        type="text"
                        value={pickupHotel}
                        onChange={(e) => setPickupHotel(e.target.value)}
                        placeholder={messages.checkout.hotelPlaceholder}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vip-transfer-direction"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.transferForm.directionLabel}
                      </label>
                      <select
                        id="vip-transfer-direction"
                        value={transferDirection}
                        onChange={(e) =>
                          setTransferDirection(e.target.value as TransferDirection)
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="airport-to-hotel">
                          {messages.tripBuilder.transferForm.directions.airportToHotel}
                        </option>
                        <option value="hotel-to-airport">
                          {messages.tripBuilder.transferForm.directions.hotelToAirport}
                        </option>
                        <option value="private-transfer">
                          {messages.tripBuilder.transferForm.directions.vipTransfer}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-transfer-airport"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.transferForm.airportLabel}
                      </label>
                      <input
                        id="vip-transfer-airport"
                        type="text"
                        value={airport}
                        onChange={(e) => setAirport(e.target.value)}
                        placeholder={messages.tripBuilder.transferForm.airportPlaceholder}
                        className={INPUT_CLASS}
                      />
                      {errors.airport && (
                        <p className="mt-1 text-xs text-terracotta-hover">
                          {errors.airport}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="vip-transfer-destination"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.transferForm.destinationLabel}
                      </label>
                      <input
                        id="vip-transfer-destination"
                        type="text"
                        value={destinationOrHotel}
                        onChange={(e) => setDestinationOrHotel(e.target.value)}
                        placeholder={
                          messages.tripBuilder.transferForm.destinationPlaceholder
                        }
                        className={INPUT_CLASS}
                      />
                      {errors.destinationOrHotel && (
                        <p className="mt-1 text-xs text-terracotta-hover">
                          {errors.destinationOrHotel}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="vip-transfer-date"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                        >
                          {messages.tripBuilder.transferForm.dateLabel}
                        </label>
                        <input
                          id="vip-transfer-date"
                          type="date"
                          value={transferDate}
                          onChange={(e) => setTransferDate(e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vip-transfer-time"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                        >
                          {messages.tripBuilder.transferForm.timeLabel}
                        </label>
                        <input
                          id="vip-transfer-time"
                          type="time"
                          value={transferTime}
                          onChange={(e) => setTransferTime(e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="vip-tr-adults"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {messages.common.adults}
                        </label>
                        <input
                          id="vip-tr-adults"
                          type="number"
                          min={1}
                          max={50}
                          value={adults}
                          onChange={(e) =>
                            setAdults(
                              Math.min(50, Math.max(1, Number(e.target.value) || 1)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vip-tr-children"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {messages.common.children}
                        </label>
                        <input
                          id="vip-tr-children"
                          type="number"
                          min={0}
                          max={50}
                          value={children}
                          onChange={(e) =>
                            setChildren(
                              Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vip-tr-luggage"
                          className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink truncate"
                        >
                          {messages.tripBuilder.transferForm.luggageLabel}
                        </label>
                        <input
                          id="vip-tr-luggage"
                          type="number"
                          min={0}
                          max={50}
                          value={luggage}
                          onChange={(e) =>
                            setLuggage(
                              Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="vip-tr-flight"
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                      >
                        {messages.tripBuilder.transferForm.flightLabel}
                      </label>
                      <input
                        id="vip-tr-flight"
                        type="text"
                        value={flightNumber}
                        onChange={(e) => setFlightNumber(e.target.value)}
                        placeholder="e.g. BJ 214"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                )}

                {/* Shared Traveller Contact Fields */}
                <div className="border-t border-sand pt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="vip-first-name"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                    >
                      {messages.checkout.firstName} *
                    </label>
                    <input
                      id="vip-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-terracotta-hover">
                        {errors.firstName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-last-name"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                    >
                      {messages.checkout.lastName} *
                    </label>
                    <input
                      id="vip-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                    {errors.lastName && (
                      <p className="mt-1 text-xs text-terracotta-hover">
                        {errors.lastName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-email"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                    >
                      {messages.checkout.email} *
                    </label>
                    <input
                      id="vip-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={INPUT_CLASS}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-terracotta-hover">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-phone"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                    >
                      {messages.checkout.phone} *
                    </label>
                    <input
                      id="vip-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+48 600 000 000"
                      className={INPUT_CLASS}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-terracotta-hover">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="vip-notes"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink"
                    >
                      {messages.tripBuilder.customQuoteForm.notesLabel}
                    </label>
                    <textarea
                      id="vip-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        isPl
                          ? "Preferowana godzina wyjazdu, przystanki, język przewodnika..."
                          : "Preferred departure time, photo stops, guide language..."
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-sand pt-5">
                  <p className="text-xs text-slate max-w-md leading-relaxed">
                    {isPl
                      ? "Wyceny VIP przygotowywane są indywidualnie — brak automatycznego obciążenia."
                      : "VIP requests are quoted personally — zero automatic charge."}
                  </p>
                  <Button type="submit" variant="primary" size="lg">
                    <Send className="h-4 w-4" strokeWidth={1.75} />
                    <span>
                      {mode === "vip-quote"
                        ? messages.tripBuilder.customQuoteForm.submitBtn
                        : messages.tripBuilder.transferForm.submitBtn}
                    </span>
                  </Button>
                </div>
              </form>
            )}

            {/* Saved local quotes preview if present */}
            {recentQuotes.length > 0 && (
              <div className="mt-6 rounded-[2px] border border-sand bg-ivory/90 p-4 sm:p-5">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                  <FileCheck2
                    className="h-3.5 w-3.5 text-olive"
                    strokeWidth={1.75}
                  />
                  {isPl
                    ? "Zapisane zapytania VIP w tej przeglądarce"
                    : "Saved VIP enquiries in this browser"}
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {recentQuotes.map((q) => (
                    <li
                      key={q.id ?? q.reference}
                      className="rounded-[2px] border border-sand bg-linen/50 px-3 py-2 text-xs"
                    >
                      <p className="font-mono font-semibold text-ink">
                        {q.reference}
                      </p>
                      <p className="mt-0.5 text-slate inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" strokeWidth={1.75} />
                        <span>{q.preferredStartDate}</span>
                        <span>·</span>
                        <span>
                          {q.adults + q.children}{" "}
                          {isPl ? "os." : "guests"}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
