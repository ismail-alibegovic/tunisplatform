"use client";

import { Heart } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { cn } from "@/lib/utils";
import { tx } from "@/lib/i18n/catalog";

export interface SaveButtonProps {
  slug: string;
  /** A circuit is saved with the excursions, under its own slug. */
  itemType?: "tour" | "collection" | "circuit";
  itemTitle?: string;
  showLabel?: boolean;
  variant?: "overlay" | "outline" | "ghost";
  className?: string;
}

export function SaveButton({
  slug,
  itemType = "tour",
  itemTitle,
  showLabel = false,
  variant = "overlay",
  className,
}: SaveButtonProps) {
  const { locale, messages } = useLocale();
  const {
    isTourSaved,
    toggleSaveTour,
    isCollectionSaved,
    toggleSaveCollection,
    isHydrated,
  } = useTravelPreferences();

  const saved = isHydrated
    ? itemType === "collection"
      ? isCollectionSaved(slug)
      : isTourSaved(slug)
    : false;

  const handleToggle = () => {
    if (itemType === "collection") {
      toggleSaveCollection(slug);
    } else {
      toggleSaveTour(slug);
    }
  };

  const fallbackTarget =
    itemType === "collection"
      ? tx(locale, "this collection", "tę kolekcję")
      : itemType === "circuit"
        ? tx(locale, "this circuit", "ten objazd")
        : tx(locale, "this tour", "tę wycieczkę");
  const targetName = itemTitle ? itemTitle : fallbackTarget;
  const ariaLabel = saved
    ? tx(locale, "Remove {0} from saved list", "Usuń {0} z zapisanych", targetName)
    : tx(locale, "Save {0} to wishlist", "Zapisz {0} na liście", targetName);

  const variantClasses =
    variant === "overlay"
      ? "bg-ivory text-ink shadow-[0_4px_14px_-6px_rgba(4,42,48,0.5)] hover:bg-white"
      : variant === "outline"
        ? "border border-sand bg-ivory text-ink hover:bg-linen"
        : "border border-transparent bg-transparent text-ink hover:bg-linen";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        handleToggle();
      }}
      aria-pressed={saved}
      aria-label={ariaLabel}
      className={cn(
        "group/save inline-flex items-center justify-center gap-1.5 rounded-full transition-colors cursor-pointer",
        showLabel
          ? "min-h-11 md:min-h-0 px-3.5 py-2 md:px-3 md:py-1.5 text-xs font-semibold"
          : "h-11 w-11 lg:h-10 lg:w-10",
        variantClasses,
        saved && "text-accent",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-[1.15rem] w-[1.15rem] shrink-0 transition-[color,scale] duration-200 motion-safe:group-active/save:scale-125",
          saved ? "fill-terracotta text-accent" : "text-ink",
        )}
        strokeWidth={2}
      />
      {showLabel && (
        <span>{saved ? messages.common.saved : messages.common.save}</span>
      )}
    </button>
  );
}
