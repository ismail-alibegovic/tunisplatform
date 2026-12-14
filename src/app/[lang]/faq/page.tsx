import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  FaqPageClient,
  type FaqCategoryGroup,
} from "@/components/faq/FaqPageClient";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";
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
      "How per-person prices, VIP, promo codes, deposits and on-request quotes work.",
    items: [
      {
        question: "How are Standard and VIP priced?",
        answer:
          "Both are priced per person, and VIP costs more than the matching Standard Experience. Children aged 0 to 12 pay half the adult price. Experiences marked 'Price on request' are quoted by the local operator.",
      },
      {
        question: "What do children pay?",
        answer:
          "Children aged 0 to 12 pay 50% of the adult price, on Standard and VIP alike. On some shared excursions, children under 3 travel free, and the excursion page says so. From 13 the adult price applies. Enter the number of children and their ages when you book, and the total shows the discount on its own line.",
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
          "Cultural heritage tours (El Jem, Kairouan, Tunis, Carthage, Dougga), countryside hikes in Zaghouan, family parks, and most Sahara journeys and multi-day circuits operate year-round and are especially comfortable during the milder temperatures of autumn, winter, and spring.",
      },
      {
        question: "Is it too hot for the Sahara in July and August?",
        answer:
          "Most routes still run, but midday in the south is often around 40°C. We mark those trips with a heat note and suggest the sea, the medinas and early half days instead. If you do go, expect early starts and a long rest in the middle of the day.",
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
    title: "Sahara and Multi-Day Trips",
    description:
      "Practical guidance for desert overnights and circuits of three to seven days.",
    items: [
      {
        question: "How long should I plan for the Sahara?",
        answer:
          "From Tunisia's Sahel and northern coast, reaching Matmata, Douz, or Tozeur takes roughly 4.5 to 6 hours each way. Two days and one night is the shortest comfortable trip: it lets you experience El Jem, troglodyte homes, sunset dunes, Chott El Jerid, and mountain oases comfortably without an exhausting single-day drive. With three or four days you can add Tozeur, the ksour around Tataouine or a camel trek.",
      },
      {
        question: "How do the circuits of three to seven days work?",
        answer:
          "Each circuit has a day-by-day plan on its page, with every stop on the map and the driving time between stops. You leave from your own town, sleep along the way, and come back to the coast on the last evening. The route, hotels and exact inclusions are confirmed by the local operator.",
      },
      {
        question: "What should I pack for an overnight Sahara camp or hotel?",
        answer:
          "Bring an overnight daypack (main luggage can stay at your coastal hotel or fit in the vehicle hold), a warm layer for desert evenings between October and April, sun protection, closed walking shoes, and swimwear if visiting Ksar Ghilane's thermal spring.",
      },
      {
        question:
          "Can I book another excursion while I am on a multi-day trip?",
        answer:
          "No. A multi-day trip returns to the coast on the evening of its last day. Build Your Trip reserves every day of the trip and alerts you if another excursion overlaps.",
      },
    ],
  },
  {
    id: "vip-options",
    title: "VIP Experiences & Transfers",
    description:
      "VIP options, airport transfers, and tailor-made enquiries.",
    items: [
      {
        question: "What makes a VIP Experience different from Standard?",
        answer:
          "A VIP Experience is a more personal version of the excursion, with arrangements tailored around your party. Exact details and vehicle arrangements are confirmed by the local operator when you book.",
      },
      {
        question: "How are custom routes and VIP Transfers priced?",
        answer:
          "Excursions with a published VIP tier show a per-person rate in EUR. Custom itineraries and VIP Transfers are marked 'Price on request' and quoted by the local operator once you share your dates, party size, and route.",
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
          "The Terms page outlines illustrative reference windows (24 hours for standard day tours, 48 hours for two-day Sahara routes and 72 hours for VIP). The local operator confirms the final cancellation and refund terms.",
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
  if (!isActiveLocale(lang)) notFound();
  const locale: ActiveLocale = lang;
  const isPl = locale === "pl";
  const copy = getPageCopy(locale).faq;
  const editorial = await getLocalizedEditorial(locale);
  const faqEd = (editorial.faq ?? {}) as EditorialFaqData;

  const groups =
    isPl && faqEd.groups?.length ? faqEd.groups : EN_FAQ_GROUPS;

  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.45fr_1fr]">
        <h1 className="type-display-page max-w-4xl">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </header>

      <section className="page-shell pb-16 sm:pb-24">
        <div className="max-w-4xl">
          <FaqPageClient groups={groups} />
        </div>
      </section>

      <section className="page-shell pb-20 sm:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-8 rounded-[1.75rem] bg-aqua p-7 sm:p-12">
          <div className="space-y-3">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.ctaTitle} />
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-ink/85">
              {copy.ctaBody}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LocaleLink
              href="/contact"
              className={buttonVariants({ variant: "petrol", size: "lg" })}
            >
              {copy.ctaButton}
            </LocaleLink>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "border-ink",
              })}
            >
              {copy.browseButton}
            </LocaleLink>
          </div>
        </div>
      </section>
    </>
  );
}
