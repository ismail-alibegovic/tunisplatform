import type { Metadata } from "next";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getLocalizedEditorial } from "@/lib/localizeData";

interface EditorialTermsData {
  badges?: string[];
  heroTitle?: string;
  heroSubtitle?: string;
  previewNotice?: {
    title?: string;
    summary?: string;
    body?: string;
  };
  cancellationSection?: {
    title?: string;
    badge?: string;
    headers?: {
      type?: string;
      window?: string;
      note?: string;
    };
    tiers?: { type: string; window: string; note: string }[];
  };
  weatherSection?: {
    title?: string;
    body?: string;
  };
  pricingSection?: {
    title?: string;
    items?: { label: string; body: string }[];
  };
  pickupConductSection?: {
    title?: string;
    body?: string;
  };
  ctaPrimary?: string;
  ctaSecondary?: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.terms.title,
    description: messages.terms.subtitle,
    robots: { index: false, follow: false },
  };
}

const EN_CANCELLATION_TIERS = [
  {
    type: "Standard Half-Day & Full-Day Excursions",
    window: "Illustrative: up to 24 hours before departure",
    note: "Final cancellation and no-show terms to be confirmed by the operator.",
  },
  {
    type: "2-Day / 1-Night Sahara Tours",
    window: "Illustrative: up to 48 hours before departure",
    note: "Overnight camp or hotel allocation rules to be confirmed by the operator.",
  },
  {
    type: "VIP Vehicles & VIP Boat Charters",
    window: "Illustrative: up to 72 hours before departure",
    note: "Dedicated vehicle or vessel reservation terms to be confirmed by the operator.",
  },
];

export default async function TermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);
  const editorial = await getLocalizedEditorial(locale);
  const termsEd = (editorial.terms ?? {}) as EditorialTermsData;

  const badges =
    isPl && termsEd.badges?.length
      ? termsEd.badges
      : ["Policy & Preview Notice", "Operator Confirmation Pending"];

  const tiers =
    isPl && termsEd.cancellationSection?.tiers?.length
      ? termsEd.cancellationSection.tiers
      : EN_CANCELLATION_TIERS;

  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">{badges[0]}</Badge>
            {badges[1] && <Badge tone="mediterranean">{badges[1]}</Badge>}
          </div>
          <h1 className="font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
            {termsEd.heroTitle ?? messages.terms.title}
          </h1>
          <p className="max-w-[65ch] text-base sm:text-[17px] text-charcoal/80 leading-[1.65]">
            {termsEd.heroSubtitle ?? messages.terms.subtitle}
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
                  {termsEd.previewNotice?.title ?? messages.terms.demoNoticeTitle}
                </h2>
                <p>
                  {termsEd.previewNotice?.summary ?? brandCopy.workingBrandNote}
                </p>
                <p>
                  {termsEd.previewNotice?.body ??
                    `${brandCopy.demoDisclaimer} All cancellation deadlines, deposit rules, and weather policies below are illustrative guidelines prepared for this preview and will be confirmed by the local operator before live commercial bookings open.`}
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Cancellation Tiers */}
          <article className="space-y-4 border-b border-sand pb-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
                {termsEd.cancellationSection?.title ?? messages.terms.tiersTitle}
              </h2>
              <Badge tone="mediterranean">
                {termsEd.cancellationSection?.badge ??
                  (isPl
                    ? "Do potwierdzenia przez operatora"
                    : "Subject to Operator Confirmation")}
              </Badge>
            </div>

            {/* Mobile stacked editorial rows */}
            <div className="divide-y divide-sand border-y border-sand sm:hidden">
              {tiers.map((tier) => (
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
                    <th className="py-2.5 pr-4">
                      {termsEd.cancellationSection?.headers?.type ??
                        messages.terms.colType}
                    </th>
                    <th className="py-2.5 pr-4">
                      {termsEd.cancellationSection?.headers?.window ??
                        messages.terms.colWindow}
                    </th>
                    <th className="py-2.5">
                      {termsEd.cancellationSection?.headers?.note ??
                        messages.terms.colNote}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {tiers.map((tier) => (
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
              {termsEd.weatherSection?.title ??
                "2. Seasonal Schedules & Weather Conditions"}
            </h2>
            <p className="max-w-[65ch] text-base text-charcoal/85 leading-[1.68]">
              {termsEd.weatherSection?.body ??
                "Coastal and marine excursions (such as Kuriat Islands boats, catamarans, and harbour fishing trips) operate seasonally and depend on safe sea and wind conditions. When weather prevents a departure, rescheduling or refund terms are confirmed directly by the local operator."}
            </p>
          </article>

          {/* Section 3: Pricing, Quotes & Preview Bookings */}
          <article className="space-y-3 border-b border-sand pb-8">
            <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
              {termsEd.pricingSection?.title ??
                "3. Pricing, Quotes & Preview Bookings"}
            </h2>
            <ul className="max-w-[65ch] list-disc pl-5 space-y-2.5 text-base text-charcoal/85 leading-[1.68]">
              {isPl && termsEd.pricingSection?.items?.length ? (
                termsEd.pricingSection.items.map((item) => (
                  <li key={item.label}>
                    <strong>{item.label}</strong> {item.body}
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <strong>Flat-Rate VIP Charters:</strong> VIP vehicle and VIP
                    boat excursions quote one flat total up to the listed
                    maximum passenger capacity.
                  </li>
                  <li>
                    <strong>On-Request Experiences &amp; VIP Transfers:</strong>{" "}
                    Custom trip plans, sample itineraries, and VIP transfer
                    enquiries are priced on request and require confirmation by
                    the local operator.
                  </li>
                  <li>
                    <strong>Local Browser Preview:</strong> Checkout, quote, and
                    transfer forms in this preview store entries locally in your
                    browser only — no payment is processed and no external
                    message is sent.
                  </li>
                </>
              )}
            </ul>
          </article>

          {/* Section 4: Pickup Punctuality & Conduct */}
          <article className="space-y-3">
            <div className="flex items-start sm:items-center gap-2">
              <ShieldCheck className="mt-1 sm:mt-0 h-5 w-5 shrink-0 text-olive" />
              <h2 className="font-serif text-[clamp(1.375rem,4vw,1.5rem)] leading-[1.25] sm:text-2xl font-medium text-charcoal">
                {termsEd.pickupConductSection?.title ??
                  "4. Pickup Windows & Heritage Site Guidelines"}
              </h2>
            </div>
            <p className="max-w-[65ch] text-base text-charcoal/85 leading-[1.68]">
              {termsEd.pickupConductSection?.body ??
                "Guests are generally asked to wait at their hotel reception or confirmed medina gate 10 minutes before the confirmed pickup time. Modest attire covering shoulders and knees is required when visiting active religious sites such as the Great Mosque of Kairouan or Al-Zaytuna Mosque in Tunis."}
            </p>
          </article>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-4">
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {termsEd.ctaPrimary ?? messages.checkout.browseToursBtn}
            </LocaleLink>
            <LocaleLink
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {termsEd.ctaSecondary ?? messages.nav.contact}
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
}
