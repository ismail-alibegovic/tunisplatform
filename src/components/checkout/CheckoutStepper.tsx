"use client";

import { useMemo } from "react";
import { Check } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";
import { tx } from "@/lib/i18n/catalog";

export type CheckoutStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface CheckoutStepperProps {
  currentStep: CheckoutStepNumber;
  onStepSelect?: (step: 1 | 2 | 3 | 4 | 5) => void;
  maxReachableStep?: number;
}

export function CheckoutStepper({
  currentStep,
  onStepSelect,
  maxReachableStep = currentStep,
}: CheckoutStepperProps) {
  const { locale, messages } = useLocale();
  const s7 = messages.checkout.stepper.steps7;

  const steps: {
    step: CheckoutStepNumber;
    num: string;
    label: string;
    fullLabel: string;
  }[] = useMemo(
    () =>
      [{ step: 1, num: "01", label: s7.step1.replace(/^01\s*/, ""), fullLabel: tx(locale, "Your excursion", "Przegląd rezerwacji") }, { step: 2, num: "02", label: s7.step2.replace(/^02\s*/, ""), fullLabel: tx(locale, "Your details", "Dane kontaktowe") }, { step: 4, num: "04", label: s7.step4.replace(/^04\s*/, ""), fullLabel: tx(locale, "Hotel pickup", "Odbiór i hotel") }, { step: 5, num: "05", label: s7.step5.replace(/^05\s*/, ""), fullLabel: tx(locale, "Summary and terms", "Podsumowanie i warunki") }, { step: 6, num: "06", label: s7.step6.replace(/^06\s*/, ""), fullLabel: tx(locale, "Payment (demo)", "Płatność (demo)") }, { step: 7, num: "07", label: s7.step7.replace(/^07\s*/, ""), fullLabel: tx(locale, "Confirmation and voucher", "Potwierdzenie i voucher") }],
    [locale, s7],
  );

  // Numbers follow the position in the list, so a step that was folded into
  // another leaves no gap ("Step 2 of 6", not "Step 4 of 7").
  const position = Math.max(
    1,
    steps.findIndex((item) => item.step >= currentStep) + 1 || steps.length,
  );
  const currentItem = steps[position - 1] ?? steps[0];
  const progressPercent = Math.round((position / steps.length) * 100);

  return (
    <nav
      aria-label={tx(locale, "Checkout progress", "Postęp rezerwacji")}
      className="w-full"
    >
      {/* Compact mobile progress indicator (< md) */}
      <div
        data-testid="checkout-mobile-progress"
        className="md:hidden space-y-2.5"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="tabular-nums text-sm font-semibold text-accent">
            {tx(locale, "Step {0} of {1}", "Krok {0} z {1}", position, steps.length)}
          </span>
          <span className="text-sm font-medium text-ink truncate">
            {currentItem.fullLabel}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={position}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-label={
            tx(locale, "Step {0} of {1}: {2}", "Krok {0} z {1}: {2}", position, steps.length, currentItem.fullLabel)
          }
          className="h-1.5 w-full overflow-hidden rounded-full bg-sand/70"
        >
          <div
            className="h-full bg-terracotta transition-[width] duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop 7-step architectural hairline progress bar */}
      <ol className="hidden md:grid md:grid-cols-6 md:gap-2">
        {steps.map((item, index) => {
          const isCompleted = item.step < currentStep;
          const isCurrent = item.step === currentStep;
          const canNavigate =
            Boolean(onStepSelect) &&
            item.step <= 5 &&
            item.step <= maxReachableStep &&
            item.step !== currentStep;

          const content = (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={cn(
                    "tabular-nums text-[13px] font-semibold",
                    isCurrent && "text-accent",
                    isCompleted && "text-petrol",
                    !isCurrent && !isCompleted && "text-slate/75",
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                {isCompleted && (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-petrol text-ivory">
                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                  </span>
                )}
              </div>
              <span
                className={cn(
                  "text-sm leading-snug",
                  isCurrent
                    ? "font-semibold text-ink"
                    : isCompleted
                      ? "font-medium text-petrol"
                      : "text-slate",
                )}
              >
                {item.label}
              </span>
            </div>
          );

          return (
            <li
              key={item.step}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "border-b-2 px-1.5 pb-2.5 pt-1 transition-colors",
                isCurrent
                  ? "border-terracotta"
                  : isCompleted
                    ? "border-petrol"
                    : "border-sand/80",
              )}
            >
              {canNavigate ? (
                <button
                  type="button"
                  onClick={() => onStepSelect?.(item.step as 1 | 2 | 3 | 4 | 5)}
                  className="w-full text-left cursor-pointer hover:opacity-80"
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
