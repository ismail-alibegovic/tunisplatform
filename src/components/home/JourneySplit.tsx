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
    <section data-testid="home-journey-split" className="page-shell pt-8 sm:pt-10">
      <h2 className="type-display-section">
        <SplitTitle parts={copy.title} />
      </h2>
      <SeasonalOrder className="mt-5 grid gap-3 sm:gap-4 sm:mt-7 md:grid-cols-2 lg:gap-6">
        {sides.map(({ key, image, title, body, main, second }) => (
          <div
            key={key}
            data-side={key}
            className="on-dark relative isolate flex min-h-[11rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-petrol-deep p-5 text-ivory sm:min-h-[16rem] sm:p-7"
          >
            <Image
              src={image.src}
              alt=""
              fill
              sizes="(max-width: 767px) 94vw, 46vw"
              className="-z-20 object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.35)_0%,rgba(4,42,48,0.84)_30%,rgba(4,42,48,0.95)_100%)] sm:bg-[linear-gradient(180deg,rgba(4,42,48,0)_18%,rgba(4,42,48,0.8)_55%,rgba(4,42,48,0.95)_100%)]" />
            <h3 className="text-[clamp(1.6rem,2.8vw,2.4rem)] leading-none tracking-[-0.045em]">
              {title}
            </h3>
            <p className="mt-2 max-w-md leading-snug max-sm:hidden">{body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 max-sm:text-[15px] sm:mt-4 sm:gap-x-6">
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
