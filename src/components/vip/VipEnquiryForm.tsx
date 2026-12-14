"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { DepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatDateLocalized, formatPartySummary } from "@/lib/i18n/formatting";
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

const INPUT_CLASS = "field mt-1.5";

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
      className="scroll-mt-16 bg-linen py-16 sm:py-28"
    >
      <div className="page-shell">
        <div className="grid grid-cols-1 gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr] lg:items-start">
          {/* Left Editorial Dossier Column */}
          <div className="space-y-5 lg:sticky lg:top-28">
            <h2 className="type-display-section text-ink">
              {messages.vip.enquiryTitle}
            </h2>
            <p className="text-lg leading-relaxed">
              {messages.vip.enquirySubtitle}
            </p>

            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label={messages.vip.enquiryTitle}
              className="flex flex-wrap gap-x-7 gap-y-1 pt-2"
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
                  "min-h-11 cursor-pointer text-left text-lg tracking-[-0.02em]",
                  mode === "vip-quote"
                    ? "font-extrabold underline decoration-terracotta decoration-[3px] underline-offset-[7px]"
                    : "font-semibold text-slate hover:text-ink",
                )}
              >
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
                  "min-h-11 cursor-pointer text-left text-lg tracking-[-0.02em]",
                  mode === "vip-transfer"
                    ? "font-extrabold underline decoration-terracotta decoration-[3px] underline-offset-[7px]"
                    : "font-semibold text-slate hover:text-ink",
                )}
              >
                <span>{messages.terminology.vipTransfer}</span>
              </button>
            </div>

            <div className="text-sm leading-relaxed text-slate">
              <p>{messages.brand.demoDisclaimer}</p>
            </div>
          </div>

          {/* Right Form / Receipt Surface */}
          <div>
            {(quoteReceipt || transferReceipt) && (
              <div
                data-testid="vip-enquiry-receipt"
                className="space-y-5 rounded-[1.75rem] bg-ivory p-6 sm:p-10"
              >
                <h3 className="text-[clamp(1.7rem,3vw,2.6rem)] leading-tight">
                  {quoteReceipt
                    ? messages.tripBuilder.customQuoteForm.successTitle
                    : messages.tripBuilder.transferForm.successTitle}
                </h3>
                <p className="border-y border-sand py-4">
                  <span className="block text-[13px] font-medium text-slate">
                    {quoteReceipt
                      ? messages.tripBuilder.customQuoteForm.referenceLabel
                      : messages.tripBuilder.transferForm.referenceLabel}
                  </span>
                  <span className="text-2xl font-extrabold tracking-[-0.03em]">
                    {quoteReceipt?.reference ?? transferReceipt?.reference}
                  </span>
                </p>

                <p className="leading-relaxed text-slate">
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
                className="space-y-8 rounded-[1.75rem] bg-ivory p-6 sm:p-10"
              >
                {errors.form && (
                  <p
                    role="alert"
                    className="border-l-4 border-terracotta pl-4 font-semibold text-accent"
                  >
                    {errors.form}
                  </p>
                )}

                {mode === "vip-quote" ? (
                  <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vip-city"
                        className="block text-[13px] font-medium text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                        <p className="mt-1.5 text-sm font-semibold text-accent">
                          {errors.preferredStartDate}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="vip-duration"
                          className="block truncate text-sm text-slate"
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
                          className="block truncate text-sm text-slate"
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
                          className="block truncate text-sm text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                  <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vip-transfer-direction"
                        className="block text-[13px] font-medium text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                        <p className="mt-1.5 text-sm font-semibold text-accent">
                          {errors.airport}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="vip-transfer-destination"
                        className="block text-[13px] font-medium text-slate"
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
                        <p className="mt-1.5 text-sm font-semibold text-accent">
                          {errors.destinationOrHotel}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="vip-transfer-date"
                          className="block text-[13px] font-medium text-slate"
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
                          className="block text-[13px] font-medium text-slate"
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
                          className="block truncate text-sm text-slate"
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
                          className="block truncate text-sm text-slate"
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
                          className="block truncate text-sm text-slate"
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
                        className="block text-[13px] font-medium text-slate"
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
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="vip-first-name"
                      className="block text-[13px] font-medium text-slate"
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
                      <p className="mt-1.5 text-sm font-semibold text-accent">
                        {errors.firstName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-last-name"
                      className="block text-[13px] font-medium text-slate"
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
                      <p className="mt-1.5 text-sm font-semibold text-accent">
                        {errors.lastName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-email"
                      className="block text-[13px] font-medium text-slate"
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
                      <p className="mt-1.5 text-sm font-semibold text-accent">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vip-phone"
                      className="block text-[13px] font-medium text-slate"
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
                      <p className="mt-1.5 text-sm font-semibold text-accent">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="vip-notes"
                      className="block text-[13px] font-medium text-slate"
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

                <div className="flex flex-col gap-5 border-t border-ink/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-sm text-sm leading-relaxed text-slate">
                    {isPl
                      ? "Wyceny VIP przygotowywane są indywidualnie — brak automatycznego obciążenia."
                      : "VIP requests are quoted personally — zero automatic charge."}
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="max-sm:w-full max-sm:whitespace-normal max-sm:text-center"
                  >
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
              <div className="mt-8">
                <p className="font-bold">
                  {isPl
                    ? "Zapisane zapytania w tej przeglądarce"
                    : "Enquiries saved in this browser"}
                </p>
                <ul className="mt-2 border-t border-ink/20">
                  {recentQuotes.map((q) => (
                    <li
                      key={q.id ?? q.reference}
                      className="flex flex-wrap justify-between gap-x-6 border-b border-ink/20 py-3 text-[15px]"
                    >
                      <span className="font-bold">{q.reference}</span>
                      <span>
                        {formatDateLocalized(q.preferredStartDate, locale)},{" "}
                        {formatPartySummary(q.adults, q.children, 0, locale)}
                      </span>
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
