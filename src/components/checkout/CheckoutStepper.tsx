"use client";

import { useMemo } from "react";
import { Check } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";

export type CheckoutStepNumber = 1 | 2 | 3 | 4 | 5;

export interface CheckoutStepperProps {
  currentStep: CheckoutStepNumber;
  onStepSelect?: (step: 1 | 2 | 3) => void;
  maxReachableStep?: number;
}

export function CheckoutStepper({
  currentStep,
  onStepSelect,
  maxReachableStep = currentStep,
}: CheckoutStepperProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const s = messages.checkout.stepper;

  const steps: { step: CheckoutStepNumber; label: string; shortLabel: string }[] =
    useMemo(
      () =>
        isPl
          ? [
              { step: 1, label: "Przegląd wycieczki", shortLabel: s.step1 },
              { step: 2, label: "Dane uczestnika", shortLabel: s.step2 },
              { step: 3, label: "Podsumowanie i zgody", shortLabel: s.step3 },
              { step: 4, label: "Symulacja płatności", shortLabel: s.step4 },
              { step: 5, label: "Potwierdzenie i voucher", shortLabel: s.step5 },
            ]
          : [
              { step: 1, label: "Booking Review", shortLabel: s.step1 },
              { step: 2, label: "Customer Info", shortLabel: s.step2 },
              { step: 3, label: "Review & Terms", shortLabel: s.step3 },
              { step: 4, label: "Simulated Payment", shortLabel: s.step4 },
              { step: 5, label: "Confirmation", shortLabel: s.step5 },
            ],
      [isPl, s],
    );

  const currentItem = steps.find((item) => item.step === currentStep) ?? steps[0];
  const progressPercent = Math.round((currentStep / steps.length) * 100);

  return (
    <nav
      aria-label={isPl ? "Postęp rezerwacji" : "Checkout progress"}
      className="w-full"
    >
      {/* Compact mobile progress indicator */}
      <div
        data-testid="checkout-mobile-progress"
        className="md:hidden space-y-2"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-terracotta-hover">
            {isPl
              ? `Krok ${currentStep} z ${steps.length}`
              : `Step ${currentStep} of ${steps.length}`}
          </span>
          <span className="text-sm font-medium text-charcoal truncate">
            {currentItem.label}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-label={
            isPl
              ? `Krok ${currentStep} z ${steps.length}: ${currentItem.label}`
              : `Step ${currentStep} of ${steps.length}: ${currentItem.label}`
          }
          className="h-1.5 w-full overflow-hidden rounded-full bg-sand/70"
        >
          <div
            className="h-full bg-terracotta transition-[width] duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop 5-step bar */}
      <ol className="hidden md:grid md:grid-cols-5 md:gap-3">
        {steps.map((item) => {
          const isCompleted = item.step < currentStep;
          const isCurrent = item.step === currentStep;
          const canNavigate =
            Boolean(onStepSelect) &&
            item.step <= 3 &&
            item.step <= maxReachableStep &&
            item.step !== currentStep;

          const content = (
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-colors",
                  isCurrent && "border-terracotta bg-terracotta text-ivory",
                  isCompleted && "border-olive bg-olive text-ivory",
                  !isCurrent &&
                    !isCompleted &&
                    "border-sand bg-ivory text-slate",
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                ) : (
                  `0${item.step}`
                )}
              </span>
              <span
                className={cn(
                  "text-xs font-medium leading-tight",
                  isCurrent ? "text-charcoal font-semibold" : "text-slate",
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
                "rounded-[3px] border px-3 py-2.5 transition-colors",
                isCurrent
                  ? "border-terracotta/50 bg-linen"
                  : isCompleted
                    ? "border-sand bg-ivory"
                    : "border-sand/70 bg-ivory/60",
              )}
            >
              {canNavigate ? (
                <button
                  type="button"
                  onClick={() => onStepSelect?.(item.step as 1 | 2 | 3)}
                  className="w-full text-left cursor-pointer hover:opacity-85"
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
