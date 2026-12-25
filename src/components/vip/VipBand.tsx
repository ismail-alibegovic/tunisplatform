import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import { getMessages } from "@/lib/i18n";

/** The dark strip that opens every page of the VIP section. */
export function VipBand({ slug, locale }: { slug: string; locale: ActiveLocale }) {
  return (
    <div data-testid="vip-band" className="on-dark bg-petrol-deep text-ivory">
      <div className="page-shell flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3.5">
        <p className="text-lg font-extrabold tracking-[-0.02em]">
          {getMessages(locale).terminology.vipExperience}
        </p>
        <InclusionList
          slug={slug}
          tier="vip"
          locale={locale}
          dark
          className="flex flex-wrap gap-x-6 gap-y-1 space-y-0"
        />
        <LocaleLink
          href="/vip#vip-excursions"
          className="inline-flex min-h-11 items-center text-[15px] font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
        >
          {tx(locale, "All VIP packages", "Wszystkie pakiety VIP")}
        </LocaleLink>
      </div>
    </div>
  );
}
