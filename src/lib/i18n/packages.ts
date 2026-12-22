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
  minimum: (n: number) => `Minimum ${n} adults`,
  minimumProposed: "Proposed minimum, to be confirmed by the operator. Children do not count towards it.",
  minimumUnset: "Minimum group size to be confirmed. Send a request for a quote.",
  stay: (n: number) => `Recommended stay: at least ${n} days, one excursion per day`,
  departing: (city: string) => `Departing from ${city}`,
  alsoFrom: (cities: string) => `also from ${cities}`,
  minimumLabel: "Minimum group",
  setMinimum: (n: number) => `Plan for ${n} adults`,
  stayLabel: "Recommended stay",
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
  eligible: "Package discount applied",
  notEligible: "No package discount yet",
  issue: {
    missing: (title: string) => `${title} is not in the plan.`,
    city: (title: string) => `${title} does not leave from the town chosen for it.`,
    "on-request": (title: string) => `${title} is on request from this town.`,
    "mixed-cities": (town: string) => `The package price needs every excursion to leave from ${town}, the town you stay in.`,
    clash: (title: string) => `${title} clashes with another trip.`,
    date: (title: string) => `${title} cannot go on the day chosen for it, or falls outside your stay.`,
    minimum: (n: string) => `The package price needs at least ${n} adults. With fewer, send a request and the operator quotes your party.`,
    "minimum-unset": () => "The package's minimum group size is still to be confirmed, so it is quoted on request.",
  },
  /** Moves every package excursion to the town the guest stays in. */
  oneTown: (town: string) => `Leave from ${town} for all`,
  notInTown: (town: string) => `This package does not leave from ${town} as a whole. Choose another town or send a request.`,
  quoted: "Send a request: the operator prices this combination for you.",
  remove: "Remove package",
  restore: "Add the missing excursions",
  subtotal: "Excursions",
  supplements: "Options chosen",
  discount: "Package discount",
  total: "Per adult",
  party: (who: string) => `For ${who}`,
  option: "Option",
  planNote: "Proposed package discount, pending operator approval. It applies once, to the package's own excursions, not to options.",
};

/** Polish plural of "wycieczka" (1 wycieczka, 2–4 wycieczki, 5+ wycieczek, 22 wycieczki). */
function plWycieczka(n: number): string {
  if (n === 1) return "wycieczka";
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? "wycieczki" : "wycieczek";
}
function plDorosly(n: number): string {
  if (n === 1) return "osoba dorosła";
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? "osoby dorosłe" : "osób dorosłych";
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
  minimum: (n: number) => `Minimum ${n} ${plDorosly(n)}`,
  minimumProposed: "Proponowane minimum, czeka na potwierdzenie organizatora. Dzieci się nie wliczają.",
  minimumUnset: "Minimalna liczba osób do potwierdzenia. Wyślij zapytanie o wycenę.",
  stay: (n: number) => `Zalecany pobyt: co najmniej ${n} dni, jedna wycieczka dziennie`,
  departing: (city: string) => `Wyjazd z: ${city}`,
  alsoFrom: (cities: string) => `także z: ${cities}`,
  minimumLabel: "Minimalna grupa",
  setMinimum: (n: number) => `Zaplanuj dla ${n} ${n === 1 ? "osoby dorosłej" : "osób dorosłych"}`,
  stayLabel: "Zalecany pobyt",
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
  eligible: "Rabat pakietowy naliczony",
  notEligible: "Rabat pakietowy jeszcze nie przysługuje",
  issue: {
    missing: (title: string) => `Brak w planie: ${title}.`,
    city: (title: string) => `${title}: brak wyjazdu z wybranego miasta.`,
    "on-request": (title: string) => `${title}: cena na zapytanie z tego miasta.`,
    "mixed-cities": (town: string) => `Cena pakietu obowiązuje, gdy wszystkie wycieczki wyjeżdżają z miasta pobytu: ${town}.`,
    clash: (title: string) => `${title}: koliduje z inną wycieczką.`,
    date: (title: string) => `${title}: nie odbywa się w wybranym dniu albo wypada poza pobytem.`,
    minimum: (n: string) => `Cena pakietu wymaga co najmniej ${n} osób dorosłych. Przy mniejszej liczbie wyślij zapytanie, a organizator wyceni Waszą grupę.`,
    "minimum-unset": () => "Minimalna liczba osób w pakiecie czeka na potwierdzenie, dlatego wyceniamy go na zapytanie.",
  },
  oneTown: (town: string) => `Wszystkie wyjazdy z miasta ${town}`,
  notInTown: (town: string) => `Ten pakiet nie wyjeżdża w całości z miasta ${town}. Wybierz inne miasto albo wyślij zapytanie.`,
  quoted: "Wyślij zapytanie: organizator wyceni to połączenie.",
  remove: "Usuń pakiet",
  restore: "Dodaj brakujące wycieczki",
  subtotal: "Wycieczki",
  supplements: "Wybrane opcje",
  discount: "Rabat pakietowy",
  total: "Za osobę dorosłą",
  party: (who: string) => `Razem: ${who}`,
  option: "Opcja",
  planNote: "Proponowany rabat pakietowy, czeka na akceptację organizatora. Naliczany raz, tylko od wycieczek pakietu, nie od opcji.",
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
