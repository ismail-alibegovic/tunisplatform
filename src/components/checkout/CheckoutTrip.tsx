"use client";

import Image from "next/image";
import { Clock } from "lucide-react";
import { bookingChoiceHref } from "@/components/checkout/checkoutSession";
import type { Checkout } from "@/components/checkout/useCheckout";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import {
  formatDateLocalized,
  formatPartySummary,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getPageCopy } from "@/lib/i18n/pages";
import { tierOf } from "@/lib/inclusions";
import { pickupTimeLine } from "@/lib/pickupDisplay";
import { scheduleSpanText } from "@/lib/pickupTime";
import { getExperienceTierLabel } from "@/lib/terminology";

/** What is being booked and what it costs, on one small card with the way back to change it. */
export function CheckoutTrip({
  draft,
  resolved,
  pricing,
  page,
}: {
  draft: NonNullable<Checkout["draft"]>;
  resolved: NonNullable<Checkout["resolved"]>;
  pricing: NonNullable<Checkout["pricing"]>;
  /** Prefix for test ids: the same card stands on both pages. */
  page: "checkout" | "payment";
}) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).booking;
  const { tour, departureOption, variant } = resolved;
  const photo = tour.images.find((image) => image.isPrimary) ?? tour.images[0];
  const tier = getExperienceTierLabel(variant.tourType, locale);
  const pickup = draft.pickupHotel.trim() ? pickupTimeLine(locale, draft) : null;

  const row = (testId: string, label: string, amount: string, className = "") => (
    <div data-testid={`${page}-${testId}`} className={`flex items-baseline justify-between gap-4 ${className}`}>
      <dt>{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">{amount}</dd>
    </div>
  );

  return (
    <section
      data-testid={`${page}-trip`}
      aria-label={messages.checkout.summaryTitle}
      className="rounded-[1.5rem] bg-linen p-4 sm:p-5"
    >
      <div className="flex gap-3.5">
        {photo && (
          <Image
            src={photo.src}
            alt=""
            width={96}
            height={96}
            sizes="96px"
            className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl object-cover sm:h-24 sm:w-24"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-[1.05rem] font-bold leading-tight tracking-[-0.02em] sm:text-xl">{tour.title}</h2>
            <LocaleLink
              href={bookingChoiceHref(draft, variant)}
              data-testid="checkout-edit"
              className="-my-2.5 inline-flex min-h-11 shrink-0 items-center text-[15px] font-semibold text-accent underline underline-offset-4"
            >
              {tx(locale, "Change", "Zmień")}
            </LocaleLink>
          </div>
          <p className="mt-1 text-[15px] leading-snug">
            {formatDateLocalized(draft.date, locale)}
            <br />
            {formatPartySummary(draft.adults, draft.children, draft.infants, locale)} · {departureOption.cityName}
          </p>
          <p className="text-[13px] leading-snug text-slate">
            {variant.option ? variant.title : tier}
            {" · "}
            {scheduleSpanText(departureOption.schedule.departureTime, departureOption.schedule.returnTime, locale)}
          </p>
        </div>
      </div>

      <InclusionList
        slug={tour.slug}
        tier={tierOf(variant.tourType)}
        locale={locale}
        className="mt-3 border-t border-ink/15 pt-3"
      />

      {pickup && (
        <p
          data-testid={`${page}-summary-pickup-time`}
          className="mt-3 flex gap-2 text-[15px] leading-snug"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-petrol" aria-hidden />
          <span>
            <span className="font-semibold">{pickup}</span>, {draft.pickupHotel}
          </span>
        </p>
      )}

      {/* Said once more before paying: the hotel can follow later. */}
      {page === "payment" && !draft.pickupHotel.trim() && (
        <p className="mt-3 text-[15px] leading-snug">
          {copy.hotel}: {tx(locale, "To be confirmed", "Do potwierdzenia")}
        </p>
      )}

      <dl className="mt-3 space-y-1 border-t border-ink/15 pt-3 text-[15px]">
        {!pricing.isOnRequest && pricing.adultUnitPrice !== null && (pricing.children > 0 || pricing.discount) && (
          <>
            {row(
              "adults-subtotal",
              `${copy.adults}, ${pricing.adults} × ${formatPriceEur(pricing.adultUnitPrice, locale)}`,
              formatPriceEur(pricing.adultSubtotal, locale),
            )}
            {pricing.chargeableChildren > 0 &&
              pricing.childUnitPrice !== null &&
              row(
                "children-subtotal",
                `${copy.children} ${copy.childDiscount}, ${pricing.chargeableChildren} × ${formatPriceEur(pricing.childUnitPrice, locale)}`,
                formatPriceEur(pricing.childSubtotal, locale),
              )}
            {pricing.discount &&
              row(
                "discount-row",
                `${messages.checkout.promo.discountLabel} (${pricing.discount.code})`,
                `−${formatPriceEur(pricing.discount.amount, locale)}`,
                "text-olive",
              )}
          </>
        )}
        <div className="flex items-baseline justify-between gap-4">
          <dt className="font-bold">{messages.tourDetail.bookingPanel.totalLabel}</dt>
          <dd
            data-testid={`${page}-total-price`}
            className={
              pricing.isOnRequest
                ? "text-lg font-extrabold"
                : "text-[1.7rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums"
            }
          >
            {pricing.isOnRequest
              ? messages.terminology.priceOnRequest
              : formatPriceEur(pricing.total, locale)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
