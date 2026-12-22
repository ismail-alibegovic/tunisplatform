"use client";

import { useMemo, useRef, useState } from "react";
import { AlertCircle, Check, ShieldCheck } from "lucide-react";
import { CheckoutFrame, CheckoutPlaceholder } from "@/components/checkout/CheckoutFrame";
import { getSavedCheckoutCustomer } from "@/components/checkout/checkoutSession";
import { CheckoutTrip } from "@/components/checkout/CheckoutTrip";
import { useCheckout } from "@/components/checkout/useCheckout";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { PaymentMode, Tour } from "@/types/domain";

/** Step 3 of 3: how to pay. A demo, nothing is ever charged. */
export function SimulatedPayment({ tours }: { tours: Tour[] }) {
  const { locale, messages } = useLocale();
  const copy = messages.checkout.paymentPage;
  const { draft, resolved, mode, pricing, isHydrated, updateDraft, book } = useCheckout(tours);
  const customer = useMemo(() => (isHydrated ? getSavedCheckoutCustomer() : null), [isHydrated]);
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const declinedRef = useRef<HTMLDivElement>(null);

  if (!isHydrated || !draft || !resolved || !pricing) {
    return <CheckoutPlaceholder loading={!isHydrated || isProcessing} />;
  }

  const { depositPercentage } = resolved.variant.priceRule;
  const total = pricing.total ?? 0;
  const deposit = Math.round(total * depositPercentage) / 100;
  const options: { mode: PaymentMode; label: string; now: number }[] = [
    ...(depositPercentage > 0 && depositPercentage < 100
      ? [
          {
            mode: "deposit" as const,
            label: `${messages.booking.paymentModes.deposit} (${depositPercentage}%)`,
            now: deposit,
          },
        ]
      : []),
    { mode: "full", label: messages.booking.paymentModes.full, now: total },
    { mode: "pay-later", label: messages.booking.paymentModes.payLater, now: 0 },
  ];

  const choose = (next: PaymentMode) => {
    setDeclined(false);
    setError(null);
    updateDraft({ paymentMode: next });
  };
  const confirm = () => {
    if (!customer) return;
    setError(null);
    setIsProcessing(true);
    try {
      book(customer, mode);
    } catch {
      setError(tx(locale, "Unable to complete simulated booking.", "Nie udało się zapisać rezerwacji podglądowej."));
      setIsProcessing(false);
    }
  };
  const decline = () => {
    setDeclined(true);
    window.requestAnimationFrame(() => declinedRef.current?.focus());
  };

  return (
    <CheckoutFrame
      step={3}
      title={tx(locale, "Choose how to pay", "Wybierz sposób płatności")}
      back="/checkout"
      backLabel={tx(locale, "Back to your details", "Wróć do danych")}
      trip={<CheckoutTrip draft={draft} resolved={resolved} pricing={pricing} page="payment" />}
    >
      <div className="space-y-4">
        {!customer && (
          <div role="alert" className="rounded-2xl bg-terracotta/15 p-4">
            <p className="font-semibold">
              {tx(locale, "Your contact details are missing.", "Brakuje Twoich danych kontaktowych.")}
            </p>
            <LocaleLink href="/checkout" className={buttonVariants({ variant: "petrol", className: "mt-3" })}>
              {tx(locale, "Back to your details", "Wróć do danych")}
            </LocaleLink>
          </div>
        )}

        {declined && (
          <div
            ref={declinedRef}
            role="alert"
            tabIndex={-1}
            data-testid="payment-declined-banner"
            className="rounded-2xl bg-terracotta/15 p-4 focus:outline-none"
          >
            <p className="flex gap-2 font-semibold">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
              {copy.failedNotice}
            </p>
            <Button data-testid="retry-payment-btn" onClick={() => setDeclined(false)} className="mt-3">
              {copy.retryBtn}
            </Button>
          </div>
        )}

        {!pricing.isOnRequest && (
          <div role="radiogroup" aria-label={messages.booking.voucher.paymentMode} className="space-y-2">
            {options.map((option) => {
              const selected = option.mode === mode;
              return (
                <button
                  key={option.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`payment-mode-${option.mode}`}
                  onClick={() => choose(option.mode)}
                  className={cn(
                    "flex min-h-[3.75rem] w-full cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left transition-colors",
                    selected ? "border-petrol bg-paper" : "border-ink/15 hover:border-ink/50",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2",
                      selected ? "border-petrol bg-petrol text-ivory" : "border-ink/25",
                    )}
                  >
                    {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 text-[15px] font-semibold leading-tight">{option.label}</span>
                  <span className="shrink-0 text-right leading-tight">
                    <span className="block text-lg font-extrabold tracking-[-0.03em] tabular-nums">
                      {formatPriceEur(option.now, locale)}
                    </span>
                    <span className="block text-[13px] text-slate">{tx(locale, "now", "teraz")}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p data-testid="demo-payment-notice" className="flex gap-2 text-[13px] leading-snug text-slate">
          <ShieldCheck className="h-4 w-4 shrink-0 text-petrol" aria-hidden />
          {copy.demoNotice}
        </p>
        {error && (
          <p role="alert" className="text-sm font-semibold text-accent">
            {error}
          </p>
        )}

        {!declined && (
          <>
            <Button
              size="lg"
              data-testid="simulate-payment-success"
              disabled={!customer || isProcessing}
              onClick={confirm}
              className="w-full"
            >
              {isProcessing ? copy.processing : copy.simulateSuccessBtn}
            </Button>
            {mode !== "pay-later" && (
              <button
                type="button"
                data-testid="simulate-payment-decline"
                disabled={!customer || isProcessing}
                onClick={decline}
                className="mx-auto block min-h-11 cursor-pointer text-[13px] text-slate underline underline-offset-4 hover:text-ink"
              >
                {copy.simulateFailureBtn}
              </button>
            )}
          </>
        )}
      </div>
    </CheckoutFrame>
  );
}
