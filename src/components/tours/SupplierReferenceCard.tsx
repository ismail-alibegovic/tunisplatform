import { ArrowRight, Compass } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { SupplierReferenceCardData } from "@/lib/supplierCatalogue";
import { cn } from "@/lib/utils";

export function SupplierReferenceCard({
  card,
  className,
}: {
  card: SupplierReferenceCardData;
  className?: string;
}) {
  const link = "inline-flex min-h-11 w-fit items-center gap-2 font-bold underline decoration-terracotta underline-offset-4";
  return (
    <article
      id={card.cardId}
      data-testid="supplier-card"
      data-card-id={card.cardId}
      data-source-id={card.sourceId}
      data-linked={Boolean(card.href)}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border border-ink/15 bg-linen/35 p-5 sm:p-6", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3 text-slate">
        <Compass size={22} aria-hidden="true" />
        {!card.href && <span data-testid="supplier-on-request" className="rounded-full border border-ink/15 px-3 py-1 text-sm font-bold">{card.requestLabel}</span>}
      </div>
      <h4 lang="en" className="mt-4 break-words text-[clamp(1.2rem,2.2vw,1.7rem)] font-extrabold leading-tight tracking-tight">{card.title}</h4>
      <p className="mb-3 mt-2 text-[15px] text-slate">
        {card.departureLabel}: {card.departure} · <span lang="en">{card.duration}</span>
      </p>
      <div className="mt-auto">
        {card.href ? (
          <LocaleLink href={card.href} className={link}>{card.detailsLabel}<ArrowRight size={17} aria-hidden="true" /></LocaleLink>
        ) : (
          <a href={card.sourceUrl} className={link} data-testid="supplier-source">{card.sourceLabel}<ArrowRight size={17} aria-hidden="true" /></a>
        )}
      </div>
    </article>
  );
}
