import type { Metadata } from "next";
import Link from "next/link";
import { Car, Info, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { Badge } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Contact & Inquiries — ${brandConfig.name}`,
  description: `Send an excursion or private transfer inquiry to ${brandConfig.name} for Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui departures.`,
  robots: { index: false, follow: false },
};

export default function ContactPage() {
  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge tone="terracotta">Contact &amp; Inquiries</Badge>
          <h1 className="mt-4 font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
            Contact Our Tunisia Operations Team
          </h1>
          <p className="mt-3 max-w-[65ch] text-base sm:text-lg text-charcoal/80 leading-[1.65]">
            Questions about hotel pickup areas, seasonal sailing schedules,
            2-day Sahara journeys, or private airport transfers? Use the preview
            inquiry or transfer form below.
          </p>
        </div>
      </section>

      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ContactFormClient />
            </div>

            <aside className="lg:col-span-5 space-y-6">
              {/* Direct Contact Channels (only rendered as clickable links when configured) */}
              <div className="rounded-[4px] border border-sand bg-linen/70 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-terracotta">
                    Direct Contact Details
                  </span>
                  <Badge tone={brandConfig.hasConfiguredContact ? "olive" : "mediterranean"}>
                    {brandConfig.hasConfiguredContact
                      ? "Operator Channels"
                      : "Preview Mode"}
                  </Badge>
                </div>

                <h2 className="font-serif text-2xl font-medium text-charcoal">
                  Monastir &amp; Sahel Operations
                </h2>

                {brandConfig.hasConfiguredContact ? (
                  <ul className="space-y-2 text-base sm:text-sm text-charcoal/85">
                    <li className="flex items-start gap-2.5 py-1">
                      <MapPin className="mt-1 h-4 w-4 shrink-0 text-mediterranean" />
                      <span>
                        Primary departure city: Monastir &amp; Sahel Coast,
                        Tunisia
                      </span>
                    </li>
                    {brandConfig.supportPhone && (
                      <li className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 shrink-0 text-mediterranean" />
                        <a
                          href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                          className="inline-flex min-h-[44px] items-center font-mono text-charcoal underline-offset-4 hover:text-terracotta hover:underline"
                        >
                          {brandConfig.supportPhone}
                        </a>
                      </li>
                    )}
                    {brandConfig.supportEmail && (
                      <li className="flex items-center gap-2.5">
                        <Mail className="h-4 w-4 shrink-0 text-mediterranean" />
                        <a
                          href={`mailto:${brandConfig.supportEmail}`}
                          className="inline-flex min-h-[44px] items-center break-all text-charcoal underline-offset-4 hover:text-terracotta hover:underline"
                        >
                          {brandConfig.supportEmail}
                        </a>
                      </li>
                    )}
                    {brandConfig.whatsappNumber && (
                      <li className="flex items-center gap-2.5">
                        <MessageCircle className="h-4 w-4 shrink-0 text-mediterranean" />
                        <a
                          href={`https://wa.me/${brandConfig.whatsappNumber.replace(/[^\d]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center font-mono text-charcoal underline-offset-4 hover:text-terracotta hover:underline"
                        >
                          WhatsApp: {brandConfig.whatsappNumber}
                        </a>
                      </li>
                    )}
                  </ul>
                ) : (
                  <div
                    className="rounded-[3px] border border-mediterranean/30 bg-ivory p-4 text-sm text-charcoal/85 leading-relaxed space-y-2"
                    data-testid="contact-demo-notice"
                  >
                    <div className="flex items-start gap-2.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-mediterranean" />
                      <p>{brandConfig.demoContactNotice}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Coverage Areas */}
              <div className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-mediterranean">
                  Departure Coverage
                </span>
                <h2 className="font-serif text-xl font-medium text-charcoal">
                  Six Supported Departure Cities
                </h2>
                <p className="text-base sm:text-sm text-slate leading-relaxed">
                  Excursions and pickup coordination cover Monastir (primary
                  departure city), Sousse, Port El Kantaoui, Mahdia, Hammamet,
                  and Tunis.
                </p>
                <div className="pt-1">
                  <Link
                    href="/build-your-trip?tab=transfer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    <Car className="h-4 w-4 shrink-0" />
                    <span>Open Private Transfer Enquiry in Trip Builder →</span>
                  </Link>
                </div>
              </div>

              {/* Helpful Quick Links */}
              <div className="rounded-[4px] border border-sand bg-linen/50 p-5 space-y-1 text-sm">
                <p className="pb-1 font-semibold text-charcoal">
                  Looking for quick answers?
                </p>
                <ul className="divide-y divide-sand/60">
                  <li>
                    <Link
                      href="/faq"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      Read Frequently Asked Questions →
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/booking/manage"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      Look up a saved demo booking →
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/terms"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      View policy &amp; preview guidelines →
                    </Link>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
