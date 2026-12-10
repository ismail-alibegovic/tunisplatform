"use client";

import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useScrollLock } from "@/components/ui/useScrollLock";
import { cn } from "@/lib/utils";

export type ModalVariant = "dialog" | "sheet" | "fullscreen";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: ModalVariant;
  size?: "md" | "lg" | "xl";
  className?: string;
  contentClassName?: string;
  dataTestId?: string;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps["size"]>, string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "dialog",
  size = "md",
  className,
  contentClassName,
  dataTestId,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  const isDialog = variant === "dialog";
  useScrollLock(isOpen && isDialog);
  useFocusTrap(panelRef, isOpen && isDialog, { onEscape: onClose });

  if (!isOpen) return null;

  if (variant === "sheet" || variant === "fullscreen") {
    return (
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        description={description}
        footer={footer}
        variant={variant}
        size={size}
        className={className}
        contentClassName={contentClassName}
        dataTestId={dataTestId}
      >
        {children}
      </BottomSheet>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-charcoal/55 transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        data-testid={dataTestId}
        tabIndex={-1}
        className={cn(
          "relative z-10 flex w-full max-h-[92dvh] sm:max-h-[90dvh] flex-col rounded-t-[12px] sm:rounded-[4px] border border-sand bg-ivory text-charcoal focus:outline-none",
          SIZE_CLASSES[size],
          className,
        )}
      >
        <div
          className="flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden"
          aria-hidden="true"
        >
          <span className="h-1 w-10 rounded-full bg-sand" />
        </div>

        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-sand px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-serif text-xl sm:text-2xl font-medium text-charcoal"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-sm text-slate leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal transition-colors hover:bg-linen cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6",
            !footer && "pb-safe-plus",
            contentClassName,
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-sand bg-ivory px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
