import type { Metadata } from "next";
import {
  FaqPageClient,
  type FaqCategoryGroup,
} from "@/components/faq/FaqPageClient";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getLocalizedEditorial } from "@/lib/localizeData";

interface EditorialFaqData {
  badge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  ctaLabel?: string;
  groups?: FaqCategoryGroup[];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.faq.title,
    description: messages.faq.subtitle,
    robots: { index: false, follow: false },
  };
}

const EN_FAQ_GROUPS: FaqCategoryGroup[] = [
  {
    id: "booking-pricing",
    title: "Booking & Pricing",
    description:
      "How Standard per-person rates, VIP per-vehicle/boat rates, promo codes, deposits, and on-request quotes work.",
    items: [
      {
        question:
          "What is the difference between per-person, per-vehicle/per-group, and on-request pricing?",
        answer:
          "Standard small-group excursions are priced per adult and per child (often with free entry for young children under the listed age). VIP Option vehicles and whole-boat charters are priced at one flat rate up to the listed passenger capacity — adding travellers within that cap does not multiply the base price. Experiences marked 'Price on request' are quoted individually by the local operator.",
      },
      {
        question: "Why do prices vary slightly depending on my departure city?",
        answer:
          "Transfer distance and motorway tolls differ across our six departure cities. For example, reaching El Jem from Mahdia or Monastir takes under an hour, whereas departing from Hammamet or Tunis involves a longer A1 motorway transfer. Selecting your departure city updates starting prices accordingly.",
      },
      {
        question: "Are real payments charged on this preview platform?",
        answer:
          "No. adaymore is a preview platform prepared for local Tunisian operations. Booking, quote, and transfer forms save locally in your browser so you can test the full experience — no real payment is processed and no email or reservation is sent to the operator.",
      },
    ],
  },
  {
    id: "seasons-availability",
    title: "Seasons & Availability",
    description:
      "Summer coastal schedules, autumn-to-spring travel, and illustrative seasonal calendars.",
    items: [
      {
        question: "Which excursions run in autumn, winter, and spring?",
        answer:
          "Cultural heritage tours (El Jem, Kairouan, Tunis, Carthage, Dougga), countryside hikes in Zaghouan, family parks, and 2-day Sahara journeys operate year-round and are especially comfortable during the milder temperatures of autumn, winter, and spring.",
      },
      {
        question: "Are Kuriat Islands and sea trips available year-round?",
        answer:
          "Most coastal swimming and boat excursions — including Kuriat Islands yachts, catamarans, and shallow-water family boats — are modelled for the warm sailing season (generally April/May through October) and do not operate in winter. Seasonal calendars shown here are illustrative and subject to operator confirmation.",
      },
    ],
  },
  {
    id: "pickups-departures",
    title: "Pickups & Departures",
    description:
      "Hotel, riad, marina, and cruise-port pickups across our six Tunisian departure cities.",
    items: [
      {
        question: "Which Tunisian cities do excursions depart from?",
        answer:
          "Excursions are organized around six departure cities: Monastir (our primary Sahel base including Skanes and Cap Marina), Tunis, Hammamet (including Yasmine Hammamet), Mahdia, Sousse, and Port El Kantaoui.",
      },
      {
        question: "When is my exact hotel pickup time confirmed?",
        answer:
          "Each excursion lists an illustrative pickup window for your selected departure city. Exact lobby or meeting-gate pickup times are confirmed directly by the local operator before departure once your hotel location is finalized.",
      },
      {
        question:
          "Where do guests staying inside a historic Medina meet the vehicle?",
        answer:
          "Because historic medina alleys in Monastir, Sousse, Tunis, and Mahdia are pedestrian-only, pickups meet at the nearest accessible landmark gate (such as Bab El Gharbi in Monastir, Bab El Bhar in Tunis, or Skifa El Kahla in Mahdia).",
      },
    ],
  },
  {
    id: "sahara-2-day",
    title: "Sahara 2-Day Tours",
    description:
      "Practical guidance for 2-day / 1-night desert routes across Matmata, Douz, Ksar Ghilane, and Tozeur.",
    items: [
      {
        question: "Why are Sahara itineraries 2 days / 1 night?",
        answer:
          "From Tunisia's Sahel and northern coast, reaching Matmata, Douz, or Tozeur takes roughly 4.5 to 6 hours each way. A 2-day / 1-night rhythm lets you experience El Jem, troglodyte homes, sunset dunes, Chott El Jerid, and mountain oases comfortably without exhausting single-day drives.",
      },
      {
        question: "What should I pack for an overnight Sahara camp or hotel?",
        answer:
          "Bring an overnight daypack (main luggage can stay at your coastal hotel or fit in the vehicle hold), a warm layer for desert evenings between October and April, sun protection, closed walking shoes, and swimwear if visiting Ksar Ghilane's thermal spring.",
      },
      {
        question:
          "Can I book another excursion on the day after my 2-day Sahara departure?",
        answer:
          "No — a 2-day Sahara tour returns to the coast on the evening of Day 2. Build Your Trip automatically reserves both Day 1 and Day 2 and alerts you if another excursion overlaps.",
      },
    ],
  },
  {
    id: "boat-weather",
    title: "Boat & Weather",
    description:
      "Kuriat Islands sailings, Port El Kantaoui catamarans, and sea conditions.",
    items: [
      {
        question: "What happens if coastal wind or swell affects a boat trip?",
        answer:
          "Marine departures depend on safe sea and wind conditions as assessed by Tunisian maritime authorities and local skippers. Reschedule or refund options for weather cancellations are confirmed by the operator when booking.",
      },
    ],
  },
  {
    id: "cancellations",
    title: "Cancellations & Changes",
    description:
      "Illustrative cancellation guidelines awaiting final operator confirmation.",
    items: [
      {
        question:
          "Can I test cancelling or rescheduling a booking in this preview?",
        answer:
          "Yes — open Manage Booking using your saved preview reference to inspect your demo voucher and try the simulated reschedule or cancellation request flow.",
      },
      {
        question: "What are the reference notice windows for cancellation?",
        answer:
          "The Terms page outlines illustrative reference windows (24 hours for standard day tours, 48 hours for 2-day Sahara routes, and 72 hours for VIP vehicle or boat charters). Final cancellation and refund terms will be confirmed directly by the local operator.",
      },
    ],
  },
];

