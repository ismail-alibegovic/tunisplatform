import type { ActiveLocale } from "@/config/locales";
import { getSiteCopy } from "@/lib/i18n/site";
import { cn } from "@/lib/utils";

/** Said once per list, so that each card does not have to repeat it. */
export function DemoNote({
  locale,
  className,
}: {
  locale: ActiveLocale;
  className?: string;
}) {
  return (
    <p className={cn("max-w-2xl text-[13px] leading-snug text-slate", className)}>
      {getSiteCopy(locale).demo.terms}
    </p>
  );
}
