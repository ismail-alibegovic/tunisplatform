"use client";

import { Clock, Info, ShieldCheck } from "lucide-react";
import type { ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";
import type { ConfirmationStatus, VerificationStatus } from "@/types/domain";

export interface VerificationBadgeProps {
  confirmationStatus?: ConfirmationStatus;
  /** Legacy prop kept for backwards compatibility; never displays "Source-verified". */
  status?: VerificationStatus | ConfirmationStatus;
  compact?: boolean;
  className?: string;
}

const CONFIRMATION_META_BY_LOCALE: Record<
  ActiveLocale,
  Record<
    ConfirmationStatus,
    {
      label: string;
      shortLabel: string;
      toneClass: string;
      Icon: typeof ShieldCheck;
    }
  >
> = {
  en: {
    "operator-confirmed": {
      label: "Confirmed by local operator",
      shortLabel: "Confirmed",
      toneClass: "border-olive/35 bg-olive/10 text-olive",
      Icon: ShieldCheck,
    },
    "sample-unconfirmed": {
      label: "Sample · On request (operator confirmation)",
      shortLabel: "Sample · On request",
      toneClass:
        "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
      Icon: Clock,
    },
    "demo-illustrative": {
      label: "Illustrative demo details",
      shortLabel: "Illustrative demo",
      toneClass: "border-sand bg-linen/80 text-slate",
      Icon: Info,
    },
  },
  pl: {
    "operator-confirmed": {
      label: "Potwierdzone przez lokalnego organizatora",
      shortLabel: "Potwierdzone",
      toneClass: "border-olive/35 bg-olive/10 text-olive",
      Icon: ShieldCheck,
    },
    "sample-unconfirmed": {
      label: "Przykład · Na zapytanie (potwierdzenie organizatora)",
      shortLabel: "Przykład · Na zapytanie",
      toneClass:
        "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
      Icon: Clock,
    },
    "demo-illustrative": {
      label: "Dane poglądowe (tryb podglądu)",
      shortLabel: "Dane poglądowe",
      toneClass: "border-sand bg-linen/80 text-slate",
      Icon: Info,
    },
  },
};

function resolveConfirmationStatus(
  confirmationStatus?: ConfirmationStatus,
  legacyStatus?: VerificationStatus | ConfirmationStatus,
): ConfirmationStatus {
  if (
    confirmationStatus === "operator-confirmed" ||
    confirmationStatus === "sample-unconfirmed" ||
    confirmationStatus === "demo-illustrative"
  ) {
    return confirmationStatus;
  }
  if (legacyStatus === "operator-confirmed") {
    return "operator-confirmed";
  }
  if (
    legacyStatus === "sample-unconfirmed" ||
    legacyStatus === "requires-client-confirmation"
  ) {
    return "sample-unconfirmed";
  }
  // Legacy "source-verified" and "inferred-demo" both map honestly to "demo-illustrative"
  return "demo-illustrative";
}

export function VerificationBadge({
  confirmationStatus,
  status,
  compact = false,
  className,
}: VerificationBadgeProps) {
  const { locale } = useLocale();
  const resolved = resolveConfirmationStatus(confirmationStatus, status);
  const meta =
    CONFIRMATION_META_BY_LOCALE[locale]?.[resolved] ??
    CONFIRMATION_META_BY_LOCALE.en[resolved];
  const Icon = meta.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-[11px] font-medium tracking-[0.02em]",
        meta.toneClass,
        className,
      )}
      title={meta.label}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={1.75} />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
