// Writes the circuits adapted from the Carrefour Voyages Tunisia catalogue
// (December 2026 review) into data/excursions.json and the Polish overlay.
// Route facts only were taken from the reference; all text is original.
//
//   node scripts/add-carrefour-circuits.mjs          # write the records
//   node scripts/build-routes.mjs                     # road lines per hub
//   node scripts/add-carrefour-circuits.mjs --times   # times from the roads
//
// See docs/CARREFOUR-CATALOGUE-AUDIT.md and docs/CIRCUIT-PRODUCT-MATRIX.md.
import { readFile, writeFile } from "node:fs/promises";

const read = async (f) => JSON.parse(await readFile(f, "utf8"));
const write = (f, data) => writeFile(f, `${JSON.stringify(data, null, 2)}\n`);
const T = (en, pl) => ({ en, pl });

const HUBS = ["monastir", "sousse", "port-el-kantaoui", "mahdia", "hammamet", "tunis"];
const HUB_CODE = { monastir: "mon", sousse: "sou", "port-el-kantaoui": "por", mahdia: "mah", hammamet: "ham", tunis: "tun" };
const CAR = "https://voyages.carrefour.fr/circuits";

const MEALS = {
  none: { breakfast: "not-included", lunch: "not-included", dinner: "not-included" },
  D: { breakfast: "not-included", lunch: "not-included", dinner: "included" },
  BLD: { breakfast: "included", lunch: "included", dinner: "included" },
  BD: { breakfast: "included", lunch: "not-included", dinner: "included" },
  B: { breakfast: "included", lunch: "not-included", dinner: "not-included" },
  BL: { breakfast: "included", lunch: "included", dinner: "not-included" },
};

const LANGS = ["en", "fr", "de", "pl"];
const COMMON_INFO = [
  T(
    "A passport valid for at least three months after your return is the usual requirement for EU citizens; check the rules for your nationality before booking.",
    "Zwykle wymagany jest paszport ważny co najmniej trzy miesiące po powrocie (obywatele UE); przed rezerwacją sprawdź przepisy dla swojego obywatelstwa.",
  ),
  T(
    "Hotels charge a local tourist tax per adult and night, paid at reception.",
    "Hotele pobierają lokalną opłatę turystyczną za osobę dorosłą i noc, płatną w recepcji.",
  ),
  T(
    "Mosques, mausoleums and rural villages ask for covered shoulders and knees.",
    "W meczetach, mauzoleach i wioskach obowiązują zakryte ramiona i kolana.",
  ),
];

const STANDARD_VS_VIP = (stayStd, stayVip) => [
  {
    label: T("Group", "Grupa"),
    standard: T("Shared, 2 to 16 travellers", "Wspólna, od 2 do 16 osób"),
    vip: T("Your party only, up to 6 travellers", "Tylko Twoja grupa, do 6 osób"),
  },
  {
    label: T("Vehicle", "Pojazd"),
    standard: T("Air-conditioned minibus or coach", "Klimatyzowany minibus lub autokar"),
    vip: T("Private air-conditioned car or van with driver", "Prywatny klimatyzowany samochód lub van z kierowcą"),
  },
  {
    label: T("Guide", "Przewodnik"),
    standard: T("Licensed guide for the group", "Licencjonowany przewodnik grupy"),
    vip: T("Your own licensed guide", "Własny licencjonowany przewodnik"),
  },
  { label: T("Accommodation", "Noclegi"), standard: stayStd, vip: stayVip },
  {
    label: T("Pace", "Tempo"),
    standard: T("Fixed daily plan", "Stały plan dnia"),
    vip: T("Start times and stops adjusted to you", "Godziny i postoje dopasowane do Ciebie"),
  },
];

const FAMILY_ALL = {
  level: "all-ages",
  note: T(
    "Suitable for families; drives are short and nights are in hotels or a guesthouse.",
    "Odpowiednia dla rodzin; przejazdy są krótkie, a noclegi w hotelach lub pensjonacie.",
  ),
};
const PRICING = {
  singleSupplement: null,
  childRule: T(
    "Children up to 12 sharing a room with two adults receive a reduced price, confirmed with the quote.",
    "Dzieci do 12 lat w pokoju z dwojgiem dorosłych mają obniżoną cenę, potwierdzaną w ofercie.",
  ),
  occupancy: T(
    "Prices are per person in a double or twin room. Single rooms carry a supplement; triple rooms are usually a double with an extra bed.",
    "Ceny dotyczą osoby w pokoju dwuosobowym. Pokój jednoosobowy wymaga dopłaty; pokój trzyosobowy to zwykle dwuosobowy z dostawką.",
  ),
};

const HOTEL_ENDPOINTS = {
  arrival: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
  departure: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
  endpointNote: T(
    "We collect you at your hotel in one of our six towns. Arriving on the first day? A transfer from Monastir, Enfidha-Hammamet or Tunis-Carthage airport can be added on request. International flights are not included.",
    "Odbieramy Cię z hotelu w jednym z naszych sześciu miast. Przylatujesz pierwszego dnia? Na życzenie dodamy transfer z lotniska Monastir, Enfidha-Hammamet lub Tunis-Kartagina. Loty międzynarodowe nie są wliczone.",
  ),
};

const stdIncluded = (nights, extra = []) => [
  T("Air-conditioned transport for the whole route", "Klimatyzowany transport na całej trasie"),
  T(`${nights} nights as listed, confirmed by the operator`, `${nights} noclegów jak w planie, potwierdzanych przez organizatora`),
  T("Meals marked as included in the day plan", "Posiłki oznaczone w planie dnia jako wliczone"),
  T("Licensed guide", "Licencjonowany przewodnik"),
  ...extra,
];
const stdExcluded = [
  T("International flights and travel insurance", "Loty międzynarodowe i ubezpieczenie podróżne"),
  T("Drinks, tips and personal purchases", "Napoje, napiwki i zakupy osobiste"),
  T("Optional experiences", "Doświadczenia dodatkowe"),
  T("Local hotel tourist tax, paid at reception", "Lokalna opłata turystyczna, płatna w recepcji hotelu"),
];

// ───────────────────────────── the circuits ─────────────────────────────

