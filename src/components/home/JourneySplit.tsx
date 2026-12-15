import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SeasonalOrder } from "@/components/home/SeasonalOrder";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale } from "@/config/locales";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import type { Photo } from "@/lib/photos";

/** The two kinds of trip: days out from a hotel, or a journey across the country. */
export function JourneySplit({
  locale,
  photo,
}: {
  locale: ActiveLocale;
  photo: (id: string) => Photo;
}) {
  const copy = getJourneysCopy(locale).split;
  const sides = [
    {
      key: "hotel",
      image: photo("monastir-coast"),
      title: copy.hotelTitle,
      body: copy.hotelBody,
      main: { href: "/tours", label: copy.hotelCta },
      second: { href: "/build-your-trip", label: copy.hotelPlan },
    },
    {
      key: "journey",
      image: photo("chenini-village"),
      title: copy.journeyTitle,
      body: copy.journeyBody,
      main: { href: "/circuits", label: copy.journeyCta },
      second: { href: "/tailor-made", label: copy.journeyPlan },
    },
  ];
  return (
    <section data-testid="home-journey-split" className="page-shell pt-14 sm:pt-24">
      <h2 className="type-display-section">
        <SplitTitle parts={copy.title} />
      </h2>
      <SeasonalOrder className="mt-7 grid gap-4 sm:mt-10 md:grid-cols-2 lg:gap-6">
        {sides.map(({ key, image, title, body, main, second }) => (
          <div
            key={key}
            data-side={key}
            className="on-dark relative isolate flex min-h-[27rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-petrol-deep p-5 text-ivory sm:min-h-[34rem] sm:p-8"
          >
            <Image
              src={image.src}
              alt=""
              fill
              sizes="(max-width: 767px) 94vw, 46vw"
              className="-z-20 object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0)_22%,rgba(4,42,48,0.92)_84%)]" />
            <h3 className="text-[clamp(1.9rem,3.4vw,3rem)] leading-none tracking-[-0.045em]">
              {title}
            </h3>
            <p className="mt-3 max-w-md leading-relaxed">{body}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <LocaleLink
                href={main.href}
                className={buttonVariants({ size: "lg" })}
              >
                {main.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LocaleLink>
              <LocaleLink
                href={second.href}
                className="inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
              >
                {second.label}
              </LocaleLink>
            </div>
          </div>
        ))}
      </SeasonalOrder>
    </section>
  );
}
