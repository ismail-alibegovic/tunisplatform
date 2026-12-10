"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors } from "react-hook-form";
import { Car, CheckCircle2, MessageSquare, Send } from "lucide-react";
import { z } from "zod";
import { TransferEnquiryForm } from "@/components/trip-builder/TransferEnquiryForm";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS, getDepartureHubMeta } from "@/config/navigation";
import { cn, generateBookingReference } from "@/lib/utils";

const ContactSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().optional(),
  departureHub: z.string().min(1),
  topic: z.enum([
    "excursion-question",
    "private-charter",
    "sahara-2-day",
    "hotel-pickup",
    "booking-change",
  ]),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least a few details (10+ characters)."),
});

type ContactFormValues = z.infer<typeof ContactSchema>;

const FIELD_ORDER: (keyof ContactFormValues)[] = [
  "fullName",
  "email",
  "phone",
  "departureHub",
  "topic",
  "message",
];

const TOPIC_LABELS: Record<ContactFormValues["topic"], string> = {
  "excursion-question": "General Excursion Question",
  "private-charter": "Private Vehicle or Kuriat Boat Charter",
  "sahara-2-day": "2-Day Sahara Express / Private Desert Camp",
  "hotel-pickup": "Hotel Pickup & Marina Boarding Window",
  "booking-change": "Existing Booking Question",
};

const FIELD_BASE_CLASS =
  "mt-1.5 w-full min-h-[44px] rounded-[3px] border bg-ivory px-3.5 py-2.5 text-base text-charcoal transition-colors focus:border-mediterranean";

export function ContactFormClient() {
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
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(ContactSchema),
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      departureHub: "monastir",
      topic: "excursion-question",
      message: "",
    },
  });

  const onSubmit = (values: ContactFormValues) => {
    const reference = generateBookingReference("TNC");
    setReceipt({ reference, values });
  };

  const onInvalid = (fieldErrors: FieldErrors<ContactFormValues>) => {
    const firstInvalid = FIELD_ORDER.find((field) => Boolean(fieldErrors[field]));
    if (firstInvalid) {
      setFocus(firstInvalid);
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Inquiry Mode Switcher */}
      <div
        role="tablist"
        aria-label="Contact form type"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={formTab === "general"}
          onClick={() => setFormTab("general")}
          data-testid="contact-tab-general"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
            formTab === "general"
              ? "border-terracotta bg-terracotta text-ivory"
              : "border-sand bg-linen/70 text-charcoal hover:bg-linen",
          )}
        >
          <MessageSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>General Inquiry</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={formTab === "transfer"}
          onClick={() => setFormTab("transfer")}
          data-testid="contact-tab-transfer"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
            formTab === "transfer"
              ? "border-terracotta bg-terracotta text-ivory"
              : "border-sand bg-linen/70 text-charcoal hover:bg-linen",
          )}
        >
          <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Private Transfer Enquiry</span>
        </button>
      </div>

      {formTab === "transfer" ? (
        <TransferEnquiryForm compact />
      ) : receipt ? (
        <div
          className="rounded-[4px] border border-sand bg-linen/70 p-5 sm:p-8 space-y-4"
          data-testid="contact-receipt"
        >
          <div className="flex items-center gap-2 text-olive">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em]">
              Local Demo Inquiry Recorded
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal break-words">
            Preview Reference:{" "}
            <span className="font-mono text-terracotta">
              {receipt.reference}
            </span>
          </h2>
          <Badge tone="mediterranean">
            Local Browser Preview · Not Sent to Operator
          </Badge>
          <p className="text-base sm:text-sm text-charcoal/85 leading-relaxed">
            Thank you, <strong>{receipt.values.fullName}</strong>. Your preview
            inquiry regarding{" "}
            <strong>{TOPIC_LABELS[receipt.values.topic]}</strong> for{" "}
            <strong>
              {receipt.values.departureHub === "undecided"
                ? "an undecided departure city"
                : getDepartureHubMeta(receipt.values.departureHub)?.name ??
                  receipt.values.departureHub}
            </strong>{" "}
            has been recorded locally in this browser session.
          </p>
          <p className="rounded-[3px] border border-mediterranean/30 bg-ivory p-3.5 text-sm sm:text-xs text-charcoal/85 leading-relaxed">
            <strong>Demo interaction only:</strong> No email or WhatsApp message
            has been sent to the operator. {brandConfig.demoDisclaimer}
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
              Send Another Inquiry
            </Button>
            <Link
              href="/build-your-trip"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              Open Trip Builder
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-8 space-y-5"
          noValidate
        >
          <div className="border-b border-sand pb-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
              Preview Inquiry Form
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-charcoal">
              Send an Excursion Inquiry
            </h2>
            <p className="mt-1 text-xs text-slate">
              Preview mode: submitting records your inquiry locally in this
              browser without sending an email or WhatsApp message.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Full Name *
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
                  className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
                >
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Email Address *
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
                  className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Phone / WhatsApp (Optional)
              </label>
              <input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                placeholder="+216 / +44 / +48…"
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
                  className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
                >
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-hub"
                className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
              >
                Departure City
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
                {DEPARTURE_HUBS.map((city) => (
                  <option key={city.slug} value={city.slug}>
                    {city.name}
                  </option>
                ))}
                <option value="undecided">Not yet decided</option>
              </select>
              {errors.departureHub && (
                <p
                  id="contact-hub-error"
                  role="alert"
                  className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
                >
                  {errors.departureHub.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-topic"
              className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
            >
              Inquiry Topic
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
              {Object.entries(TOPIC_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            {errors.topic && (
              <p
                id="contact-topic-error"
                role="alert"
                className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
              >
                {errors.topic.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
            >
              Message &amp; Preferred Dates *
            </label>
            <textarea
              id="contact-message"
              rows={5}
              enterKeyHint="enter"
              placeholder="Tell us your hotel or stay area, travel dates, group size, and any excursions you are considering…"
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
                className="mt-1.5 text-sm sm:text-xs text-terracotta-hover"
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
            <span>Submit Preview Inquiry</span>
          </Button>
        </form>
      )}
    </div>
  );
}
