import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Terms & Cancellation Policy — ${brandConfig.name}`,
  description: `Review ${brandConfig.name}'s platform preview notice, demo cancellation rules, weather reschedule guidelines, and operator confirmation terms.`,
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">Policy &amp; Legal Notice</Badge>
            <VerificationBadge status="requires-client-confirmation" />
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-charcoal">
            Terms &amp; Cancellation Information
          </h1>
          <p className="text-base text-charcoal/80 leading-relaxed">
            Transparent booking guidelines, cancellation reference windows,
            and platform preview disclosures for {brandConfig.legalName}.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Honest Demo Policy Notice */}
          <div
            className="rounded-[4px] border border-mediterranean/40 bg-mediterranean/10 p-6 space-y-3"
            data-testid="terms-demo-notice"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-mediterranean" />
              <div className="space-y-2 text-sm text-charcoal/90 leading-relaxed">
                <h2 className="font-serif text-xl font-medium text-charcoal">
                  Demo Policy Notice &amp; Operator Confirmation Requirement
                </h2>
                <p>{brandConfig.demoDisclaimer}</p>
                <p>
                  All cancellation deadlines, deposit percentages, and refund
                  schedules displayed below represent standard Tunisian
                  excursion reference rules prepared for this preview and{" "}
                  <strong>
                    require final written confirmation by the local operator
                  </strong>{" "}
                  before production commercial launch.
                </p>
                <p className="text-xs text-slate">
                  {brandConfig.workingBrandNote}
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Cancellation Tiers */}
          <article className="space-y-4 border-b border-sand pb-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-medium text-charcoal">
                1. Reference Cancellation Windows
              </h2>
              <Badge tone="mediterranean">Requires Operator Confirmation</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sand font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                    <th className="py-2.5 pr-4">Excursion Type</th>
                    <th className="py-2.5 pr-4">Free Cancellation Window</th>
                    <th className="py-2.5">Late / No-Show Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-charcoal">
                      Shared Half-Day &amp; Full-Day Excursions
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-olive">
                      Up to 24 hours before departure
                    </td>
                    <td className="py-3 text-xs text-slate">
                      Within 24h or no-show: subject to operator confirmation /
                      partial fee.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-charcoal">
                      2-Day / 1-Night Sahara Tours
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-olive">
                      Up to 48 hours before departure
                    </td>
                    <td className="py-3 text-xs text-slate">
                      Desert camp / hotel room allocation applies within 48h.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-charcoal">
                      Private Vehicles &amp; Private Yacht Charters
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-olive">
                      Up to 72 hours before departure
                    </td>
                    <td className="py-3 text-xs text-slate">
                      Dedicated vessel or driver reservation fee may apply
                      within 72h.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          {/* Section 2: Weather & Maritime Safety */}
          <article className="space-y-3 border-b border-sand pb-8">
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              2. Maritime Weather &amp; Force Majeure
            </h2>
            <p className="text-sm sm:text-base text-charcoal/85 leading-relaxed">
              Sea trips departing from Monastir Cap Marina, Port El Kantaoui,
              and Mahdia (including Kuriat Islands yachts, catamaran sails, and
              coastal pirate boats) depend on safe wind and swell conditions.
              If an operator or maritime authority cancels a departure due to
              weather, travellers are offered a complimentary date transfer or a
              full refund of amounts paid.
            </p>
          </article>

          {/* Section 3: Pricing, Deposits & Custom Quotes */}
          <article className="space-y-3 border-b border-sand pb-8">
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              3. Pricing Basis, Deposits &amp; Custom Trip Quotes
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-charcoal/85 leading-relaxed">
              <li>
                <strong>Flat-Rate Charters:</strong> Private vehicle and private
                boat excursions quote one total price up to the listed maximum
                passenger capacity.
              </li>
              <li>
                <strong>On-Request Items:</strong> Bespoke desert camps and
                custom multi-excursion requests submitted via the Trip Builder
                are issued a reference number labelled{" "}
                <em>Pending Operator Confirmation</em> until confirmed in
                writing by our local desk.
              </li>
              <li>
                <strong>Preview Environment:</strong> Simulated card and 30%
                deposit steps in this preview do not transmit real payment
                credentials or execute financial settlement.
              </li>
            </ul>
          </article>

          {/* Section 4: Pickup Punctuality & Conduct */}
          <article className="space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-olive" />
              <h2 className="font-serif text-2xl font-medium text-charcoal">
                4. Pickup Windows &amp; Heritage Site Guidelines
              </h2>
            </div>
            <p className="text-sm sm:text-base text-charcoal/85 leading-relaxed">
              Guests are asked to wait at the designated hotel reception or
              medina gate 10 minutes prior to the confirmed pickup window.
              Modest attire covering shoulders and knees is required when
              entering active religious sites such as the Great Mosque of
              Kairouan or Al-Zaytuna courtyard in Tunis.
            </p>
          </article>

          <div className="flex flex-wrap gap-3 pt-4">
            <Link
              href="/tours"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Browse Excursions
            </Link>
            <Link
              href="/contact"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Contact Operations Desk
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
