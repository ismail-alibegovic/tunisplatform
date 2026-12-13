import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";

export function Crumbs({
  items,
  current,
  locale,
}: {
  items: { label: string; href: string }[];
  current: string;
  locale: ActiveLocale;
}) {
  return (
    <nav
      aria-label={locale === "pl" ? "Ścieżka nawigacji" : "Breadcrumb"}
      className="flex flex-wrap items-center gap-x-2 text-sm text-slate"
    >
      {items.map((item) => (
        <span key={item.href} className="flex items-center gap-2">
          <LocaleLink href={item.href} className="py-1 hover:text-ink">
            {item.label}
          </LocaleLink>
          <span aria-hidden="true">/</span>
        </span>
      ))}
      <span aria-current="page" className="font-semibold text-ink">
        {current}
      </span>
    </nav>
  );
}
