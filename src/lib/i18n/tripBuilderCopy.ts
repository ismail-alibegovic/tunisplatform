import type { ActiveLocale } from "@/config/locales";
import type { Attraction } from "@/types/domain";

export interface TripBuilderCopy {
  crumbHome: string;
  crumbCurrent: string;
  heroEyebrow: string;
  heroTitle: [string, string];
  heroBody: string;
  heroStats: {
    excursions: string;
    attractions: string;
    cities: string;
  };
  tabs: {
    planner: string;
    transfer: string;
  };
  setup: {
    eyebrow: string;
    title: [string, string];
    countryLabel: string;
    countryComingSoon: string;
    cityLabel: string;
    tierLabel: string;
    tierStandard: string;
    tierStandardHint: string;
    tierVip: string;
    tierVipHint: string;
    startDateLabel: string;
    endDateLabel: string;
    adultsLabel: string;
    childrenLabel: string;
    pickupZoneLabel: string;
    pickupZoneDefault: string;
    hotelLabel: string;
    hotelPlaceholder: string;
    interestsLabel: string;
    showOptional: string;
    hideOptional: string;
  };
  picker: {
    eyebrow: string;
    title: [string, string];
    modeExcursions: string;
    modeAttractions: string;
    searchExcursionsPlaceholder: string;
    searchAttractionsPlaceholder: string;
    allCategories: string;
    allRegions: string;
    addExcursion: string;
    addedCount: (n: number) => string;
    addAttraction: string;
    addToDayLabel: string;
    visitMinutes: (min: number) => string;
    includedInTour: string;
    addMatchingTour: string;
    noMatches: string;
    perPerson: string;
    fromCity: string;
    standardLabel: string;
    vipLabel: string;
    replacingLabel: (title: string) => string;
    cancelReplace: string;
  };
  plan: {
    eyebrow: string;
    title: [string, string];
    emptyTitle: string;
    emptyBody: string;
    excursionTag: string;
    attractionTag: string;
    dayPrefix: string;
    moveDayLabel: string;
    dateLabel: string;
    cityLabel: string;
    moveUp: string;
    moveDown: string;
    replace: string;
    remove: string;
    syncCityBanner: (count: number, city: string) => string;
    syncCityBtn: (city: string) => string;
    clearPlan: string;
  };
  conflicts: {
    eyebrow: string;
    blockingTitle: string;
    advisoryTitle: string;
    quickFixes: string;
    unavailableTitle: string;
    moveToNextDate: (date: string) => string;
  };
  overload: {
    title: string;
    dayOverloaded: (dayLabel: string, hours: string, count: number) => string;
    moveToFreeDay: (date: string) => string;
  };
  review: {
    eyebrow: string;
    title: [string, string];
    subtitle: string;
    printBtn: string;
    restDay: string;
    tourDay: (day: number, days: number) => string;
    swapEarlier: string;
    swapLater: string;
    plannedHours: (hours: string) => string;
    stopsCount: (count: number) => string;
    overloadedBadge: string;
    clearDayBadge: string;
  };
  quote: {
    eyebrow: string;
    summaryTitle: string;
    tierComparisonTitle: string;
    tierComparisonNote: string;
    attractionsNote: (count: number) => string;
    perPersonNote: string;
    formEyebrow: string;
    formTitle: [string, string];
    formSubtitle: string;
    firstNameLabel: string;
    lastNameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    whatsappLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    submitBtn: string;
    demoNote: string;
    confirmationBadge: string;
    confirmationRef: string;
    confirmationNotice: string;
    savedQuotesTitle: string;
    buildAnotherBtn: string;
    viewItineraryBtn: string;
    errors: {
      emptyPlan: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    };
  };
  request: {
    book: string;
    quote: string;
    view: string;
    start: string;
    intro: string;
    reassure: string;
    clash: string;
    seeClash: string;
  };
  mobileBar: {
    plannedLabel: (excursions: number, attractions: number) => string;
  };
  regions: Record<string, string>;
  attractionCategories: Record<Attraction["category"], string>;
}

