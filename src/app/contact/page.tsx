import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { Badge } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Contact Concierge — ${brandConfig.name}`,
  description: `Reach ${brandConfig.name}'s Monastir and Tunis local operations desks for hotel pickup confirmation, private yacht charters, and 2-day Sahara inquiries.`,
  robots: { index: false, follow: false },
};

export default function ContactPage() {
  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge tone="terracotta">Concierge &amp; Local Desks</Badge>
          <h1 className="mt-4 font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
            Contact Our Tunisia Operations Team
          </h1>
          <p className="mt-3 max-w-[65ch] text-base sm:text-lg text-charcoal/80 leading-[1.65]">
            Questions about Skanes hotel pickup windows, Kuriat Islands boat
            charters, or custom 2-day Sahara itineraries? Reach our Monastir
            flagship desk or send an inquiry below.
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
              {/* Monastir Primary Office */}
              <div className="rounded-[4px] border border-sand bg-linen/70 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-terracotta">
                    Primary Operations Office
                  </span>
                  <Badge tone="olive">Flagship Hub</Badge>
                </div>
                <h2 className="font-serif text-2xl font-medium text-charcoal">
                  Monastir Sahel Desk
                </h2>
                <ul className="space-y-2 text-base sm:text-sm text-charcoal/85">
                  <li className="flex items-start gap-2.5 py-1">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-mediterranean" />
                    <span>
                      Cap Marina Promenade, Zone Portuaire, 5000 Monastir,
                      Tunisia
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-mediterranean" />
                    <a
                      href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex min-h-[44px] items-center font-mono text-charcoal underline-offset-4 hover:text-terracotta hover:underline"
                    >
                      {brandConfig.supportPhone}
                    </a>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-mediterranean" />
                    <a
                      href={`mailto:${brandConfig.supportEmail}`}
                      className="inline-flex min-h-[44px] items-center break-all text-charcoal underline-offset-4 hover:text-terracotta hover:underline"
                    >
                      {brandConfig.supportEmail}
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5 py-1">
                    <Clock className="mt-1 h-4 w-4 shrink-0 text-mediterranean" />
                    <span>Daily 07:30 – 20:00 CET (Local Tunisia Time)</span>
                  </li>
                </ul>
              </div>

              {/* Tunis Northern Coordination Desk */}
              <div className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-mediterranean">
                  Northern Dispatch Desk
                </span>
                <h2 className="font-serif text-xl font-medium text-charcoal">
                  Tunis, Carthage &amp; Hammamet Coordination
                </h2>
                <p className="text-base sm:text-sm text-slate leading-relaxed">
                  Handles La Goulette cruise port arrivals, Tunis city &amp;
                  Dougga private vehicles, and Cap Bon / Yasmine Hammamet
                  transfers.
                </p>
                <p className="font-mono text-xs text-charcoal">
                  Les Berges du Lac 1, 1053 Tunis · Tunisia
                </p>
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
                      Look up or manage an existing booking →
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/terms"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      View cancellation &amp; weather policy →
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
