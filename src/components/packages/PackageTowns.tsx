"use client";

import { useLocale } from "@/context/LocaleContext";
import { getDepartureHubMeta } from "@/config/navigation";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug } from "@/types/domain";

/** One button a town; each opens the packages that leave from it. */
export function PackageTowns<T extends DepartureHubSlug | null>({
  towns,
  value,
  onChange,
  tone = "light",
}: {
  /** Null stands for every town. */
  towns: T[];
  value: T;
  onChange: (town: T) => void;
  tone?: "light" | "dark";
}) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <p id="package-towns-label" className={cn("shrink-0 text-[14px] font-semibold max-sm:sr-only", tone === "dark" ? "text-ivory/80" : "text-slate")}>
        {copy.townLabel}
      </p>
      <div
        role="group"
        aria-labelledby="package-towns-label"
        data-testid="package-towns"
        className="rail-bleed flex min-w-0 gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible"
      >
        {towns.map((town) => {
          const active = town === value;
          return (
            <button
              key={town ?? "all"}
              type="button"
              data-testid={`package-town-${town ?? "all"}`}
              aria-pressed={active}
              onClick={() => onChange(town)}
              className={cn(
                "min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 text-[15px] font-bold transition-colors",
                tone === "dark"
                  ? active ? "border-ivory bg-ivory text-petrol-deep" : "border-ivory/30 hover:border-ivory"
                  : active ? "border-petrol bg-petrol text-ivory" : "border-ink/20 hover:border-petrol",
              )}
            >
              {town ? (getDepartureHubMeta(town, locale)?.name ?? town) : copy.allTowns}
            </button>
          );
        })}
      </div>
    </div>
  );
}