const EN_COPY: TripBuilderCopy = {
  crumbHome: "Home",
  crumbCurrent: "Build your trip",
  heroEyebrow: "Multi-day planner · Tunisia",
  heroTitle: ["Shape your days,", "at your own pace."],
  heroBody:
    "Combine excursions and individual landmarks day by day. Check illustrative times, compare per-person Standard and VIP rates, and save a simulated quote.",
  heroStats: {
    excursions: "excursions",
    attractions: "verified landmarks",
    cities: "departure cities",
  },
  tabs: {
    planner: "Multi-day planner",
    transfer: "VIP transfer",
  },
  setup: {
    eyebrow: "01 · Trip frame",
    title: ["Where you start,", "and who is travelling."],
    countryLabel: "Country",
    countryComingSoon: "Coming soon",
    cityLabel: "Departure city",
    tierLabel: "Service tier (per person)",
    tierStandard: "Standard",
    tierStandardHint: "Shared group · lower per-person rate",
    tierVip: "VIP",
    tierVipHint: "Arranged for your party · higher per-person rate",
    startDateLabel: "Arrival / first day",
    endDateLabel: "Departure / last day",
    adultsLabel: "Adults",
    childrenLabel: "Children",
    pickupZoneLabel: "Pickup zone",
    pickupZoneDefault: "Confirm with hotel later",
    hotelLabel: "Hotel or residence",
    hotelPlaceholder: "e.g. Iberostar Selection Kuriat Palace",
    interestsLabel: "Interests",
    showOptional: "Add interests",
    hideOptional: "Hide interests",
  },
  picker: {
    eyebrow: "02 · Add to your days",
    title: ["Excursions and", "verified landmarks."],
    modeExcursions: "Excursions",
    modeAttractions: "Attractions & landmarks",
    searchExcursionsPlaceholder: "Search excursions (El Jem, Sahara, Kuriat…)",
    searchAttractionsPlaceholder: "Search landmarks (Carthage, Ribat, Bardo…)",
    allCategories: "All categories",
    allRegions: "All regions",
    addExcursion: "Add excursion",
    addedCount: (n) => `${n} in plan`,
    addAttraction: "Add stop",
    addToDayLabel: "Target day",
    visitMinutes: (min) => `~${min} min visit`,
    includedInTour: "Visited on",
    addMatchingTour: "Add full excursion",
    noMatches: "Nothing matches that filter. Try clearing the search or category.",
    perPerson: "/ person",
    fromCity: "from",
    standardLabel: "Standard",
    vipLabel: "VIP",
    replacingLabel: (title) => `Replacing “${title}” — pick a new excursion`,
    cancelReplace: "Cancel",
  },
  plan: {
    eyebrow: "03 · Your sequence",
    title: ["Planned items,", "in order."],
    emptyTitle: "Start with an excursion or landmark",
    emptyBody:
      "Pick any excursion or attraction on the left. We place it on an open date, check for 2-day Sahara overlaps, and calculate your illustrative per-person total.",
    excursionTag: "Excursion",
    attractionTag: "Attraction stop",
    dayPrefix: "Day",
    moveDayLabel: "Move to day",
    dateLabel: "Date",
    cityLabel: "Departure",
    moveUp: "Move earlier",
    moveDown: "Move later",
    replace: "Replace",
    remove: "Remove",
    syncCityBanner: (count, city) =>
      `${count} planned ${count === 1 ? "excursion departs" : "excursions depart"} from a different city than ${city}.`,
    syncCityBtn: (city) => `Set all to ${city}`,
    clearPlan: "Clear plan",
  },
  conflicts: {
    eyebrow: "Schedule check",
    blockingTitle: "Schedule conflict detected",
    advisoryTitle: "Schedule note",
    quickFixes: "Quick fixes",
    unavailableTitle: "Availability notice",
    moveToNextDate: (date) => `Move to ${date}`,
  },
  overload: {
    title: "Pacing & overload check",
    dayOverloaded: (dayLabel, hours, count) =>
      `${dayLabel} is heavily packed (${hours} h planned across ${count} stops). Consider shifting one stop to a quieter day.`,
    moveToFreeDay: (date) => `Move last stop to ${date}`,
  },
  review: {
    eyebrow: "04 · Visual review",
    title: ["Your trip,", "day by day."],
    subtitle:
      "Every orange bar shows how much of a 06:00–22:00 hotel day an excursion takes. Swap adjacent days to balance travel and rest.",
    printBtn: "Print day sheet",
    restDay: "Open day — beach, hotel or unscheduled time",
    tourDay: (day, days) =>
      day === days
        ? `Day ${day} of ${days}, back in the evening`
        : `Day ${day} of ${days}`,
    swapEarlier: "Swap with previous day",
    swapLater: "Swap with next day",
    plannedHours: (hours) => `${hours} h planned`,
    stopsCount: (count) => `${count} ${count === 1 ? "stop" : "stops"}`,
    overloadedBadge: "Heavy day",
    clearDayBadge: "Open",
  },
  quote: {
    eyebrow: "05 · Simulated quote",
    summaryTitle: "Trip cost summary",
    tierComparisonTitle: "Per-person tier comparison",
    tierComparisonNote:
      "Standard and VIP are both priced per person, with VIP always above Standard. What VIP includes is confirmed by the operator.",
    attractionsNote: (count) =>
      `Includes ${count} standalone ${count === 1 ? "attraction stop" : "attraction stops"} — bundled and quoted by our local planner in your custom route.`,
    perPersonNote: "Illustrative per-person rates · final price confirmed by the operator.",
    formEyebrow: "Save & send (preview)",
    formTitle: ["Request your", "custom quote."],
    formSubtitle:
      "Your itinerary, selected landmarks, and per-person estimate are saved locally in this browser for preview. No live booking or email is sent.",
    firstNameLabel: "First name",
    lastNameLabel: "Last name",
    emailLabel: "Email",
    phoneLabel: "Phone",
    whatsappLabel: "WhatsApp (optional)",
    notesLabel: "Notes for the planner",
    notesPlaceholder:
      "Hotel name, child seat requests, pacing preferences, or special stops…",
    submitBtn: "Send request (demo)",
    demoNote:
      "Demo preview: stored locally in your browser. Final availability and rates are confirmed directly by the operator.",
    confirmationBadge: "Simulated quote saved",
    confirmationRef: "Quote reference",
    confirmationNotice:
      "Saved locally in this browser preview. No payment was taken and no external email was sent.",
    savedQuotesTitle: "Saved quotes in this browser",
    buildAnotherBtn: "Edit or start another plan",
    viewItineraryBtn: "Review day-by-day",
    errors: {
      emptyPlan: "Add at least one excursion or attraction before saving a quote.",
      firstName: "Please enter your first name.",
      lastName: "Please enter your last name.",
      email: "Please enter a valid email address.",
      phone: "Please enter a phone or WhatsApp number (at least 6 characters).",
    },
  },
  request: {
    book: "Request booking",
    quote: "Request a quote",
    view: "View your request",
    start: "Choose your first excursion",
    intro: "Your plan comes with you. Add your contact details and send the request.",
    reassure: "No need to save the plan first. Nothing is paid now.",
    clash: "Some dates need another look. You can still send the plan, and we will suggest other dates.",
    seeClash: "See which dates",
  },
  mobileBar: {
    plannedLabel: (excursions, attractions) => {
      const parts: string[] = [];
      if (excursions > 0) {
        parts.push(`${excursions} ${excursions === 1 ? "excursion" : "excursions"}`);
      }
      if (attractions > 0) {
        parts.push(`${attractions} ${attractions === 1 ? "stop" : "stops"}`);
      }
      return parts.join(" · ") || "Empty plan";
    },
  },
  regions: {
    kairouan: "Kairouan",
    sahel: "Sahel coast",
    zaghouan: "Zaghouan",
    "cap-bon": "Cap Bon",
    "greater-tunis": "Greater Tunis",
    "north-west": "North-West",
    sahara: "Sahara & South",
  },
  attractionCategories: {
    "religious-site": "Religious heritage",
    monument: "Monument",
    "old-town": "Medina & old town",
    archaeology: "Archaeology",
    museum: "Museum",
    fortress: "Fortress & ribat",
    village: "Village",
    "craft-town": "Crafts & souk",
    viewpoint: "Viewpoint",
    marina: "Marina & coast",
    nature: "Nature & oasis",
    desert: "Desert",
  },
};

