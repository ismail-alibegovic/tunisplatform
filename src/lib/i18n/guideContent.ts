import type { ActiveLocale } from "@/config/locales";
import { pickCopy } from "./catalog";

/** UK government travel advice for Tunisia, read on 14 December 2026. */
const TRAVEL_ADVICE =
  "https://www.gov.uk/foreign-travel-advice/tunisia/safety-and-security";

interface TopicText {
  title: string;
  points: string[];
}

export interface GuideTopic {
  id: string;
  /** Small picture beside the title, from the media manifest. */
  photoId: string;
  /** Places where this matters, or a way to pick them by their records. */
  places?: string[];
  tripsHref?: string;
  sourceUrl?: string;
  en: TopicText;
  pl: TopicText;
}

/**
 * Practical topics. Each point either repeats a fact from `sourceUrl`, or
 * describes what the place and excursion records on this site already say.
 */
const TOPICS: GuideTopic[] = [
  {
    id: "dress",
    photoId: "kairouan-sidi-sahbi-courtyard",
    places: ["kairouan-great-mosque", "kairouan-sidi-sahbi", "kairouan-medina"],
    tripsHref: "/tours?category=cultural-historical",
    sourceUrl: TRAVEL_ADVICE,
    en: {
      title: "What to wear",
      points: [
        "Beach clothes are fine in resorts. At religious sites and in remote areas, local custom is to dress modestly.",
        "For mosques and shrines, cover shoulders and knees. A light scarf in your bag solves most of it.",
        "Ruins and old towns often have uneven ground, so closed shoes are more useful than sandals.",
      ],
    },
    pl: {
      title: "Jak się ubrać",
      points: [
        "W kurortach strój plażowy nie jest problemem. W miejscach kultu i z dala od wybrzeża zwyczaj nakazuje skromny ubiór.",
        "Do meczetów i mauzoleów zakryj ramiona i kolana. Zwykle wystarczy lekka chusta w torbie.",
        "W ruinach i na starych miastach bywa nierówno, dlatego zakryte buty sprawdzą się lepiej niż sandały.",
      ],
    },
  },
  {
    id: "customs",
    photoId: "activity-tunisian-mint-tea",
    sourceUrl: TRAVEL_ADVICE,
    en: {
      title: "Customs and Ramadan",
      points: [
        "Ramadan moves every year. The next one is expected to start in February 2027.",
        "During it, eating, drinking or smoking in public in the daytime may cause offence. Hotels keep serving guests.",
        "Opening hours of shops and restaurants can change, so check them on the day.",
      ],
    },
    pl: {
      title: "Zwyczaje i ramadan",
      points: [
        "Termin ramadanu zmienia się co roku. Najbliższy powinien rozpocząć się w lutym 2027 r.",
        "W tym czasie jedzenie, picie i palenie w miejscach publicznych w ciągu dnia może urazić innych. Hotele nadal obsługują gości.",
        "Godziny otwarcia sklepów i restauracji mogą być inne, więc sprawdź je danego dnia.",
      ],
    },
  },
  {
    id: "papers",
    photoId: "sidi-bou-said-door",
    sourceUrl: TRAVEL_ADVICE,
    en: {
      title: "Photos and papers",
      points: [
        "Carry ID with you, such as a copy of the photo page of your passport. You can be asked for it at any time.",
        "Do not photograph government buildings or military sites, or take pictures near them.",
        "Leave old coins and fragments where they are. Taking antiquities out of the country needs official permission.",
      ],
    },
    pl: {
      title: "Zdjęcia i dokumenty",
      points: [
        "Miej przy sobie dokument, na przykład kopię strony paszportu ze zdjęciem. Służby mogą o niego poprosić w każdej chwili.",
        "Nie fotografuj budynków rządowych ani obiektów wojskowych i nie rób zdjęć w ich pobliżu.",
        "Stare monety i fragmenty zostaw na miejscu. Wywóz zabytków wymaga urzędowej zgody.",
      ],
    },
  },
  {
    id: "coast",
    photoId: "kuriat-islands-beach",
    places: ["kuriat-islands", "mahdia-cape-africa", "port-el-kantaoui-marina"],
    tripsHref: "/tours?category=mediterranean-coastal",
    sourceUrl: TRAVEL_ADVICE,
    en: {
      title: "On the coast",
      points: [
        "Some beaches use flags. Learn what they mean before you swim, and follow them.",
        "Keep an eye on children in the water, even when there is a lifeguard.",
        "Boat trips depend on the sea and the season. Each excursion page shows its months and its weather note.",
      ],
    },
    pl: {
      title: "Na wybrzeżu",
      points: [
        "Na niektórych plażach obowiązują flagi. Sprawdź ich znaczenie przed kąpielą i się do nich stosuj.",
        "Pilnuj dzieci w wodzie, także wtedy, gdy na plaży jest ratownik.",
        "Rejsy zależą od morza i pory roku. Na stronie każdej wycieczki znajdziesz jej miesiące i informację o pogodzie.",
      ],
    },
  },
  {
    id: "desert",
    photoId: "activity-camel-caravan",
    places: ["matmata", "chott-el-jerid", "chebika", "ksar-ghilane"],
    tripsHref: "/tours?category=sahara-desert",
    sourceUrl: TRAVEL_ADVICE,
    en: {
      title: "In the desert",
      points: [
        "A two-day trip leaves before breakfast and comes back the next evening, so keep the day after it easy.",
        "Desert nights are cold in winter, and summer days are very hot. Pack a warm layer, or plenty of water.",
        "On a quad bike, always wear a helmet. Read your own government's travel advice before any trip near the borders.",
      ],
    },
    pl: {
      title: "Na pustyni",
      points: [
        "Wycieczka dwudniowa rusza przed śniadaniem i wraca następnego wieczoru, dlatego kolejny dzień zostaw spokojny.",
        "Zimą noce na pustyni są zimne, a latem dni bardzo gorące. Spakuj ciepłą warstwę albo duży zapas wody.",
        "Na quadzie zawsze miej kask. Przed wyjazdem w pobliże granic przeczytaj zalecenia MSZ dla podróżnych.",
      ],
    },
  },
  {
    id: "bring",
    photoId: "el-jem-arena",
    places: ["el-jem-amphitheatre", "carthage-antonine-baths", "dougga"],
    tripsHref: "/tours?duration=full-day",
    en: {
      title: "What to bring",
      points: [
        "Sun protection and water for open sites such as El Jem, Carthage and Dougga.",
        "Swimwear and a towel for boat days.",
        "Entrance tickets are not always part of the price. Look under “Not included” on the excursion page.",
      ],
    },
    pl: {
      title: "Co zabrać",
      points: [
        "Ochronę przed słońcem i wodę do miejsc na otwartym terenie, takich jak El Jem, Kartagina i Dougga.",
        "Strój kąpielowy i ręcznik na rejs.",
        "Bilety wstępu nie zawsze są w cenie. Sprawdź na stronie wycieczki, czego cena nie obejmuje.",
      ],
    },
  },
  {
    id: "family",
    photoId: "friguia-park-giraffes",
    places: ["friguia-park", "monastir-ribat", "el-jem-amphitheatre"],
    tripsHref: "/tours?pick=families",
    en: {
      title: "With children",
      points: [
        "Short days work best: six hours or less, at an easy pace, with the afternoon left for the pool.",
        "Prices are per adult; child rates are confirmed with your quote.",
        "Steps and uneven ground are marked on each place, so you can decide about the pushchair.",
      ],
    },
    pl: {
      title: "Z dziećmi",
      points: [
        "Najlepiej sprawdzają się krótkie dni: do sześciu godzin, w spokojnym tempie, z popołudniem na basen.",
        "Ceny dotyczą osób dorosłych; ceny dla dzieci organizator potwierdza w wycenie.",
        "Przy każdym miejscu zaznaczamy schody i nierówny teren, więc łatwiej zdecydować o wózku.",
      ],
    },
  },
];

export function getGuideTopics(locale: ActiveLocale) {
  return TOPICS.map(({ id, photoId, places = [], tripsHref, sourceUrl, ...text }) => ({
    id,
    photoId,
    places,
    tripsHref,
    sourceUrl,
    ...pickCopy(locale, text.en, text.pl, `guide.${id}`),
  }));
}
