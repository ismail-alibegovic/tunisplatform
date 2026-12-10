import { Clock, Info, ShieldCheck } from "lucide-react";
import type { ConfirmationStatus, VerificationStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface VerificationBadgeProps {
  confirmationStatus?: ConfirmationStatus;
  /** Legacy prop kept for backwards compatibility; never displays "Source-verified". */
  status?: VerificationStatus | ConfirmationStatus;
  compact?: boolean;
  className?: string;
}

const CONFIRMATION_META: Record<
  ConfirmationStatus,
  {
    label: string;
    shortLabel: string;
    toneClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  "operator-confirmed": {
    label: "Confirmed by local operator",
    shortLabel: "Confirmed",
    toneClass: "border-olive/35 bg-olive/10 text-olive",
    Icon: ShieldCheck,
  },
  "sample-unconfirmed": {
    label: "Sample · On request (operator confirmation)",
    shortLabel: "Sample · On request",
    toneClass: "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
    Icon: Clock,
  },
  "demo-illustrative": {
    label: "Illustrative demo details",
    shortLabel: "Illustrative demo",
    toneClass: "border-sand bg-linen/80 text-slate",
    Icon: Info,
  },
};

function resolveConfirmationStatus(
  confirmationStatus?: ConfirmationStatus,
  legacyStatus?: VerificationStatus | ConfirmationStatus,
): ConfirmationStatus {
  if (confirmationStatus && confirmationStatus in CONFIRMATION_META) {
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
  const resolved = resolveConfirmationStatus(confirmationStatus, status);
  const meta = CONFIRMATION_META[resolved];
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