const PL_COPY: TripBuilderCopy = {
  crumbHome: "Strona główna",
  crumbCurrent: "Zaplanuj podróż",
  heroEyebrow: "Planer wielodniowy · Tunezja",
  heroTitle: ["Ułóż swój plan,", "własnym rytmem."],
  heroBody:
    "Łącz gotowe wycieczki z pojedynczymi zabytkami dzień po dniu. Sprawdzaj orientacyjne godziny, porównuj stawki Standard i VIP za osobę oraz zapisz symulację wyceny.",
  heroStats: {
    excursions: "wycieczek",
    attractions: "zweryfikowanych miejsc",
    cities: "miast wyjazdu",
  },
  tabs: {
    planner: "Planer wielodniowy",
    transfer: "Transfer VIP",
  },
  setup: {
    eyebrow: "01 · Ramy wyjazdu",
    title: ["Skąd ruszasz", "i z kim jedziesz."],
    countryLabel: "Kraj",
    countryComingSoon: "Wkrótce",
    cityLabel: "Miasto wyjazdu",
    tierLabel: "Standard usługi (za osobę)",
    tierStandard: "Standard",
    tierStandardHint: "Grupa dzielona · niższa cena za osobę",
    tierVip: "VIP",
    tierVipHint: "Zorganizowana dla Waszej grupy · wyższa cena za osobę",
    startDateLabel: "Pierwszy dzień pobytu",
    endDateLabel: "Ostatni dzień pobytu",
    adultsLabel: "Dorośli",
    childrenLabel: "Dzieci",
    pickupZoneLabel: "Strefa odbioru",
    pickupZoneDefault: "Potwierdzę hotel później",
    hotelLabel: "Hotel lub obiekt",
    hotelPlaceholder: "np. Iberostar Selection Kuriat Palace",
    interestsLabel: "Zainteresowania",
    showOptional: "Dodaj zainteresowania",
    hideOptional: "Ukryj zainteresowania",
  },
  picker: {
    eyebrow: "02 · Dodaj do planu",
    title: ["Wycieczki oraz", "wybrane zabytki."],
    modeExcursions: "Wycieczki",
    modeAttractions: "Atrakcje i zabytki",
    searchExcursionsPlaceholder: "Szukaj wycieczek (El Dżem, Sahara, Kuriat…)",
    searchAttractionsPlaceholder: "Szukaj miejsc (Kartagina, Ribat, Bardo…)",
    allCategories: "Wszystkie kategorie",
    allRegions: "Wszystkie regiony",
    addExcursion: "Dodaj wycieczkę",
    addedCount: (n) => `${n} w planie`,
    addAttraction: "Dodaj punkt",
    addToDayLabel: "Docelowy dzień",
    visitMinutes: (min) => `ok. ${min} min zwiedzania`,
    includedInTour: "W programie",
    addMatchingTour: "Dodaj pełną wycieczkę",
    noMatches: "Brak wyników dla wybranego filtra. Wyczyść wyszukiwanie lub kategorię.",
    perPerson: "/ os.",
    fromCity: "z",
    standardLabel: "Standard",
    vipLabel: "VIP",
    replacingLabel: (title) => `Zamieniasz „${title}” — wybierz nową wycieczkę`,
    cancelReplace: "Anuluj",
  },
  plan: {
    eyebrow: "03 · Kolejność",
    title: ["Wybrane punkty,", "dzień po dniu."],
    emptyTitle: "Zacznij od wycieczki lub zabytku",
    emptyBody:
      "Wybierz wycieczkę albo pojedynczą atrakcję po lewej stronie. Przypiszemy ją do wolnego dnia, sprawdzimy kolizje z 2-dniową Saharą i policzymy orientacyjną wycenę za osobę.",
    excursionTag: "Wycieczka",
    attractionTag: "Punkt / zabytek",
    dayPrefix: "Dzień",
    moveDayLabel: "Przenieś na dzień",
    dateLabel: "Data",
    cityLabel: "Wyjazd",
    moveUp: "Przesuń wyżej",
    moveDown: "Przesuń niżej",
    replace: "Zamień",
    remove: "Usuń",
    syncCityBanner: (count, city) =>
      `${count} ${count === 1 ? "wycieczka ma" : "wycieczki mają"} inne miasto wyjazdu niż ${city}.`,
    syncCityBtn: (city) => `Ustaw wszystkie na ${city}`,
    clearPlan: "Wyczyść plan",
  },
  conflicts: {
    eyebrow: "Kontrola terminów",
    blockingTitle: "Wykryto konflikt w planie",
    advisoryTitle: "Uwaga do harmonogramu",
    quickFixes: "Szybkie poprawki",
    unavailableTitle: "Uwaga o dostępności",
    moveToNextDate: (date) => `Przenieś na ${date}`,
  },
  overload: {
    title: "Kontrola tempa dnia",
    dayOverloaded: (dayLabel, hours, count) =>
      `${dayLabel} jest mocno napięty (${hours} godz., liczba punktów: ${count}). Rozważ przeniesienie jednego punktu na spokojniejszy dzień.`,
    moveToFreeDay: (date) => `Przenieś ostatni punkt na ${date}`,
  },
  review: {
    eyebrow: "04 · Podgląd wizualny",
    title: ["Twój wyjazd,", "dzień po dniu."],
    subtitle:
      "Pomarańczowy pasek pokazuje, jaką część dnia hotelowego (06:00–22:00) zajmuje wycieczka. Możesz zamieniać sąsiednie dni, aby zrównoważyć zwiedzanie i odpoczynek.",
    printBtn: "Drukuj plan dnia",
    restDay: "Dzień wolny — plaża, hotel lub czas bez sztywnego planu",
    tourDay: (day, days) =>
      day === days
        ? `Dzień ${day} z ${days}, powrót`
        : `Dzień ${day} z ${days}`,
    swapEarlier: "Zamień z poprzednim dniem",
    swapLater: "Zamień z kolejnym dniem",
    plannedHours: (hours) => `${hours} godz. w planie`,
    stopsCount: (count) =>
      count === 1 ? "1 punkt" : count < 5 ? `${count} punkty` : `${count} punktów`,
    overloadedBadge: "Intensywny dzień",
    clearDayBadge: "Wolny",
  },
  quote: {
    eyebrow: "05 · Symulacja wyceny",
    summaryTitle: "Podsumowanie kosztów",
    tierComparisonTitle: "Porównanie stawek za osobę",
    tierComparisonNote:
      "Zarówno Standard, jak i VIP rozliczane są za osobę — wariant VIP jest zawsze droższy. Zakres opcji VIP potwierdza organizator.",
    attractionsNote: (count) =>
      `Plan obejmuje ${count} ${count === 1 ? "dodatkowy zabytek" : count < 5 ? "dodatkowe zabytki" : "dodatkowych zabytków"} — lokalny organizator uwzględni je w indywidualnej trasie i wycenie.`,
    perPersonNote: "Stawki orientacyjne za osobę · ostateczną cenę potwierdza organizator.",
    formEyebrow: "Zapisz zapytanie (podgląd)",
    formTitle: ["Poproś o", "wycenę planu."],
    formSubtitle:
      "Twój plan, wybrane zabytki i szacunek kosztów zapisywane są lokalnie w tej przeglądarce. Żadna płatność ani wiadomość nie jest wysyłana.",
    firstNameLabel: "Imię",
    lastNameLabel: "Nazwisko",
    emailLabel: "E-mail",
    phoneLabel: "Telefon",
    whatsappLabel: "WhatsApp (opcjonalnie)",
    notesLabel: "Uwagi dla organizatora",
    notesPlaceholder:
      "Nazwa hotelu, foteliki dziecięce, preferowane tempo zwiedzania lub dodatkowe przystanki…",
    submitBtn: "Wyślij zapytanie (demo)",
    demoNote:
      "Tryb podglądu: zapytanie zostaje zapisane lokalnie w przeglądarce. Ostateczne terminy i ceny potwierdza lokalny organizator.",
    confirmationBadge: "Symulacja wyceny zapisana",
    confirmationRef: "Numer zapytania",
    confirmationNotice:
      "Zapisano lokalnie w tej przeglądarce (tryb podglądu). Nie pobrano płatności i nie wysłano zewnętrznego e-maila.",
    savedQuotesTitle: "Zapisane zapytania w tej przeglądarce",
    buildAnotherBtn: "Edytuj lub ułóż nowy plan",
    viewItineraryBtn: "Wróć do podglądu dni",
    errors: {
      emptyPlan: "Dodaj co najmniej jedną wycieczkę lub atrakcję przed zapisaniem zapytania.",
      firstName: "Podaj imię.",
      lastName: "Podaj nazwisko.",
      email: "Podaj poprawny adres e-mail.",
      phone: "Podaj numer telefonu lub WhatsApp (min. 6 znaków).",
    },
  },
  request: {
    book: "Poproś o rezerwację",
    quote: "Poproś o wycenę",
    view: "Zobacz zapytanie",
    start: "Wybierz pierwszą wycieczkę",
    intro: "Twój plan jest już w zapytaniu. Dodaj dane kontaktowe i wyślij.",
    reassure: "Nie musisz wcześniej zapisywać planu. Teraz nic nie płacisz.",
    clash: "Część terminów wymaga sprawdzenia. Możesz wysłać plan, a my zaproponujemy inne daty.",
    seeClash: "Zobacz, które",
  },
  mobileBar: {
    plannedLabel: (excursions, attractions) => {
      const parts: string[] = [];
      if (excursions > 0) {
        parts.push(
          excursions === 1
            ? "1 wycieczka"
            : excursions < 5
              ? `${excursions} wycieczki`
              : `${excursions} wycieczek`,
        );
      }
      if (attractions > 0) {
        parts.push(
          attractions === 1
            ? "1 zabytek"
            : attractions < 5
              ? `${attractions} zabytki`
              : `${attractions} zabytków`,
        );
      }
      return parts.join(" · ") || "Pusty plan";
    },
  },
  regions: {
    kairouan: "Kairuan",
    sahel: "Wybrzeże Sahelu",
    zaghouan: "Zaghuan",
    "cap-bon": "Przylądek Bon",
    "greater-tunis": "Wielki Tunis",
    "north-west": "Północny Zachód",
    sahara: "Sahara i Południe",
  },
  attractionCategories: {
    "religious-site": "Dziedzictwo sakralne",
    monument: "Zabytek",
    "old-town": "Medyna i stare miasto",
    archaeology: "Archeologia",
    museum: "Muzeum",
    fortress: "Twierdza i ribat",
    village: "Miasteczko",
    "craft-town": "Rzemiosło i suk",
    viewpoint: "Punkt widokowy",
    marina: "Marina i wybrzeże",
    nature: "Natura i oaza",
    desert: "Pustynia",
  },
};

export function getTripBuilderCopy(locale: ActiveLocale): TripBuilderCopy {
  return locale === "pl" ? PL_COPY : EN_COPY;
}