const CIRCUITS = [
  {
    slug: "five-day-authentic-tunisia-zaghouan-carthage-cap-bon",
    code: "au5",
    title: T("5-Day Authentic Tunisia: Zaghouan, Carthage & Cap Bon", "Pięć dni autentycznej Tunezji: Zaghouan, Kartagina i Cap Bon"),
    subtitle: T(
      "Two nights at a rural guesthouse under the Zaghouan mountain, with Carthage, the medina of Tunis and the Cap Bon coast close by.",
      "Dwie noce w wiejskim pensjonacie pod górą Zaghouan, a w pobliżu Kartagina, medyna Tunisu i wybrzeże Cap Bon.",
    ),
    region: T("Hammamet, Zaghouan, Zriba El Oulia, Carthage, Tunis, Korbous & Nabeul", "Hammamet, Zaghouan, Zriba El Oulia, Kartagina, Tunis, Korbous i Nabeul"),
    category: "cultural-historical",
    secondary: ["mediterranean-coastal", "family"],
    days: 5,
    featured: true,
    seasons: ["spring", "autumn", "winter"],
    months: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12],
    difficulty: "easy",
    family: true,
    summary: T(
      "A short journey through the green north-east: the Roman water temple and the hill village of Zriba, two nights in the countryside, a day in Carthage, Sidi Bou Saïd and the medina of Tunis, then the hot springs of Korbous and the potters of Nabeul.",
      "Krótka podróż po zielonym północnym wschodzie: rzymska Świątynia Wód i górska wioska Zriba, dwie noce na wsi, dzień w Kartaginie, Sidi Bou Saïd i medynie Tunisu, a potem gorące źródła Korbous i garncarze z Nabeul.",
    ),
    editorial: T(
      "This is Tunisia at walking pace. Most of the journey happens within an hour of Hammamet, so you spend the days in places rather than on the road.\nThe heart of it is two nights in the countryside below Zaghouan, where the springs that once fed Carthage still rise. You bake bread in a wood oven, watch an old olive press at work and walk up to the abandoned Berber village of Zriba El Oulia as the light goes. From there, Carthage, Sidi Bou Saïd and the medina of Tunis are an easy day out.\nThe last full day follows the Cap Bon coast to the hot springs at Korbous and the pottery workshops of Nabeul, and ends with a farewell dinner in Hammamet.",
      "To Tunezja w tempie spaceru. Większość podróży odbywa się w promieniu godziny jazdy od Hammametu, więc dni spędzasz na miejscu, a nie w drodze.\nSercem trasy są dwie noce na wsi pod Zaghouanem, gdzie wciąż biją źródła, które kiedyś zaopatrywały Kartaginę. Pieczesz chleb w piecu opalanym drewnem, oglądasz pracę dawnej tłoczni oliwy i o zmierzchu wchodzisz do opuszczonej berberyjskiej wioski Zriba El Oulia. Stamtąd Kartagina, Sidi Bou Saïd i medyna Tunisu to łatwa jednodniowa wycieczka.\nOstatni pełny dzień prowadzi wybrzeżem Cap Bon do gorących źródeł w Korbous i pracowni ceramiki w Nabeul, a kończy się kolacją pożegnalną w Hammamecie.",
    ),
    highlights: [
      T("Two nights at a rural guesthouse below the Zaghouan mountain", "Dwie noce w wiejskim pensjonacie pod górą Zaghouan"),
      T("The Roman Water Temple that fed Carthage's aqueduct", "Rzymska Świątynia Wód, z której wypływał akwedukt Kartaginy"),
      T("Sunset in the abandoned hill village of Zriba El Oulia", "Zachód słońca w opuszczonej górskiej wiosce Zriba El Oulia"),
      T("Carthage, Sidi Bou Saïd and the medina of Tunis in one day", "Kartagina, Sidi Bou Saïd i medyna Tunisu w jeden dzień"),
      T("Hot springs at Korbous and the potters of Nabeul", "Gorące źródła w Korbous i garncarze z Nabeul"),
    ],
    included: stdIncluded(4, [T("Bread-baking and traditional crafts at the guesthouse", "Pieczenie chleba i tradycyjne rzemiosło w pensjonacie")]),
    excluded: [...stdExcluded, T("Site entrance fees, unless the offer includes them", "Bilety wstępu, chyba że oferta je obejmuje")],
    goodToKnow: [
      T("No day has more than about three and a half hours on the road; day 4 along the Cap Bon coast is the longest.", "Żaden dzień nie ma więcej niż około trzech i pół godziny w drodze; najdłuższy jest dzień 4 wzdłuż wybrzeża Cap Bon."),
      T("The path up to Zriba El Oulia is rough and steep in places; good shoes help.", "Ścieżka do Zriby El Oulia jest miejscami stroma i nierówna; przydadzą się wygodne buty."),
      T("Guests already staying in Hammamet can keep their own hotel for nights 1 and 4.", "Goście mieszkający już w Hammamecie mogą zostać w swoim hotelu w noce 1 i 4."),
      T("This is a proposed journey. Dates, the guesthouse, hotels, meals and prices are confirmed by the operator before any booking.", "To proponowana podróż. Terminy, pensjonat, hotele, posiłki i ceny organizator potwierdza przed rezerwacją."),
    ],
    seasonalNote: T(
      "Best from September to June. Zaghouan is green and cool in winter and spring; in July and August the hill walk is best left for the evening.",
      "Najlepiej od września do czerwca. Zimą i wiosną Zaghouan jest zielony i chłodny; w lipcu i sierpniu spacer pod górę lepiej zostawić na wieczór.",
    ),
    weather: T("Winter rain can make the path to Zriba slippery; the guide may shorten it.", "Zimowy deszcz może sprawić, że ścieżka do Zriby będzie śliska; przewodnik może ją skrócić."),
    images: ["zaghouan-temple-nymphaeum", "zriba-village-above", "zaghouan-spring-fields", "carthage-antonine-sea", "sidi-bou-said-rooftops", "tunis-medina-souks", "korbous-coast-sunset", "nabeul-potter", "hammamet-medina-rooftops"],
    cover: "zriba-village-above",
    checkpoints: [
      ["dep", 1, "departure", T("Hotel pickup or airport arrival", "Odbiór z hotelu lub przylot"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "hammamet-beach", T("Your guide meets you at your hotel, or at the airport if you arrive that day.", "Przewodnik spotyka Cię w hotelu albo na lotnisku, jeśli przylatujesz tego dnia.")],
      ["ham1", 1, "overnight", T("Night in Hammamet", "Noc w Hammamecie"), T("Hammamet", "Hammamet"), [36.37, 10.545], 60, "hammamet-yasmine-marina", T("A free afternoon by the sea and a welcome dinner.", "Wolne popołudnie nad morzem i kolacja powitalna."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["temple", 2, "attraction", T("Water Temple of Zaghouan", "Świątynia Wód w Zaghouanie"), T("Zaghouan", "Zaghouan"), [36.3871, 10.1312], 50, "zaghouan-temple-nymphaeum", T("The Roman sanctuary at the spring that fed Carthage's aqueduct.", "Rzymskie sanktuarium przy źródle, które zasilało akwedukt Kartaginy."), null, "zaghouan-water-temple"],
      ["town", 2, "attraction", T("Zaghouan old town", "Stare miasto Zaghouan"), T("Zaghouan", "Zaghouan"), [36.4056, 10.1431], 40, "zaghouan-mountain", T("The Roman gate and the mausoleum of Sidi Ali Azouz.", "Rzymska brama i mauzoleum Sidi Alego Azouza."), null, "zaghouan-town"],
      ["zriba", 2, "attraction", T("Zriba El Oulia at sunset", "Zriba El Oulia o zachodzie słońca"), T("Zriba El Oulia", "Zriba El Oulia"), [36.3422, 10.2519], 70, "zriba-evening-lane", T("An abandoned Berber village of stone houses on the hillside.", "Opuszczona berberyjska wioska kamiennych domów na zboczu."), T("Uneven paths; sturdy shoes.", "Nierówne ścieżki; wygodne buty."), "zriba-el-oulia"],
      ["gh1", 2, "overnight", T("Night at a rural guesthouse", "Noc w wiejskim pensjonacie"), T("Countryside near Zaghouan", "Wieś pod Zaghouanem"), [36.4, 10.155], 120, "zaghouan-spring-fields", T("Bread from the wood oven, an old olive press and a farmhouse dinner.", "Chleb z pieca opalanego drewnem, dawna tłocznia oliwy i wiejska kolacja."), T("Guesthouse confirmed by the operator.", "Pensjonat potwierdza organizator.")],
      ["carth", 3, "attraction", T("Carthage: Antonine Baths and Byrsa", "Kartagina: Termy Antoninusa i Byrsa"), T("Carthage", "Kartagina"), [36.8543, 10.3351], 90, "carthage-antonine-sea", T("The Roman baths by the sea and the hill of the Punic city.", "Rzymskie termy nad morzem i wzgórze punickiego miasta."), null, "carthage-antonine-baths"],
      ["sbs", 3, "attraction", T("Sidi Bou Saïd", "Sidi Bou Saïd"), T("Sidi Bou Saïd", "Sidi Bou Saïd"), [36.8717, 10.3472], 60, "sidi-bou-said-rooftops", T("Blue doors, white walls and mint tea above the bay.", "Niebieskie drzwi, białe ściany i herbata miętowa nad zatoką."), null, "sidi-bou-said"],
      ["medina", 3, "attraction", T("Medina of Tunis", "Medyna Tunisu"), T("Tunis", "Tunis"), [36.7989, 10.1714], 90, "tunis-medina-souks", T("The covered souks around the Zitouna Mosque.", "Kryte suki wokół meczetu Az-Zajtuna."), T("Lunch in a traditional restaurant.", "Obiad w tradycyjnej restauracji."), "tunis-medina"],
      ["gh2", 3, "overnight", T("Second night at the guesthouse", "Druga noc w pensjonacie"), T("Countryside near Zaghouan", "Wieś pod Zaghouanem"), [36.4, 10.155], 45, "zaghouan-massif", T("Back to the quiet of the countryside for dinner.", "Powrót do wiejskiej ciszy na kolację."), T("Guesthouse confirmed by the operator.", "Pensjonat potwierdza organizator.")],
      ["korb", 4, "attraction", T("Korbous hot springs", "Gorące źródła w Korbous"), T("Korbous", "Korbous"), [36.8286, 10.5725], 60, "korbous-coast-sunset", T("Warm mineral springs where the Cap Bon hills meet the sea.", "Ciepłe źródła mineralne tam, gdzie wzgórza Cap Bon schodzą do morza."), T("Bring a small towel for a foot bath.", "Weź mały ręcznik na kąpiel stóp.")],
      ["nab", 4, "attraction", T("Nabeul potters and spice market", "Garncarze i targ przypraw w Nabeul"), T("Nabeul", "Nabeul"), [36.4542, 10.7347], 75, "nabeul-potter", T("A pottery workshop and the stalls of harissa and spices.", "Pracownia ceramiki i stragany z harissą i przyprawami."), T("A turn at the wheel may be offered.", "Możliwa próba przy kole garncarskim."), "nabeul"],
      ["hamm", 4, "attraction", T("Hammamet medina", "Medyna Hammametu"), T("Hammamet", "Hammamet"), [36.3941, 10.6142], 45, "hammamet-medina-rooftops", T("A walk inside the walls to the kasbah above the sea.", "Spacer w murach do kasby nad morzem."), null, "hammamet-medina"],
      ["ham2", 4, "overnight", T("Night in Hammamet", "Noc w Hammamecie"), T("Hammamet", "Hammamet"), [36.37, 10.545], 60, "hammamet-yasmine-marina", T("A farewell dinner with live music.", "Kolacja pożegnalna z muzyką na żywo."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["ret", 5, "return", T("Free morning and return", "Wolny poranek i powrót"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "hammamet-beach", T("Time by the sea, then the drive to your hotel or the airport.", "Czas nad morzem, potem przejazd do hotelu lub na lotnisko.")],
    ],
    plan: {
      nights: 4,
      ...HOTEL_ENDPOINTS,
      days: [
        { day: 1, title: T("Arrival and Hammamet", "Przyjazd i Hammamet"), summary: T("Pickup at your hotel or the airport, a free afternoon on the beach and a welcome dinner.", "Odbiór z hotelu lub lotniska, wolne popołudnie na plaży i kolacja powitalna."), meals: { breakfast: "not-included", lunch: "not-included", dinner: "to-confirm" }, accommodationId: "hammamet" },
        { day: 2, title: T("Zaghouan, the guesthouse and Zriba El Oulia", "Zaghouan, pensjonat i Zriba El Oulia"), summary: T("The Water Temple and the old town in the morning, crafts and the olive press at the guesthouse after lunch, Zriba at sunset.", "Rano Świątynia Wód i stare miasto, po obiedzie rzemiosło i tłocznia oliwy w pensjonacie, o zachodzie Zriba."), meals: MEALS.BLD, accommodationId: "guesthouse" },
        { day: 3, title: T("Carthage, Sidi Bou Saïd and the medina of Tunis", "Kartagina, Sidi Bou Saïd i medyna Tunisu"), summary: T("The ruins by the sea, tea above the bay, lunch in town and the souks, then back to the countryside.", "Ruiny nad morzem, herbata nad zatoką, obiad w mieście i suki, potem powrót na wieś."), meals: MEALS.BLD, accommodationId: "guesthouse" },
        { day: 4, title: T("Korbous, Nabeul and Hammamet", "Korbous, Nabeul i Hammamet"), summary: T("Hot springs on the Cap Bon coast, a fish lunch, the potters of Nabeul and a farewell dinner in Hammamet.", "Gorące źródła na wybrzeżu Cap Bon, obiad z ryb, garncarze z Nabeul i kolacja pożegnalna w Hammamecie."), meals: { breakfast: "included", lunch: "included", dinner: "included" }, accommodationId: "hammamet" },
        { day: 5, title: T("Free morning and departure", "Wolny poranek i wyjazd"), summary: T("Breakfast by the sea and free time, then the drive to your hotel or the airport.", "Śniadanie nad morzem i czas wolny, potem przejazd do hotelu lub na lotnisko."), meals: MEALS.B, accommodationId: null },
      ],
      accommodations: [
        { id: "hammamet", type: "beach-hotel", place: T("Hammamet", "Hammamet"), category: T("4-star beach hotel", "Hotel 4* przy plaży"), vipCategory: T("5-star beach hotel", "Hotel 5* przy plaży"), status: "illustrative", description: T("Nights 1 and 4, near the beach at Hammamet or Yasmine Hammamet.", "Noce 1 i 4, blisko plaży w Hammamecie lub Yasmine Hammamet."), roomTypes: ["single", "double", "twin", "triple"], imageId: "hammamet-yasmine-marina", imageIllustrative: true },
        { id: "guesthouse", type: "rural-guesthouse", place: T("Near Zaghouan", "Pod Zaghouanem"), category: T("Rural guesthouse", "Wiejski pensjonat"), status: "illustrative", description: T("Nights 2 and 3 in a farm guesthouse with rooms in traditional buildings, private bathrooms and home cooking.", "Noce 2 i 3 w gospodarstwie z pokojami w tradycyjnych budynkach, własnymi łazienkami i domową kuchnią."), roomTypes: ["double", "twin", "triple", "family"], imageId: "zaghouan-spring-fields", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "hammam", day: 2, title: T("Hammam and massage at the guesthouse", "Hammam i masaż w pensjonacie"), description: T("A traditional steam bath in the afternoon free time.", "Tradycyjna łaźnia parowa w wolne popołudnie.") },
        { id: "ride", day: 2, title: T("Horse ride or hike on the Zaghouan slopes", "Konna przejażdżka lub wędrówka po zboczach Zaghouanu"), description: T("About an hour with a local guide, depending on the season.", "Około godziny z lokalnym przewodnikiem, zależnie od pory roku.") },
        { id: "pottery", day: 4, title: T("Pottery wheel session in Nabeul", "Lekcja przy kole garncarskim w Nabeul"), description: T("A short lesson with a potter; you keep what you make.", "Krótka lekcja z garncarzem; wykonany przedmiot zostaje u Ciebie.") },
        { id: "spa", day: 5, title: T("Hotel spa on the last morning", "Hotelowe spa ostatniego poranka"), description: T("A treatment at the hotel before departure.", "Zabieg w hotelu przed wyjazdem.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("4-star hotel and rural guesthouse", "Hotel 4* i wiejski pensjonat"), T("5-star hotel and the guesthouse's best rooms", "Hotel 5* i najlepsze pokoje pensjonatu")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 16 },
      familySuitability: FAMILY_ALL,
      pricing: PRICING,
      beachNights: { min: 1, max: 9 },
      importantInfo: [
        T("Guesthouse rooms are heated and air-conditioned, but simpler than a hotel.", "Pokoje w pensjonacie mają ogrzewanie i klimatyzację, ale są skromniejsze niż hotelowe."),
        ...COMMON_INFO,
      ],
      sources: [
        { label: "Carrefour Voyages: Circuit Tunisie Authentique", url: `${CAR}/tunisie/circuit-tunisie-authentique-depart-garanti-2-personnes?pageType=product&s_pid=665268`, productIds: ["665268", "747834", "672769", "679147"] },
      ],
    },
    faqs: [
      [T("Is the guesthouse a hotel?", "Czy pensjonat to hotel?"), T("No. It is a working farm with guest rooms. Rooms have private bathrooms; meals are home cooking. The operator names the property with the offer.", "Nie. To gospodarstwo z pokojami dla gości. Pokoje mają własne łazienki, posiłki to domowa kuchnia. Organizator podaje nazwę obiektu w ofercie.")],
      [T("Can we stay longer by the sea afterwards?", "Czy możemy potem zostać dłużej nad morzem?"), T("Yes. Add beach nights in the request; the team quotes a hotel in one of our six towns.", "Tak. Dodaj noce nad morzem w zapytaniu; zespół przygotuje ofertę hotelu w jednym z naszych sześciu miast.")],
    ],
  },

  {
    slug: "eight-day-coast-and-oasis-from-your-hotel",
    code: "co8",
    title: T("8-Day Coast & Oasis from Your Hotel", "Osiem dni: wybrzeże i oazy z Twojego hotelu"),
    subtitle: T(
      "A week based at your beach hotel, with two nights in the Sahara, a day in Tunis and Carthage, and free days for the sea or a spa.",
      "Tydzień w hotelu przy plaży, z dwiema nocami na Saharze, dniem w Tunisie i Kartaginie oraz wolnymi dniami na morze lub spa.",
    ),
    region: T("El Jem, Matmata, Douz, Tozeur, Chebika, Kairouan, Tunis, Carthage, Hammamet & Nabeul", "El Dżem, Matmata, Duz, Tozeur, Szebika, Kairuan, Tunis, Kartagina, Hammamet i Nabeul"),
    category: "sahara-desert",
    secondary: ["cultural-historical", "mediterranean-coastal"],
    days: 8,
    featured: false,
    seasons: ["spring", "autumn", "winter"],
    months: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12],
    difficulty: "easy",
    family: true,
    summary: T(
      "Five nights at your own hotel on the coast and two in the south. The desert days cross El Jem, Matmata, the dunes of Douz, the Chott el Jerid and the mountain oases; two day trips reach Tunis, Carthage, Sidi Bou Saïd, Hammamet and Nabeul.",
      "Pięć nocy w Twoim hotelu na wybrzeżu i dwie na południu. Dni na pustyni prowadzą przez El Dżem, Matmatę, wydmy Duzu, Szott el-Dżerid i górskie oazy; dwie wycieczki jednodniowe docierają do Tunisu, Kartaginy, Sidi Bou Saïd, Hammametu i Nabeul.",
    ),
    editorial: T(
      "Many visitors want to see the desert and the great sites without giving up their beach hotel. This programme keeps your room on the coast and fills the week around it.\nThe south comes first, in three days: El Jem and the troglodyte houses of Matmata on the way to Douz, the salt flat and the oases of Chebika and Tamerza by four-wheel drive, and Kairouan on the way home. After a free day, a day trip takes in the medina of Tunis, Carthage and Sidi Bou Saïd, and another the medina of Hammamet and the potters of Nabeul.\nThe free days are yours: the beach, the pool or a thalassotherapy centre, which many hotels in Monastir, Sousse and Hammamet have.",
      "Wielu gości chce zobaczyć pustynię i najważniejsze zabytki, nie rezygnując z hotelu przy plaży. Ten program zostawia Twój pokój na wybrzeżu i wypełnia wokół niego cały tydzień.\nNajpierw południe, w trzy dni: El Dżem i troglodyckie domy Matmaty w drodze do Duzu, solne jezioro i oazy Szebika i Tamerza samochodem terenowym, a w drodze powrotnej Kairuan. Po wolnym dniu wycieczka do medyny Tunisu, Kartaginy i Sidi Bou Saïd, a kolejna do medyny Hammametu i garncarzy z Nabeul.\nWolne dni należą do Ciebie: plaża, basen albo centrum talasoterapii, które ma wiele hoteli w Monastyrze, Susie i Hammamecie.",
    ),
    highlights: [
      T("Keep your beach hotel for five of the seven nights", "Zostajesz w swoim hotelu przy plaży przez pięć z siedmiu nocy"),
      T("El Jem, Matmata and the dunes of Douz", "El Dżem, Matmata i wydmy Duzu"),
      T("Chebika and Tamerza by four-wheel drive", "Szebika i Tamerza samochodem terenowym"),
      T("A day in Tunis, Carthage and Sidi Bou Saïd", "Dzień w Tunisie, Kartaginie i Sidi Bou Saïd"),
      T("Free days for the beach or a thalassotherapy centre", "Wolne dni na plażę lub talasoterapię"),
    ],
    included: stdIncluded(2, [T("Four-wheel drive to the mountain oases", "Samochód terenowy do górskich oaz"), T("Two day trips from your hotel", "Dwie wycieczki jednodniowe z hotelu")]),
    excluded: [
      T("Your own hotel on the coast (five nights), unless you ask us to book it", "Twój hotel na wybrzeżu (pięć nocy), chyba że poprosisz nas o rezerwację"),
      ...stdExcluded,
      T("Thalassotherapy and spa treatments", "Talasoterapia i zabiegi spa"),
    ],
    goodToKnow: [
      T("The desert days are long: about six hours on the road on days 2 and 4, with stops between.", "Dni na pustyni są długie: około sześciu godzin w drodze w dniach 2 i 4, z postojami po drodze."),
      T("You keep your room at your hotel during the two nights in the south; tell your hotel, or ask us to arrange it.", "Na dwie noce na południu zatrzymujesz pokój w swoim hotelu; poinformuj hotel albo poproś nas o organizację."),
      T("The two day trips can swap days to suit hotel events or the weather.", "Dwie wycieczki jednodniowe mogą zamienić się dniami, zależnie od wydarzeń w hotelu lub pogody."),
      T("This is a proposed programme. Dates, hotels in the south, meals and prices are confirmed by the operator before any booking.", "To proponowany program. Terminy, hotele na południu, posiłki i ceny organizator potwierdza przed rezerwacją."),
    ],
    seasonalNote: T(
      "Best from October to May, when the desert days are pleasant and the coast is quiet. In summer the southern days start before dawn.",
      "Najlepiej od października do maja, gdy dni na pustyni są przyjemne, a wybrzeże spokojne. Latem dni na południu zaczynają się przed świtem.",
    ),
    weather: T("Sand wind in spring can close the four-wheel-drive track; the guide then takes the road.", "Wiosenny wiatr z piaskiem może zamknąć trasę terenową; przewodnik wybiera wtedy drogę asfaltową."),
    images: ["douz-desert-dunes", "el-jem-exterior", "matmata-troglodyte-pit", "chebika-mountain-oasis", "tamerza-canyon", "kairouan-great-mosque", "carthage-antonine-baths", "sidi-bou-said-streets", "monastir-coast"],
    cover: "douz-desert-dunes",
    checkpoints: [
      ["dep", 1, "departure", T("Welcome at your hotel", "Powitanie w hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("A short briefing with your guide; airport arrivals are met on request.", "Krótkie spotkanie z przewodnikiem; przyloty odbieramy na życzenie.")],
      ["eljem", 2, "attraction", T("El Jem amphitheatre", "Amfiteatr w El Dżem"), T("El Jem", "El Dżem"), [35.2964, 10.7069], 60, "el-jem-exterior", T("The third-largest Roman amphitheatre.", "Trzeci co do wielkości amfiteatr rzymski."), null, "el-jem-amphitheatre"],
      ["matm", 2, "attraction", T("Matmata troglodyte houses", "Troglodyckie domy w Matmacie"), T("Matmata", "Matmata"), [33.5446, 9.967], 75, "matmata-troglodyte-pit", T("Homes dug into the ground, with lunch nearby.", "Domy wykopane w ziemi, obiad w pobliżu."), null, "matmata"],
      ["douz", 2, "overnight", T("Night in Douz", "Noc w Duzie"), T("Douz", "Duz"), [33.4663, 9.0203], 60, "douz-desert-dunes", T("Sunset at the edge of the Grand Erg.", "Zachód słońca na skraju Wielkiego Ergu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "douz"],
      ["chott", 3, "attraction", T("Chott el Jerid", "Szott el-Dżerid"), T("Chott el Jerid", "Szott el-Dżerid"), [33.9328, 8.47], 25, "chott-el-jerid-salt-lake", T("The causeway across the great salt flat.", "Grobla przez wielkie słone jezioro."), null, "chott-el-jerid"],
      ["chebika", 3, "attraction", T("Chebika mountain oasis", "Górska oaza Szebika"), T("Chebika", "Szebika"), [34.3231, 7.941], 60, "chebika-mountain-oasis", T("A spring and palms in a rock gorge, by four-wheel drive.", "Źródło i palmy w skalnym wąwozie, samochodem terenowym."), null, "chebika"],
      ["tamerza", 3, "attraction", T("Tamerza canyon", "Kanion Tamerza"), T("Tamerza", "Tamerza"), [34.3864, 7.9335], 45, "tamerza-canyon", T("The waterfall and the old village on the cliff.", "Wodospad i stara wioska na klifie."), null, "tamerza"],
      ["tozeur", 3, "overnight", T("Night in Tozeur", "Noc w Tozeurze"), T("Tozeur", "Tozeur"), [33.9197, 8.1335], 60, "tozeur-medina-bricks", T("An evening walk in the brick-patterned old town.", "Wieczorny spacer po starym mieście z cegły."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tozeur"],
      ["kair", 4, "attraction", T("Great Mosque of Kairouan", "Wielki Meczet w Kairuanie"), T("Kairouan", "Kairuan"), [35.6815, 10.1039], 60, "kairouan-great-mosque", T("The oldest great mosque in North Africa.", "Najstarszy wielki meczet w Afryce Północnej."), T("Shoulders and knees covered.", "Zakryte ramiona i kolana."), "kairouan-great-mosque"],
      ["back1", 4, "return", T("Back at your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Dinner and the night at your own hotel.", "Kolacja i noc w Twoim hotelu.")],
      ["free1", 5, "return", T("Free day at your hotel", "Wolny dzień w hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("The beach, the pool or a thalassotherapy session.", "Plaża, basen albo zabieg talasoterapii.")],
      ["tunmed", 6, "attraction", T("Medina of Tunis", "Medyna Tunisu"), T("Tunis", "Tunis"), [36.7989, 10.1714], 75, "tunis-medina-souks", T("The souks around the Zitouna Mosque.", "Suki wokół meczetu Az-Zajtuna."), null, "tunis-medina"],
      ["carth", 6, "attraction", T("Antonine Baths of Carthage", "Termy Antoninusa w Kartaginie"), T("Carthage", "Kartagina"), [36.8543, 10.3351], 60, "carthage-antonine-baths", T("Roman baths on the shore.", "Rzymskie termy nad brzegiem morza."), null, "carthage-antonine-baths"],
      ["sbs", 6, "attraction", T("Sidi Bou Saïd", "Sidi Bou Saïd"), T("Sidi Bou Saïd", "Sidi Bou Saïd"), [36.8717, 10.3472], 60, "sidi-bou-said-streets", T("Blue and white lanes above the bay.", "Niebiesko-białe uliczki nad zatoką."), null, "sidi-bou-said"],
      ["back2", 6, "return", T("Back at your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Evening at your hotel.", "Wieczór w Twoim hotelu.")],
      ["hamm", 7, "attraction", T("Hammamet medina", "Medyna Hammametu"), T("Hammamet", "Hammamet"), [36.3941, 10.6142], 60, "hammamet-kasbah-medina", T("The walled town and kasbah by the sea.", "Otoczone murami miasto i kasba nad morzem."), null, "hammamet-medina"],
      ["nab", 7, "attraction", T("Nabeul potters and market", "Garncarze i targ w Nabeul"), T("Nabeul", "Nabeul"), [36.4542, 10.7347], 75, "nabeul-ceramic-painter", T("Painted ceramics; on Fridays, the weekly market.", "Malowana ceramika; w piątki cotygodniowy targ."), null, "nabeul"],
      ["back3", 7, "return", T("Back at your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Last evening at your hotel.", "Ostatni wieczór w Twoim hotelu.")],
      ["ret", 8, "return", T("Departure", "Wyjazd"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Free time, then a transfer to the airport on request.", "Czas wolny, potem na życzenie transfer na lotnisko.")],
    ],
    plan: {
      nights: 7,
      arrival: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
      departure: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
      endpointNote: T(
        "The programme starts and ends at your own hotel in one of our six towns. Airport transfers from Monastir, Enfidha-Hammamet or Tunis-Carthage can be added on request; international flights are not included.",
        "Program zaczyna się i kończy w Twoim hotelu w jednym z naszych sześciu miast. Na życzenie dodamy transfer z lotniska Monastir, Enfidha-Hammamet lub Tunis-Kartagina; loty międzynarodowe nie są wliczone.",
      ),
      days: [
        { day: 1, title: T("Welcome at your hotel", "Powitanie w hotelu"), summary: T("Meet your guide; the rest of the day is free.", "Spotkanie z przewodnikiem; reszta dnia wolna."), meals: { breakfast: "not-included", lunch: "not-included", dinner: "not-included" }, accommodationId: "own", leisure: true },
        { day: 2, title: T("El Jem, Matmata and Douz", "El Dżem, Matmata i Duz"), summary: T("The amphitheatre, the underground houses and the dunes at sunset.", "Amfiteatr, podziemne domy i wydmy o zachodzie słońca."), meals: { breakfast: "not-included", lunch: "included", dinner: "included" }, accommodationId: "douz" },
        { day: 3, title: T("Chott el Jerid and the mountain oases", "Szott el-Dżerid i górskie oazy"), summary: T("Across the salt flat to Tozeur, then Chebika and Tamerza by four-wheel drive.", "Przez solne jezioro do Tozeuru, potem Szebika i Tamerza samochodem terenowym."), meals: MEALS.BLD, accommodationId: "tozeur" },
        { day: 4, title: T("Kairouan and back to the coast", "Kairuan i powrót na wybrzeże"), summary: T("The Great Mosque on the way home; dinner at your own hotel.", "Wielki Meczet w drodze powrotnej; kolacja w Twoim hotelu."), meals: { breakfast: "included", lunch: "included", dinner: "not-included" }, accommodationId: "own" },
        { day: 5, title: T("Free day", "Wolny dzień"), summary: T("Beach, pool or a thalassotherapy centre.", "Plaża, basen albo centrum talasoterapii."), meals: MEALS.none, accommodationId: "own", leisure: true },
        { day: 6, title: T("Tunis, Carthage and Sidi Bou Saïd", "Tunis, Kartagina i Sidi Bou Saïd"), summary: T("A day trip to the capital, the ruins and the blue village.", "Wycieczka do stolicy, ruin i niebieskiej wioski."), meals: { breakfast: "not-included", lunch: "included", dinner: "not-included" }, accommodationId: "own" },
        { day: 7, title: T("Hammamet and Nabeul", "Hammamet i Nabeul"), summary: T("The medina by the sea and the potters' town.", "Medyna nad morzem i miasto garncarzy."), meals: { breakfast: "not-included", lunch: "to-confirm", dinner: "not-included" }, accommodationId: "own" },
        { day: 8, title: T("Departure", "Wyjazd"), summary: T("Free time until your transfer.", "Czas wolny do transferu."), meals: MEALS.none, accommodationId: null, leisure: true },
      ],
      accommodations: [
        { id: "own", type: "beach-hotel", place: T("Your town on the coast", "Twoje miasto na wybrzeżu"), category: T("Your own hotel", "Twój własny hotel"), vipCategory: T("Your own hotel, or a 5-star hotel booked by us", "Twój hotel albo hotel 5* zarezerwowany przez nas"), status: "illustrative", description: T("Nights 1 and 4 to 7. Not included unless you ask us to book it; many hotels in Monastir, Sousse and Hammamet have a thalassotherapy centre.", "Noce 1 oraz 4–7. Nie są wliczone, chyba że poprosisz o rezerwację; wiele hoteli w Monastyrze, Susie i Hammamecie ma centrum talasoterapii."), roomTypes: ["single", "double", "twin", "triple", "family"], imageId: "monastir-coast", imageIllustrative: true, guestOwn: true },
        { id: "douz", type: "hotel", place: T("Douz", "Duz"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("Best available hotel, or a private desert camp", "Najlepszy dostępny hotel albo prywatny obóz na pustyni"), status: "illustrative", description: T("Night 2, at the edge of the dunes.", "Noc 2, na skraju wydm."), roomTypes: ["single", "double", "twin", "triple"], imageId: "douz-desert-gateway", imageIllustrative: true },
        { id: "tozeur", type: "hotel", place: T("Tozeur", "Tozeur"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("5-star hotel", "Hotel 5*"), status: "illustrative", description: T("Night 3, by the palm grove.", "Noc 3, przy gaju palmowym."), roomTypes: ["single", "double", "twin", "triple"], imageId: "tozeur-oasis-palms", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "camel", day: 2, title: T("Camel ride at sunset in Douz", "Przejażdżka na wielbłądzie o zachodzie w Duzie"), description: T("About an hour on the dunes.", "Około godziny na wydmach.") },
        { id: "ong", day: 3, title: T("Ong Jemel film set", "Plan filmowy Ong Dżemel"), description: T("A detour to the desert sets near Tozeur.", "Zboczenie z trasy do pustynnych dekoracji filmowych koło Tozeuru.") },
        { id: "thalasso", day: 5, title: T("Thalassotherapy day", "Dzień talasoterapii"), description: T("Sea-water treatments at a centre near your hotel; we can book it with the quote.", "Zabiegi z wodą morską w centrum blisko hotelu; możemy je zarezerwować w ofercie.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("4-star hotels in the south; your own hotel on the coast", "Hotele 4* na południu; własny hotel na wybrzeżu"), T("Best available hotels in the south; coast hotel on request", "Najlepsze dostępne hotele na południu; hotel na wybrzeżu na życzenie")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 16 },
      familySuitability: { level: "all-ages", note: T("Suitable for families; the two desert days are long for small children.", "Odpowiedni dla rodzin; dwa dni na pustyni są długie dla małych dzieci.") },
      pricing: PRICING,
      beachNights: { min: 1, max: 6 },
      importantInfo: COMMON_INFO,
      sources: [
        { label: "Carrefour Voyages: Circuit Découverte de la Tunisie (hotel-based, ten hotel variants)", url: `${CAR}/monastir/circuit-decouverte-de-la-tunisie-logement-royal-thalassa-monastir?pageType=product&s_pid=612762`, productIds: ["612762", "370933", "411112", "370934", "370932", "411107", "411110", "411109", "411741", "411108"] },
        { label: "Carrefour Voyages: Circuit Mer & Oasis", url: `${CAR}/tunis/circuit-mer-and-oasis-8j/7n?pageType=product&s_pid=414325`, productIds: ["414325", "423173"] },
        { label: "Carrefour Voyages: Ôcircuit Essentiel, des rivages aux portes du désert", url: `${CAR}/monastir/ocircuit-essentiel-des-rivages-aux-portes-du-desert?pageType=product&s_pid=660614`, productIds: ["660614"] },
      ],
    },
    faqs: [
      [T("Do we have to pay for our hotel twice?", "Czy płacimy za hotel dwa razy?"), T("Usually you keep your room for the two southern nights. If your hotel allows it, the operator can price the programme without those nights at your hotel.", "Zwykle zatrzymujesz pokój na dwie noce na południu. Jeśli hotel na to pozwala, organizator wyceni program bez tych nocy w Twoim hotelu.")],
      [T("Can you book the beach hotel too?", "Czy możecie zarezerwować też hotel przy plaży?"), T("Yes, on request. Say so in the notes and choose the town.", "Tak, na życzenie. Napisz o tym w uwagach i wybierz miasto.")],
    ],
  },

  {
    slug: "eleven-day-classic-grand-tour-cap-bon-zaghouan",
    code: "gt11",
    title: T("11-Day Classic Grand Tour: Cap Bon, Zaghouan & the Oases", "Jedenaście dni: klasyczna wielka podróż przez Cap Bon, Zaghouan i oazy"),
    subtitle: T(
      "The classic loop in hotels and a country guesthouse: Tunis, Carthage, Cap Bon, Dougga, Zaghouan, Kairouan, Tozeur, Douz, Matmata, El Jem and Sousse.",
      "Klasyczna pętla z noclegami w hotelach i wiejskim pensjonacie: Tunis, Kartagina, Cap Bon, Dougga, Zaghouan, Kairuan, Tozeur, Duz, Matmata, El Dżem i Susa.",
    ),
    region: T("Hammamet, Tunis, Cap Bon, Dougga, Zaghouan, Kairouan, Tozeur, Douz, Matmata, El Jem & Sousse", "Hammamet, Tunis, Cap Bon, Dougga, Zaghouan, Kairuan, Tozeur, Duz, Matmata, El Dżem i Susa"),
    category: "cultural-historical",
    secondary: ["sahara-desert", "mediterranean-coastal"],
    days: 11,
    featured: false,
    seasons: ["spring", "autumn"],
    months: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12],
    difficulty: "easy",
    family: true,
    summary: T(
      "Eleven days with no tents and no long days off-road: three nights in Hammamet for Tunis and Cap Bon, two at a guesthouse near Zaghouan, two in Tozeur, one in Douz and two in Sousse.",
      "Jedenaście dni bez namiotów i długich dni w terenie: trzy noce w Hammamecie na Tunis i Cap Bon, dwie w pensjonacie pod Zaghouanem, dwie w Tozeurze, jedna w Duzie i dwie w Susie.",
    ),
    editorial: T(
      "This is the round of Tunisia that most first-time visitors have in mind, at a comfortable pace and in hotels throughout, with two nights in the countryside instead of a desert camp.\nThe first days stay near Hammamet: the medina of Tunis, Carthage and Sidi Bou Saïd, then the Cap Bon peninsula with its potters, its fortress at Kelibia and the Punic town of Kerkouane. From Dougga, the best-kept Roman town in Africa, the route turns to a farm guesthouse below the Zaghouan mountain.\nThen comes the long run south: Kairouan, two nights in Tozeur for the mountain oases, the salt flat and a night at the edge of the dunes in Douz. The way home passes the underground houses of Matmata, the spice market of Gabès and El Jem, and ends with two quiet days in Sousse.",
      "To objazd Tunezji, o którym myśli większość osób jadących tu po raz pierwszy, w wygodnym tempie i z noclegami w hotelach, z dwiema nocami na wsi zamiast obozu na pustyni.\nPierwsze dni mijają w okolicy Hammametu: medyna Tunisu, Kartagina i Sidi Bou Saïd, potem półwysep Cap Bon z garncarzami, twierdzą w Kelibii i punickim miastem Kerkouane. Z Duggi, najlepiej zachowanego rzymskiego miasta Afryki, trasa skręca do wiejskiego pensjonatu pod górą Zaghouan.\nPotem długa droga na południe: Kairuan, dwie noce w Tozeurze na górskie oazy, solne jezioro i noc na skraju wydm w Duzie. Droga powrotna mija podziemne domy Matmaty, targ przypraw w Gabesie i El Dżem, a kończy się dwoma spokojnymi dniami w Susie.",
    ),
    highlights: [
      T("Tunis, Carthage, Sidi Bou Saïd and Cap Bon from one hotel", "Tunis, Kartagina, Sidi Bou Saïd i Cap Bon z jednego hotelu"),
      T("Dougga and two nights at a guesthouse near Zaghouan", "Dougga i dwie noce w pensjonacie pod Zaghouanem"),
      T("Two nights in Tozeur for Chebika and Tamerza", "Dwie noce w Tozeurze na Szebikę i Tamerzę"),
      T("The dunes of Douz and the troglodyte houses of Matmata", "Wydmy Duzu i troglodyckie domy Matmaty"),
      T("El Jem and two easy days in Sousse at the end", "El Dżem i dwa spokojne dni w Susie na koniec"),
    ],
    included: stdIncluded(10, [T("Four-wheel drive to the mountain oases", "Samochód terenowy do górskich oaz")]),
    excluded: [...stdExcluded, T("Site and museum entrance fees, unless the offer includes them", "Bilety do zabytków i muzeów, chyba że oferta je obejmuje")],
    goodToKnow: [
      T("Day 6, Zaghouan to Tozeur by Kairouan, is the longest: about six hours on the road.", "Dzień 6, z Zaghouanu do Tozeuru przez Kairuan, jest najdłuższy: około sześciu godzin w drodze."),
      T("Guests staying in Hammamet or Sousse can keep their own hotel for those nights.", "Goście mieszkający w Hammamecie lub Susie mogą zostać w swoim hotelu w te noce."),
      T("Children are welcome; the operator confirms child prices with the quote.", "Dzieci są mile widziane; ceny dla dzieci organizator potwierdza w ofercie."),
      T("This is a proposed journey. Dates, hotels, the guesthouse, meals and prices are confirmed by the operator before any booking.", "To proponowana podróż. Terminy, hotele, pensjonat, posiłki i ceny organizator potwierdza przed rezerwacją."),
    ],
    seasonalNote: T(
      "Recommended in spring and autumn, good in winter. In July and August the southern days are very hot and the visits start early.",
      "Polecana wiosną i jesienią, dobra zimą. W lipcu i sierpniu dni na południu są bardzo gorące, a zwiedzanie zaczyna się wcześnie.",
    ),
    weather: T("Winter rain in the north can shorten the open-air visits.", "Zimowy deszcz na północy może skrócić zwiedzanie na otwartym powietrzu."),
    images: ["dougga-capitol-front", "cap-bon-kerkouane-ruins", "zaghouan-temple-nymphaeum", "kairouan-mosque-courtyard", "tamerza-canyon", "douz-desert-dunes", "matmata-berber-interior", "el-jem-arena", "sousse-ribat-medina", "sidi-bou-said-door"],
    cover: "dougga-capitol-front",
    checkpoints: [
      ["dep", 1, "departure", T("Hotel pickup or airport arrival", "Odbiór z hotelu lub przylot"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "hammamet-beach", T("Your guide meets you at your hotel or the airport.", "Przewodnik spotyka Cię w hotelu lub na lotnisku.")],
      ["ham1", 1, "overnight", T("Night in Hammamet", "Noc w Hammamecie"), T("Hammamet", "Hammamet"), [36.37, 10.545], 60, "hammamet-yasmine-marina", T("Welcome dinner.", "Kolacja powitalna."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["med", 2, "attraction", T("Medina of Tunis", "Medyna Tunisu"), T("Tunis", "Tunis"), [36.7989, 10.1714], 90, "tunis-medina-souks", T("The souks and the Zitouna Mosque.", "Suki i meczet Az-Zajtuna."), null, "tunis-medina"],
      ["carth", 2, "attraction", T("Carthage", "Kartagina"), T("Carthage", "Kartagina"), [36.8543, 10.3351], 75, "carthage-antonine-sea", T("The Antonine Baths by the sea.", "Termy Antoninusa nad morzem."), null, "carthage-antonine-baths"],
      ["sbs", 2, "attraction", T("Sidi Bou Saïd", "Sidi Bou Saïd"), T("Sidi Bou Saïd", "Sidi Bou Saïd"), [36.8717, 10.3472], 60, "sidi-bou-said-door", T("Free time in the blue village.", "Czas wolny w niebieskiej wiosce."), null, "sidi-bou-said"],
      ["ham2", 2, "overnight", T("Night in Hammamet", "Noc w Hammamecie"), T("Hammamet", "Hammamet"), [36.37, 10.545], 60, "hammamet-yasmine-marina", T("Back to the hotel.", "Powrót do hotelu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["nab", 3, "attraction", T("Nabeul", "Nabeul"), T("Nabeul", "Nabeul"), [36.4542, 10.7347], 60, "cap-bon-nabeul-pottery", T("Potters and the spice stalls.", "Garncarze i stragany z przyprawami."), null, "nabeul"],
      ["kel", 3, "attraction", T("Kelibia fortress", "Twierdza w Kelibii"), T("Kelibia", "Kelibia"), [36.8383, 11.1156], 50, "cap-bon-kelibia-fort", T("The fort above the fishing harbour.", "Forteca nad portem rybackim."), null, "kelibia-fort"],
      ["kerk", 3, "attraction", T("Kerkouane", "Kerkouane"), T("Kerkouane", "Kerkouane"), [36.9461, 11.0992], 60, "cap-bon-kerkouane-ruins", T("A Punic town left untouched since antiquity.", "Punickie miasto nietknięte od starożytności."), null, "kerkouane"],
      ["ham3", 3, "overnight", T("Night in Hammamet", "Noc w Hammamecie"), T("Hammamet", "Hammamet"), [36.37, 10.545], 60, "hammamet-kasbah-medina", T("Evening at the hotel.", "Wieczór w hotelu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["doug", 4, "attraction", T("Dougga", "Dougga"), T("Dougga", "Dougga"), [36.4222, 9.2183], 120, "dougga-capitol-front", T("The Capitol, theatre and streets of a Roman hill town.", "Kapitol, teatr i ulice rzymskiego miasta na wzgórzu."), null, "dougga"],
      ["gh1", 4, "overnight", T("Night at a rural guesthouse", "Noc w wiejskim pensjonacie"), T("Countryside near Zaghouan", "Wieś pod Zaghouanem"), [36.4, 10.155], 60, "zaghouan-spring-fields", T("A farmhouse dinner.", "Wiejska kolacja."), T("Guesthouse confirmed by the operator.", "Pensjonat potwierdza organizator.")],
      ["temple", 5, "attraction", T("Water Temple of Zaghouan", "Świątynia Wód w Zaghouanie"), T("Zaghouan", "Zaghouan"), [36.3871, 10.1312], 50, "zaghouan-temple-nymphaeum", T("The spring of Carthage's aqueduct.", "Źródło akweduktu Kartaginy."), null, "zaghouan-water-temple"],
      ["zriba", 5, "attraction", T("Zriba El Oulia", "Zriba El Oulia"), T("Zriba El Oulia", "Zriba El Oulia"), [36.3422, 10.2519], 60, "zriba-village-above", T("The abandoned Berber village on the hill.", "Opuszczona berberyjska wioska na wzgórzu."), null, "zriba-el-oulia"],
      ["gh2", 5, "overnight", T("Second night at the guesthouse", "Druga noc w pensjonacie"), T("Countryside near Zaghouan", "Wieś pod Zaghouanem"), [36.4, 10.155], 120, "zaghouan-massif", T("Crafts in the afternoon and a Berber dinner.", "Rzemiosło po południu i berberyjska kolacja."), T("Guesthouse confirmed by the operator.", "Pensjonat potwierdza organizator.")],
      ["kair", 6, "attraction", T("Kairouan", "Kairuan"), T("Kairouan", "Kairuan"), [35.6815, 10.1039], 90, "kairouan-mosque-courtyard", T("The Great Mosque and the medina.", "Wielki Meczet i medyna."), T("Shoulders and knees covered.", "Zakryte ramiona i kolana."), "kairouan-great-mosque"],
      ["toz1", 6, "overnight", T("Night in Tozeur", "Noc w Tozeurze"), T("Tozeur", "Tozeur"), [33.9197, 8.1335], 45, "tozeur-oasis-palms", T("Arrival among the palms.", "Przyjazd między palmy."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tozeur"],
      ["cheb", 7, "attraction", T("Chebika", "Szebika"), T("Chebika", "Szebika"), [34.3231, 7.941], 60, "chebika-mountain-oasis", T("By four-wheel drive to the spring in the gorge.", "Samochodem terenowym do źródła w wąwozie."), null, "chebika"],
      ["tam", 7, "attraction", T("Tamerza", "Tamerza"), T("Tamerza", "Tamerza"), [34.3864, 7.9335], 45, "tamerza-canyon", T("The canyon and the waterfall.", "Kanion i wodospad."), null, "tamerza"],
      ["toz2", 7, "overnight", T("Night in Tozeur", "Noc w Tozeurze"), T("Tozeur", "Tozeur"), [33.9197, 8.1335], 90, "tozeur-medina-bricks", T("The old town in the afternoon.", "Stare miasto po południu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tozeur"],
      ["chott", 8, "attraction", T("Chott el Jerid", "Szott el-Dżerid"), T("Chott el Jerid", "Szott el-Dżerid"), [33.9328, 8.47], 25, "chott-el-jerid-horizon", T("The causeway across the salt flat.", "Grobla przez solne jezioro."), null, "chott-el-jerid"],
      ["douz", 8, "overnight", T("Night in Douz", "Noc w Duzie"), T("Douz", "Duz"), [33.4663, 9.0203], 120, "douz-desert-dunes", T("A free afternoon at the dunes.", "Wolne popołudnie na wydmach."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "douz"],
      ["matm", 9, "attraction", T("Matmata", "Matmata"), T("Matmata", "Matmata"), [33.5446, 9.967], 60, "matmata-berber-interior", T("A family's underground house.", "Podziemny dom rodziny."), null, "matmata"],
      ["eljem", 9, "attraction", T("El Jem amphitheatre", "Amfiteatr w El Dżem"), T("El Jem", "El Dżem"), [35.2964, 10.7069], 75, "el-jem-arena", T("Lunch nearby, then the arena.", "Obiad w pobliżu, potem arena."), null, "el-jem-amphitheatre"],
      ["sou1", 9, "overnight", T("Night in Sousse", "Noc w Susie"), T("Sousse", "Susa"), [35.84, 10.62], 30, "sousse-boujaffar-coast", T("Back on the coast.", "Znów na wybrzeżu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["soumed", 10, "attraction", T("Medina of Sousse", "Medyna Susy"), T("Sousse", "Susa"), [35.8272, 10.6389], 90, "sousse-ribat-medina", T("The ribat, the Great Mosque and the ramparts.", "Ribat, Wielki Meczet i mury."), null, "sousse-medina"],
      ["pek", 10, "attraction", T("Port El Kantaoui", "Port El Kantaoui"), T("Port El Kantaoui", "Port El Kantaoui"), [35.8939, 10.5984], 60, "port-el-kantaoui-marina", T("The marina; afternoon free.", "Marina; popołudnie wolne."), null, "port-el-kantaoui-marina"],
      ["sou2", 10, "overnight", T("Night in Sousse", "Noc w Susie"), T("Sousse", "Susa"), [35.84, 10.62], 30, "sousse-boujaffar-coast", T("Last evening on the coast.", "Ostatni wieczór na wybrzeżu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator.")],
      ["ret", 11, "return", T("Return", "Powrót"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "hammamet-beach", T("To your hotel or the airport.", "Do hotelu lub na lotnisko.")],
    ],
    plan: {
      nights: 10,
      ...HOTEL_ENDPOINTS,
      days: [
        { day: 1, title: T("Arrival and Hammamet", "Przyjazd i Hammamet"), summary: T("Pickup and the drive to Hammamet.", "Odbiór i przejazd do Hammametu."), meals: MEALS.D, accommodationId: "hammamet" },
        { day: 2, title: T("Tunis, Carthage and Sidi Bou Saïd", "Tunis, Kartagina i Sidi Bou Saïd"), summary: T("The medina, the ruins and the blue village.", "Medyna, ruiny i niebieska wioska."), meals: MEALS.BLD, accommodationId: "hammamet" },
        { day: 3, title: T("Cap Bon", "Cap Bon"), summary: T("Nabeul, Kelibia and Kerkouane.", "Nabeul, Kelibia i Kerkouane."), meals: MEALS.BLD, accommodationId: "hammamet" },
        { day: 4, title: T("Dougga and Zaghouan", "Dougga i Zaghouan"), summary: T("The Roman town, then the guesthouse.", "Rzymskie miasto, potem pensjonat."), meals: MEALS.BLD, accommodationId: "guesthouse" },
        { day: 5, title: T("Zaghouan and Zriba El Oulia", "Zaghouan i Zriba El Oulia"), summary: T("The Water Temple, the hill village and crafts at the farm.", "Świątynia Wód, wioska na wzgórzu i rzemiosło w gospodarstwie."), meals: MEALS.BLD, accommodationId: "guesthouse" },
        { day: 6, title: T("Kairouan to Tozeur", "Z Kairuanu do Tozeuru"), summary: T("The holy city, then the long drive to the oasis.", "Święte miasto, potem długa droga do oazy."), meals: MEALS.BLD, accommodationId: "tozeur" },
        { day: 7, title: T("Mountain oases", "Górskie oazy"), summary: T("Chebika and Tamerza by four-wheel drive, Tozeur old town.", "Szebika i Tamerza samochodem terenowym, stare miasto Tozeuru."), meals: MEALS.BLD, accommodationId: "tozeur" },
        { day: 8, title: T("Chott el Jerid and Douz", "Szott el-Dżerid i Duz"), summary: T("Across the salt flat to the dunes.", "Przez solne jezioro na wydmy."), meals: MEALS.BLD, accommodationId: "douz" },
        { day: 9, title: T("Matmata, Gabès and El Jem", "Matmata, Gabes i El Dżem"), summary: T("Underground houses, the spice market and the amphitheatre.", "Podziemne domy, targ przypraw i amfiteatr."), meals: MEALS.BLD, accommodationId: "sousse" },
        { day: 10, title: T("Sousse and Port El Kantaoui", "Susa i Port El Kantaoui"), summary: T("The medina in the morning, the afternoon free.", "Rano medyna, popołudnie wolne."), meals: MEALS.BLD, accommodationId: "sousse" },
        { day: 11, title: T("Return", "Powrót"), summary: T("To your hotel or the airport.", "Do hotelu lub na lotnisko."), meals: MEALS.B, accommodationId: null },
      ],
      accommodations: [
        { id: "hammamet", type: "beach-hotel", place: T("Hammamet", "Hammamet"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("5-star hotel", "Hotel 5*"), status: "illustrative", description: T("Nights 1 to 3.", "Noce 1–3."), roomTypes: ["single", "double", "twin", "triple"], imageId: "hammamet-yasmine-marina", imageIllustrative: true },
        { id: "guesthouse", type: "rural-guesthouse", place: T("Near Zaghouan", "Pod Zaghouanem"), category: T("Rural guesthouse", "Wiejski pensjonat"), status: "illustrative", description: T("Nights 4 and 5, on a farm below the mountain.", "Noce 4 i 5, w gospodarstwie pod górą."), roomTypes: ["double", "twin", "triple", "family"], imageId: "zaghouan-spring-fields", imageIllustrative: true },
        { id: "tozeur", type: "hotel", place: T("Tozeur", "Tozeur"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("5-star hotel", "Hotel 5*"), status: "illustrative", description: T("Nights 6 and 7.", "Noce 6 i 7."), roomTypes: ["single", "double", "twin", "triple"], imageId: "tozeur-oasis-palms", imageIllustrative: true },
        { id: "douz", type: "hotel", place: T("Douz", "Duz"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("Best available hotel, or a private desert camp", "Najlepszy dostępny hotel albo prywatny obóz na pustyni"), status: "illustrative", description: T("Night 8.", "Noc 8."), roomTypes: ["single", "double", "twin", "triple"], imageId: "douz-desert-gateway", imageIllustrative: true },
        { id: "sousse", type: "beach-hotel", place: T("Sousse", "Susa"), category: T("4-star beach hotel", "Hotel 4* przy plaży"), vipCategory: T("5-star beach hotel", "Hotel 5* przy plaży"), status: "illustrative", description: T("Nights 9 and 10.", "Noce 9 i 10."), roomTypes: ["single", "double", "twin", "triple", "family"], imageId: "sousse-boujaffar-coast", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "carriage", day: 7, title: T("Horse-drawn carriage in the Tozeur palm grove", "Bryczką przez gaj palmowy w Tozeurze"), description: T("About an hour among the palms.", "Około godziny wśród palm.") },
        { id: "camel", day: 8, title: T("Camel ride at sunset in Douz", "Przejażdżka na wielbłądzie o zachodzie w Duzie"), description: T("About an hour on the dunes.", "Około godziny na wydmach.") },
        { id: "bardo", day: 2, title: T("Bardo Museum", "Muzeum Bardo"), description: T("The Roman mosaics, instead of free time in Sidi Bou Saïd.", "Rzymskie mozaiki zamiast czasu wolnego w Sidi Bou Saïd.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("4-star hotels and a rural guesthouse", "Hotele 4* i wiejski pensjonat"), T("5-star hotels where they exist, the guesthouse's best rooms", "Hotele 5* tam, gdzie są, najlepsze pokoje pensjonatu")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 16 },
      familySuitability: { level: "all-ages", note: T("Suitable for families with children who cope with some long drives.", "Odpowiednia dla rodzin z dziećmi, które zniosą kilka dłuższych przejazdów.") },
      pricing: PRICING,
      beachNights: { min: 1, max: 3 },
      importantInfo: COMMON_INFO,
      sources: [
        { label: "Carrefour Voyages: Le Grand Tour de Tunisie (three listings of one route)", url: `${CAR}/tunis/circuit-le-grand-tour-de-tunisie?pageType=product&s_pid=658661`, productIds: ["654119", "658661", "457853"] },
      ],
    },
    faqs: [
      [T("How is this different from the 10-day Grand Tour?", "Czym różni się od dziesięciodniowej Wielkiej podróży?"), T("This one stays in hotels and a guesthouse, adds Cap Bon and Sousse, and leaves out the desert camp and the ksour around Tataouine.", "Ta trasa ma noclegi w hotelach i pensjonacie, dodaje Cap Bon i Susę, a pomija obóz na pustyni i ksary wokół Tatawinu.")],
      [T("Can we end at the airport?", "Czy możemy zakończyć na lotnisku?"), T("Yes. Choose the airport as your departure point in the request.", "Tak. Wybierz lotnisko jako miejsce zakończenia w zapytaniu.")],
    ],
  },

  {
    slug: "four-day-new-year-in-the-sahara",
    code: "ny4",
    title: T("4-Day New Year in the Sahara", "Cztery dni: Sylwester na Saharze"),
    subtitle: T(
      "From 30 December to 2 January: El Jem and Matmata, New Year's Eve dinner in a tent at the dunes of Douz, then the oases of Tozeur.",
      "Od 30 grudnia do 2 stycznia: El Dżem i Matmata, sylwestrowa kolacja w namiocie na wydmach Duzu, potem oazy Tozeuru.",
    ),
    region: T("El Jem, Matmata, Douz, Chott el Jerid, Tozeur, Chebika & Kairouan", "El Dżem, Matmata, Duz, Szott el-Dżerid, Tozeur, Szebika i Kairuan"),
    category: "sahara-desert",
    secondary: ["cultural-historical"],
    days: 4,
    featured: false,
    seasons: ["winter"],
    months: [12, 1],
    difficulty: "easy",
    family: true,
    summary: T(
      "A dated winter departure: two nights in Douz with New Year's Eve in a Bedouin tent at the edge of the Grand Erg, a night in Tozeur and the mountain oases on New Year's Day.",
      "Wyjazd w stałym terminie zimowym: dwie noce w Duzie z sylwestrem w beduińskim namiocie na skraju Wielkiego Ergu, noc w Tozeurze i górskie oazy w Nowy Rok.",
    ),
    editorial: T(
      "The coast is quiet at the turn of the year, and the Sahara is at its best: cool, clear days and cold, starry nights.\nThis short journey leaves on 30 December by El Jem and Matmata and reaches Douz in time for sunset. New Year's Eve is spent in the desert: the salt flat in the morning, lunch in the palm grove, a camel or carriage ride across the dunes at dusk and dinner with music in a large Bedouin tent. Those who wish can sleep at a desert camp.\nOn New Year's Day you cross the Chott el Jerid to Tozeur and the oases of Chebika and Tamerza, and on 2 January you return by Kairouan.",
      "Na przełomie roku wybrzeże jest spokojne, a Sahara w najlepszej formie: chłodne, przejrzyste dni i zimne, gwiaździste noce.\nTa krótka podróż rusza 30 grudnia przez El Dżem i Matmatę i dociera do Duzu na zachód słońca. Sylwestra spędzasz na pustyni: rano solne jezioro, obiad w gaju palmowym, o zmierzchu przejażdżka na wielbłądzie lub bryczką przez wydmy, a wieczorem kolacja z muzyką w dużym beduińskim namiocie. Chętni mogą przenocować w obozie na pustyni.\nW Nowy Rok przejeżdżasz przez Szott el-Dżerid do Tozeuru i oaz Szebika i Tamerza, a 2 stycznia wracasz przez Kairuan.",
    ),
    highlights: [
      T("New Year's Eve dinner in a Bedouin tent at the dunes", "Sylwestrowa kolacja w beduińskim namiocie na wydmach"),
      T("Camel or carriage ride across the dunes at sunset", "Przejażdżka na wielbłądzie lub bryczką przez wydmy o zachodzie"),
      T("El Jem and the underground houses of Matmata", "El Dżem i podziemne domy Matmaty"),
      T("New Year's Day in the oases of Chebika and Tamerza", "Nowy Rok w oazach Szebika i Tamerza"),
    ],
    included: stdIncluded(3, [T("New Year's Eve dinner with music", "Kolacja sylwestrowa z muzyką"), T("Camel or carriage ride on 31 December", "Przejażdżka na wielbłądzie lub bryczką 31 grudnia")]),
    excluded: [...stdExcluded, T("A night at the desert camp instead of the hotel", "Noc w obozie na pustyni zamiast w hotelu")],
    goodToKnow: [
      T("Desert nights in winter are cold, often near freezing; bring a warm layer.", "Zimowe noce na pustyni są zimne, często bliskie zera; weź ciepłą warstwę."),
      T("Days 1 and 4 have about six hours on the road, with stops between.", "Dni 1 i 4 to około sześciu godzin w drodze, z postojami po drodze."),
      T("The dates are fixed; other dates in winter are possible as a private journey.", "Terminy są stałe; inne zimowe terminy są możliwe jako podróż prywatna."),
      T("This is a proposed departure. It runs only if the operator confirms it; it is not a guaranteed departure.", "To proponowany wyjazd. Odbędzie się tylko po potwierdzeniu przez organizatora; nie jest to wyjazd gwarantowany."),
    ],
    seasonalNote: T(
      "Runs once a year, from 30 December to 2 January. The same route works on other winter dates without the New Year's dinner.",
      "Odbywa się raz w roku, od 30 grudnia do 2 stycznia. Ta sama trasa sprawdza się w inne zimowe terminy, bez kolacji sylwestrowej.",
    ),
    weather: T("Wind can cancel the dune ride; the dinner takes place in any case.", "Wiatr może odwołać przejażdżkę po wydmach; kolacja odbywa się w każdym przypadku."),
    images: ["activity-desert-camp-stars", "douz-desert-dunes", "activity-camel-caravan", "el-jem-exterior", "matmata-troglodyte-pit", "chott-el-jerid-horizon", "chebika-mountain-oasis", "kairouan-great-mosque"],
    cover: "activity-desert-camp-stars",
    checkpoints: [
      ["dep", 1, "departure", T("Hotel pickup", "Odbiór z hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "douz-desert-gateway", T("30 December, early morning.", "30 grudnia, wczesnym rankiem.")],
      ["eljem", 1, "attraction", T("El Jem amphitheatre", "Amfiteatr w El Dżem"), T("El Jem", "El Dżem"), [35.2964, 10.7069], 50, "el-jem-exterior", T("The Roman arena.", "Rzymska arena."), null, "el-jem-amphitheatre"],
      ["matm", 1, "attraction", T("Matmata", "Matmata"), T("Matmata", "Matmata"), [33.5446, 9.967], 75, "matmata-troglodyte-pit", T("Lunch near the underground houses.", "Obiad przy podziemnych domach."), null, "matmata"],
      ["douz1", 1, "overnight", T("Night in Douz", "Noc w Duzie"), T("Douz", "Duz"), [33.4663, 9.0203], 30, "douz-desert-dunes", T("Sunset at the dunes.", "Zachód słońca na wydmach."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "douz"],
      ["chott", 2, "attraction", T("Chott el Jerid", "Szott el-Dżerid"), T("Chott el Jerid", "Szott el-Dżerid"), [33.9328, 8.47], 40, "chott-el-jerid-horizon", T("The salt flat in the morning light.", "Solne jezioro w porannym świetle."), null, "chott-el-jerid"],
      ["tent", 2, "attraction", T("Dunes and New Year's Eve tent", "Wydmy i namiot sylwestrowy"), T("Dunes near Douz", "Wydmy koło Duzu"), [33.43, 9.02], 240, "activity-camel-caravan", T("Camel or carriage ride at dusk, then dinner and music in the tent.", "O zmierzchu wielbłąd lub bryczka, potem kolacja i muzyka w namiocie.")],
      ["douz2", 2, "overnight", T("Night in Douz", "Noc w Duzie"), T("Douz", "Duz"), [33.4663, 9.0203], 30, "activity-desert-camp-stars", T("Back to the hotel, or a night at the camp.", "Powrót do hotelu albo noc w obozie."), T("Hotel or camp confirmed by the operator.", "Hotel lub obóz potwierdza organizator."), "douz"],
      ["cheb", 3, "attraction", T("Chebika and Tamerza", "Szebika i Tamerza"), T("Chebika", "Szebika"), [34.3231, 7.941], 90, "chebika-mountain-oasis", T("The mountain oases on New Year's Day.", "Górskie oazy w Nowy Rok."), null, "chebika"],
      ["toz", 3, "overnight", T("Night in Tozeur", "Noc w Tozeurze"), T("Tozeur", "Tozeur"), [33.9197, 8.1335], 45, "tozeur-oasis-palms", T("A quiet evening by the palm grove.", "Spokojny wieczór przy gaju palmowym."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tozeur"],
      ["kair", 4, "attraction", T("Kairouan", "Kairuan"), T("Kairouan", "Kairuan"), [35.6815, 10.1039], 60, "kairouan-great-mosque", T("The Great Mosque on the way home.", "Wielki Meczet w drodze powrotnej."), T("Shoulders and knees covered.", "Zakryte ramiona i kolana."), "kairouan-great-mosque"],
      ["ret", 4, "return", T("Return to your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("2 January, late afternoon.", "2 stycznia, późnym popołudniem.")],
    ],
    plan: {
      nights: 3,
      arrival: ["hotel"],
      departure: ["hotel"],
      endpointNote: T(
        "This dated departure starts and ends at your hotel in one of our six towns. Airport transfers are not part of it.",
        "Ten wyjazd w stałym terminie zaczyna się i kończy w Twoim hotelu w jednym z naszych sześciu miast. Transfery lotniskowe nie są jego częścią.",
      ),
      days: [
        { day: 1, title: T("30 December: El Jem, Matmata and Douz", "30 grudnia: El Dżem, Matmata i Duz"), summary: T("South through the Sahel to the edge of the dunes.", "Na południe przez Sahel na skraj wydm."), meals: { breakfast: "not-included", lunch: "included", dinner: "included" }, accommodationId: "douz" },
        { day: 2, title: T("31 December: New Year's Eve in the desert", "31 grudnia: sylwester na pustyni"), summary: T("The salt flat, lunch in the palm grove, a ride at dusk and dinner in the tent.", "Solne jezioro, obiad w gaju palmowym, przejażdżka o zmierzchu i kolacja w namiocie."), meals: MEALS.BLD, accommodationId: "douz" },
        { day: 3, title: T("1 January: Tozeur and the mountain oases", "1 stycznia: Tozeur i górskie oazy"), summary: T("A late start, then Chebika and Tamerza.", "Późny start, potem Szebika i Tamerza."), meals: MEALS.BLD, accommodationId: "tozeur" },
        { day: 4, title: T("2 January: Kairouan and home", "2 stycznia: Kairuan i powrót"), summary: T("The holy city on the way back to the coast.", "Święte miasto w drodze na wybrzeże."), meals: MEALS.BL, accommodationId: null },
      ],
      accommodations: [
        { id: "douz", type: "hotel", place: T("Douz", "Duz"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("Private tent at a desert camp, or the best hotel", "Prywatny namiot w obozie na pustyni albo najlepszy hotel"), status: "illustrative", description: T("Nights 1 and 2. On New Year's Eve you may sleep at the desert camp instead, if places remain.", "Noce 1 i 2. W sylwestra możesz zamiast tego spać w obozie na pustyni, jeśli będą miejsca."), roomTypes: ["single", "double", "twin", "triple"], imageId: "douz-desert-gateway", imageIllustrative: true },
        { id: "camp", type: "desert-camp", place: T("Dunes near Douz", "Wydmy koło Duzu"), category: T("Fixed desert camp (optional)", "Stały obóz na pustyni (opcja)"), status: "illustrative", description: T("Tents with beds and shared washrooms, for the night of 31 December.", "Namioty z łóżkami i wspólne łazienki, na noc 31 grudnia."), roomTypes: ["double", "twin", "triple"], imageId: "activity-desert-camp-stars", imageIllustrative: true },
        { id: "tozeur", type: "hotel", place: T("Tozeur", "Tozeur"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("5-star hotel", "Hotel 5*"), status: "illustrative", description: T("Night 3.", "Noc 3."), roomTypes: ["single", "double", "twin", "triple"], imageId: "tozeur-oasis-palms", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "camp-night", day: 2, title: T("New Year's night at the desert camp", "Noc sylwestrowa w obozie na pustyni"), description: T("Sleep in a tent at the dunes instead of the hotel.", "Nocleg w namiocie na wydmach zamiast w hotelu.") },
        { id: "quad", day: 1, title: T("Quad ride on the dunes", "Quady na wydmach"), description: T("About an hour before sunset on 30 December.", "Około godziny przed zachodem słońca 30 grudnia.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("4-star hotels; shared table at the New Year's dinner", "Hotele 4*; wspólny stół na kolacji sylwestrowej"), T("Best hotels or a private tent; your own table", "Najlepsze hotele lub prywatny namiot; własny stół")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 16 },
      familySuitability: { level: "all-ages", note: T("Children are welcome; the night at the camp is cold for the very young.", "Dzieci są mile widziane; noc w obozie jest zimna dla najmłodszych.") },
      pricing: { ...PRICING, occupancy: T("Prices are per person in a double or twin room. Travelling alone requires a single room with a supplement.", "Ceny dotyczą osoby w pokoju dwuosobowym. Osoba podróżująca sama potrzebuje pokoju jednoosobowego z dopłatą.") },
      importantInfo: COMMON_INFO,
      sources: [
        { label: "Carrefour Voyages: Réveillon au cœur du désert tunisien (from Sousse and from Djerba)", url: `${CAR}/tunis/circuit-reveillon-au-coeur-du-desert-tunisien-au-depart-de-sousse?pageType=product&s_pid=700318`, productIds: ["700318", "700317"] },
      ],
    },
    faqs: [
      [T("Is the departure guaranteed?", "Czy wyjazd jest gwarantowany?"), T("No. It is a proposed departure; the operator confirms whether it runs and at what price.", "Nie. To proponowany wyjazd; organizator potwierdza, czy się odbędzie i w jakiej cenie.")],
      [T("Can we do this route on other dates?", "Czy możemy przejechać tę trasę w innym terminie?"), T("Yes, as a private journey in winter, without the New Year's dinner. Ask through Customize this journey.", "Tak, jako podróż prywatna zimą, bez kolacji sylwestrowej. Zapytaj przez Dostosuj tę podróż.")],
    ],
  },

  // ── Added after the Carrefour + FRAM full review (docs/CARREFOUR-FRAM-FULL-AUDIT.md) ──

  {
    slug: "eight-day-roman-north-west-bizerte-dougga-sbeitla",
    code: "nw8",
    title: T("8-Day Roman North-West: Bizerte, Dougga & Sbeitla", "Osiem dni na rzymskiej północy: Bizerta, Dougga i Sbeitla"),
    subtitle: T(
      "A four-day loop through the green north-west and the Roman interior, framed by nights at your own beach hotel.",
      "Czterodniowa pętla przez zieloną północ i rzymskie wnętrze kraju, a przed nią i po niej noce w Twoim hotelu przy plaży.",
    ),
    region: T("Utica, Bizerte, Tabarka, Bulla Regia, Dougga, El Kef, Makthar, Sbeitla, Kairouan & El Jem", "Utyka, Bizerta, Tabarka, Bulla Regia, Dougga, El Kef, Maktar, Sbeitla, Kairuan i El Dżem"),
    category: "cultural-historical",
    secondary: ["mediterranean-coastal"],
    days: 8,
    featured: false,
    seasons: ["spring", "autumn", "winter"],
    months: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12],
    difficulty: "moderate",
    family: true,
    summary: T(
      "Phoenician Utica and the old port of Bizerte, a night on the coral coast at Tabarka, the Roman towns of Bulla Regia, Dougga, Makthar and Sbeitla, then Kairouan and El Jem on the way back to the sea.",
      "Fenicka Utyka i stary port Bizerty, noc na Koralowym Wybrzeżu w Tabarce, rzymskie miasta Bulla Regia, Dougga, Maktar i Sbeitla, a w drodze powrotnej nad morze Kairuan i El Dżem.",
    ),
    editorial: T(
      "Most visitors never see the north-west. It is greener, cooler and emptier than the coast, and it holds the best Roman towns in the country.\nThe loop leaves your hotel on day two and returns on day five. It sleeps in Tabarka, under the Genoese fort; in El Kef, a hill town with a kasbah; and in Sbeitla, so you can walk the forum in the evening light when the coach groups have gone. Bulla Regia's underground villas and the theatre at Dougga sit on the same day.\nThe drive home passes Kairouan and the amphitheatre of El Jem. The last three days are yours: the ribat of Monastir and the Sousse medina, then a free day by the sea.",
      "Większość gości nigdy nie widzi północnego zachodu. Jest bardziej zielony, chłodniejszy i spokojniejszy niż wybrzeże, a kryje najlepsze rzymskie miasta w kraju.\nPętla wyrusza z Twojego hotelu drugiego dnia i wraca piątego. Noce spędzasz w Tabarce pod genueńskim fortem, w El Kef, górskim mieście z kasbą, i w Sbeitli, żeby wieczorem przejść się po forum, gdy wycieczki już odjadą. Podziemne wille Bulla Regii i teatr w Dougdze są tego samego dnia.\nDroga powrotna prowadzi przez Kairuan i amfiteatr w El Dżem. Ostatnie trzy dni są Twoje: ribat w Monastyrze i medyna Sousse, a potem wolny dzień nad morzem.",
    ),
    highlights: [
      T("Phoenician Utica and the old port of Bizerte", "Fenicka Utyka i stary port w Bizercie"),
      T("A night in Tabarka below the Genoese fort", "Noc w Tabarce pod genueńskim fortem"),
      T("Underground villas at Bulla Regia and the theatre of Dougga on one day", "Podziemne wille Bulla Regii i teatr w Dougdze jednego dnia"),
      T("Evening on the forum of Sbeitla", "Wieczór na forum w Sbeitli"),
      T("Kairouan and El Jem on the drive back to the coast", "Kairuan i El Dżem w drodze powrotnej na wybrzeże"),
    ],
    included: stdIncluded(3, [T("A half-day trip to Monastir and Sousse", "Półdniowa wycieczka do Monastyru i Sousse")]),
    excluded: [T("Your own hotel on the coast (four nights), unless you ask us to book it", "Twój hotel na wybrzeżu (cztery noce), chyba że poprosisz nas o rezerwację"), ...stdExcluded, T("Site entrance fees, unless the offer includes them", "Bilety wstępu, chyba że oferta je obejmuje")],
    goodToKnow: [
      T("Day 2 is the longest drive, about five hours on the road from the Sahel towns, less from Hammamet or Tunis.", "Dzień 2 to najdłuższy przejazd, około pięciu godzin z miast Sahelu, krócej z Hammametu lub Tunisu."),
      T("Hotels in El Kef and Sbeitla are simpler than on the coast; the operator names them with the offer.", "Hotele w El Kef i Sbeitli są skromniejsze niż na wybrzeżu; organizator podaje je w ofercie."),
      T("The north-west is green and can be cold and wet in winter; bring a warm layer.", "Północny zachód jest zielony, zimą bywa zimno i mokro; zabierz ciepłą warstwę."),
      T("This is a proposed journey. Dates, hotels, meals and prices are confirmed by the operator before any booking.", "To proponowana podróż. Terminy, hotele, posiłki i ceny potwierdza organizator przed rezerwacją."),
    ],
    seasonalNote: T(
      "Best from October to May. In July and August the inland sites are very hot at midday; the loop then starts at dawn.",
      "Najlepiej od października do maja. W lipcu i sierpniu stanowiska w głębi lądu są w południe bardzo gorące; wtedy wyruszamy o świcie.",
    ),
    weather: T("Rain in the north-west can close the forest road to Aïn Draham; the guide then takes the valley road.", "Deszcz na północnym zachodzie może zamknąć leśną drogę do Ajn Darahim; przewodnik wybiera wtedy drogę doliną."),
    images: ["dougga-theatre-view", "bizerte-old-port", "tabarka-bay", "bulla-regia-villas", "el-kef-kasbah", "makthar-arch", "sbeitla-capitol", "kairouan-great-mosque", "el-jem-arena"],
    cover: "sbeitla-capitol",
    checkpoints: [
      ["dep", 1, "departure", T("Welcome at your hotel", "Powitanie w hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("A short briefing with your guide; airport arrivals are met on request.", "Krótkie spotkanie z przewodnikiem; przyloty odbieramy na życzenie.")],
      ["utica", 2, "attraction", T("Utica", "Utyka"), T("Utica", "Utyka"), [37.0567, 10.06], 45, "cap-bon-kerkouane-ruins", T("The first Phoenician trading post on this coast, now inland in the fields.", "Pierwsza fenicka faktoria na tym wybrzeżu, dziś wśród pól w głębi lądu."), T("The photo shows Kerkouane, a Punic site of the same period; Utica has no licensed photo here yet.", "Zdjęcie przedstawia Kerkouane, punickie stanowisko z tego samego okresu; nie mamy jeszcze licencjonowanego zdjęcia Utyki.")],
      ["bizerte", 2, "attraction", T("Old port of Bizerte", "Stary port w Bizercie"), T("Bizerte", "Bizerta"), [37.2744, 9.8739], 75, "bizerte-old-port", T("Fishing boats, the kasbah walls and lunch by the canal.", "Łodzie rybackie, mury kasby i obiad nad kanałem.")],
      ["tabarka", 2, "overnight", T("Night in Tabarka", "Noc w Tabarce"), T("Tabarka", "Tabarka"), [36.9544, 8.7581], 60, "tabarka-bay", T("Through the potters' village of Sejnane to the rock needles and the Genoese fort.", "Przez wioskę garncarzy Sejnane do skalnych iglic i genueńskiego fortu."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tabarka"],
      ["bulla", 3, "attraction", T("Bulla Regia", "Bulla Regia"), T("Bulla Regia", "Bulla Regia"), [36.5586, 8.7564], 75, "bulla-regia-villas", T("After the cork forests of Aïn Draham, Roman villas built below ground against the heat.", "Po lasach korkowych Ajn Darahim rzymskie wille zbudowane pod ziemią dla ochrony przed upałem."), null, "bulla-regia"],
      ["dougga", 3, "attraction", T("Dougga", "Dougga"), T("Dougga", "Dougga"), [36.4232, 9.2187], 120, "dougga-capitol", T("The capitol, the theatre and the Libyco-Punic mausoleum on a hillside of olive trees.", "Kapitol, teatr i libijsko-punickie mauzoleum na zboczu porośniętym oliwkami."), null, "dougga"],
      ["kef", 3, "overnight", T("Night in El Kef", "Noc w El Kef"), T("El Kef", "El Kef"), [36.1786, 8.7114], 60, "el-kef-kasbah", T("A hill town on the Algerian border, below its kasbah.", "Górskie miasto przy granicy z Algierią, pod kasbą."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "el-kef"],
      ["makthar", 4, "attraction", T("Makthar", "Maktar"), T("Makthar", "Maktar"), [35.8572, 9.2066], 75, "makthar-arch", T("A Roman triumphal arch, baths and a small museum on a high plateau.", "Rzymski łuk triumfalny, łaźnie i małe muzeum na wysokim płaskowyżu."), null, "makthar"],
      ["sbeitla", 4, "overnight", T("Night in Sbeitla", "Noc w Sbeitli"), T("Sbeitla", "Sbeitla"), [35.2385, 9.1203], 90, "sbeitla-capitol", T("The three temples and the Byzantine churches in the late-afternoon light.", "Trzy świątynie i bizantyjskie kościoły w popołudniowym świetle."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "sbeitla"],
      ["kair", 5, "attraction", T("Great Mosque of Kairouan", "Wielki Meczet w Kairuanie"), T("Kairouan", "Kairuan"), [35.6815, 10.1039], 60, "kairouan-great-mosque", T("The oldest great mosque in North Africa, and the carpet souk.", "Najstarszy wielki meczet w Afryce Północnej i suk dywanowy."), T("Shoulders and knees covered.", "Zakryte ramiona i kolana."), "kairouan-great-mosque"],
      ["eljem", 5, "attraction", T("El Jem amphitheatre", "Amfiteatr w El Dżem"), T("El Jem", "El Dżem"), [35.2964, 10.7069], 60, "el-jem-arena", T("The third-largest Roman amphitheatre, standing over the town.", "Trzeci co do wielkości amfiteatr rzymski, górujący nad miastem."), null, "el-jem-amphitheatre"],
      ["back1", 5, "return", T("Back at your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Dinner and the night at your own hotel.", "Kolacja i noc w Twoim hotelu.")],
      ["ribat", 6, "attraction", T("Ribat of Monastir", "Ribat w Monastyrze"), T("Monastir", "Monastyr"), [35.7781, 10.8303], 60, "monastir-ribat-exterior", T("The fortress on the sea and the Bourguiba mausoleum next door.", "Twierdza nad morzem i sąsiednie mauzoleum Burgiby."), null, "monastir-ribat"],
      ["sousse", 6, "attraction", T("Medina of Sousse", "Medyna Sousse"), T("Sousse", "Sousse"), [35.8256, 10.639], 75, "sousse-ribat-medina", T("Free time in the souks inside the walls.", "Czas wolny w sukach za murami."), null, "sousse-medina"],
      ["back2", 6, "return", T("Back at your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Evening at your hotel.", "Wieczór w Twoim hotelu.")],
      ["free", 7, "return", T("Free day at your hotel", "Wolny dzień w hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("The beach, the pool or a spa.", "Plaża, basen albo spa.")],
      ["ret", 8, "return", T("Departure", "Wyjazd"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Free time, then a transfer to the airport on request.", "Czas wolny, potem na życzenie transfer na lotnisko.")],
    ],
    plan: {
      nights: 7,
      arrival: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
      departure: ["hotel", "monastir-airport", "enfidha-airport", "tunis-airport"],
      endpointNote: T(
        "The programme starts and ends at your own hotel in one of our six towns. Airport transfers from Monastir, Enfidha-Hammamet or Tunis-Carthage can be added on request; international flights are not included.",
        "Program zaczyna się i kończy w Twoim hotelu w jednym z naszych sześciu miast. Na życzenie dodamy transfer z lotniska Monastir, Enfidha-Hammamet lub Tunis-Kartagina; loty międzynarodowe nie są wliczone.",
      ),
      days: [
        { day: 1, title: T("Welcome at your hotel", "Powitanie w hotelu"), summary: T("Meet your guide; the rest of the day is free.", "Spotkanie z przewodnikiem; reszta dnia wolna."), meals: MEALS.none, accommodationId: "own", leisure: true },
        { day: 2, title: T("Utica, Bizerte and Tabarka", "Utyka, Bizerta i Tabarka"), summary: T("The Phoenician site, lunch at the old port and the coral coast by evening.", "Fenickie stanowisko, obiad w starym porcie i wieczorem Koralowe Wybrzeże."), meals: { breakfast: "not-included", lunch: "included", dinner: "included" }, accommodationId: "tabarka" },
        { day: 3, title: T("Bulla Regia and Dougga", "Bulla Regia i Dougga"), summary: T("The cork forest road, the underground villas and the best-kept Roman town in Africa.", "Droga przez las korkowy, podziemne wille i najlepiej zachowane rzymskie miasto Afryki."), meals: MEALS.BLD, accommodationId: "kef" },
        { day: 4, title: T("El Kef, Makthar and Sbeitla", "El Kef, Maktar i Sbeitla"), summary: T("The kasbah in the morning, the high plateau, and the temples of Sbeitla at the end of the day.", "Rano kasba, potem wysoki płaskowyż, a pod koniec dnia świątynie Sbeitli."), meals: MEALS.BLD, accommodationId: "sbeitla" },
        { day: 5, title: T("Kairouan, El Jem and back to the coast", "Kairuan, El Dżem i powrót na wybrzeże"), summary: T("The Great Mosque and the amphitheatre; dinner at your own hotel.", "Wielki Meczet i amfiteatr; kolacja w Twoim hotelu."), meals: MEALS.BL, accommodationId: "own" },
        { day: 6, title: T("Monastir and Sousse", "Monastyr i Sousse"), summary: T("A half day: the ribat, the mausoleum and the Sousse souks.", "Pół dnia: ribat, mauzoleum i suki w Sousse."), meals: MEALS.none, accommodationId: "own" },
        { day: 7, title: T("Free day", "Wolny dzień"), summary: T("Beach, pool or a spa.", "Plaża, basen albo spa."), meals: MEALS.none, accommodationId: "own", leisure: true },
        { day: 8, title: T("Departure", "Wyjazd"), summary: T("Free time until your transfer.", "Czas wolny do transferu."), meals: MEALS.none, accommodationId: null, leisure: true },
      ],
      accommodations: [
        { id: "own", type: "beach-hotel", place: T("Your town on the coast", "Twoje miasto na wybrzeżu"), category: T("Your own hotel", "Twój własny hotel"), vipCategory: T("Your own hotel, or a 5-star hotel booked by us", "Twój hotel albo hotel 5* zarezerwowany przez nas"), status: "illustrative", description: T("Night 1 and nights 5 to 7, at the hotel you have already booked.", "Noc 1 i noce od 5 do 7 w hotelu, który już masz zarezerwowany."), roomTypes: ["single", "double", "twin", "triple", "family"], imageId: "monastir-coast", imageIllustrative: true , guestOwn: true },
        { id: "tabarka", type: "hotel", place: T("Tabarka", "Tabarka"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("Best available hotel by the sea", "Najlepszy dostępny hotel nad morzem"), status: "illustrative", description: T("Night 2, near the harbour and the fort.", "Noc 2, blisko portu i fortu."), roomTypes: ["single", "double", "twin", "triple"], imageId: "tabarka-harbour", imageIllustrative: true },
        { id: "kef", type: "hotel", place: T("El Kef", "El Kef"), category: T("Best available hotel in town", "Najlepszy dostępny hotel w mieście"), vipCategory: T("Best available hotel or a restored town house", "Najlepszy dostępny hotel albo odnowiony dom w mieście"), status: "illustrative", description: T("Night 3. El Kef has few hotels and they are simpler than on the coast.", "Noc 3. W El Kef jest niewiele hoteli i są skromniejsze niż na wybrzeżu."), roomTypes: ["single", "double", "twin"], imageId: "el-kef-kasbah", imageIllustrative: true },
        { id: "sbeitla", type: "hotel", place: T("Sbeitla", "Sbeitla"), category: T("Best available hotel in town", "Najlepszy dostępny hotel w mieście"), vipCategory: T("Best available hotel", "Najlepszy dostępny hotel"), status: "illustrative", description: T("Night 4, a short walk from the Roman site.", "Noc 4, niedaleko rzymskich ruin."), roomTypes: ["single", "double", "twin"], imageId: "sbeitla-capitol", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "aiguilles", day: 2, title: T("Sunset at the Aiguilles of Tabarka", "Zachód słońca przy Iglicach w Tabarce"), description: T("A walk to the rock needles on the shore before dinner.", "Spacer do skalnych iglic na brzegu przed kolacją.") },
        { id: "bardo", day: 6, title: T("Bardo Museum instead of Monastir", "Muzeum Bardo zamiast Monastyru"), description: T("For guests staying in Hammamet or Tunis: the mosaics of the Bardo replace the Sahel half day.", "Dla gości z Hammametu lub Tunisu: mozaiki w Bardo zamiast półdnia w Sahelu.") },
        { id: "spa", day: 7, title: T("Spa or thalassotherapy day", "Dzień spa lub talasoterapii"), description: T("Treatments at a centre near your hotel, booked with the quote.", "Zabiegi w centrum blisko hotelu, rezerwowane w ofercie.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("4-star hotel in Tabarka, best available in El Kef and Sbeitla", "Hotel 4* w Tabarce, najlepsze dostępne w El Kef i Sbeitli"), T("Best available hotels on the loop; coast hotel on request", "Najlepsze dostępne hotele na trasie; hotel na wybrzeżu na życzenie")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 16 },
      familySuitability: { level: "all-ages", note: T("Suitable for older children who enjoy ruins; days 2 to 4 are long in the car.", "Odpowiednia dla starszych dzieci lubiących ruiny; dni 2–4 to długie przejazdy.") },
      pricing: PRICING,
      beachNights: { min: 1, max: 6 },
      importantInfo: COMMON_INFO,
      sources: [
        { label: "Carrefour Voyages: Tunisie, terre de civilisation millénaires", url: `${CAR}/tunis/circuit-tunisie-terre-de-civilisation-millenaires?pageType=product&s_pid=717468`, productIds: ["717468"] },
        { label: "FRAM: Tunisie, terre de civilisation millénaires", url: "https://www.fram.fr/circuit-tunisie-terre-de-civilisation-millenaires-82770.html", productIds: ["fram-82770"] },
      ],
    },
    faqs: [
      [T("How is this different from the 4-day northern circuit?", "Czym to się różni od czterodniowej trasy po północy?"), T("It adds Utica, Bizerte and Sbeitla, sleeps in El Kef and Sbeitla instead of Tunis and Kairouan, and keeps three nights at your own hotel at the end.", "Dodaje Utykę, Bizertę i Sbeitlę, nocuje w El Kef i Sbeitli zamiast w Tunisie i Kairuanie, a na końcu zostawia trzy noce w Twoim hotelu.")],
      [T("Can we skip the hotel days and go home sooner?", "Czy możemy pominąć dni w hotelu i wrócić wcześniej?"), T("Yes. Ask for the loop alone (days 2 to 5) through Customize this journey.", "Tak. Poproś o samą pętlę (dni 2–5) przez Dostosuj tę podróż.")],
    ],
  },

  {
    slug: "five-day-troglodytes-ksour-and-grand-erg",
    code: "tg5",
    title: T("5-Day Troglodytes, Ksour & the Grand Erg", "Pięć dni: troglodyci, ksary i Wielki Erg"),
    subtitle: T(
      "Nights in a troglodyte house, a stone guesthouse in the Dahar hills and a nomad camp reached by camel, with the oases of Tozeur on the way home.",
      "Noce w domu troglodytów, w kamiennym pensjonacie na wzgórzach Dahar i w obozie nomadów, do którego docierasz na wielbłądzie; w drodze powrotnej oazy Tozeuru.",
    ),
    region: T("El Jem, Matmata, Tamezret, Toujane, Chenini, Guermessa, Ksar Zammour, Douz, Tozeur & Chebika", "El Dżem, Matmata, Tamezret, Tużan, Szenini, Gurmasa, Ksar Zammur, Duz, Tozeur i Szebika"),
    category: "sahara-desert",
    secondary: ["adventure-outdoor", "cultural-historical"],
    days: 5,
    featured: false,
    seasons: ["spring", "autumn", "winter"],
    months: [1, 2, 3, 4, 5, 10, 11, 12],
    difficulty: "moderate",
    family: true,
    summary: T(
      "A small-group journey through the Berber south by four-wheel drive, sleeping where people have always slept here: underground in Matmata, in the stone villages of the Dahar and under canvas in the dunes.",
      "Podróż w małej grupie samochodem terenowym przez berberyjskie południe, z noclegami tam, gdzie od zawsze nocuje się w tych stronach: pod ziemią w Matmacie, w kamiennych wioskach Dahar i pod płótnem namiotu na wydmach.",
    ),
    editorial: T(
      "This journey is about the nights. The first is in a troglodyte house in Matmata, rooms cut around a sunken courtyard. The second is in the Dahar hills, in a guesthouse made from an old stone village above the plain.\nOn the third afternoon you leave the vehicles south of Douz and ride a camel into the Grand Erg to a nomad camp. Dinner is cooked in the sand; there is no electricity and a great many stars.\nIn between are the hill villages: Tamezret and Toujane with their Berber museums, Chenini on its ridge, and the granaries of Ksar Zammour and Guermessa. The way home crosses the Chott el Jerid to Tozeur and the mountain oases of Chebika and Tamerza.",
      "W tej podróży najważniejsze są noce. Pierwsza w domu troglodytów w Matmacie, z pokojami wykutymi wokół zagłębionego dziedzińca. Druga na wzgórzach Dahar, w pensjonacie urządzonym w starej kamiennej wiosce nad równiną.\nTrzeciego popołudnia zostawiasz samochody na południe od Duzu i na wielbłądzie wjeżdżasz w Wielki Erg do obozu nomadów. Kolację piecze się w piasku; nie ma prądu, za to gwiazd jest bardzo dużo.\nPomiędzy nimi górskie wioski: Tamezret i Tużan z berberyjskimi muzeami, Szenini na grani oraz spichrze Ksar Zammur i Gurmasy. Droga powrotna prowadzi przez Szott el-Dżerid do Tozeuru i górskich oaz Szebiki i Tamerzy.",
    ),
    highlights: [
      T("A night in a troglodyte house in Matmata", "Noc w domu troglodytów w Matmacie"),
      T("A stone guesthouse in the Dahar hill villages", "Kamienny pensjonat w górskich wioskach Dahar"),
      T("By camel to a nomad camp in the Grand Erg", "Na wielbłądzie do obozu nomadów w Wielkim Ergu"),
      T("Tamezret, Toujane, Chenini and Ksar Zammour", "Tamezret, Tużan, Szenini i Ksar Zammur"),
      T("Chott el Jerid, Tozeur and the mountain oases", "Szott el-Dżerid, Tozeur i górskie oazy"),
    ],
    included: stdIncluded(4, [T("Four-wheel drives with driver-guides, six seats in each", "Samochody terenowe z kierowcami-przewodnikami, sześć miejsc w każdym"), T("Camel ride to and from the nomad camp", "Przejażdżka na wielbłądzie do obozu nomadów i z powrotem")]),
    excluded: stdExcluded,
    goodToKnow: [
      T("Troglodyte and village rooms are simple, often with shared or basic bathrooms; the operator confirms each property with the offer.", "Pokoje w domach troglodytów i w wiosce są skromne, często ze wspólnymi lub prostymi łazienkami; organizator potwierdza każde miejsce w ofercie."),
      T("The nomad camp has no electricity; bring a torch and a warm layer for the night.", "W obozie nomadów nie ma prądu; zabierz latarkę i ciepłą warstwę na noc."),
      T("The camel ride is about an hour each way; walking alongside is always possible.", "Przejażdżka na wielbłądzie trwa około godziny w każdą stronę; zawsze można iść obok."),
      T("This is a proposed journey. Dates, properties, meals and prices are confirmed by the operator before any booking.", "To proponowana podróż. Terminy, noclegi, posiłki i ceny potwierdza organizator przed rezerwacją."),
    ],
    seasonalNote: T(
      "Runs from October to May. The camp and the hill villages are not offered in June to September, when the desert is too hot for a night outdoors.",
      "Od października do maja. Od czerwca do września obozu i górskich wiosek nie oferujemy, bo na pustyni jest za gorąco na noc pod gołym niebem.",
    ),
    weather: T("Sandstorms can move the camp night to a hotel in Douz; the guide decides on the day.", "Burze piaskowe mogą przenieść noc w obozie do hotelu w Duzie; decyzję podejmuje przewodnik w danym dniu."),
    images: ["matmata-troglodyte-pit", "tamezret-village", "toujane-village", "chenini-village", "ksar-zammour", "activity-camel-caravan", "activity-desert-camp-stars", "chott-el-jerid-horizon", "chebika-mountain-oasis"],
    cover: "ksar-zammour",
    checkpoints: [
      ["dep", 1, "departure", T("Hotel pickup", "Odbiór z hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("An early start south; airport arrivals are met on request.", "Wczesny wyjazd na południe; przyloty odbieramy na życzenie.")],
      ["eljem", 1, "attraction", T("El Jem amphitheatre", "Amfiteatr w El Dżem"), T("El Jem", "El Dżem"), [35.2964, 10.7069], 45, "el-jem-exterior", T("A short stop at the great Roman arena.", "Krótki postój przy wielkiej rzymskiej arenie."), null, "el-jem-amphitheatre"],
      ["matm", 1, "overnight", T("Night in a troglodyte house, Matmata", "Noc w domu troglodytów, Matmata"), T("Matmata", "Matmata"), [33.5446, 9.967], 60, "matmata-troglodyte-pit", T("Rooms around a sunken courtyard, and dinner with the family.", "Pokoje wokół zagłębionego dziedzińca i kolacja z rodziną."), T("Property confirmed by the operator.", "Miejsce potwierdza organizator."), "matmata"],
      ["tamez", 2, "attraction", T("Tamezret", "Tamezret"), T("Tamezret", "Tamezret"), [33.5383, 9.8622], 45, "tamezret-village", T("A Berber village on a hilltop, with a small museum in a family house.", "Berberyjska wioska na szczycie wzgórza z małym muzeum w rodzinnym domu.")],
      ["touj", 2, "attraction", T("Toujane", "Tużan"), T("Toujane", "Tużan"), [33.4703, 10.1333], 45, "toujane-village", T("Stone houses on both sides of a gorge.", "Kamienne domy po obu stronach wąwozu."), null, "toujane"],
      ["chenini", 2, "attraction", T("Chenini", "Szenini"), T("Chenini", "Szenini"), [32.9136, 10.2603], 75, "chenini-village", T("The granaries and the white mosque along the ridge.", "Spichrze i biały meczet na grani."), null, "chenini"],
      ["zammour", 2, "overnight", T("Night in the Dahar hills near Ksar Zammour", "Noc na wzgórzach Dahar koło Ksar Zammur"), T("Beni Kheddache area", "Okolice Beni Chaddasz"), [33.3, 10.17], 60, "ksar-zammour", T("Through Guermessa to a guesthouse in a restored stone village.", "Przez Gurmasę do pensjonatu w odnowionej kamiennej wiosce."), T("Property confirmed by the operator.", "Miejsce potwierdza organizator.")],
      ["douz", 3, "attraction", T("Douz", "Duz"), T("Douz", "Duz"), [33.4663, 9.0203], 60, "douz-desert-gateway", T("Lunch in town, then south to meet the camels.", "Obiad w mieście, potem na południe do wielbłądów."), null, "douz"],
      ["camp", 3, "overnight", T("Nomad camp in the Grand Erg", "Obóz nomadów w Wielkim Ergu"), T("Grand Erg south of Douz", "Wielki Erg na południe od Duzu"), [33.38, 9.0], 60, "activity-desert-camp-stars", T("About an hour by camel to the tents; sand bread and dinner by the fire.", "Około godziny na wielbłądzie do namiotów; chleb pieczony w piasku i kolacja przy ognisku."), T("Camp confirmed by the operator.", "Obóz potwierdza organizator.")],
      ["chott", 4, "attraction", T("Chott el Jerid", "Szott el-Dżerid"), T("Chott el Jerid", "Szott el-Dżerid"), [33.9328, 8.47], 25, "chott-el-jerid-horizon", T("Back by camel at sunrise, then across the salt flat.", "Powrót na wielbłądzie o wschodzie słońca, potem przez solne jezioro."), null, "chott-el-jerid"],
      ["chebika", 4, "attraction", T("Chebika and Tamerza", "Szebika i Tamerza"), T("Chebika", "Szebika"), [34.3231, 7.941], 90, "chebika-mountain-oasis", T("The mountain oases by four-wheel drive.", "Górskie oazy samochodem terenowym."), null, "chebika"],
      ["tozeur", 4, "overnight", T("Night in Tozeur", "Noc w Tozeurze"), T("Tozeur", "Tozeur"), [33.9197, 8.1335], 60, "tozeur-oasis-palms", T("A hotel by the palm grove after three nights off-grid.", "Hotel przy gaju palmowym po trzech nocach z dala od cywilizacji."), T("Hotel confirmed by the operator.", "Hotel potwierdza organizator."), "tozeur"],
      ["kair", 5, "attraction", T("Kairouan", "Kairuan"), T("Kairouan", "Kairuan"), [35.6815, 10.1039], 60, "kairouan-great-mosque", T("A stop at the Great Mosque on the long drive north.", "Postój przy Wielkim Meczecie w długiej drodze na północ."), T("Shoulders and knees covered.", "Zakryte ramiona i kolana."), "kairouan-great-mosque"],
      ["ret", 5, "return", T("Return to your hotel", "Powrót do hotelu"), T("Selected departure city", "Wybrane miasto wyjazdu"), [35.7643, 10.8113], 0, "monastir-coast", T("Back on the coast in the early evening.", "Na wybrzeżu wczesnym wieczorem.")],
    ],
    plan: {
      nights: 4,
      ...HOTEL_ENDPOINTS,
      days: [
        { day: 1, title: T("El Jem and Matmata", "El Dżem i Matmata"), summary: T("South past the amphitheatre to a night underground.", "Na południe obok amfiteatru, na noc pod ziemią."), meals: MEALS.D, accommodationId: "trog" },
        { day: 2, title: T("The Berber hill villages", "Berberyjskie górskie wioski"), summary: T("Tamezret, Toujane, Chenini and Guermessa, to a stone guesthouse in the Dahar.", "Tamezret, Tużan, Szenini i Gurmasa, do kamiennego pensjonatu w Dahar."), meals: MEALS.BLD, accommodationId: "dahar" },
        { day: 3, title: T("Ksar Zammour, Douz and the camel ride", "Ksar Zammur, Duz i wielbłądy"), summary: T("The granaries in the morning, then by camel into the dunes for the night.", "Rano spichrze, potem na wielbłądzie w wydmy na noc."), meals: MEALS.BLD, accommodationId: "camp" },
        { day: 4, title: T("Chott el Jerid and the mountain oases", "Szott el-Dżerid i górskie oazy"), summary: T("Sunrise in the dunes, the salt flat, Chebika and Tamerza, then Tozeur.", "Wschód słońca na wydmach, solne jezioro, Szebika i Tamerza, potem Tozeur."), meals: MEALS.BLD, accommodationId: "tozeur" },
        { day: 5, title: T("Kairouan and home", "Kairuan i powrót"), summary: T("The long drive north with a stop in Kairouan.", "Długa droga na północ z postojem w Kairuanie."), meals: MEALS.BL, accommodationId: null },
      ],
      accommodations: [
        { id: "trog", type: "traditional-house", place: T("Matmata", "Matmata"), category: T("Troglodyte guesthouse", "Pensjonat w domu troglodytów"), vipCategory: T("Troglodyte guesthouse, private rooms", "Pensjonat troglodytów, prywatne pokoje"), status: "illustrative", description: T("Night 1, in rooms cut into the rock around a courtyard.", "Noc 1, w pokojach wykutych w skale wokół dziedzińca."), roomTypes: ["double", "twin", "triple", "family"], imageId: "matmata-berber-interior", imageIllustrative: true },
        { id: "dahar", type: "traditional-house", place: T("Dahar hills", "Wzgórza Dahar"), category: T("Guesthouse in a restored stone village", "Pensjonat w odnowionej kamiennej wiosce"), vipCategory: T("Best rooms at the guesthouse", "Najlepsze pokoje w pensjonacie"), status: "illustrative", description: T("Night 2, in the hills between Tataouine and Matmata.", "Noc 2, na wzgórzach między Tatawinem a Matmatą."), roomTypes: ["double", "twin", "triple"], imageId: "ksar-zammour", imageIllustrative: true },
        { id: "camp", type: "desert-camp", place: T("Grand Erg south of Douz", "Wielki Erg na południe od Duzu"), category: T("Nomad tent camp", "Obóz namiotowy nomadów"), vipCategory: T("Private tent camp", "Prywatny obóz namiotowy"), status: "illustrative", description: T("Night 3, reached by camel; no electricity.", "Noc 3, dojazd na wielbłądzie; bez prądu."), roomTypes: ["double", "twin", "triple"], imageId: "activity-desert-camp-stars", imageIllustrative: true },
        { id: "tozeur", type: "hotel", place: T("Tozeur", "Tozeur"), category: T("4-star hotel", "Hotel 4*"), vipCategory: T("5-star hotel", "Hotel 5*"), status: "illustrative", description: T("Night 4, by the palm grove.", "Noc 4, przy gaju palmowym."), roomTypes: ["single", "double", "twin", "triple"], imageId: "tozeur-oasis-palms", imageIllustrative: true },
      ],
      optionalExperiences: [
        { id: "family-lunch", day: 2, title: T("Lunch with a family in Tamezret", "Obiad u rodziny w Tamezret"), description: T("Home cooking in a village house, arranged by the guide.", "Domowa kuchnia w wiejskim domu, załatwiana przez przewodnika.") },
        { id: "calèche", day: 4, title: T("Horse carriage through the Tozeur palm grove", "Bryczką przez gaj palmowy w Tozeurze"), description: T("About an hour before dinner.", "Około godziny przed kolacją.") },
      ],
      tierComparison: STANDARD_VS_VIP(T("Troglodyte guesthouse, village guesthouse, nomad camp, 4-star hotel", "Pensjonat troglodytów, pensjonat w wiosce, obóz nomadów, hotel 4*"), T("Best rooms at each property and a private camp", "Najlepsze pokoje w każdym miejscu i prywatny obóz")),
      guideLanguages: LANGS,
      groupSize: { min: 2, max: 12 },
      familySuitability: { level: "older-children", note: T("Best for children over 8 who are happy with simple rooms and an hour on a camel.", "Najlepsze dla dzieci powyżej 8 lat, którym nie przeszkadzają skromne pokoje i godzina na wielbłądzie.") },
      pricing: PRICING,
      beachNights: { min: 1, max: 7 },
      importantInfo: [
        T("Up to 6 guests share a four-wheel drive; a vehicle for your party alone is part of the VIP version.", "Do 6 osób dzieli samochód terenowy; pojazd tylko dla Twojej grupy to część wersji VIP."),
        ...COMMON_INFO,
      ],
      sources: [
        { label: "Carrefour Voyages: Les Trésors du Sud tunisien", url: `${CAR}/djerba/circuit-les-tresors-du-sud-tunisiens?pageType=product&s_pid=685322`, productIds: ["685322"] },
        { label: "Carrefour Voyages: Sensations dans le sud tunisien en 4x4", url: `${CAR}/djerba/circuit-sensations-dans-le-sud-tunisien-en-4x4?pageType=product&s_pid=551324`, productIds: ["551324"] },
        { label: "FRAM: Sensations dans le sud tunisien en 4x4", url: "https://www.fram.fr/circuit-sensations-dans-le-sud-tunisien-en-4x4-71502.html", productIds: ["fram-71502"] },
      ],
    },
    faqs: [
      [T("Where does the journey start?", "Gdzie zaczyna się podróż?"), T("At your hotel in Monastir, Sousse, Port El Kantaoui, Mahdia, Hammamet or Tunis. Day 1 and day 5 are long drives because of that.", "W Twoim hotelu w Monastyrze, Sousse, Port El Kantaoui, Mahdii, Hammamecie lub Tunisie. Dlatego dni 1 i 5 to długie przejazdy.")],
      [T("Can we add a night by the sea afterwards?", "Czy możemy potem dodać noc nad morzem?"), T("Yes. Add beach nights in the request; the team quotes a hotel in one of our six towns.", "Tak. Dodaj noclegi nad morzem w zapytaniu; zespół wyceni hotel w jednym z naszych sześciu miast.")],
    ],
  },
];

// ───────────────────────────── writing ─────────────────────────────

const VARIANTS = (code, hub) => {
  const p = HUB_CODE[hub];
  const rule = (kind, max, note) => ({
    id: `r-${code}-${p}-${kind}`,
    basis: "on-request",
    currency: "EUR",
    adultPrice: null,
    childPrice: null,
    childMaxAge: 12,
    minParticipants: 2,
    maxParticipants: max,
    depositPercentage: 30,
    priceNote: note,
  });
  return [
    {
      id: `${p}-${code}-grp`,
      tourType: "group",
      title: "Standard journey (proposed)",
      description: "Shared departure with a licensed guide. Accommodation, meals and vehicle are confirmed by the operator.",
      vehicleLabel: "Vehicle confirmed by the operator",
      languages: ["English", "French", "German", "Polish"],
      priceRule: rule("grp", 16, "Price on request. The operator has not yet priced this proposed route."),
    },
    {
      id: `${p}-${code}-pvt`,
      tourType: "private",
      title: "VIP Experience",
      description: "A private version for your party only. Service details are confirmed by the operator.",
      vehicleLabel: "Private vehicle, confirmed by the operator",
      languages: ["English", "French", "German", "Polish"],
      priceRule: rule("pvt", 6, "Price on request. The VIP rate is set by the operator and is higher than the Standard rate."),
    },
  ];
};
const PL_VARIANT = {
  grp: { title: "Podróż standardowa (propozycja)", description: "Wspólny wyjazd z licencjonowanym przewodnikiem. Noclegi, posiłki i pojazd potwierdza organizator.", vehicleLabel: "Pojazd potwierdza organizator", languages: ["angielski", "francuski", "niemiecki", "polski"], priceRule: { priceNote: "Cena na zapytanie. Organizator nie wycenił jeszcze tej proponowanej trasy." } },
  pvt: { title: "Wersja VIP", description: "Prywatna wersja tylko dla Twojej grupy. Szczegóły usług potwierdza organizator.", vehicleLabel: "Prywatny pojazd, potwierdzany przez organizatora", languages: ["angielski", "francuski", "niemiecki", "polski"], priceRule: { priceNote: "Cena na zapytanie. Stawkę VIP ustala organizator; jest wyższa niż standardowa." } },
};

const en = (list) => list.map((t) => t.en);
const pl = (list) => list.map((t) => t.pl);

function buildRecord(c, template, manifest) {
  const cps = c.checkpoints.map(([id, day, type, title, loc, coordinates, minutes, imageId, summary, notes, attractionId], i) => ({
    id: `${c.code}-${id}`,
    order: i + 1,
    day,
    type,
    title: title.en,
    locationName: loc.en,
    coordinates,
    illustrativeTime: "~09:00",
    durationMinutes: minutes,
    imageId,
    summary: summary.en,
    ...(notes ? { expandableNotes: notes.en } : {}),
    ...(attractionId ? { attractionId } : {}),
  }));
  const photo = (id, primary) => {
    const m = manifest.find((x) => x.id === id);
    if (!m) throw new Error(`no photo ${id}`);
    return { id, src: m.path, alt: m.alt, caption: m.caption, width: m.width, height: m.height, credit: m.author, license: m.license, isPrimary: primary };
  };
  const images = [c.cover, ...c.images.filter((id) => id !== c.cover)].map((id, i) => photo(id, i === 0));
  for (const cp of cps) photo(cp.imageId, false);
  const months = c.months;
  return {
    id: `tour-${c.slug}`,
    slug: c.slug,
    countrySlug: "tunisia",
    title: c.title.en,
    subtitle: c.subtitle.en,
    category: c.category,
    secondaryCategories: c.secondary,
    destinationRegion: c.region.en,
    featured: c.featured,
    primaryDepartureCity: "monastir",
    departureCitySlugs: HUBS,
    departureOptions: HUBS.map((hub) => {
      const t = template.departureOptions.find((o) => o.citySlug === hub);
      return {
        citySlug: hub,
        cityName: t.cityName,
        isAvailable: true,
        schedule: {
          departureTime: "08:30",
          returnTime: `17:00 (+${c.days - 1} days)`,
          durationHours: (c.days - 1) * 24 + 8.5,
          durationDays: c.days,
          overnightIncluded: true,
          scheduleNote: "Illustrative door-to-door schedule for a proposed route. Dates and times are confirmed by the operator.",
        },
        availability: {
          availableDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          blackoutDates: [],
          minAdvanceHours: 336,
          maxAdvanceDays: 365,
          instantConfirmation: false,
          availableSeasons: ["spring", "summer", "peak-summer", "autumn", "winter"],
          operatingMonths: months,
          dateExceptions: [],
        },
        pickupLocationIds: t.pickupLocationIds,
        variants: VARIANTS(c.code, hub),
      };
    }),
    durationLabel: `${c.days} Days / ${c.days - 1} Nights`,
    durationDays: c.days,
    durationHours: (c.days - 1) * 24 + 8.5,
    tourTypes: ["group", "private"],
    summary: c.summary.en,
    editorialDescription: c.editorial.en,
    highlights: en(c.highlights),
    included: en(c.included),
    excluded: en(c.excluded),
    goodToKnow: en(c.goodToKnow),
    languages: ["English", "French", "German", "Polish"],
    difficulty: c.difficulty,
    familyFriendly: c.family,
    images,
    checkpoints: cps,
    optionalExtras: [],
    cancellationPolicy: "Cancellation terms are set by the operator with the offer for this proposed route.",
    verificationStatus: "requires-client-confirmation",
    sourceUrls: c.plan.sources.map((s) => s.url),
    faqs: c.faqs.map(([q, a]) => ({ question: q.en, answer: a.en })),
    confirmationStatus: "sample-unconfirmed",
    availableSeasons: ["spring", "summer", "peak-summer", "autumn", "winter"],
    recommendedSeasons: c.seasons,
    operatingMonths: months,
    seasonalNote: c.seasonalNote.en,
    weatherDependency: { level: "moderate", note: c.weather.en },
    circuit: c.plan,
  };
}

function buildOverlay(c, record) {
  return {
    title: c.title.pl,
    subtitle: c.subtitle.pl,
    destinationRegion: c.region.pl,
    durationLabel: `${c.days} dni / ${c.days - 1} ${c.days - 1 >= 5 ? "nocy" : "noce"}`,
    summary: c.summary.pl,
    editorialDescription: c.editorial.pl,
    highlights: pl(c.highlights),
    included: pl(c.included),
    excluded: pl(c.excluded),
    goodToKnow: pl(c.goodToKnow),
    cancellationPolicy: "Warunki anulacji tej proponowanej trasy organizator podaje w ofercie.",
    seasonalNote: c.seasonalNote.pl,
    weatherDependency: { note: c.weather.pl },
    languages: ["angielski", "francuski", "niemiecki", "polski"],
    checkpoints: Object.fromEntries(
      c.checkpoints.map(([id, , , title, loc, , , , summary, notes]) => [
        `${c.code}-${id}`,
        { title: title.pl, locationName: loc.pl, summary: summary.pl, ...(notes ? { expandableNotes: notes.pl } : {}) },
      ]),
    ),
    departureOptions: Object.fromEntries(
      record.departureOptions.map((o) => [
        o.citySlug,
        {
          schedule: { scheduleNote: "Orientacyjny plan od drzwi do drzwi dla proponowanej trasy. Terminy i godziny potwierdza organizator." },
          variants: Object.fromEntries(o.variants.map((v) => [v.id, PL_VARIANT[v.tourType === "group" ? "grp" : "pvt"]])),
        },
      ]),
    ),
    faqs: c.faqs.map(([q, a]) => ({ question: q.pl, answer: a.pl })),
  };
}

// Illustrative local times from the road legs: +10% on driving, an hour for
// lunch, overnight arrivals not before 15:00. A guide, never a timetable.
// Stops that happen at a set hour, whatever the road: sunsets and dinners.
const FIXED = { "au5-zriba": 16 * 60 + 30, "gt11-zriba": 16 * 60, "ny4-tent": 16 * 60 + 30 };

function addTimes(tour, routes) {
  const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
  for (const option of tour.departureOptions) {
    const road = routes[tour.slug]?.[option.citySlug];
    if (!road) continue;
    const times = {};
    let t = 8 * 60 + 30;
    let day = 1;
    let lunch = false;
    tour.checkpoints.forEach((cp, i) => {
      if (cp.day !== day) {
        day = cp.day;
        t = 8 * 60 + 30;
        lunch = false;
      }
      if (i > 0) t += Math.round((road.legs[i - 1]?.minutes ?? 0) * 1.1);
      if (!lunch && t >= 12 * 60 + 30 && cp.type === "attraction") {
        t += 60;
        lunch = true;
      }
      if (FIXED[cp.id]) t = Math.max(t, FIXED[cp.id]);
      if (cp.type === "overnight") t = Math.max(t, 15 * 60);
      t = Math.round(t / 5) * 5;
      times[cp.id] = clock(t);
      t += cp.type === "overnight" ? 0 : cp.durationMinutes;
    });
    option.checkpointTimes = times;
    const last = tour.checkpoints.at(-1);
    option.schedule.returnTime = `${times[last.id]} (+${tour.durationDays - 1} days)`;
    const first = parseInt(times[tour.checkpoints[0].id]) || 8;
    option.schedule.durationHours = Math.round(((tour.durationDays - 1) * 24 + (parseInt(times[last.id]) - first)) * 100) / 100;
  }
  tour.durationHours = tour.departureOptions[0].schedule.durationHours;
  for (const cp of tour.checkpoints) cp.illustrativeTime = `~${tour.departureOptions[0].checkpointTimes?.[cp.id] ?? "09:00"}`;
}

const tours = await read("data/excursions.json");
const overlays = await read("data/i18n/pl/excursions.pl.json");
const manifest = await read("data/media-manifest.json");

if (process.argv.includes("--times")) {
  const routes = await read("data/routes.json");
  for (const c of CIRCUITS) addTimes(tours.find((t) => t.slug === c.slug), routes);
  await write("data/excursions.json", tours);
  console.log("times written");
} else {
  const template = tours.find((t) => t.slug === "nine-day-unesco-heritage-journey");
  for (const c of CIRCUITS) {
    const record = buildRecord(c, template, manifest);
    const at = tours.findIndex((t) => t.slug === c.slug);
    if (at >= 0) tours[at] = record;
    else tours.push(record);
    overlays[c.slug] = buildOverlay(c, record);
  }
  await write("data/excursions.json", tours);
  await write("data/i18n/pl/excursions.pl.json", overlays);
  console.log(CIRCUITS.length, "circuits written");
}
