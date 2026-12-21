import { getOwnedOffer, ownedTitle } from "@/lib/supplierCatalogue";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Car, Info, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig, getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    alternates: localeAlternates(lang, "/contact"),
    title: `${messages.contact.title} — ${brandConfig.name}`,
    description: messages.contact.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const locale: ActiveLocale = lang;
  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);
  const copy = getPageCopy(locale).contact;
  const hubs = getLocalizedDepartureHubs(locale);
  const query = await searchParams;
  const one = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : undefined;
  const catalog = await getLocalizedCatalogService(locale);
  const ownOffer = getOwnedOffer(one("tour") ?? "");
  const context = {
    topic: one("topic"),
    city: one("city"),
    tourTitle: ownOffer ? ownedTitle(ownOffer, locale) : catalog.getTourBySlug(one("tour") ?? "")?.title,
  };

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

      <section className="page-shell pb-20 sm:pb-28">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <ContactFormClient key={JSON.stringify(context)} context={context} />
          </div>

          <aside className="lg:col-span-5 space-y-10">
            {/* Direct Contact Channels (only rendered as clickable links when configured) */}
            <div className="on-dark rounded-[1.75rem] bg-petrol p-7 text-ivory sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-aqua">
                  {messages.contact.directChannelsTitle}
                </span>
                <span className="text-sm text-ivory/75">
                  {brandConfig.hasConfiguredContact
                    ? copy.operatorBadge
                    : copy.previewModeBadge}
                </span>
              </div>

              <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ivory">
                {copy.channelsTitle}
              </h2>

              {brandConfig.hasConfiguredContact ? (
                <ul className="space-y-2.5 text-base text-ivory/90">
                  <li className="flex items-start gap-2.5 py-1">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-aqua" />
                    <span>{copy.baseLocation}</span>
                  </li>
                  {brandConfig.supportPhone && (
                    <li className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-aqua" />
                      <a
                        href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                        className="inline-flex min-h-[44px] items-center tabular-nums text-ivory underline-offset-4 hover:text-aqua hover:underline"
                      >
                        {brandConfig.supportPhone}
                      </a>
                    </li>
                  )}
                  {brandConfig.supportEmail && (
                    <li className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-aqua" />
                      <a
                        href={`mailto:${brandConfig.supportEmail}`}
                        className="inline-flex min-h-[44px] items-center break-all text-ivory underline-offset-4 hover:text-aqua hover:underline"
                      >
                        {brandConfig.supportEmail}
                      </a>
                    </li>
                  )}
                  {brandConfig.whatsappNumber && (
                    <li className="flex items-center gap-2.5">
                      <MessageCircle className="h-4 w-4 shrink-0 text-aqua" />
                      <a
                        href={`https://wa.me/${brandConfig.whatsappNumber.replace(/[^\d]/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center tabular-nums text-ivory underline-offset-4 hover:text-aqua hover:underline"
                      >
                        WhatsApp: {brandConfig.whatsappNumber}
                      </a>
                    </li>
                  )}
                </ul>
              ) : (
                <div
                  className="text-[15px] leading-relaxed text-ivory/90"
                  data-testid="contact-demo-notice"
                >
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-aqua" />
                    <p>{brandCopy.demoContactNotice}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Coverage Areas */}
            <div className="border-t border-ink/15 pt-6 space-y-3">
              <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
                {copy.coverageTitle}
              </h2>
              <p className="text-base leading-relaxed text-slate">
                {copy.coverageBody}
              </p>
              <p className="text-sm font-semibold text-ink">
                {hubs.map((hub) => hub.name).join(" · ")}
              </p>
              <div className="pt-1">
                <LocaleLink
                  href="/build-your-trip?tab=transfer"
                  className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-petrol hover:text-accent"
                >
                  <Car className="h-4 w-4 shrink-0" />
                  <span>{copy.transferLink}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </LocaleLink>
              </div>
            </div>

            {/* Helpful Quick Links */}
            <div className="border-t border-ink/15 pt-6 space-y-2">
              <h2 className="text-xl font-extrabold tracking-[-0.03em] text-ink">
                {copy.quickTitle}
              </h2>
              <ul className="divide-y divide-ink/10">
                <li>
                  <LocaleLink
                    href="/faq"
                    className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 py-3 font-bold text-petrol hover:text-accent"
                  >
                    <span>{copy.quickFaq}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/booking/manage"
                    className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 py-3 font-bold text-petrol hover:text-accent"
                  >
                    <span>{copy.quickManage}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/terms"
                    className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 py-3 font-bold text-petrol hover:text-accent"
                  >
                    <span>{copy.quickTerms}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </LocaleLink>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
