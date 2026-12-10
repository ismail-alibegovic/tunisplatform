"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useScrollLock } from "@/components/ui/useScrollLock";
import { cn } from "@/lib/utils";

export type BottomSheetVariant = "sheet" | "fullscreen";

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Sticky bottom bar inside the sheet (respects safe-area bottom inset). */
  footer?: ReactNode;
  /** "sheet" slides up from the bottom on mobile; "fullscreen" fills 100dvh. */
  variant?: BottomSheetVariant;
  /** Controls max-width when displayed on larger viewports. */
  size?: "md" | "lg" | "xl";
  /** Renders the editorial top drag handle bar (defaults to true for sheet). */
  showHandle?: boolean;
  closeLabel?: string;
  className?: string;
  contentClassName?: string;
  dataTestId?: string;
}

const SIZE_CLASSES: Record<NonNullable<BottomSheetProps["size"]>, string> = {
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "sheet",
  size = "md",
  showHandle,
  closeLabel = "Close panel",
  className,
  contentClassName,
  dataTestId,
}: BottomSheetProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  useScrollLock(isOpen);
  useFocusTrap(panelRef, isOpen, { onEscape: onClose });

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      setViewportHeight(Math.round(vv.height));
    };

    update();
    vv.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      setViewportHeight(null);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isFullscreen =
    variant === "fullscreen" ||
    (viewportHeight !== null && viewportHeight <= 460);
  const shouldShowHandle = showHandle ?? !isFullscreen;

  const panelMaxHeightStyle =
    viewportHeight !== null
      ? {
          maxHeight: isFullscreen
            ? `${viewportHeight}px`
            : `${Math.max(280, Math.round(viewportHeight * 0.92))}px`,
        }
      : undefined;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex",
        isFullscreen
          ? "items-stretch justify-center p-0"
          : "items-end justify-center sm:items-center sm:p-6",
      )}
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
        style={panelMaxHeightStyle}
        className={cn(
          "relative z-10 flex w-full flex-col bg-ivory text-charcoal focus:outline-none border-sand",
          isFullscreen
            ? "h-[100dvh] max-h-[100dvh] rounded-none border-0 pt-safe"
            : cn(
                "max-h-[92dvh] rounded-t-[12px] border-t border-x sm:max-h-[88dvh] sm:rounded-[4px] sm:border",
                SIZE_CLASSES[size],
              ),
          className,
        )}
      >
        {shouldShowHandle && (
          <div
            className="flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden"
            aria-hidden="true"
          >
            <span className="h-1 w-10 rounded-full bg-sand" />
          </div>
        )}

        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-sand px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-serif text-lg sm:text-xl font-medium leading-snug text-charcoal"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-0.5 text-sm text-slate leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal transition-colors hover:bg-linen cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5",
            !footer && "pb-safe-plus",
            contentClassName,
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-sand bg-ivory px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
