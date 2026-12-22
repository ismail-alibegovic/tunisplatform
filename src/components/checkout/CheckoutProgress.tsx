"use client";

import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import { cn } from "@/lib/utils";

const STEPS = 3;

/** Where the guest is: the excursion was step 1, then details, then payment. */
export function CheckoutProgress({ step }: { step: 2 | 3 }) {
  const { locale } = useLocale();
  return (
    <div data-testid="checkout-progress" className="flex shrink-0 items-center gap-2.5">
      <span className="text-[13px] font-semibold tabular-nums text-slate">
        {tx(locale, "Step {0} of {1}", "Krok {0} z {1}", step, STEPS)}
      </span>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, index) => (
          <span
            key={index}
            className={cn("h-1.5 w-6 rounded-full", index < step ? "bg-terracotta" : "bg-ink/15")}
          />
        ))}
      </span>
    </div>
  );
}
