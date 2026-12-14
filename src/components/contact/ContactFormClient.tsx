"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors } from "react-hook-form";
import { Car, CheckCircle2, MessageSquare, Send } from "lucide-react";
import { z } from "zod";
import { TransferEnquiryForm } from "@/components/trip-builder/TransferEnquiryForm";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale } from "@/config/locales";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { cn, generateBookingReference } from "@/lib/utils";

export const CONTACT_TOPICS = [
  "excursion-question",
  "hotel-pickup",
  "vip",
  "private-charter",
  "sahara-2-day",
  "personal-package",
  "group",
  "longer-journey",
  "booking-change",
] as const;

type ContactTopic = (typeof CONTACT_TOPICS)[number];

interface ContactFormValues {
  fullName: string;
  email: string;
  phone?: string;
  departureHub: string;
  topic: ContactTopic;
  message: string;
}

function createContactSchema(locale: ActiveLocale) {
  const isPl = locale === "pl";
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(
        2,
        isPl
          ? "Podaj imię i nazwisko (min. 2 znaki)."
          : "Please enter your full name.",
      ),
    email: z
      .string()
      .trim()
      .email(
        isPl
          ? "Podaj poprawny adres e-mail."
          : "Please enter a valid email address.",
      ),
    phone: z.string().trim().optional(),
    departureHub: z.string().min(1),
    topic: z.enum(CONTACT_TOPICS),
    message: z
      .string()
      .trim()
      .min(
        10,
        isPl
          ? "Opisz krótko swoje zapytanie (min. 10 znaków)."
          : "Please share at least a few details (10+ characters).",
      ),
  });
}

const FIELD_ORDER: (keyof ContactFormValues)[] = [
  "fullName",
  "email",
  "phone",
  "departureHub",
  "topic",
  "message",
];

const FIELD_BASE_CLASS =
  "mt-1.5 w-full min-h-[44px] rounded-xl border bg-ivory px-3.5 py-2.5 text-base text-ink transition-colors focus:border-petrol";

/** Where the visitor came from, taken from the link that opened the form. */
export interface ContactContext {
  topic?: string;
  city?: string;
  tourTitle?: string;
}

