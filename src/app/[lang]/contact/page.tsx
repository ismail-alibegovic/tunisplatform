import type { Metadata } from "next";
import { Car, Info, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { Badge } from "@/components/ui/Badge";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig, getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: `${messages.contact.title} — ${brandConfig.name}`,
    description: messages.contact.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);

  return (
    <div className="bg-ivory">
      <section className="border-b border-petrol-deep bg-petrol text-ivory py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <Badge
            tone="aqua"
            className="bg-petrol-deep/70 text-aqua border-aqua/35"
          >
            {messages.contact.title}
          </Badge>
          <h1 className="font-serif text-3xl sm:text-5xl leading-[1.06] text-ivory">
            {isPl
              ? "Kontakt z zespołem w Tunezji"
              : "Contact Our Tunisia Operations Team"}
          </h1>
          <p className="max-w-[65ch] text-base sm:text-lg text-ivory/80 leading-[1.65]">
            {messages.contact.subtitle}
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ContactFormClient />
            </div>

            <aside className="lg:col-span-5 space-y-6">
              {/* Direct Contact Channels (only rendered as clickable links when configured) */}
              <div className="overflow-hidden rounded-[3px] border border-sand bg-linen/55">
                <div className="bg-petrol px-5 py-4 text-ivory flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                    {messages.contact.directChannelsTitle}
                  </span>
                  <Badge
                    tone="aqua"
                    className="bg-petrol-deep text-ivory border-aqua/35"
                  >
                    {brandConfig.hasConfiguredContact
                      ? isPl
                        ? "Kanały organizatora"
                        : "Operator Channels"
                      : isPl
                        ? "Tryb podglądu"
                        : "Preview Mode"}
                  </Badge>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <h2 className="font-serif text-2xl text-ink">
                    {isPl
                      ? "Biuro Monastir i Sahel"
                      : "Monastir & Sahel Operations"}
                  </h2>

                  {brandConfig.hasConfiguredContact ? (
                    <ul className="space-y-2 text-base sm:text-sm text-ink/85">
                      <li className="flex items-start gap-2.5 py-1">
                        <MapPin className="mt-1 h-4 w-4 shrink-0 text-petrol" />
                        <span>
                          {isPl
                            ? "Główna baza wyjazdowa: Monastir i wybrzeże Sahelu, Tunezja"
                            : "Primary departure city: Monastir & Sahel Coast, Tunisia"}
                        </span>
                      </li>
                      {brandConfig.supportPhone && (
                        <li className="flex items-center gap-2.5">
                          <Phone className="h-4 w-4 shrink-0 text-petrol" />
                          <a
                            href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                            className="inline-flex min-h-[44px] items-center font-mono text-ink underline-offset-4 hover:text-terracotta-hover hover:underline"
                          >
                            {brandConfig.supportPhone}
                          </a>
                        </li>
                      )}
                      {brandConfig.supportEmail && (
                        <li className="flex items-center gap-2.5">
                          <Mail className="h-4 w-4 shrink-0 text-petrol" />
                          <a
                            href={`mailto:${brandConfig.supportEmail}`}
                            className="inline-flex min-h-[44px] items-center break-all text-ink underline-offset-4 hover:text-terracotta-hover hover:underline"
                          >
                            {brandConfig.supportEmail}
                          </a>
                        </li>
                      )}
                      {brandConfig.whatsappNumber && (
                        <li className="flex items-center gap-2.5">
                          <MessageCircle className="h-4 w-4 shrink-0 text-petrol" />
                          <a
                            href={`https://wa.me/${brandConfig.whatsappNumber.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center font-mono text-ink underline-offset-4 hover:text-terracotta-hover hover:underline"
                          >
                            WhatsApp: {brandConfig.whatsappNumber}
                          </a>
                        </li>
                      )}
                    </ul>
                  ) : (
                    <div
                      className="rounded-[3px] border border-petrol/25 bg-ivory p-4 text-sm text-ink/85 leading-relaxed space-y-2"
                      data-testid="contact-demo-notice"
                    >
                      <div className="flex items-start gap-2.5">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-petrol" />
                        <p>{brandCopy.demoContactNotice}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Coverage Areas */}
              <div className="border-t border-sand pt-5 space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-petrol">
                  {isPl ? "Obszar wyjazdów" : "Departure Coverage"}
                </span>
                <h2 className="font-serif text-2xl text-ink">
                  {isPl
                    ? "Sześć obsługiwanych miast wyjazdu"
                    : "Six Supported Departure Cities"}
                </h2>
                <p className="text-base sm:text-sm text-slate leading-relaxed">
                  {isPl
                    ? "Wycieczki i odbiory z hoteli obejmują Monastir (główna baza), Susę (Sousse), Port El Kantaoui, Mahdię, Hammamet oraz Tunis."
                    : "Excursions and pickup coordination cover Monastir (primary departure city), Sousse, Port El Kantaoui, Mahdia, Hammamet, and Tunis."}
                </p>
                <div className="pt-1">
                  <LocaleLink
                    href="/build-your-trip?tab=transfer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm sm:text-xs font-semibold text-petrol hover:text-terracotta-hover"
                  >
                    <Car className="h-4 w-4 shrink-0" />
                    <span>
                      {isPl
                        ? "Zamów Transfer VIP w Planerze podróży →"
                        : "Open VIP Transfer Enquiry in Trip Builder →"}
                    </span>
                  </LocaleLink>
                </div>
              </div>

              {/* Helpful Quick Links */}
              <div className="border-t border-sand pt-5 space-y-1 text-sm">
                <p className="pb-1 font-semibold text-ink">
                  {isPl
                    ? "Szukasz szybkiej odpowiedzi?"
                    : "Looking for quick answers?"}
                </p>
                <ul className="divide-y divide-sand/60">
                  <li>
                    <LocaleLink
                      href="/faq"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-petrol hover:text-terracotta-hover"
                    >
                      {isPl
                        ? "Przeczytaj najczęstsze pytania (FAQ) →"
                        : "Read Frequently Asked Questions →"}
                    </LocaleLink>
                  </li>
                  <li>
                    <LocaleLink
                      href="/booking/manage"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-petrol hover:text-terracotta-hover"
                    >
                      {isPl
                        ? "Wyszukaj zapisaną rezerwację podglądową →"
                        : "Look up a saved demo booking →"}
                    </LocaleLink>
                  </li>
                  <li>
                    <LocaleLink
                      href="/terms"
                      className="inline-flex min-h-[44px] w-full items-center text-sm sm:text-xs font-semibold text-petrol hover:text-terracotta-hover"
                    >
                      {isPl
                        ? "Zobacz regulamin i zasady podglądu →"
                        : "View policy & preview guidelines →"}
                    </LocaleLink>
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
