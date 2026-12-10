"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TourImage } from "@/types/domain";

export interface PhotoGalleryProps {
  images: TourImage[];
  tourTitle: string;
}

export function PhotoGallery({ images, tourTitle }: PhotoGalleryProps) {
  const orderedImages = [...images].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1,
  );

  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const totalCount = orderedImages.length;
  const primaryImage = orderedImages[0];
  const supportingImages = orderedImages.slice(1, 5);
  const currentImage = orderedImages[activeIndex] ?? primaryImage;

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

  useEffect(() => {
    if (!isLightboxOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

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
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isLightboxOpen, closeLightbox, showPrevious, showNext]);

  if (!primaryImage) {
    return null;
  }

  return (
    <section aria-label="Excursion photography">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
        {/* Primary editorial image */}
        <div
          className={cn(
            "relative overflow-hidden rounded-[4px] border border-sand bg-linen",
            supportingImages.length > 0 ? "md:col-span-7 lg:col-span-8" : "md:col-span-12",
          )}
        >
          <button
            type="button"
            onClick={() => openAt(0)}
            data-testid="gallery-primary-btn"
            aria-label={`Open photo gallery: ${primaryImage.alt}`}
            className="group relative block aspect-[16/10] w-full overflow-hidden text-left cursor-pointer"
          >
            <Image
              src={primaryImage.src}
              alt={primaryImage.alt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 66vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-charcoal/45 to-transparent" />
            <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-[3px] border border-sand/80 bg-ivory/92 px-2.5 py-1 text-xs font-medium text-charcoal">
              <Expand className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>View full frame</span>
            </span>
          </button>
        </div>

        {/* Supporting thumbnails grid */}
        {supportingImages.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 md:col-span-5 lg:col-span-4">
            {supportingImages.map((img, idx) => {
              const globalIdx = idx + 1;
              const isLastVisible = idx === supportingImages.length - 1;
              return (
                <div
                  key={img.id}
                  className="relative overflow-hidden rounded-[4px] border border-sand bg-linen"
                >
                  <button
                    type="button"
                    onClick={() => openAt(globalIdx)}
                    data-testid={`gallery-thumb-${globalIdx}`}
                    aria-label={`View photo ${globalIdx + 1}: ${img.alt}`}
                    className="group relative block aspect-[4/3] h-full w-full overflow-hidden cursor-pointer"
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      sizes="(max-width: 768px) 50vw, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {isLastVisible && totalCount > 5 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-charcoal/50 text-xs font-semibold tracking-[0.06em] text-ivory uppercase">
                        +{totalCount - 5} more
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Trigger bar below bento */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate">
          {primaryImage.caption ?? tourTitle}
        </p>
        <button
          type="button"
          onClick={() => openAt(0)}
          data-testid="gallery-view-all-btn"
          className="inline-flex items-center gap-2 rounded-[3px] border border-sand bg-linen px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-charcoal transition-colors hover:border-charcoal/35 hover:bg-linen-deep cursor-pointer"
        >
          <Camera className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
          <span>View all photos ({totalCount})</span>
        </button>
      </div>

      {/* Accessible Fullscreen Lightbox */}
      {isLightboxOpen && currentImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${tourTitle} photo gallery`}
          data-testid="gallery-lightbox"
          className="fixed inset-0 z-50 flex flex-col bg-charcoal/95 text-ivory"
          onTouchStart={(event) => {
            touchStartX.current = event.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
            const deltaX = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(deltaX) > 45) {
              if (deltaX > 0) {
                showPrevious();
              } else {
                showNext();
              }
            }
          }}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4 border-b border-ivory/15 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <span
                data-testid="lightbox-counter"
                className="rounded-[2px] border border-ivory/25 bg-ivory/10 px-2.5 py-0.5 font-mono text-xs tracking-[0.08em] text-ivory"
              >
                {activeIndex + 1} / {totalCount}
              </span>
              <span className="truncate text-sm font-medium text-ivory/90">
                {tourTitle}
              </span>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              data-testid="lightbox-close-btn"
              aria-label="Close photo gallery"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-ivory/25 bg-ivory/10 text-ivory transition-colors hover:bg-ivory/20 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Main image stage */}
          <div className="relative flex flex-1 items-center justify-center px-4 py-4 sm:px-14">
            <button
              type="button"
              onClick={showPrevious}
              data-testid="lightbox-prev-btn"
              aria-label="Previous photo"
              className="absolute left-3 sm:left-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-ivory/25 bg-charcoal/80 text-ivory transition-colors hover:bg-ivory hover:text-charcoal cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <div className="relative h-full max-h-[68vh] w-full max-w-5xl">
              <Image
                src={currentImage.src}
                alt={currentImage.alt}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <button
              type="button"
              onClick={showNext}
              data-testid="lightbox-next-btn"
              aria-label="Next photo"
              className="absolute right-3 sm:right-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-ivory/25 bg-charcoal/80 text-ivory transition-colors hover:bg-ivory hover:text-charcoal cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Caption + thumbnails */}
          <div className="border-t border-ivory/15 bg-charcoal/90 px-4 py-3.5 sm:px-6">
            <div className="mx-auto max-w-5xl">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <p
                  data-testid="lightbox-caption"
                  className="text-sm text-ivory/95 leading-snug"
                >
                  {currentImage.caption || currentImage.alt}
                </p>
                {currentImage.credit && (
                  <p className="text-xs text-ivory/65 shrink-0">
                    Photo: {currentImage.credit}
                    {currentImage.license ? ` (${currentImage.license})` : ""}
                  </p>
                )}
              </div>

              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {orderedImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select photo ${idx + 1}`}
                    className={cn(
                      "relative h-12 w-16 shrink-0 overflow-hidden rounded-[2px] border transition-opacity cursor-pointer",
                      idx === activeIndex
                        ? "border-terracotta opacity-100 ring-1 ring-terracotta"
                        : "border-ivory/25 opacity-60 hover:opacity-90",
                    )}
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
