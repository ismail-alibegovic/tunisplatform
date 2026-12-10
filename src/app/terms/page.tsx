import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Terms & Cancellation Policy — ${brandConfig.name}`,
  description: `Review ${brandConfig.name}'s preview platform notice, illustrative cancellation windows, weather reschedule guidelines, and operator confirmation terms.`,
  robots: { index: false, follow: false },
};

const CANCELLATION_TIERS = [
  {
    type: "Shared Half-Day & Full-Day Excursions",
    window: "Illustrative: up to 24 hours before departure",
    note: "Final cancellation and no-show terms to be confirmed by the operator.",
  },
  {
    type: "2-Day / 1-Night Sahara Tours",
    window: "Illustrative: up to 48 hours before departure",
    note: "Overnight camp or hotel allocation rules to be confirmed by the operator.",
  },
  {
    type: "Private Vehicles & Private Boat Charters",
    window: "Illustrative: up to 72 hours before departure",
    note: "Dedicated vehicle or vessel reservation terms to be confirmed by the operator.",
  },
] as const;

export default function TermsPage() {
  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">Policy &amp; Preview Notice</Badge>
            <Badge tone="mediterranean">Operator Confirmation Pending</Badge>
          </div>
          <h1 className="font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
            Terms &amp; Cancellation Information
          </h1>
          <p className="max-w-[65ch] text-base sm:text-[17px] text-charcoal/80 leading-[1.65]">
            Illustrative booking guidelines, cancellation reference windows, and
            preview disclosures for {brandConfig.name}.
          </p>
        </div>
      </section>

      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Concise Honest Preview Notice */}
          <div
            className="rounded-[4px] border border-mediterranean/40 bg-mediterranean/10 p-5 sm:p-6 space-y-3"
            data-testid="terms-demo-notice"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-mediterranean" />
              <div className="space-y-2 text-base sm:text-sm text-charcoal/90 leading-relaxed">
                <h2 className="font-serif text-xl font-medium text-charcoal">
                  Preview Platform Notice
                </h2>
                <p>{brandConfig.workingBrandNote}</p>
                <p>
                  {brandConfig.demoDisclaimer} All cancellation deadlines,
                  deposit rules, and weather policies below are illustrative
                  guidelines prepared for this preview and will be confirmed by
                  the local operator before live commercial bookings open.
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Cancellation Tiers */}
          <article className="space-y-4 border-b border-sand pb-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
                1. Illustrative Cancellation Windows
              </h2>
              <Badge tone="mediterranean">Subject to Operator Confirmation</Badge>
            </div>

            {/* Mobile stacked editorial rows */}
            <div className="divide-y divide-sand border-y border-sand sm:hidden">
              {CANCELLATION_TIERS.map((tier) => (
                <div key={tier.type} className="py-4 space-y-1.5">
                  <p className="font-serif text-lg font-medium text-charcoal">
                    {tier.type}
                  </p>
                  <p className="font-mono text-xs font-medium text-olive">
                    {tier.window}
                  </p>
                  <p className="text-sm text-slate leading-relaxed">
                    {tier.note}
                  </p>
                </div>
              ))}
            </div>

            {/* Tablet & desktop reference table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sand font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                    <th className="py-2.5 pr-4">Excursion Type</th>
                    <th className="py-2.5 pr-4">Reference Notice Window</th>
                    <th className="py-2.5">Confirmation Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {CANCELLATION_TIERS.map((tier) => (
                    <tr key={tier.type}>
                      <td className="py-3 pr-4 font-medium text-charcoal">
                        {tier.type}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-olive">
                        {tier.window}
                      </td>
                      <td className="py-3 text-xs text-slate">{tier.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Section 2: Weather & Seasonal Operations */}
          <article className="space-y-3 border-b border-sand pb-8">
            <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
              2. Seasonal Schedules &amp; Weather Conditions
            </h2>
            <p className="max-w-[65ch] text-base text-charcoal/85 leading-[1.68]">
              Coastal and marine excursions (such as Kuriat Islands boats,
              catamarans, and harbour fishing trips) operate seasonally and
              depend on safe sea and wind conditions. When weather prevents a
              departure, rescheduling or refund terms are confirmed directly by
              the local operator.
            </p>
          </article>

          {/* Section 3: Pricing, Quotes & Preview Bookings */}
          <article className="space-y-3 border-b border-sand pb-8">
            <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
              3. Pricing, Quotes &amp; Preview Bookings
            </h2>
            <ul className="max-w-[65ch] list-disc pl-5 space-y-2.5 text-base text-charcoal/85 leading-[1.68]">
              <li>
                <strong>Flat-Rate Charters:</strong> Private vehicle and private
                boat excursions quote one flat total up to the listed maximum
                passenger capacity.
              </li>
              <li>
                <strong>On-Request Experiences &amp; Transfers:</strong> Custom
                trip plans, sample itineraries, and private transfer enquiries
                are priced on request and require confirmation by the local
                operator.
              </li>
              <li>
                <strong>Local Browser Preview:</strong> Checkout, quote, and
                transfer forms in this preview store entries locally in your
                browser only — no payment is processed and no external message
                is sent.
              </li>
            </ul>
          </article>

          {/* Section 4: Pickup Punctuality & Conduct */}
          <article className="space-y-3">
            <div className="flex items-start sm:items-center gap-2">
              <ShieldCheck className="mt-1 sm:mt-0 h-5 w-5 shrink-0 text-olive" />
              <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
                4. Pickup Windows &amp; Heritage Site Guidelines
              </h2>
            </div>
            <p className="max-w-[65ch] text-base text-charcoal/85 leading-[1.68]">
              Guests are generally asked to wait at their hotel reception or
              confirmed medina gate 10 minutes before the confirmed pickup time.
              Modest attire covering shoulders and knees is required when
              visiting active religious sites such as the Great Mosque of
              Kairouan or Al-Zaytuna Mosque in Tunis.
            </p>
          </article>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-4">
            <Link
              href="/tours"
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              Browse Excursions
            </Link>
            <Link
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              Contact &amp; Inquiries
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
