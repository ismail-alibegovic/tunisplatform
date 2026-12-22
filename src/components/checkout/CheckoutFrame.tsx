"use client";

import { useEffect, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { CheckoutProgress } from "@/components/checkout/CheckoutProgress";
import { buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";

/** A checkout page: the way back, the step, a short title, the form and the trip beside it. */
export function CheckoutFrame({
  step,
  title,
  back,
  backLabel,
  trip,
  children,
}: {
  step: 2 | 3;
  title: string;
  back: string;
  backLabel: string;
  trip: ReactNode;
  children: ReactNode;
}) {
  // The page shows a placeholder first, so it would open slightly scrolled.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="bg-ivory">
      <div className="mx-auto max-w-5xl px-4 pb-6 pt-1 sm:px-6 sm:pt-4 lg:pb-12">
        <div className="flex items-center justify-between gap-3">
          <LocaleLink
            href={back}
            className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-petrol hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
            {backLabel}
          </LocaleLink>
          <CheckoutProgress step={step} />
        </div>
        <h1 className="mb-3 mt-0.5 text-[1.75rem] leading-tight sm:mb-5 sm:text-[2.25rem]">{title}</h1>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start lg:gap-8">
          <div className="lg:sticky lg:top-24 lg:order-2">{trip}</div>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Shown before the saved trip is read, and when there is none. */
export function CheckoutPlaceholder({ loading }: { loading: boolean }) {
  const { messages } = useLocale();
  const copy = messages.checkout;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {loading ? (
        <div className="h-96 animate-pulse rounded-[1.5rem] bg-linen" />
      ) : (
        <EmptyState
          as="h1"
          title={copy.noDraftTitle}
          description={copy.noDraftBody}
          actionLabel={copy.browseToursBtn}
          actionHref="/tours"
          secondaryAction={
            <LocaleLink href="/booking/manage" className={buttonVariants({ variant: "outline", size: "md" })}>
              {messages.booking.manage.lookupBtn}
            </LocaleLink>
          }
        />
      )}
    </div>
  );
}

/** The phone's fixed bar: the amount and the one button that goes on. */
export function CheckoutBar({
  amount,
  note,
  children,
}: {
  amount: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <div
      data-action-bar
      data-testid="mobile-checkout-bar"
      className="fixed inset-x-3 bottom-[calc(var(--bar-bottom)+max(0.5rem,var(--bar-safe)))] z-30 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-[1.25rem] bg-paper px-3.5 py-2.5 shadow-[0_12px_34px_-12px_rgba(4,42,48,0.45)] ring-1 ring-sand lg:hidden"
    >
      <p className="min-w-0 leading-tight">
        <span className="block text-[1.35rem] font-extrabold tracking-[-0.04em] tabular-nums">{amount}</span>
        <span className="block truncate text-[13px] text-slate">{note}</span>
      </p>
      {children}
    </div>
  );
}
