"use client";

import { useMemo } from "react";
import { Check } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";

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
  const isPl = locale === "pl";
  const s7 = messages.checkout.stepper.steps7;

  const steps: {
    step: CheckoutStepNumber;
    num: string;
    label: string;
    fullLabel: string;
  }[] = useMemo(
    () =>
      isPl
        ? [
            {
              step: 1,
              num: "01",
              label: s7.step1.replace(/^01\s*/, ""),
              fullLabel: "Przegląd rezerwacji",
            },
            {
              step: 2,
              num: "02",
              label: s7.step2.replace(/^02\s*/, ""),
              fullLabel: "Dane kontaktowe",
            },
            {
              step: 3,
              num: "03",
              label: s7.step3.replace(/^03\s*/, ""),
              fullLabel: "Uczestnicy podróży",
            },
            {
              step: 4,
              num: "04",
              label: s7.step4.replace(/^04\s*/, ""),
              fullLabel: "Odbiór i hotel",
            },
            {
              step: 5,
              num: "05",
              label: s7.step5.replace(/^05\s*/, ""),
              fullLabel: "Podsumowanie i warunki",
            },
            {
              step: 6,
              num: "06",
              label: s7.step6.replace(/^06\s*/, ""),
              fullLabel: "Symulacja płatności",
            },
            {
              step: 7,
              num: "07",
              label: s7.step7.replace(/^07\s*/, ""),
              fullLabel: "Potwierdzenie i voucher",
            },
          ]
        : [
            {
              step: 1,
              num: "01",
              label: s7.step1.replace(/^01\s*/, ""),
              fullLabel: "Booking Review",
            },
            {
              step: 2,
              num: "02",
              label: s7.step2.replace(/^02\s*/, ""),
              fullLabel: "Customer Information",
            },
            {
              step: 3,
              num: "03",
              label: s7.step3.replace(/^03\s*/, ""),
              fullLabel: "Traveller Information",
            },
            {
              step: 4,
              num: "04",
              label: s7.step4.replace(/^04\s*/, ""),
              fullLabel: "Pickup & Hotel Details",
            },
            {
              step: 5,
              num: "05",
              label: s7.step5.replace(/^05\s*/, ""),
              fullLabel: "Price Breakdown & Terms",
            },
            {
              step: 6,
              num: "06",
              label: s7.step6.replace(/^06\s*/, ""),
              fullLabel: "Simulated Payment",
            },
            {
              step: 7,
              num: "07",
              label: s7.step7.replace(/^07\s*/, ""),
              fullLabel: "Confirmation & Voucher",
            },
          ],
    [isPl, s7],
  );

  const currentItem =
    steps.find((item) => item.step === currentStep) ?? steps[0];
  const progressPercent = Math.round((currentStep / steps.length) * 100);

  return (
    <nav
      aria-label={isPl ? "Postęp rezerwacji" : "Checkout progress"}
      className="w-full"
    >
      {/* Compact mobile progress indicator (< md) */}
      <div
        data-testid="checkout-mobile-progress"
        className="md:hidden space-y-2.5"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-terracotta-hover">
            {isPl
              ? `Krok ${currentStep} z ${steps.length}`
              : `Step ${currentStep} of ${steps.length}`}
          </span>
          <span className="text-sm font-medium text-ink truncate">
            {currentItem.fullLabel}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-label={
            isPl
              ? `Krok ${currentStep} z ${steps.length}: ${currentItem.fullLabel}`
              : `Step ${currentStep} of ${steps.length}: ${currentItem.fullLabel}`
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
      <ol className="hidden md:grid md:grid-cols-7 md:gap-2">
        {steps.map((item) => {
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
                    "font-mono text-[11px] font-semibold tracking-[0.12em]",
                    isCurrent && "text-terracotta-hover",
                    isCompleted && "text-petrol",
                    !isCurrent && !isCompleted && "text-slate/75",
                  )}
                >
                  {item.num}
                </span>
                {isCompleted && (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-petrol text-ivory">
                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                  </span>
                )}
              </div>
              <span
                className={cn(
                  "text-xs leading-snug",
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
