"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CheckCircle2, Send } from "lucide-react";
import { z } from "zod";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { generateBookingReference } from "@/lib/utils";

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

const TOPIC_LABELS: Record<ContactFormValues["topic"], string> = {
  "excursion-question": "General Excursion Question",
  "private-charter": "Private Vehicle or Kuriat Yacht Charter",
  "sahara-2-day": "2-Day Sahara Express / Private Desert Camp",
  "hotel-pickup": "Hotel Pickup & Marina Boarding Window",
  "booking-change": "Existing Booking Modification",
};

export function ContactFormClient() {
  const [receipt, setReceipt] = useState<{
    reference: string;
    values: ContactFormValues;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(ContactSchema),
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

  if (receipt) {
    return (
      <div
        className="rounded-[4px] border border-sand bg-linen/70 p-6 sm:p-8 space-y-4"
        data-testid="contact-receipt"
      >
        <div className="flex items-center gap-2 text-olive">
          <CheckCircle2 className="h-5 w-5" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em]">
            Simulated Inquiry Recorded
          </span>
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
          Inquiry Reference:{" "}
          <span className="font-mono text-terracotta">{receipt.reference}</span>
        </h2>
        <Badge tone="mediterranean">Demo Simulation · No Email Dispatched</Badge>
        <p className="text-sm text-charcoal/85 leading-relaxed">
          Thank you, <strong>{receipt.values.fullName}</strong>. Your inquiry
          regarding{" "}
          <strong>{TOPIC_LABELS[receipt.values.topic]}</strong> from{" "}
          <strong>{receipt.values.departureHub}</strong> has been validated and
          logged for this preview session.
        </p>
        <p className="rounded-[3px] border border-sand bg-ivory p-3.5 text-xs text-slate">
          {brandConfig.demoDisclaimer}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setReceipt(null);
              reset();
            }}
          >
            Send Another Inquiry
          </Button>
          <Link
            href="/build-your-trip"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Open Custom Trip Builder
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-[4px] border border-sand bg-ivory p-6 sm:p-8 space-y-5"
      noValidate
    >
      <div className="border-b border-sand pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
          Direct Concierge Form
        </p>
        <h2 className="mt-1 font-serif text-2xl font-medium text-charcoal">
          Send an Inquiry to Our Tunisia Desk
        </h2>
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
            {...register("fullName")}
            className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-terracotta-hover">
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
            {...register("email")}
            className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-terracotta-hover">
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
            placeholder="+216 / +44 / +48…"
            {...register("phone")}
            className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
          />
        </div>

        <div>
          <label
            htmlFor="contact-hub"
            className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
          >
            Departure Hub
          </label>
          <select
            id="contact-hub"
            {...register("departureHub")}
            className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
          >
            {DEPARTURE_HUBS.map((hub) => (
              <option key={hub.slug} value={hub.slug}>
                {hub.name}
              </option>
            ))}
            <option value="undecided">Not yet decided</option>
          </select>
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
          {...register("topic")}
          className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
        >
          {Object.entries(TOPIC_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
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
          placeholder="Tell us your hotel or stay area, travel dates, group size, and any excursions you are considering…"
          {...register("message")}
          className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm text-charcoal"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-terracotta-hover">
            {errors.message.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        data-testid="contact-submit"
      >
        <Send className="h-4 w-4" />
        <span>Submit Concierge Inquiry</span>
      </Button>
    </form>
  );
}
