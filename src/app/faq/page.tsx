import type { Metadata } from "next";
import Link from "next/link";
import {
  FaqPageClient,
  type FaqCategoryGroup,
} from "@/components/faq/FaqPageClient";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Frequently Asked Questions — ${brandConfig.name}`,
  description: `Answers on booking, EUR pricing, Monastir & Sahel pickups, 2-day Sahara tours, Kuriat sea weather policies, and cancellations on ${brandConfig.name}.`,
  robots: { index: false, follow: false },
};

const FAQ_GROUPS: FaqCategoryGroup[] = [
  {
    id: "booking-pricing",
    title: "Booking & Pricing",
    description:
      "How shared per-person rates, private per-vehicle/boat rates, deposits, and on-request quotes work.",
    items: [
      {
        question:
          "What is the difference between per-person, per-vehicle/per-group, and on-request pricing?",
        answer:
          "Shared small-group excursions are priced per adult and per child (often with free infant entry under age 3). Private vehicles and whole-boat charters are priced at one flat rate per vehicle or per boat up to the listed capacity — adding extra passengers within that cap never multiplies the base price. Custom boutique itineraries marked 'On request' are quoted individually by our Tunisia operations desk.",
      },
      {
        question: "Why do prices vary slightly depending on my departure city?",
        answer:
          "Transfer distance and road tolls differ across our six departure hubs. For example, reaching El Jem from Mahdia or Monastir takes under an hour, whereas departing from Hammamet or Tunis involves a longer A1 motorway transfer. Selecting your active departure hub updates prices automatically.",
      },
      {
        question: "Are real payments charged on this preview platform?",
        answer:
          "No. This preview demonstrates the full booking, deposit (30%), full payment, and voucher generation workflow locally in your browser. No real payment card details are collected and no live charges are processed.",
      },
    ],
  },
  {
    id: "pickups-departures",
    title: "Pickups & Departures",
    description:
      "Hotel, riad, marina, and cruise-port pickups across our six verified Tunisian hubs.",
    items: [
      {
        question: "Which Tunisian cities do you operate pickups from?",
        answer:
          "We operate scheduled pickups strictly from six hubs: Monastir (our primary Sahel base including Skanes and Cap Marina), Tunis, Hammamet (including Yasmine Hammamet), Mahdia, Sousse, and Port El Kantaoui.",
      },
      {
        question: "When will I receive my exact hotel pickup time?",
        answer:
          "Each excursion page displays an illustrative pickup window for your selected hub. In live operations, the final exact lobby pickup time is confirmed by SMS/WhatsApp 24 hours prior to departure based on your hotel location.",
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
      "Practical guidance for our 2-day / 1-night desert expeditions across Matmata, Douz, Ksar Ghilane, and Tozeur.",
    items: [
      {
        question: "Why are Sahara itineraries strictly 2 days / 1 night?",
        answer:
          "From Tunisia's Sahel and northern coast, reaching Matmata, Douz, or Tozeur takes roughly 4.5 to 6 hours each way. A 2-day / 1-night rhythm lets you experience El Jem, troglodyte homes, sunset dunes, Chott El Jerid, and mountain oases comfortably without exhausting single-day turnaround drives.",
      },
      {
        question: "What should I pack for an overnight Sahara camp or hotel?",
        answer:
          "Bring an overnight small daypack (main luggage can stay at your coastal hotel or fit in the 4x4/coach hold), a warm layer for desert evenings between October and April, sun protection, closed walking shoes, and swimwear if visiting Ksar Ghilane's thermal spring.",
      },
      {
        question:
          "Can I book another excursion on the day after my 2-day Sahara departure?",
        answer:
          "No — a 2-day Sahara tour returns to the coast on the evening of Day 2 (typically 18:30–20:00). Our Custom Trip Builder automatically flags any Day 2 overlap if you try to schedule another tour on the return day.",
      },
    ],
  },
  {
    id: "boat-weather",
    title: "Boat & Weather",
    description:
      "Kuriat Islands sailings, Port El Kantaoui catamarans, and Mediterranean sea conditions.",
    items: [
      {
        question:
          "What happens if coastal wind or swell cancels a Kuriat Islands or catamaran sailing?",
        answer:
          "Safety and sea comfort come first. If Tunisian maritime authorities or our skippers determine sea conditions are unsuitable, we offer a priority transfer to the next calm sailing day or a full refund of your maritime booking.",
      },
      {
        question: "Are the Kuriat Islands accessible year-round?",
        answer:
          "Kuriat Islands boat schedules operate primarily from May through October when water temperatures and sea state allow smooth anchorage off Grande and Petite Kuriat. During loggerhead sea-turtle nesting season, guests follow reserve conservation boundaries.",
      },
    ],
  },
  {
    id: "cancellations",
    title: "Cancellations & Changes",
    description:
      "Demo cancellation reference guidelines and how to request modifications.",
    items: [
      {
        question:
          "Can I cancel or reschedule a booking in this demonstration platform?",
        answer:
          "Yes — open Manage My Bookings (/booking/manage) using your booking reference (or one of the pre-seeded demo references) to view your voucher and submit a simulated cancellation or reschedule request.",
      },
      {
        question: "What are the standard notice windows for free cancellation?",
        answer:
          "Under our demo reference guidelines, shared day excursions typically allow free cancellation up to 24 hours before departure, while 2-day Sahara tours and private yacht/vehicle charters require 48–72 hours notice. Final commercial terms are subject to operator confirmation; see our Terms page for full details.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <Badge tone="mediterranean">Traveller Help Centre</Badge>
              <h1 className="mt-4 font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
                Frequently Asked Questions
              </h1>
              <p className="mt-3 max-w-[65ch] text-base sm:text-lg text-charcoal/80 leading-[1.65]">
                Clear practical answers covering booking &amp; EUR pricing,
                Monastir and coastal hotel pickups, 2-day Sahara logistics, boat
                weather policies, and cancellations.
              </p>
            </div>
            <Link
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto lg:shrink-0",
              })}
            >
              Ask Concierge Directly
            </Link>
          </div>
        </div>
      </section>

      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <FaqPageClient groups={FAQ_GROUPS} />
        </div>
      </section>
    </div>
  );
}
