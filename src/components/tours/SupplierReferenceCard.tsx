"use client";

import Image from "next/image";
import { ArrowRight, Compass } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { supplierCatalogueCopy, type SupplierReferenceCardData } from "@/lib/ownedOfferPresentation";
import { cn } from "@/lib/utils";

export function SupplierReferenceCard({ card, className }: { card: SupplierReferenceCardData; className?: string }) {
  const { locale } = useLocale();
  const [price, details, request, departure] = supplierCatalogueCopy[locale];
  return (
    <article id={card.cardId} data-testid="supplier-card" data-card-id={card.cardId} data-source-id={card.sourceId}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border border-ink/15 bg-linen/35", className)}>
      {card.cover ? <div className="relative aspect-[16/9] overflow-hidden bg-linen">
        <Image src={card.cover.src} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 35vw" className="object-cover" />
      </div> : null}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
      {!card.cover && <Compass size={22} aria-hidden="true" className="text-slate" />}
      <h3 lang={locale === "bs" ? "bs" : "en"} className="mt-4 break-words text-[clamp(1.2rem,2.2vw,1.7rem)] font-extrabold leading-tight tracking-tight">{card.title}</h3>
      <p className="mb-3 mt-2 text-[15px] text-slate">{departure}: {card.departure} · <span>{card.duration}</span></p>
      <p className="mb-3 text-sm text-slate" data-testid="adaymore-proposed-price">
        {card.price ? <>{price} <strong className="text-ink">{card.price}</strong> {card.unit}</> : request}
      </p>
      <div className="mt-auto">
        <LocaleLink href={card.href} data-testid="supplier-tour" className="inline-flex min-h-11 w-fit items-center gap-2 font-bold underline decoration-terracotta underline-offset-4">
          {details}<ArrowRight size={17} aria-hidden="true" />
        </LocaleLink>
      </div>
      </div>
    </article>
  );
}
