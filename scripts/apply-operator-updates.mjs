// Operator updates of December 2026 (see docs/OPERATOR-UPDATES-DJERBA.md).
// Idempotent: run it again and nothing changes. Rewrites data/excursions.json
// and the Polish overlay data/i18n/pl/excursions.pl.json.
//
// 1. Circuit season: every circuit (3+ days) operates November–April only.
//    Two-day Sahara excursions keep their own months.
// 2. Circuit logistics: no clock times on circuit stops; pickup, daily timings
//    and lunch stops are coordinated with the guide. Itineraries, stops and
//    meal inclusions stay as they are.
// 3. Optional Extras: removed from every product (excursion extras and the
//    circuits' optional experiences). Variants (Standard/VIP, hotel/camp night,
//    with/without lunch) are not extras and are untouched.
import { readFile, writeFile } from "node:fs/promises";

/** A shallow copy without one key. */
const omit = (object, key) => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));
const read = async (f) => JSON.parse(await readFile(f, "utf8"));
const write = (f, data) => writeFile(f, `${JSON.stringify(data, null, 2)}\n`);

export const CIRCUIT_MIN_DAYS = 3;
export const CIRCUIT_MONTHS = [1, 2, 3, 4, 11, 12];
export const CIRCUIT_SEASONS = ["autumn", "winter", "spring"];

export const GUIDE = {
  pickup: {
    en: "Pickup arrangements and daily timings will be coordinated directly with your guide.",
    pl: "Szczegóły odbioru i godziny poszczególnych dni ustalisz bezpośrednio ze swoim przewodnikiem.",
  },
  meals: {
    en: "Meal arrangements and lunch stops will be discussed with your guide.",
    pl: "Posiłki i przerwy na obiad omówisz ze swoim przewodnikiem.",
  },
  season: {
    en: "Available November–April. This circuit runs only between 1 November and 30 April, and the whole trip must end by 30 April. You can browse it all year and request any eligible future date.",
    pl: "Dostępne od listopada do kwietnia. Ten objazd odbywa się wyłącznie od 1 listopada do 30 kwietnia, a cała podróż musi zakończyć się do 30 kwietnia. Możesz go przeglądać przez cały rok i wybrać dowolny dostępny termin w przyszłości.",
  },
};

// Stop notes that promised a pickup or return time, or a set lunch place.
const PICKUP_NOTE = /pickup time|godzin[ęa] odbioru|return time|godzina powrotu|powrót zależy/i;
const LUNCH_PLACE_NOTE = /^(Lunch in a traditional restaurant\.|Lunch stop nearby\.|Obiad w tradycyjnej restauracji\.|Przerwa na obiad w pobliżu\.|W pobliżu przerwa obiadowa\.)$/i;

const isCircuit = (tour) => tour.durationDays >= CIRCUIT_MIN_DAYS;

// Circuit texts that described May–October operation, rewritten for the
// November–April season. [English before, after, Polish before, after].
const SEASON_TEXT = [
  [
    "Usually in the early evening from June to September, if the sea is calm.",
    "Circuits run from November to April, when the sea is usually too cool for a swim; the stop in Tabarka is for the old port and the coast.",
    "Zwykle wczesnym wieczorem od czerwca do września, jeśli morze jest spokojne.",
    "Objazdy odbywają się od listopada do kwietnia, gdy morze jest zwykle za chłodne na kąpiel; postój w Tabarce to stary port i wybrzeże.",
  ],
  [
    "Is it too hot in summer?",
    "When does this circuit run?",
    "Czy latem nie jest za gorąco?",
    "Kiedy odbywa się ten objazd?",
  ],
  [
    "July and August are very hot in the south. Visits move to early morning and evening, and hotels replace camps.",
    "Only from November to April, and the whole trip must end by 30 April. Days in the south are mild then; desert nights are cold, so bring warm layers.",
    "Lipiec i sierpień są na południu bardzo gorące. Zwiedzanie przenosi się na rano i wieczór, a obozy zastępują hotele.",
    "Wyłącznie od listopada do kwietnia, a cała podróż musi zakończyć się do 30 kwietnia. Dni na południu są wtedy łagodne, a noce na pustyni zimne, więc zabierz ciepłe warstwy.",
  ],
  [
    "Runs only in the cool season, October to April",
    "Runs only in the cool season, November to April",
    "Tylko w chłodnym sezonie, od października do kwietnia",
    "Tylko w chłodnym sezonie, od listopada do kwietnia",
  ],
  [
    "The route runs only from October to April, when temperatures suit both people and animals.",
    "The route runs only from November to April, when temperatures suit both people and animals.",
    "Trasa działa tylko od października do kwietnia",
    "Trasa działa tylko od listopada do kwietnia",
  ],
  [
    "The north-west is green and cooler; bring a light jacket outside summer.",
    "The north-west is green and cooler; bring a warm jacket for the evenings.",
    "Północny zachód jest zielony i chłodniejszy; poza latem zabierz lekką kurtkę.",
    "Północny zachód jest zielony i chłodniejszy; na wieczory zabierz ciepłą kurtkę.",
  ],
];

