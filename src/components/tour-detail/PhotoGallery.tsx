"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
} from "lucide-react";
import { useScrollLock } from "@/components/ui/useScrollLock";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";
import type { TourImage } from "@/types/domain";

export interface PhotoGalleryProps {
  images: TourImage[];
  tourTitle: string;
}

function subscribeMdQuery(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

function getMdSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
}

function getMdServerSnapshot(): boolean {
  return true;
}

export function PhotoGallery({ images, tourTitle }: PhotoGalleryProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;

  const orderedImages = useMemo(
    () =>
      [...images].sort((a, b) =>
        a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1,
      ),
    [images],
  );

  const isMdUp = useSyncExternalStore(
    subscribeMdQuery,
    getMdSnapshot,
    getMdServerSnapshot,
  );

  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const carouselRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const multiTouchDetected = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const totalCount = orderedImages.length;
  const primaryImage = orderedImages[0];
  const supportingImages = orderedImages.slice(1, 5);
  const currentImage = orderedImages[activeIndex] ?? primaryImage;
  const activeMobileImage = orderedImages[carouselIndex] ?? primaryImage;

  useScrollLock(isLightboxOpen);

  const openAt = useCallback((index: number) => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setActiveIndex(index);
    setIsLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
  }, []);

  const showPrevious = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalCount) % totalCount);
  }, [totalCount]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalCount);
  }, [totalCount]);

  const handleCarouselScroll = useCallback(() => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(totalCount - 1, nextIdx));
    setCarouselIndex(clamped);
  }, [totalCount]);

  const scrollCarouselTo = useCallback(
    (index: number) => {
      const el = carouselRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(totalCount - 1, index));
      el.scrollTo({
        left: clamped * el.clientWidth,
        behavior:
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
      });
      setCarouselIndex(clamped);
    },
    [totalCount],
  );

  useEffect(() => {
    if (!isLightboxOpen) return;

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isLightboxOpen, closeLightbox, showPrevious, showNext]);

  if (!primaryImage) {
    return null;
  }

  return (
    <section
      aria-label={isPl ? "Zdjęcia z wycieczki" : "Excursion photography"}
    >
      {/* Mobile (<768px): Full-bleed swipeable scroll-snap carousel */}
      <div className="sm:-mx-[clamp(1.25rem,3.4vw,3rem)] md:hidden">
        <div className="relative bg-linen max-sm:overflow-hidden max-sm:rounded-[1.5rem] max-sm:shadow-[0_14px_24px_-20px_rgba(4,42,48,0.52)]">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            data-testid="gallery-mobile-carousel"
            role="region"
            aria-roledescription="carousel"
            aria-label={isPl ? `${tourTitle} — zdjęcia` : `${tourTitle} photos`}
            className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden touch-pan-x"
          >
            {orderedImages.map((img, idx) => (
              <div
                key={img.id}
                className="w-full shrink-0 snap-center snap-always"
              >
                <button
                  type="button"
                  onClick={() => openAt(idx)}
                  data-testid={
                    !isMdUp && idx === 0
                      ? "gallery-primary-btn"
                      : `gallery-mobile-slide-${idx}`
                  }
                  aria-label={
                    isPl
                      ? `Otwórz zdjęcie ${idx + 1} z ${totalCount} na pełnym ekranie: ${img.alt}`
                      : `Open photo ${idx + 1} of ${totalCount} in fullscreen: ${img.alt}`
                  }
                  className="relative block aspect-[5/4] sm:aspect-[3/2] w-full overflow-hidden text-left cursor-pointer"
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    priority={idx === 0}
                    loading={idx === 0 ? "eager" : "lazy"}
                    sizes="(max-width: 639px) calc(100vw - 40px), 100vw"
                    className="object-cover"
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Live slide counter pill */}
          <div
            aria-live="polite"
            data-testid="gallery-mobile-counter"
            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-petrol-deep px-3 py-1 tabular-nums text-sm font-semibold text-ivory"
          >
            {carouselIndex + 1} / {totalCount}
          </div>

          {/* Fullscreen trigger badge */}
          <button
            type="button"
            onClick={() => openAt(carouselIndex)}
            data-testid={!isMdUp ? "gallery-view-all-btn" : undefined}
            aria-label={
              isPl
                ? `Zobacz wszystkie zdjęcia (${totalCount}) na pełnym ekranie`
                : `View all ${totalCount} photos in fullscreen`
            }
            className="absolute bottom-2.5 left-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-ivory px-4 text-sm font-bold text-ink max-sm:bg-ivory/95 max-sm:backdrop-blur"
          >
            <Expand className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            <span>{isPl ? "Pełny ekran" : "Fullscreen"}</span>
          </button>
        </div>

        {/* Compact caption + dot progress row */}
        <div className="flex items-center justify-between gap-3 px-[clamp(1.25rem,3.4vw,3rem)] pt-3 max-sm:px-1">
          <p className="min-w-0 text-[13px] leading-snug text-slate">
            {activeMobileImage?.caption ?? tourTitle}
          </p>
          {totalCount > 1 && (
            <div
              className="flex items-center gap-1.5 shrink-0"
              role="tablist"
              aria-label={isPl ? "Slajdy zdjęć" : "Photo slides"}
            >
              {orderedImages.map((img, idx) => {
                const isCurrent = idx === carouselIndex;
                return (
                  <button
                    key={img.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={
                      isPl ? `Przejdź do zdjęcia ${idx + 1}` : `Go to photo ${idx + 1}`
                    }
                    onClick={() => scrollCarouselTo(idx)}
                    className="inline-flex h-6 w-4 items-center justify-center cursor-pointer"
                  >
                    <span
                      className={cn(
                        "block h-1.5 rounded-full transition-all",
                        isCurrent ? "w-4 bg-terracotta" : "w-1.5 bg-sand",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop: one wide photo, the rest beside it */}
      <div className="hidden md:block">
        <div
          className={cn(
            "grid h-[clamp(24rem,42vw,39rem)] gap-3",
            supportingImages.length > 2
              ? "grid-cols-[1.9fr_1fr_0.8fr] grid-rows-2"
              : supportingImages.length > 0
                ? "grid-cols-[1.9fr_1fr] grid-rows-2"
                : "grid-cols-1",
          )}
        >
          {[primaryImage, ...supportingImages].map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => openAt(idx)}
              data-testid={
                idx > 0
                  ? `gallery-thumb-${idx}`
                  : isMdUp
                    ? "gallery-primary-btn"
                    : undefined
              }
              aria-label={
                isPl
                  ? `Otwórz zdjęcie ${idx + 1}: ${img.alt}`
                  : `Open photo ${idx + 1}: ${img.alt}`
              }
              className={cn(
                "group relative cursor-pointer overflow-hidden rounded-[1.25rem] bg-linen",
                idx === 0 && "rounded-[1.75rem]",
                (idx === 0 ||
                  supportingImages.length === 1 ||
                  (supportingImages.length === 3 && idx === 1)) &&
                  "row-span-2",
              )}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                priority={idx === 0}
                sizes={idx === 0 ? "52vw" : "26vw"}
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
              />
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-6">
          <p className="max-w-2xl text-sm text-slate">
            {primaryImage.caption ?? tourTitle}
          </p>
          <button
            type="button"
            onClick={() => openAt(0)}
            data-testid={isMdUp ? "gallery-view-all-btn" : undefined}
            className="min-h-11 shrink-0 cursor-pointer text-[15px] font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {td.viewAllPhotos} ({totalCount})
          </button>
        </div>
      </div>

      {/* Accessible Fullscreen Lightbox (Deep Petrol Night stage) */}
      {isLightboxOpen && currentImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${tourTitle} — ${td.galleryTitle}`}
          data-testid="gallery-lightbox"
          className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-petrol-deep/96 text-ivory"
          onTouchStart={(event) => {
            if (event.touches.length > 1) {
              multiTouchDetected.current = true;
              touchStartX.current = null;
              touchStartY.current = null;
              return;
            }
            multiTouchDetected.current = false;
            touchStartX.current = event.changedTouches[0]?.clientX ?? null;
            touchStartY.current = event.changedTouches[0]?.clientY ?? null;
          }}
          onTouchMove={(event) => {
            if (event.touches.length > 1) {
              multiTouchDetected.current = true;
            }
          }}
          onTouchEnd={(event) => {
            if (multiTouchDetected.current || touchStartX.current === null) {
              touchStartX.current = null;
              touchStartY.current = null;
              return;
            }
            const vvScale = window.visualViewport?.scale ?? 1;
            if (vvScale > 1.05) {
              touchStartX.current = null;
              touchStartY.current = null;
              return;
            }
            const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
            const endY = event.changedTouches[0]?.clientY ?? (touchStartY.current ?? 0);
            const deltaX = endX - touchStartX.current;
            const deltaY = endY - (touchStartY.current ?? endY);
            touchStartX.current = null;
            touchStartY.current = null;

            if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
              if (deltaX > 0) {
                showPrevious();
              } else {
                showNext();
              }
            }
          }}
        >
          {/* Top bar with safe-area top inset */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-aqua/20 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <span
                data-testid="lightbox-counter"
                className="shrink-0 rounded-full bg-petrol px-3 py-1 tabular-nums text-sm text-ivory"
              >
                {activeIndex + 1} / {totalCount}
              </span>
              <span className="truncate font-bold text-ivory">
                {tourTitle}
              </span>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              data-testid="lightbox-close-btn"
              aria-label={td.closeLightbox}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-aqua/40 text-ivory transition-colors hover:bg-ivory hover:text-ink cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Main image stage */}
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-3 sm:px-16"
            style={{ touchAction: "pinch-zoom pan-x pan-y" }}
          >
            {totalCount > 1 && (
              <button
                type="button"
                onClick={showPrevious}
                data-testid="lightbox-prev-btn"
                aria-label={td.previousPhoto}
                className="absolute left-2 sm:left-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-aqua/40 bg-petrol-deep text-ivory transition-colors hover:bg-ivory hover:text-ink cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
              </button>
            )}

            <div className="relative h-full w-full max-w-5xl">
              <Image
                src={currentImage.src}
                alt={currentImage.alt}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {totalCount > 1 && (
              <button
                type="button"
                onClick={showNext}
                data-testid="lightbox-next-btn"
                aria-label={td.nextPhoto}
                className="absolute right-2 sm:right-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-aqua/40 bg-petrol-deep text-ivory transition-colors hover:bg-ivory hover:text-ink cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Caption + thumbnails with safe-area bottom inset */}
          <div className="shrink-0 border-t border-aqua/20 bg-petrol-deep pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
            <div className="mx-auto max-w-5xl">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <p
                  data-testid="lightbox-caption"
                  className="text-sm text-ivory/95 leading-snug line-clamp-2 sm:line-clamp-none"
                >
                  {currentImage.caption || currentImage.alt}
                </p>
                {currentImage.credit && (
                  <p className="tabular-nums text-[13px] text-aqua/85 shrink-0">
                    {isPl ? "Zdjęcie:" : "Photo:"} {currentImage.credit}
                    {currentImage.license ? ` (${currentImage.license})` : ""}
                  </p>
                )}
              </div>

              {totalCount > 1 && (
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {orderedImages.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={
                        isPl ? `Wybierz zdjęcie ${idx + 1}` : `Select photo ${idx + 1}`
                      }
                      className={cn(
                        "relative h-11 w-16 shrink-0 overflow-hidden rounded-lg border transition-opacity cursor-pointer",
                        idx === activeIndex
                          ? "border-terracotta opacity-100 ring-1 ring-terracotta"
                          : "border-aqua/30 opacity-60 hover:opacity-90",
                      )}
                    >
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        loading="lazy"
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
