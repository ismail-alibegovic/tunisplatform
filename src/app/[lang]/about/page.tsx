import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { GuideCard } from "@/components/about/GuideCard";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getGuides } from "@/lib/data";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getSiteCopy } from "@/lib/i18n/site";
import { getPhotoLookup } from "@/lib/photos";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").about;
  return {
    alternates: localeAlternates(lang, "/about"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

export default async function AboutPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).about;
  const team = getSiteCopy(lang).team;
  const [guides, photo] = await Promise.all([
    getGuides(),
    getPhotoLookup(lang),
  ]);
  const hero = photo("monastir-from-ribat-tower");
  const second = photo("kairouan-mosque-courtyard");

  return (
    <>
      <header className="page-shell pt-10 sm:pt-11">
        <h1 className="type-display-page max-w-[62rem]">
          <SplitTitle parts={copy.title} />
        </h1>
        <div className="mt-8 grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.9fr_1fr]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-linen lg:aspect-[16/9]">
            <Image
              src={hero.src}
              alt={hero.alt}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 62vw"
              className="object-cover"
            />
          </div>
          <p className="max-w-md text-xl leading-relaxed">{copy.body}</p>
        </div>
      </header>

      <section className="page-shell grid gap-x-16 gap-y-8 py-11 sm:py-18 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="text-[clamp(6rem,17vw,15rem)] font-extrabold leading-[0.8] tracking-[-0.08em] text-terracotta">
            {team.big}
          </p>
          <p className="mt-4 font-serif text-[clamp(1.9rem,3.6vw,3.2rem)] italic leading-none tracking-[-0.02em]">
            {team.title}
          </p>
        </div>
        <div className="lg:pt-4">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.storyTitle} />
          </h2>
          <div className="mt-6 max-w-xl space-y-4 text-lg leading-relaxed">
            {copy.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <section id="guides" className="scroll-mt-16 bg-linen py-9 sm:py-16">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.guidesTitle} />
          </h2>
          <h3 className="sr-only">{team.guides}</h3>
          <div className="mt-8 grid gap-x-12 gap-y-8 xl:grid-cols-2">
            {guides.map((guide) => (
              <GuideCard key={guide.id} guide={guide} locale={lang} size="lg" />
            ))}
          </div>
          <p className="mt-8 max-w-xl text-[15px]">{team.note}</p>
        </div>
      </section>

      <section className="page-shell grid gap-x-16 gap-y-10 py-11 sm:py-16 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 className="type-display-section">
            <SplitTitle parts={copy.howTitle} />
          </h2>
          <dl className="mt-9 border-t border-ink/15">
            {copy.how.map(([title, body]) => (
              <div
                key={title}
                className="grid gap-x-8 gap-y-1 border-b border-ink/10 py-5 sm:grid-cols-[14rem_1fr]"
              >
                <dt className="text-lg font-extrabold leading-snug tracking-[-0.02em]">
                  {title}
                </dt>
                <dd className="leading-relaxed text-slate">{body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 font-semibold">
            {getLocalizedDepartureHubs(lang)
              .map((hub) => hub.name)
              .join(", ")}
          </p>
        </div>
        <div className="overflow-hidden rounded-[1.5rem] relative hidden aspect-[4/5] bg-linen lg:block">
          <Image
            src={second.src}
            alt={second.alt}
            fill
            sizes="40vw"
            className="object-cover"
          />
        </div>
      </section>

      <section className="page-shell pb-11 sm:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-8 rounded-[1.75rem] bg-aqua p-7 sm:p-12">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.planTitle} />
          </h2>
          <div className="flex flex-wrap gap-3">
            <LocaleLink
              href="/contact"
              className={buttonVariants({ variant: "petrol", size: "lg" })}
            >
              {copy.planCta}
            </LocaleLink>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "border-ink",
              })}
            >
              {copy.browse}
            </LocaleLink>
          </div>
        </div>
      </section>
    </>
  );
}
