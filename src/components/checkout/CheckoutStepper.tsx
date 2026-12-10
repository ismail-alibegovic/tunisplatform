"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type CheckoutStepNumber = 1 | 2 | 3 | 4 | 5;

const CHECKOUT_STEPS: { step: CheckoutStepNumber; label: string; shortLabel: string }[] = [
  { step: 1, label: "Booking Review", shortLabel: "Review" },
  { step: 2, label: "Customer Info", shortLabel: "Details" },
  { step: 3, label: "Review & Terms", shortLabel: "Terms" },
  { step: 4, label: "Simulated Payment", shortLabel: "Payment" },
  { step: 5, label: "Confirmation", shortLabel: "Voucher" },
];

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
  return (
    <nav aria-label="Checkout progress" className="w-full">
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {CHECKOUT_STEPS.map((item) => {
          const isCompleted = item.step < currentStep;
          const isCurrent = item.step === currentStep;
          const canNavigate =
            Boolean(onStepSelect) &&
            item.step <= 3 &&
            item.step <= maxReachableStep &&
            item.step !== currentStep;

          const content = (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
              <span
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-colors",
                  isCurrent &&
                    "border-terracotta bg-terracotta text-ivory",
                  isCompleted &&
                    "border-olive bg-olive text-ivory",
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
                  "text-[11px] sm:text-xs font-medium leading-tight",
                  isCurrent ? "text-charcoal font-semibold" : "text-slate",
                )}
              >
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>
              </span>
            </div>
          );

          return (
            <li
              key={item.step}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "rounded-[3px] border px-2 py-2 sm:px-3 sm:py-2.5 transition-colors",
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
