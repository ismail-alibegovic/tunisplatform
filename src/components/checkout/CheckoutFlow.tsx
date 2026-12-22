"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { formatGuideLanguages } from "@/components/about/GuideCard";
import {
  CheckoutBar,
  CheckoutFrame,
  CheckoutPlaceholder,
} from "@/components/checkout/CheckoutFrame";
import {
  BOOKING_HASH,
  bookingChoiceQuery,
  getSavedCheckoutCustomerDraft,
  saveCheckoutCustomer,
  saveCheckoutCustomerDraft,
  type CheckoutCustomerInfo,
} from "@/components/checkout/checkoutSession";
import { CheckoutTrip } from "@/components/checkout/CheckoutTrip";
import { useCheckout, type Checkout } from "@/components/checkout/useCheckout";
import { ContactFields, useContact } from "@/components/journeys/ContactFields";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import { Button } from "@/components/ui/Button";
import { DepartureRuleNote } from "@/components/ui/DepartureRuleNote";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { isDateAvailableForTour } from "@/lib/availability";
import { getListedHotel, hasPickupSchedule, type PickupSelection } from "@/lib/hotelPickup";
import { tx } from "@/lib/i18n/catalog";
import { CHECKOUT_GUIDE_LANGUAGES } from "@/lib/i18n/checkoutCopy";
import { formatPartySummary, formatPriceEur, localizeAvailabilityResult } from "@/lib/i18n/formatting";
import { getPageCopy } from "@/lib/i18n/pages";
import { RichText } from "@/lib/i18n/rich";
import { validatePromoCode } from "@/lib/pricing";
import { getKeptField, keepField } from "@/lib/useKeptField";
import type { GuideLanguage, Tour } from "@/types/domain";

const labelClass = "block text-[15px] text-slate";

/** Step 2 of 3: who is coming. Everything about the trip was chosen on its own page. */
export function CheckoutFlow({ tours }: { tours: Tour[] }) {
  const checkout = useCheckout(tours);
  const { draft, resolved, pricing, isHydrated } = checkout;
  if (!isHydrated || !draft || !resolved || !pricing) {
    return <CheckoutPlaceholder loading={!isHydrated} />;
  }
  return <CheckoutDetails checkout={checkout} draft={draft} resolved={resolved} pricing={pricing} />;
}

