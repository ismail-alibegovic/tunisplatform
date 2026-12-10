import { Clock, Info, ShieldCheck } from "lucide-react";
import type { VerificationStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface VerificationBadgeProps {
  status: VerificationStatus;
  compact?: boolean;
  className?: string;
}

const STATUS_META: Record<
  VerificationStatus,
  {
    label: string;
    shortLabel: string;
    toneClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  "source-verified": {
    label: "Source-verified itinerary",
    shortLabel: "Source-verified",
    toneClass: "border-olive/35 bg-olive/10 text-olive",
    Icon: ShieldCheck,
  },
  "inferred-demo": {
    label: "Demo illustrative details",
    shortLabel: "Demo illustrative",
    toneClass: "border-sand bg-linen text-slate",
    Icon: Info,
  },
  "requires-client-confirmation": {
    label: "On request · Operator confirmation",
    shortLabel: "On request",
    toneClass: "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
    Icon: Clock,
  },
};

export function VerificationBadge({
  status,
  compact = false,
  className,
}: VerificationBadgeProps) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-[11px] font-medium tracking-[0.03em]",
        meta.toneClass,
        className,
      )}
      title={meta.label}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
