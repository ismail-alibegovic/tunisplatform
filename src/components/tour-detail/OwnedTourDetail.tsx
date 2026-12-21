import Image from "next/image";
import { ArrowLeft, ArrowRight, Clock3, MapPin } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { buttonVariants } from "@/components/ui/Button";
import type { ActiveLocale } from "@/config/locales";
import { getOwnedOffer, independentSlug, makeOwnedCard } from "@/lib/supplierCatalogue";
import { supplierCatalogueCopy } from "@/lib/ownedOfferPresentation";

export function OwnedTourDetail({ offer, locale }: { offer: NonNullable<ReturnType<typeof getOwnedOffer>>; locale: ActiveLocale }) {
  const card = makeOwnedCard({ ...offer, cardId: offer.id }, locale);
  const [estimate, , request, departure, duration, highlights, included, excluded, notice, , , back, onRequest] = supplierCatalogueCopy[locale];
  const city = card.cities.length === 1 ? `&city=${card.cities[0]}` : "";
  const inquiry = `/contact?topic=excursion-question&tour=${independentSlug(offer.id)}${city}`;
  return (
    <article className="page-shell pb-24 pt-8 sm:pt-14" data-testid="adaymore-owned-tour">
      <LocaleLink href="/tours" className="inline-flex min-h-11 items-center gap-2 font-semibold text-slate">
        <ArrowLeft size={18} aria-hidden="true" />{back}
      </LocaleLink>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:items-start lg:gap-16">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-accent">Adaymore</p>
          <h1 lang={locale === "bs" ? "bs" : "en"} className="type-display-page max-w-4xl">{card.title}</h1>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-ink/10 py-4">
            <div className="flex gap-2"><MapPin size={19} aria-hidden="true" /><dt className="font-semibold">{departure}:</dt><dd>{card.departure}</dd></div>
            <div className="flex gap-2"><Clock3 size={19} aria-hidden="true" /><dt className="font-semibold">{duration}:</dt><dd>{card.duration}</dd></div>
          </dl>
        </div>
        <aside className="rounded-[1.75rem] bg-linen p-6 sm:p-8">
          {card.price && <p data-testid="owned-estimate" className="text-sm text-slate">
            {estimate}<strong className="my-1 block text-4xl text-ink">{card.price}</strong>{card.unit}
          </p>}
          <LocaleLink href={inquiry} data-testid="owned-inquiry" className={buttonVariants({ variant: "petrol", size: "lg", className: "mt-4 w-full justify-between" })}>
            {request}<ArrowRight size={18} aria-hidden="true" />
          </LocaleLink>
          <p className="mt-3 text-sm leading-relaxed text-slate">{notice}</p>
        </aside>
      </div>
      {card.cover && <figure className="mt-9 overflow-hidden rounded-xl">
        <div className="relative aspect-[16/8] max-h-[34rem] bg-linen">
          <Image src={card.cover.src} alt={card.cover.alt} fill sizes="(max-width: 1280px) 100vw, 1280px" preload className="object-cover" />
        </div>
      </figure>}
      <div className="mt-9 grid gap-8 md:grid-cols-3">
        {([ [highlights, offer.stops], [included, offer.included], [excluded, offer.excluded] ] as const).map(([label, entries]) => entries.length ? (
          <section key={label} className="border-t border-ink/15 pt-4">
            <h2 className="mb-3 text-xl font-bold">{label}</h2>
            <ul lang="en" className="list-disc space-y-1 pl-5 text-slate">{entries.map((entry) => <li key={entry}>{entry[0].toUpperCase() + entry.slice(1)}</li>)}</ul>
          </section>
        ) : null)}
        {!offer.included.length && <p className="border-t border-ink/15 pt-4 text-slate">{onRequest}</p>}
      </div>
    </article>
  );
}
