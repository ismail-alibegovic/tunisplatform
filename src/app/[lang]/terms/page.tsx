import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";
import { getLocalizedEditorial } from "@/lib/localizeData";
import { localizeCopy, tx } from "@/lib/i18n/catalog";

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
    alternates: localeAlternates(lang, "/terms"),
    title: messages.terms.title,
    description: messages.terms.subtitle,
    robots: { index: false, follow: false },
  };
}

const EN_CANCELLATION_TIERS = /* i18n-source */ [
  {
    type: "Standard Half-Day & Full-Day Excursions",
    window: "Illustrative: up to 24 hours before departure",
    note: "Final cancellation and no-show terms to be confirmed by the operator.",
  },
  {
    type: "Sahara & Multi-Day Trips",
    window: "Illustrative: up to 48 hours before departure",
    note: "Overnight camp or hotel allocation rules to be confirmed by the operator.",
  },
  {
    type: "VIP Experiences",
    window: "Illustrative: up to 72 hours before departure",
    note: "VIP reservation terms to be confirmed by the operator.",
  },
];

export default async function TermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const locale: ActiveLocale = lang;
  const isPl = locale === "pl";
  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);
  const copy = getPageCopy(locale).terms;
  const editorial = await getLocalizedEditorial(locale);
  const termsEd = (editorial.terms ?? {}) as EditorialTermsData;

  const tiers =
    isPl && termsEd.cancellationSection?.tiers?.length
      ? termsEd.cancellationSection.tiers
      : localizeCopy(EN_CANCELLATION_TIERS, locale, "terms");

  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.45fr_1fr]">
        <h1 className="type-display-page max-w-4xl">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </header>

      <section className="page-shell pb-16 sm:pb-24">
        <div className="max-w-4xl space-y-12">
          {/* Concise Honest Preview Notice */}
          <div
            className="rounded-[1.75rem] bg-linen p-6 sm:p-8"
            data-testid="terms-demo-notice"
          >
            <div className="flex items-start gap-3.5">
              <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-petrol" />
              <div className="space-y-2.5 text-base leading-relaxed text-ink/90">
                <h2 className="text-xl font-extrabold tracking-[-0.025em] text-ink">
                  {termsEd.previewNotice?.title ?? messages.terms.demoNoticeTitle}
                </h2>
                <p>
                  {termsEd.previewNotice?.summary ?? brandCopy.workingBrandNote}
                </p>
                <p className="text-slate">
                  {termsEd.previewNotice?.body ??
                    `${brandCopy.demoDisclaimer} ${tx(locale, "All cancellation deadlines, deposit rules, and weather policies below are illustrative guidelines prepared for this preview and will be confirmed by the local operator before live commercial bookings open.")}`}
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Cancellation Tiers */}
          <article className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-ink">
                {termsEd.cancellationSection?.title ?? messages.terms.tiersTitle}
              </h2>
              <span className="text-sm font-semibold text-petrol">
                {termsEd.cancellationSection?.badge ??
                  (tx(locale, "Subject to operator confirmation", "Do potwierdzenia przez operatora"))}
              </span>
            </div>

            {/* Mobile stacked editorial rows */}
            <div className="divide-y divide-ink/10 border-y border-ink/15 sm:hidden">
              {tiers.map((tier) => (
                <div key={tier.type} className="py-5 space-y-1.5">
                  <p className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                    {tier.type}
                  </p>
                  <p className="tabular-nums text-sm font-semibold text-olive">
                    {tier.window}
                  </p>
                  <p className="text-sm text-slate leading-relaxed">
                    {tier.note}
                  </p>
                </div>
              ))}
            </div>

            {/* Tablet & desktop reference table */}
            <div className="hidden sm:block overflow-x-auto border-t border-ink/15">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-xs font-bold text-slate">
                    <th className="py-3.5 pr-4">
                      {termsEd.cancellationSection?.headers?.type ??
                        messages.terms.colType}
                    </th>
                    <th className="py-3.5 pr-4">
                      {termsEd.cancellationSection?.headers?.window ??
                        messages.terms.colWindow}
                    </th>
                    <th className="py-3.5">
                      {termsEd.cancellationSection?.headers?.note ??
                        messages.terms.colNote}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {tiers.map((tier) => (
                    <tr key={tier.type}>
                      <td className="py-4 pr-4 font-bold text-ink">
                        {tier.type}
                      </td>
                      <td className="py-4 pr-4 tabular-nums font-medium text-olive">
                        {tier.window}
                      </td>
                      <td className="py-4 text-slate">{tier.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Section 2: Weather & Seasonal Operations */}
          <article className="space-y-3 border-t border-ink/10 pt-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-ink">
              {termsEd.weatherSection?.title ??
                tx(locale, "2. Seasonal Schedules & Weather Conditions")}
            </h2>
            <p className="max-w-[65ch] text-base text-slate leading-[1.72]">
              {termsEd.weatherSection?.body ??
                tx(locale, "Coastal and marine excursions (such as Kuriat Islands boats, pirate-boat cruises and harbour fishing trips) operate seasonally and depend on safe sea and wind conditions. When weather prevents a departure, rescheduling or refund terms are confirmed directly by the local operator.")}
            </p>
          </article>

          {/* Section 3: Pricing, Quotes & Preview Bookings */}
          <article className="space-y-4 border-t border-ink/10 pt-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-ink">
              {termsEd.pricingSection?.title ??
                tx(locale, "3. Pricing, Quotes & Preview Bookings")}
            </h2>
            <dl className="border-t border-ink/15">
              {isPl && termsEd.pricingSection?.items?.length ? (
                termsEd.pricingSection.items.map((item) => (
                  <div
                    key={item.label}
                    className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[15rem_1fr]"
                  >
                    <dt className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                      {item.label.replace(/:$/, "")}
                    </dt>
                    <dd className="leading-relaxed text-slate">{item.body}</dd>
                  </div>
                ))
              ) : (
                <>
                  <div className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[15rem_1fr]">
                    <dt className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                      {tx(locale, "Standard and VIP prices")}
                    </dt>
                    <dd className="leading-relaxed text-slate">
                      {tx(locale, "Both are quoted per person in EUR. VIP costs more than the matching Standard Experience.")}
                    </dd>
                  </div>
                  <div className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[15rem_1fr]">
                    <dt className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                      {tx(locale, "Children")}
                    </dt>
                    <dd className="leading-relaxed text-slate">
                      {tx(locale, "Prices are per adult. Child rates are not set yet: the operator confirms them with your quote. The age on the day of travel counts.")}
                    </dd>
                  </div>
                  <div className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[15rem_1fr]">
                    <dt className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                      {tx(locale, "On-request & VIP transfers")}
                    </dt>
                    <dd className="leading-relaxed text-slate">
                      {tx(locale, "Custom trip plans, sample itineraries, and VIP transfer enquiries are priced on request and require confirmation by the local operator.")}
                    </dd>
                  </div>
                  <div className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[15rem_1fr]">
                    <dt className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                      {tx(locale, "Local browser preview")}
                    </dt>
                    <dd className="leading-relaxed text-slate">
                      {tx(locale, "Checkout, quote, and transfer forms in this preview store entries locally in your browser only — no payment is processed and no external message is sent.")}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </article>

          {/* Section 4: Pickup Punctuality & Conduct */}
          <article className="space-y-3 border-t border-ink/10 pt-8">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShieldCheck className="mt-1 sm:mt-0 h-5 w-5 shrink-0 text-olive" />
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-ink">
                {termsEd.pickupConductSection?.title ??
                  tx(locale, "4. Pickup Windows & Heritage Site Guidelines")}
              </h2>
            </div>
            <p className="max-w-[65ch] text-base text-slate leading-[1.72]">
              {termsEd.pickupConductSection?.body ??
                tx(locale, "Guests are generally asked to wait at their hotel reception or confirmed medina gate 10 minutes before the confirmed pickup time. Modest attire covering shoulders and knees is required when visiting active religious sites such as the Great Mosque of Kairouan or Al-Zaytuna Mosque in Tunis.")}
            </p>
          </article>
        </div>
      </section>

      <section className="page-shell pb-20 sm:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-8 rounded-[1.75rem] bg-aqua p-7 sm:p-12">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.ctaTitle} />
          </h2>
          <div className="flex flex-wrap gap-3">
            <LocaleLink
              href="/tours"
              className={buttonVariants({ variant: "petrol", size: "lg" })}
            >
              {termsEd.ctaPrimary ?? copy.ctaPrimary}
            </LocaleLink>
            <LocaleLink
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "border-ink",
              })}
            >
              {termsEd.ctaSecondary ?? copy.ctaSecondary}
            </LocaleLink>
          </div>
        </div>
      </section>
    </>
  );
}
