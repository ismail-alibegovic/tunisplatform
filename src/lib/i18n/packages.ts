import type { ActiveLocale } from "@/config/locales";
import { pickCopy, tx } from "./catalog";

const en = {
  metaTitle: "Excursion packages",
  eyebrow: "Excursion packages",
  title: "Discover more. Pay less.",
  body: "Book several excursions together and the package costs less than booking them one by one.",
  homeTitle: "Discover more. Pay less.",
  homeBody: "Excursions that fit together in one holiday, for less than booking them one by one.",
  homeCta: "All packages",
  heroTitle: ["Several trips,", "one price."],
  heroOffer: (percent: number, price: string) =>
    `Excursion packages up to ${percent}% cheaper than booking one by one. From ${price} per person.`,
  heroCta: "See packages",
  /** From the operator: why short trips, and who leads them. */
  heroNote:
    "Short excursions leave you plenty of time for your hotel. Our team has over 20 years of experience in tourism and guiding.",
  regionLabel: "Where are you staying?",
  regions: { coast: "Coast", djerba: "Djerba" },
  morePackages: "More packages",
  /** Above the homepage packages: says plainly that these are the special offers. */
  homeEyebrow: "Top offers · special package prices",
  /** On every package photo, with the saving. */
  offerBadge: "Special offer",
  /** Read by screen readers before the crossed-out price. */
  wasPrice: "Instead of",
  /** Card subtitle: how many excursions the one package price covers. */
  countLine: (n: number) => `${n} excursions · one package`,
  /** Next to the package price, so it never reads as the price of one trip. */
  allIncluded: (n: number) => (n === 2 ? "both excursions included" : `all ${n} excursions included`),
  separatelyLine: (combined: string, saving: string) => `${combined} booked separately · Save ${saving}`,
  stay: (n: number) => `Recommended stay: at least ${n} days, one excursion per day`,
  departing: (city: string) => `Departing from ${city}`,
  alsoFrom: (cities: string) => `also from ${cities}`,
  perPerson: "per person",
  view: "View package",
  book: "Book package",
  included: "Included excursions",
  cities: "Departure towns",
  season: "Runs",
  proposed: "Proposed package and discount, pending operator approval. Prices are the current individual prices, per adult, Standard.",
  standardNote: "Standard excursions, per adult. The package is booked as it is, with the night or meal shown here.",
  back: "All packages",
  // Booking on the package page
  booking: {
    title: "Choose your dates",
    city: "Departure town",
    stay: "Your stay in Tunisia",
    from: "First day",
    to: "Last day",
    datesNeeded: "Choose the first and last day of your stay.",
    fits: (n: number) => `The ${n} excursions fit into these days. The team sets the day for each one.`,
    short: (days: string) => `This package needs a stay of at least ${days}.`,
    season: (months: string) => `Not every excursion runs in that period. This package runs ${months}.`,
    noFit: "The excursions do not all run on free days in this stay. Choose a longer stay or other dates.",
    childRule: "Children up to 12 pay half the adult price.",
    change: "Change",
    hotel: "Hotel for pickup",
    hotelLater: "I don't know my hotel yet",
    pickupNote: "The team confirms the pickup time for each excursion.",
    toConfirm: "To be confirmed",
    total: "Total",
    possibleDays: "Days that fit",
    receiptNotice:
      "This is a preview: the request stays in this browser and was not sent to the operator. On the live site the team would confirm the day of each excursion and your pickup.",
  },
  // The planner
  planTitle: "Package",
  subtotal: "Excursions",
  supplements: "Options chosen",
  total: "Per adult",
  party: (who: string) => `For ${who}`,
  option: "Option",
  /** Beside a plan that holds the same excursions as a package. */
  asPackage: (price: string) => `Available as a package for ${price} per person`,
};

/** Polish plural of "wycieczka" (1 wycieczka, 2–4 wycieczki, 5+ wycieczek, 22 wycieczki). */
function plWycieczka(n: number): string {
  if (n === 1) return "wycieczka";
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? "wycieczki" : "wycieczek";
}

