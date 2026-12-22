"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/context/LocaleContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";

/** What the traveller sees once a journey request is stored. */
export function RequestReceipt({
  reference,
  rows,
  onEdit,
  notice,
  children,
}: {
  reference: string;
  rows: (readonly [string, string])[];
  onEdit: () => void;
  /** What happens next, when it differs from a whole journey. */
  notice?: string;
  children?: ReactNode;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).receipt;
  const ref = useRef<HTMLDivElement>(null);

  // The form has just gone, so the reader is taken to what replaced it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-testid="journey-receipt"
      className="scroll-mt-24 rounded-[1.75rem] bg-linen p-5 focus:outline-none sm:p-8"
    >
      <p className="flex items-center gap-2 font-bold text-olive">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.title}
      </p>
      <p className="mt-3 text-[13px] text-slate">{copy.reference}</p>
      <p className="text-[clamp(1.6rem,6vw,2.4rem)] font-extrabold leading-tight tracking-[-0.04em] text-accent">
        {reference}
      </p>
      <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 rounded-2xl bg-paper p-5 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-slate">{label}</dt>
            <dd className="mt-0.5 font-bold leading-snug">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate">
        {notice ?? copy.notice}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="outline" onClick={onEdit}>
          {copy.again}
        </Button>
        {children}
      </div>
    </div>
  );
}