export function ContactFormClient({ context = {} }: { context?: ContactContext }) {
  const { locale, messages } = useLocale();
  const { stay, isHydrated } = useTravelPreferences();
  const isPl = locale === "pl";
  const copy = getPageCopy(locale).contact;
  const hubs = useMemo(() => getLocalizedDepartureHubs(locale), [locale]);
  const schema = useMemo(() => createContactSchema(locale), [locale]);

  const topicLabels: Record<ContactTopic, string> = useMemo(
    () =>
      isPl
        ? {
            "excursion-question": "Ogólne pytanie o wycieczki",
            "private-charter":
              "Własny przejazd lub rejs na wyspy Kuriat",
            "sahara-2-day": "Dwudniowa Sahara / Obóz VIP na pustyni",
            "hotel-pickup": "Odbiór spod hotelu i okno godzinowe",
            vip: "Dzień w opcji VIP",
            "personal-package": "Własny pakiet wycieczek",
            group: "Wyjazd grupowy lub firmowy",
            "longer-journey": "Dłuższa podróż po Tunezji",
            "booking-change": "Pytanie o istniejącą rezerwację",
          }
        : {
            "excursion-question": "General Excursion Question",
            "private-charter": "Own Transport or Kuriat Boat Charter",
            "sahara-2-day": "2-Day Sahara Express / VIP Desert Camp",
            "hotel-pickup": "Hotel Pickup & Marina Boarding Window",
            vip: "A VIP Day",
            "personal-package": "Personal Package",
            group: "Group or Company Outing",
            "longer-journey": "Longer Journey in Tunisia",
            "booking-change": "Existing Booking Question",
          },
    [isPl],
  );

  const startingMessage = context.tourTitle
    ? `${fill(getDiscoverCopy(locale).assist.about, { title: context.tourTitle })}\n`
    : "";

  const [formTab, setFormTab] = useState<"general" | "transfer">("general");
  const [receipt, setReceipt] = useState<{
    reference: string;
    values: ContactFormValues;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      departureHub: getDepartureHubMeta(context.city ?? "", locale)
        ? context.city
        : "monastir",
      topic:
        CONTACT_TOPICS.find((topic) => topic === context.topic) ??
        "excursion-question",
      message: startingMessage,
    },
  });

  // The hotel is remembered on this device, so it can only be added here.
  useEffect(() => {
    if (!isHydrated || !context.tourTitle || !stay.hotel) return;
    if (getValues("message") !== startingMessage) return;
    setValue(
      "message",
      `${startingMessage}${getDiscoverCopy(locale).doc.hotel}: ${stay.hotel}\n`,
    );
  }, [isHydrated, context.tourTitle, stay.hotel, startingMessage, locale, getValues, setValue]);

  const onSubmit = (values: ContactFormValues) => {
    const reference = generateBookingReference("ADC");
    setReceipt({ reference, values });
  };

  const onInvalid = (fieldErrors: FieldErrors<ContactFormValues>) => {
    const firstInvalid = FIELD_ORDER.find((field) =>
      Boolean(fieldErrors[field]),
    );
    if (firstInvalid) {
      setFocus(firstInvalid);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Inquiry Mode Switcher */}
      <div
        role="tablist"
        aria-label={copy.formLabel}
        className="flex flex-wrap gap-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={formTab === "general"}
          onClick={() => setFormTab("general")}
          data-testid="contact-tab-general"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition-colors cursor-pointer",
            formTab === "general"
              ? "border-petrol bg-petrol text-ivory"
              : "border-sand bg-linen/70 text-ink hover:bg-linen",
          )}
        >
          <MessageSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{messages.contact.tabs.general}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={formTab === "transfer"}
          onClick={() => setFormTab("transfer")}
          data-testid="contact-tab-transfer"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition-colors cursor-pointer",
            formTab === "transfer"
              ? "border-petrol bg-petrol text-ivory"
              : "border-sand bg-linen/70 text-ink hover:bg-linen",
          )}
        >
          <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{copy.transferTab}</span>
        </button>
      </div>

      {formTab === "transfer" ? (
        <TransferEnquiryForm compact />
      ) : receipt ? (
        <div
          className="rounded-[1.75rem] border border-petrol/25 bg-linen/65 p-6 sm:p-10 space-y-5"
          data-testid="contact-receipt"
        >
          <div className="flex items-center gap-2 text-olive">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="text-sm font-bold">
              {messages.contact.form.successTitle}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-ink break-words">
            {copy.receiptRef}:{" "}
            <span className="tabular-nums text-accent">
              {receipt.reference}
            </span>
          </h2>
          <p className="inline-flex rounded-full border border-petrol/25 bg-ivory px-3.5 py-1 text-xs font-semibold text-petrol">
            {copy.receiptBadge}
          </p>
          <p className="text-base text-ink/85 leading-relaxed">
            {isPl ? (
              <>
                Dziękujemy, <strong>{receipt.values.fullName}</strong>. Twoje
                zgłoszenie w sprawie:{" "}
                <strong>{topicLabels[receipt.values.topic]}</strong> (miasto
                wyjazdu:{" "}
                <strong>
                  {receipt.values.departureHub === "undecided"
                    ? copy.undecidedCityPhrase
                    : getDepartureHubMeta(receipt.values.departureHub, "pl")
                        ?.name ?? receipt.values.departureHub}
                </strong>
                ) zostało zapisane lokalnie w tej sesji przeglądarki.
              </>
            ) : (
              <>
                Thank you, <strong>{receipt.values.fullName}</strong>. Your
                preview enquiry regarding{" "}
                <strong>{topicLabels[receipt.values.topic]}</strong> for{" "}
                <strong>
                  {receipt.values.departureHub === "undecided"
                    ? copy.undecidedCityPhrase
                    : getDepartureHubMeta(receipt.values.departureHub, "en")
                        ?.name ?? receipt.values.departureHub}
                </strong>{" "}
                has been saved locally in this browser session.
              </>
            )}
          </p>
          <p className="rounded-2xl border border-petrol/20 bg-ivory p-4 text-sm text-ink/85 leading-relaxed">
            <strong>{copy.receiptDemoStrong}</strong> {copy.receiptDemoBody}{" "}
            {messages.brand.demoDisclaimer}
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
            <Button
              type="button"
              variant="primary"
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => {
                setReceipt(null);
                reset();
              }}
            >
              {copy.sendAnother}
            </Button>
            <LocaleLink
              href="/build-your-trip"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {copy.openPlanner}
            </LocaleLink>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="rounded-[1.75rem] border border-sand bg-linen/50 p-6 sm:p-10 space-y-6"
          noValidate
        >
          <div className="border-b border-sand pb-5 space-y-2">
            <p className="text-sm font-semibold text-petrol">
              {copy.previewTag}
            </p>
            <h2 className="type-display-section text-ink">
              <SplitTitle parts={copy.formTitle} />
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate">
              {copy.formNote}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-sm font-semibold text-slate"
              >
                {messages.contact.form.nameLabel} *
              </label>
              <input
                id="contact-name"
                type="text"
                inputMode="text"
                autoComplete="name"
                enterKeyHint="next"
                aria-invalid={errors.fullName ? "true" : undefined}
                aria-describedby={
                  errors.fullName ? "contact-name-error" : undefined
                }
                {...register("fullName")}
                className={cn(
                  FIELD_BASE_CLASS,
                  errors.fullName ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.fullName && (
                <p
                  id="contact-name-error"
                  role="alert"
                  className="mt-1.5 text-sm sm:text-xs text-accent"
                >
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-sm font-semibold text-slate"
              >
                {messages.contact.form.emailLabel} *
              </label>
              <input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                enterKeyHint="next"
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={
                  errors.email ? "contact-email-error" : undefined
                }
                {...register("email")}
                className={cn(
                  FIELD_BASE_CLASS,
                  errors.email ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.email && (
                <p
                  id="contact-email-error"
                  role="alert"
                  className="mt-1.5 text-sm sm:text-xs text-accent"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="block text-sm font-semibold text-slate"
              >
                {messages.contact.form.phoneLabel}
              </label>
              <input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                placeholder="+216 / +48 / +44…"
                aria-invalid={errors.phone ? "true" : undefined}
                aria-describedby={
                  errors.phone ? "contact-phone-error" : undefined
                }
                {...register("phone")}
                className={cn(
                  FIELD_BASE_CLASS,
                  errors.phone ? "border-terracotta" : "border-sand",
                )}
              />
              {errors.phone && (
                <p
                  id="contact-phone-error"
                  role="alert"
                  className="mt-1.5 text-sm sm:text-xs text-accent"
                >
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-hub"
                className="block text-sm font-semibold text-slate"
              >
                {messages.contact.form.departureCityLabel}
              </label>
              <select
                id="contact-hub"
                aria-invalid={errors.departureHub ? "true" : undefined}
                aria-describedby={
                  errors.departureHub ? "contact-hub-error" : undefined
                }
                {...register("departureHub")}
                className={cn(
                  FIELD_BASE_CLASS,
                  errors.departureHub ? "border-terracotta" : "border-sand",
                )}
              >
                {hubs.map((city) => (
                  <option key={city.slug} value={city.slug}>
                    {city.name}
                  </option>
                ))}
                <option value="undecided">{copy.undecidedCity}</option>
              </select>
              {errors.departureHub && (
                <p
                  id="contact-hub-error"
                  role="alert"
                  className="mt-1.5 text-sm sm:text-xs text-accent"
                >
                  {errors.departureHub.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-topic"
              className="block text-sm font-semibold text-slate"
            >
              {messages.contact.form.subjectLabel}
            </label>
            <select
              id="contact-topic"
              aria-invalid={errors.topic ? "true" : undefined}
              aria-describedby={
                errors.topic ? "contact-topic-error" : undefined
              }
              {...register("topic")}
              className={cn(
                FIELD_BASE_CLASS,
                errors.topic ? "border-terracotta" : "border-sand",
              )}
            >
              {(Object.entries(topicLabels) as [ContactTopic, string][]).map(
                ([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ),
              )}
            </select>
            {errors.topic && (
              <p
                id="contact-topic-error"
                role="alert"
                className="mt-1.5 text-sm sm:text-xs text-accent"
              >
                {errors.topic.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-sm font-semibold text-slate"
            >
              {messages.contact.form.messageLabel} *
            </label>
            <textarea
              id="contact-message"
              rows={5}
              enterKeyHint="enter"
              placeholder={copy.messagePlaceholder}
              aria-invalid={errors.message ? "true" : undefined}
              aria-describedby={
                errors.message ? "contact-message-error" : undefined
              }
              {...register("message")}
              className={cn(
                FIELD_BASE_CLASS,
                "min-h-[132px] leading-relaxed",
                errors.message ? "border-terracotta" : "border-sand",
              )}
            />
            {errors.message && (
              <p
                id="contact-message-error"
                role="alert"
                className="mt-1.5 text-sm sm:text-xs text-accent"
              >
                {errors.message.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            data-testid="contact-submit"
            className="min-h-[48px] w-full sm:w-auto"
          >
            <Send className="h-4 w-4 shrink-0" />
            <span>{messages.contact.form.submitBtn}</span>
          </Button>
        </form>
      )}
    </div>
  );
}