function CheckoutDetails({
  checkout: { updateDraft, book },
  draft,
  resolved,
  pricing,
}: {
  checkout: Checkout;
  draft: NonNullable<Checkout["draft"]>;
  resolved: NonNullable<Checkout["resolved"]>;
  pricing: NonNullable<Checkout["pricing"]>;
}) {
  const { locale, messages } = useLocale();
  const mc = messages.checkout;
  const copy = getPageCopy(locale).booking;
  const router = useRouter();
  const { tour, departureOption, variant } = resolved;

  // Details typed before a reload are read back before the form first renders.
  const [saved] = useState(() => {
    const earlier = getSavedCheckoutCustomerDraft();
    for (const field of ["firstName", "lastName", "email", "phone"] as const) {
      if (!getKeptField(field) && earlier?.[field]) keepField(field, earlier[field]);
    }
    return earlier;
  });
  const contact = useContact("checkout");
  const [whatsapp, setWhatsapp] = useState(saved?.whatsapp ?? "");
  const [promoInput, setPromoInput] = useState(draft.promoCode ?? "");
  const [promoError, setPromoError] = useState<string | null>(null);
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const termsRef = useRef<HTMLInputElement>(null);

  const { lead } = contact;
  const customer: CheckoutCustomerInfo = {
    firstName: lead.firstName,
    lastName: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    whatsapp: whatsapp.trim(),
    pickupHotel: draft.pickupHotel.trim(),
    specialRequests: draft.specialRequests.trim(),
  };
  const customerJson = JSON.stringify(customer);
  useEffect(() => {
    saveCheckoutCustomerDraft(JSON.parse(customerJson) as CheckoutCustomerInfo);
  }, [customerJson]);

  const backToTrip = `/tours/${tour.slug}?${bookingChoiceQuery(draft, variant)}${BOOKING_HASH}`;
  const availability = localizeAvailabilityResult(
    isDateAvailableForTour(tour, draft.date, departureOption.citySlug),
    locale,
    draft.date,
  );
  const blocked =
    !availability.available || pricing.capacityExceeded || pricing.belowMinimumParticipants;

  // A hotel chosen with the excursion already stands on the trip card.
  const [hotelKnown] = useState(() => Boolean(draft.pickupHotelId));
  const hasSchedule = hasPickupSchedule(tour.slug, departureOption.citySlug);
  const setPickup = (next: PickupSelection) => {
    const name = next.hotelText ?? "";
    updateDraft({
      pickupHotel: name,
      hotelName: name || undefined,
      pickupHotelId: next.hotelId,
      pickupSession: next.session,
      pickupTime: next.time,
      pickupTimeStatus: next.time ? "scheduled" : "guide-confirmed",
    });
  };

  const applyPromo = () => {
    const result = validatePromoCode(promoInput, {
      isOnRequest: pricing.isOnRequest,
      subtotal: pricing.baseTotal,
      tourDurationHours: departureOption.schedule.durationHours,
      tourDurationDays: departureOption.schedule.durationDays,
      locale,
    });
    setPromoError(result.valid ? null : (result.reason ?? mc.promo.invalidUnknown));
    updateDraft({
      promoCode: result.valid ? result.code : undefined,
      discountAmount: result.valid ? result.discountAmount : undefined,
      discountLabel: result.valid ? (result.label ?? undefined) : undefined,
    });
  };
  const removePromo = () => {
    setPromoInput("");
    updateDraft({ promoCode: undefined, discountAmount: undefined, discountLabel: undefined });
  };

  const submit = () => {
    setSubmitError(null);
    setTermsError(!terms);
    if (blocked || !contact.validate()) return;
    if (!terms) {
      termsRef.current?.focus();
      return;
    }
    saveCheckoutCustomer(customer);
    if (!pricing.isOnRequest) {
      router.push(`/${locale}/checkout/payment`);
      return;
    }
    setIsSubmitting(true);
    try {
      book(customer, "pay-later");
    } catch {
      setSubmitError(tx(locale, "Unable to create your confirmation request.", "Nie udało się zapisać zapytania o potwierdzenie."));
      setIsSubmitting(false);
    }
  };

  const submitLabel = pricing.isOnRequest
    ? tx(locale, "Send request", "Wyślij zapytanie")
    : tx(locale, "Continue to payment", "Przejdź do płatności");
  const submitButton = (className: string) => (
    <Button
      type="submit"
      form="checkout-form"
      size="lg"
      data-testid="checkout-continue"
      disabled={blocked || isSubmitting}
      className={className}
    >
      {submitLabel}
      <ArrowRight className="h-4 w-4 max-sm:hidden" aria-hidden />
    </Button>
  );

  return (
    <CheckoutFrame
      step={2}
      title={tx(locale, "Your details", "Twoje dane")}
      back={backToTrip}
      backLabel={tx(locale, "Back to excursion", "Wróć do wycieczki")}
      trip={<CheckoutTrip draft={draft} resolved={resolved} pricing={pricing} page="checkout" />}
    >
      <form
        id="checkout-form"
        noValidate
        data-testid="checkout-details"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        {blocked && (
          <p role="alert" data-testid="checkout-blocked" className="border-l-4 border-terracotta pl-3 font-semibold text-accent">
            {availability.available ? pricing.capacityWarning : availability.reason}{" "}
            <LocaleLink href={backToTrip} className="text-ink underline underline-offset-4">
              {tx(locale, "Change", "Zmień")}
            </LocaleLink>
          </p>
        )}

        <ContactFields contact={contact} notes={false} />

        {!hotelKnown && (
        <div data-testid="checkout-pickup-section">
          {hasSchedule ? (
            <HotelPickupPicker
              tourSlug={tour.slug}
              city={departureOption.citySlug}
              value={{
                hotelId: getListedHotel(draft.pickupHotelId, departureOption.citySlug) ? draft.pickupHotelId : undefined,
                hotelText: draft.pickupHotel,
                session: draft.pickupSession,
              }}
              onChange={setPickup}
              promptNote={tx(locale, "Choose it to see your pickup time, or leave it empty and tell us later.", "Wybierz go, aby zobaczyć godzinę odbioru, albo zostaw puste i podaj później.")}
              testId="checkout"
            />
          ) : (
            <label className={labelClass}>
              {copy.hotel}
              <input
                type="text"
                autoComplete="off"
                maxLength={200}
                data-testid="input-pickup-hotel"
                value={draft.pickupHotel}
                onChange={(event) => updateDraft({ pickupHotel: event.target.value, hotelName: event.target.value || undefined })}
                className="field mt-1 text-ink"
              />
            </label>
          )}
          {!hasSchedule && !draft.pickupHotel.trim() && (
            <p className="mt-1.5 text-[13px] text-slate">
              {tx(locale, "Not booked yet? Leave it empty and tell us later.", "Nie masz jeszcze hotelu? Zostaw puste i podaj go później.")}
            </p>
          )}
        </div>
        )}

        <details
          data-testid="checkout-more"
          // Open when it already holds something the guest said.
          open={Boolean(draft.promoCode || draft.specialRequests || draft.guidingLanguage || saved?.whatsapp) || undefined}
          className="group border-y border-ink/15 [&[open]]:pb-4"
        >
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
            {tx(locale, "Add a guide language, note or code", "Dodaj język przewodnika, uwagi lub kod")}
            <Plus className="h-4 w-4 shrink-0 text-accent transition-transform group-open:rotate-45" aria-hidden />
          </summary>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className={labelClass}>
              {copy.language}
              <select
                data-testid="checkout-language"
                value={draft.guidingLanguage ?? ""}
                onChange={(event) => updateDraft({ guidingLanguage: (event.target.value || undefined) as GuideLanguage | undefined })}
                className="field mt-1 cursor-pointer text-ink"
              >
                <option value="">{copy.noPreference}</option>
                {CHECKOUT_GUIDE_LANGUAGES.map((code) => (
                  <option key={code} value={code}>
                    {formatGuideLanguages([code], locale)}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              {tx(locale, "WhatsApp, if different", "WhatsApp, jeśli inny")}
              <input
                type="tel"
                inputMode="tel"
                autoComplete="off"
                data-testid="checkout-whatsapp"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                className="field mt-1 text-ink"
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              {copy.requests}
              <textarea
                rows={2}
                maxLength={1500}
                data-testid="checkout-note"
                value={draft.specialRequests}
                onChange={(event) => updateDraft({ specialRequests: event.target.value })}
                placeholder={copy.requestsHint}
                className="field mt-1 text-ink"
              />
            </label>
            {!pricing.isOnRequest && (
              <div className="sm:col-span-2">
                <label htmlFor="checkout-promo-input" className={labelClass}>
                  {copy.promo}
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    id="checkout-promo-input"
                    data-testid="checkout-promo-input"
                    type="text"
                    autoComplete="off"
                    value={promoInput}
                    onChange={(event) => {
                      setPromoInput(event.target.value);
                      setPromoError(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyPromo();
                      }
                    }}
                    aria-invalid={Boolean(promoError)}
                    className="field"
                  />
                  {draft.promoCode ? (
                    <Button variant="outline" data-testid="checkout-promo-remove" onClick={removePromo} className="shrink-0">
                      {mc.promo.removeBtn}
                    </Button>
                  ) : (
                    <Button variant="outline" data-testid="checkout-promo-apply" onClick={applyPromo} className="shrink-0">
                      {mc.promo.applyBtn}
                    </Button>
                  )}
                </div>
                {promoError && (
                  <p role="alert" data-testid="checkout-promo-error" className="mt-1 text-sm font-semibold text-accent">
                    {promoError}
                  </p>
                )}
              </div>
            )}
          </div>
        </details>

        <div data-testid="checkout-conditions" className="space-y-1.5 text-[13px] leading-snug text-slate">
          <DepartureRuleNote
            trips={[{ tier: variant.tourType === "private" ? "vip" : "standard", durationDays: departureOption.schedule.durationDays }]}
            people={draft.adults + draft.children}
            locale={locale}
          />
          <p>{tour.cancellationPolicy}</p>
          <p>{messages.brand.demoDisclaimer}</p>
        </div>

        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input
              ref={termsRef}
              type="checkbox"
              data-testid="terms-consent-checkbox"
              checked={terms}
              aria-invalid={termsError}
              aria-describedby={termsError ? "terms-consent-error" : undefined}
              onChange={(event) => {
                setTerms(event.target.checked);
                if (event.target.checked) setTermsError(false);
              }}
              className="h-6 w-6 shrink-0 accent-terracotta"
            />
            <span>
              <RichText
                locale={locale}
                en="I accept the <0>booking terms</0>."
                pl="Akceptuję <0>regulamin rezerwacji</0>."
                tags={{
                  0: (children) => (
                    <LocaleLink href="/terms" className="font-semibold text-petrol underline underline-offset-2 hover:text-accent">
                      {children}
                    </LocaleLink>
                  ),
                }}
              />
            </span>
          </label>
          {termsError && (
            <p id="terms-consent-error" role={contact.errors.firstName ? undefined : "alert"} data-testid="terms-consent-error" className="mt-1 text-sm font-semibold text-accent">
              {tx(locale, "Please accept the terms to continue.", "Zaakceptuj regulamin, aby kontynuować.")}
            </p>
          )}
          {submitError && (
            <p role="alert" className="mt-1 text-sm font-semibold text-accent">
              {submitError}
            </p>
          )}
        </div>

        {submitButton("w-full max-lg:hidden")}
      </form>

      <CheckoutBar
        amount={pricing.isOnRequest ? messages.terminology.priceOnRequest : formatPriceEur(pricing.total, locale)}
        note={formatPartySummary(draft.adults, draft.children, draft.infants, locale)}
      >
        {submitButton("shrink-0 px-5")}
      </CheckoutBar>
    </CheckoutFrame>
  );
}