export default async function FaqPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);
  const editorial = await getLocalizedEditorial(locale);
  const faqEd = (editorial.faq ?? {}) as EditorialFaqData;

  const groups =
    isPl && faqEd.groups?.length ? faqEd.groups : EN_FAQ_GROUPS;

  return (
    <div className="bg-ivory">
      <section className="border-b border-petrol-deep bg-petrol text-ivory py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <Badge
                tone="aqua"
                className="bg-petrol-deep/70 text-aqua border-aqua/35"
              >
                {faqEd.badge ?? messages.faq.eyebrow}
              </Badge>
              <h1 className="font-serif text-3xl sm:text-5xl leading-[1.06] text-ivory">
                {faqEd.heroTitle ?? messages.faq.title}
              </h1>
              <p className="max-w-[65ch] text-base sm:text-lg text-ivory/80 leading-[1.65]">
                {faqEd.heroSubtitle ?? messages.faq.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className:
                  "min-h-[44px] w-full sm:w-auto lg:shrink-0 border-aqua/40 text-ivory hover:bg-petrol-deep hover:border-aqua",
              })}
            >
              {faqEd.ctaLabel ??
                (isPl ? "Wyślij zapytanie" : "Send an Inquiry")}
            </LocaleLink>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <FaqPageClient groups={groups} />
        </div>
      </section>
    </div>
  );
}