const pl: typeof en = {
  metaTitle: "Pakiety wycieczek",
  eyebrow: "Pakiety wycieczek",
  title: "Zobacz więcej. Zapłać mniej.",
  body: "Zarezerwuj kilka wycieczek razem, a pakiet kosztuje mniej niż każda z nich osobno.",
  homeTitle: "Zobacz więcej. Zapłać mniej.",
  homeBody: "Wycieczki, które pasują do jednego urlopu, taniej niż rezerwowane osobno.",
  homeCta: "Wszystkie pakiety",
  heroTitle: ["Kilka wycieczek,", "jedna cena."],
  heroOffer: (percent: number, price: string) =>
    `Pakiety wycieczek nawet o ${percent}% taniej niż osobno. Już od ${price} za osobę.`,
  heroCta: "Zobacz pakiety",
  heroNote:
    "Krótkie wycieczki zostawiają dużo czasu na hotel. Nasz zespół ma ponad 20 lat doświadczenia w turystyce i pracy przewodników.",
  regionLabel: "Gdzie mieszkasz podczas pobytu?",
  regions: { coast: "Wybrzeże", djerba: "Dżerba" },
  morePackages: "Więcej pakietów",
  homeEyebrow: "Najlepsze oferty · specjalne ceny pakietów",
  offerBadge: "Oferta specjalna",
  wasPrice: "Zamiast",
  countLine: (n: number) => `${n} ${plWycieczka(n)} · jeden pakiet`,
  allIncluded: (n: number) =>
    n === 2 ? "obie wycieczki w cenie" : `${n < 5 ? "wszystkie" : "wszystkich"} ${n} ${plWycieczka(n)} w cenie`,
  separatelyLine: (combined: string, saving: string) => `${combined} przy rezerwacji osobno · Oszczędzasz ${saving}`,
  stay: (n: number) => `Zalecany pobyt: co najmniej ${n} dni, jedna wycieczka dziennie`,
  departing: (city: string) => `Wyjazd z: ${city}`,
  alsoFrom: (cities: string) => `także z: ${cities}`,
  perPerson: "za osobę",
  view: "Zobacz pakiet",
  book: "Zarezerwuj pakiet",
  included: "Wycieczki w pakiecie",
  cities: "Miasta wyjazdu",
  season: "Termin",
  proposed: "Proponowany pakiet i rabat, czekają na akceptację organizatora. Ceny to aktualne ceny wycieczek, za osobę dorosłą, Standard.",
  standardNote: "Wycieczki Standard, za osobę dorosłą. Pakiet rezerwujesz w całości, z noclegiem lub posiłkiem podanym tutaj.",
  back: "Wszystkie pakiety",
  booking: {
    title: "Wybierz terminy",
    city: "Miasto wyjazdu",
    stay: "Twój pobyt w Tunezji",
    from: "Pierwszy dzień",
    to: "Ostatni dzień",
    datesNeeded: "Wybierz pierwszy i ostatni dzień pobytu.",
    fits: (n: number) => `Wszystkie wycieczki (${n}) mieszczą się w tych dniach. Dzień każdej z nich ustala zespół.`,
    short: (days: string) => `Na ten pakiet potrzebujesz pobytu trwającego co najmniej ${days}.`,
    season: (months: string) => `Nie wszystkie wycieczki odbywają się w tym okresie. Pakiet jest dostępny: ${months}.`,
    noFit: "Nie wszystkie wycieczki wypadają w wolne dni tego pobytu. Wybierz dłuższy pobyt albo inny termin.",
    childRule: "Dzieci do 12 lat płacą połowę ceny osoby dorosłej.",
    change: "Zmień",
    hotel: "Hotel, z którego Cię odbierzemy",
    hotelLater: "Nie znam jeszcze hotelu",
    pickupNote: "Godzinę odbioru na każdą wycieczkę potwierdza zespół.",
    toConfirm: "Do potwierdzenia",
    total: "Razem",
    possibleDays: "Pasujące dni",
    receiptNotice:
      "To wersja podglądowa: zapytanie zostaje w tej przeglądarce i nie trafiło do organizatora. W działającym serwisie zespół potwierdziłby dzień każdej wycieczki i miejsce odbioru.",
  },
  planTitle: "Pakiet",
  subtotal: "Wycieczki",
  supplements: "Wybrane opcje",
  total: "Za osobę dorosłą",
  party: (who: string) => `Razem: ${who}`,
  option: "Opcja",
  asPackage: (price: string) => `Dostępne jako pakiet za ${price} za osobę`,
};

export type PackagesCopy = typeof en;

export function getPackagesCopy(locale: ActiveLocale): PackagesCopy {
  return pickCopy(locale, en, pl, "packages");
}

/** Shown beside a price: who set it. */
export function priceStatusLabel(
  status: string | undefined,
  locale: ActiveLocale,
): string | null {
  if (status !== "proposed") return null;
  return tx(
    locale,
    "Indicative price, pending operator approval.",
    "Cena orientacyjna, czeka na akceptację organizatora.",
  );
}