function rewriteSeasonText(value, lang) {
  if (typeof value === "string") {
    let out = value;
    for (const [enA, enB, plA, plB] of SEASON_TEXT) {
      const [from, to] = lang === "en" ? [enA, enB] : [plA, plB];
      out = out.split(from).join(to);
    }
    return out;
  }
  if (Array.isArray(value)) return value.map((item) => rewriteSeasonText(item, lang));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewriteSeasonText(v, lang)]));
  }
  return value;
}

function guideNote(note, lang) {
  if (!note) return note;
  if (PICKUP_NOTE.test(note)) return GUIDE.pickup[lang];
  if (LUNCH_PLACE_NOTE.test(note.trim())) return GUIDE.meals[lang];
  return note;
}

function withGuideLines(list, lang) {
  const lines = [GUIDE.pickup[lang], GUIDE.meals[lang]];
  return [...lines, ...(list ?? []).filter((line) => !lines.includes(line))];
}

export function updateTour(tour) {
  // Optional extras are withdrawn: the fields go, not just their contents.
  const next = omit(tour, "optionalExtras");
  if (next.circuit) {
    next.circuit = omit(next.circuit, "optionalExperiences");
  }
  if (!isCircuit(tour)) return next;
  Object.assign(next, rewriteSeasonText(next, "en"));

  next.operatingMonths = [...CIRCUIT_MONTHS];
  next.availableSeasons = [...CIRCUIT_SEASONS];
  const recommended = (tour.recommendedSeasons ?? []).filter((s) => CIRCUIT_SEASONS.includes(s));
  next.recommendedSeasons = recommended.length > 0 ? recommended : ["winter", "spring"];
  next.seasonalNote = GUIDE.season.en;
  next.goodToKnow = withGuideLines(tour.goodToKnow, "en");
  next.checkpoints = tour.checkpoints.map((cp) => {
    return { ...omit(cp, "illustrativeTime"), expandableNotes: guideNote(cp.expandableNotes, "en") };
  });
  next.departureOptions = tour.departureOptions.map((option) => {
    return {
      ...omit(option, "checkpointTimes"),
      schedule: { ...option.schedule, scheduleNote: GUIDE.pickup.en },
      availability: {
        ...option.availability,
        operatingMonths: [...CIRCUIT_MONTHS],
        availableSeasons: [...CIRCUIT_SEASONS],
      },
    };
  });
  return next;
}

export function updatePolishOverlay(overlay, tour) {
  const next = { ...overlay };
  delete next.optionalExtras;
  if (!isCircuit(tour)) return next;
  Object.assign(next, rewriteSeasonText(next, "pl"));
  next.seasonalNote = GUIDE.season.pl;
  next.goodToKnow = withGuideLines(overlay.goodToKnow, "pl");
  if (overlay.checkpoints) {
    next.checkpoints = Object.fromEntries(
      Object.entries(overlay.checkpoints).map(([id, cp]) => {
        return [id, { ...omit(cp, "illustrativeTime"), ...(cp.expandableNotes ? { expandableNotes: guideNote(cp.expandableNotes, "pl") } : {}) }];
      }),
    );
  }
  if (overlay.departureOptions) {
    next.departureOptions = Object.fromEntries(
      Object.entries(overlay.departureOptions).map(([city, option]) => [
        city,
        { ...option, schedule: { ...(option.schedule ?? {}), scheduleNote: GUIDE.pickup.pl } },
      ]),
    );
  }
  return next;
}

async function main() {
  const tours = await read("data/excursions.json");
  const pl = await read("data/i18n/pl/excursions.pl.json");
  const updated = tours.map(updateTour);
  const plUpdated = Object.fromEntries(
    Object.entries(pl).map(([slug, overlay]) => {
      const tour = tours.find((t) => t.slug === slug);
      return [slug, tour ? updatePolishOverlay(overlay, tour) : overlay];
    }),
  );
  await write("data/excursions.json", updated);
  await write("data/i18n/pl/excursions.pl.json", plUpdated);
  const circuits = updated.filter(isCircuit);
  console.log(`circuits limited to November–April: ${circuits.length}`);
  console.log(
    `optional extras left: ${updated.filter((t) => "optionalExtras" in t || (t.circuit && "optionalExperiences" in t.circuit)).length}`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
