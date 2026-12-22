"use client";

import { PhoneFold } from "@/components/ui/PhoneFold";
import { ArrowRight, MessageCircle } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import { useLocale } from "@/context/LocaleContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import type { DepartureHubSlug } from "@/types/domain";

/**
 * Ways to ask, each opening the enquiry form with this excursion filled in.
 * WhatsApp appears only when the operator's own number is configured.
 */
export function AssistLinks({
  slug,
  title,
  city,
}: {
  slug: string;
  title: string;
  city: DepartureHubSlug;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).assist;
  const links = [
    ["excursion-question", copy.question],
    ["hotel-pickup", copy.pickup],
    ["vip", copy.vip],
    ["personal-package", copy.custom],
    ["group", copy.group],
  ] as const;
  const whatsapp = brandConfig.whatsappNumber?.replace(/\D/g, "");

  return (
    <section
      aria-label={copy.title}
      data-testid="assist-links"
      className="mt-6 rounded-[1.5rem] bg-aqua/60 px-5 py-2 sm:p-6"
    >
      <PhoneFold testId="assist" title={copy.title} headingClassName="text-xl leading-tight">
      <p className="mt-1 text-[15px]">{copy.body}</p>
      <ul className="mt-2 divide-y divide-petrol/15">
        {links.map(([topic, label]) => (
          <li key={topic}>
            <LocaleLink
              href={`/contact?topic=${topic}&tour=${slug}&city=${city}`}
              data-testid={`assist-${topic}`}
              className="flex min-h-11 items-center justify-between gap-3 font-semibold hover:text-accent"
            >
              {label}
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </LocaleLink>
          </li>
        ))}
        {whatsapp && (
          <li>
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(fill(copy.about, { title }))}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-11 items-center justify-between gap-3 font-semibold hover:text-accent"
            >
              {copy.whatsapp}
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </li>
        )}
      </ul>
      </PhoneFold>
    </section>
  );
}
