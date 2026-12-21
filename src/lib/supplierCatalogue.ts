import { supplierCatalogueCopy, type SupplierReferenceCardData } from "@/lib/ownedOfferPresentation";
import media from "../../data/media-manifest.json";
import inventory from "../../data/supplier-inventory.json";
import type { DepartureHubSlug } from "@/types/domain";
import type { ActiveLocale } from "@/config/locales";

export function getSupplierCards() {
  return inventory.listings.flatMap((listing) =>
    Array.from({ length: listing.cards }, (_, index) => ({
      ...listing,
      cardId: `${listing.id}-${index + 1}`,
    })),
  );
}

export const supplierCardCount = getSupplierCards().length;

// Customer-facing copy is original. Source URLs stay in the audit inventory.
const names = {
  t804696: ["Ksar Ghilane & Matmata by Jeep","Ksar Ghilane i Matmata džipom"],
  t1058220: ["Sahara Escape with a Cave Stay","Bijeg u Saharu s noćenjem u pećini"],
  t869054: ["Djerba Crocodile Park & Lalla Hadria","Park krokodila i Lalla Hadria"],
  t875556: ["Tozeur & the Mountain Oases","Tozeur i planinske oaze"],
  t812375: ["Tataouine, Chenini & Desert Forts","Tataouine, Chenini i pustinjske utvrde"],
  t805773: ["A Half Day Discovering Djerba","Pola dana na Džerbi"],
  t1068195: ["Berber Culture on Djerba","Berberska kultura na Džerbi"],
  t875481: ["Douz, Matmata & Toujane by Jeep","Douz, Matmata i Toujane džipom"],
  t1135393: ["Cave Homes & Film Locations of Matmata","Pećinske kuće i filmske lokacije Matmate"],
  t1378045: ["Djerba After Dark: Souks & Street Food","Džerba navečer: bazari i ulična hrana"],
  t1067404: ["Djerba Pottery & Sunset","Grnčarstvo i zalazak na Džerbi"],
  t1150153: ["Salt Lake & Douiret Village","Slano jezero i selo Douiret"],
  t813882: ["Two Days in the Sahara with a Camp Night","Dva dana u Sahari s noćenjem u kampu"],
  t804674: ["Southern Film Locations & Sunset by 4×4","Filmske lokacije juga i zalazak u terencu"],
  t1514241: ["Tataouine & Chenini in Half a Day","Tataouine i Chenini za pola dana"],
  t871495: ["Chenini & Tataouine at Sunset","Chenini i Tataouine u zalazak"],
  t1134738: ["Three Landscapes of Tataouine","Tri pustinjska krajolika Tataouinea"],
  t869586: ["Private Star Wars Day Across Southern Tunisia","Privatna Star Wars tura južnim Tunisom"],
  t1068236: ["Ksar Ghilane Oasis, Dunes & Camel Ride","Oaza Ksar Ghilane, dine i jahanje deve"],
  t1051141: ["Private 4×4: Oasis & Desert Sunset with Dinner","Privatni 4×4: oaza, zalazak i večera"],
  t1514286: ["Chenini & Essential Djerba in One Day","Chenini i najvažnija mjesta Džerbe u jednom danu"],
  t1355021: ["Three Days Across Tunisia’s Star Wars Landscapes","Tri dana kroz Star Wars krajolike Tunisa"],
  t809885: ["Three-Day Sahara Camp Adventure","Trodnevna avantura s kampovanjem u Sahari"],
  t1054570: ["Cook a Djerban Meal with a Local Host","Kuhanje na Džerbi s lokalnim domaćinom"],
  t1058293: ["Carthage & Sidi Bou Saïd at Dusk","Kartaga i Sidi Bou Saïd predvečer"],
  t1058355: ["The Old Villages of Takrouna & Zriba","Stara sela Takrouna i Zriba"],
  t873361: ["Sahara Express: Douz & Tozeur","Sahara Express: Douz i Tozeur"],
  t874709: ["Tunis Medina, Carthage & Sidi Bou Saïd","Medina Tunisa, Kartaga i Sidi Bou Saïd"],
  t1058311: ["A Half Day in Carthage & Sidi Bou Saïd","Pola dana u Kartagi i Sidi Bou Saïdu"],
  t1135500: ["El Jem Amphitheatre Excursion","Izlet do amfiteatra El Jem"],
  t873790: ["From Tunis to the Sahara in Three Days","Od Tunisa do Sahare za tri dana"],
  t1353618: ["Matmata & Ksar Ghilane with a Desert Stay","Matmata i Ksar Ghilane s noći u pustinji"],
  t1365297: ["Djerba Heritage & Street Art","Baština i ulična umjetnost Džerbe"],
  t1135082: ["Tataouine’s Ksour & Berber Villages","Utvrde Tataouinea i berberska sela"],
  t813684: ["Tataouine & Chenini Film Locations","Filmske lokacije Tataouinea i Cheninija"],
  t817137: ["Ksar Ghilane & Matmata Desert Camp","Pustinjski kamp: Ksar Ghilane i Matmata"],
  t1051007: ["Private 4×4 to Chenini & Tataouine with Lunch","Privatni 4×4 do Cheninija i Tataouinea s ručkom"],
  t875987: ["Private Desert Bivouac & Camel Ride","Privatno noćenje u pustinji i jahanje deve"],
  t1536147: ["Ksar Ghilane & Matmata from the Mainland","Ksar Ghilane i Matmata s kopna"],
  t1051058: ["Djerba in a Day with Crocodile Park","Džerba u jednom danu s parkom krokodila"],
  t876561: ["Six Days by Jeep in the Sahara","Šest dana džipom po Sahari"],
  t1378063: ["Seafood Meal by the Djerba Coast","Obrok s morskim plodovima na obali Džerbe"],
  t1150159: ["Hammamet: Sheherazade Dinner Show","Sheherazade: večera i predstava u Hammametu"],
  t1375199: ["Zarzis & Hessi Jerbi Beach Day","Dan na plažama Zarzisa i Hessi Jerbija"],
  t811692: ["Pirate Cruise to Flamingo Island","Gusarskim brodom do Ostrva flaminga"],
  t869617: ["Djerba Catamaran & Swim","Katamaran i kupanje na Džerbi"],
  t1353415: ["Sunset Boat Trip & Dolphin Watching","Brod u zalazak i posmatranje delfina"],
  t1346718: ["Dolphin Cruise with a Swim & Lunch","Krstarenje uz delfine, kupanje i ručak"],
  t1054655: ["Two-Hour Dolphin Search","Dvosatna plovidba u potrazi za delfinima"],
  t1054623: ["Djerba Dolphin-Watching Cruise","Plovidba i posmatranje delfina na Džerbi"],
  t1058014: ["Djerba Island Tour & Pirate Cruise Combo","Paket: obilazak Džerbe i gusarski brod"],
  t810818: ["Djerba Coast by Jet Ski","Obala Džerbe na vodenom skuteru"],
  t841243: ["Djerba Beach & Trail Buggy","Buggy po plaži i stazama Džerbe"],
  t1048555: ["Swincar Ride on Djerba","Swincar vožnja na Džerbi"],
  t814992: ["Flamingo Island Quad Ride","Vožnja quadom do Ostrva flaminga"],
  t804712: ["Half-Day Djerba Quad Ride","Poludnevna vožnja quadom na Džerbi"],
  t1336481: ["Sunset Quad, Camel Ride & Dinner","Quad u zalazak, jahanje deve i večera"],
  t816473: ["Djerba Beach & Village Horse Ride","Jahanje plažom i selima Džerbe"],
  t808314: ["Horse & Camel Ride on Djerba","Jahanje konja i deve na Džerbi"],
  t816321: ["Carriage Ride & Blue Lagoon Lunch","Vožnja kočijom i ručak kod Plave lagune"],
  t1048528: ["First Scuba Dive off Djerba","Prvo ronjenje s bocom na Džerbi"],
  t1599784: ["New Year in the Sahara from Djerba","Nova godina u Sahari s polaskom s Džerbe"],
  t1608999: ["New Year Desert Camp from the Mainland","Novogodišnji kamp u pustinji s polaskom s kopna"],
  t1135058: ["Private Djerba Airport Transfer","Privatni transfer s aerodroma Džerba"],
} satisfies Record<string, [string, string]>;

type SourceOffer = (typeof inventory.listings)[number];
const knownCities: Partial<Record<string, DepartureHubSlug>> = { Djerba: "djerba", Tunis: "tunis", Hammamet: "hammamet", Sousse: "sousse" };
export const independentSlug = (id: string) => `adaymore-${id.slice(1)}`;
// Public activity facts, paraphrased. A bare source title can support a
// highlight, but never justifies fabricating a ticket, meal or pickup.
const supplements: Record<string, { stops: string[]; included?: string[]; excluded?: string[] }> = {
  t1068195: { stops: ["Guellala pottery workshop", "Djerbahood murals", "El Ghriba synagogue", "underground mosque", "island sunset"], included: ["pottery session with a local artisan", "Djerban lunch"] },
  t1135393: { stops: ["Matmata", "Toujane", "Star Wars locations"] },
  t1067404: { stops: ["pottery workshop", "Berber craft museum", "sunset in a coastal village"], included: ["clay and workshop materials", "museum visit", "transfers between stops", "guide"], excluded: ["food and drinks", "tips"] },
  t1353618: { stops: ["Matmata", "Ksar Ghilane", "overnight in the desert"] },
  t1365297: { stops: ["Djerban villages", "heritage sites", "street art"] },
  t875987: { stops: ["desert bivouac", "camel ride", "Star Wars locations"] },
  t876561: { stops: ["Chenini", "Ksar Hadada", "Ksar Ghilane", "Douz and the Grand Erg Oriental", "Tozeur", "Chebika, Tamerza and Mides", "Matmata"], included: ["4×4 travel", "desert camping", "camel trek", "guesthouse stay in Tozeur"] },
  t1150159: { stops: ["Sheherazade dinner show in Hammamet"], included: ["Hammamet hotel transfers", "Tunisian dinner", "live music and dance"], excluded: ["alcohol", "personal expenses", "tips"] },
  t1054655: { stops: ["Djerba coast", "offshore search for dolphins; sightings not guaranteed"], included: ["boat and crew", "life jackets", "soft drinks", "return transfers"], excluded: ["personal expenses"] },
  t1054623: { stops: ["boat outing from Djerba", "search for dolphins; sightings not guaranteed"] },
  t1048555: { stops: ["Swincar outing on Djerba"], included: ["hotel pickup"] },
  t804712: { stops: ["off-road quad ride on Djerba"] },
  t1514286: { stops: ["Ksar Hadada", "Chenini", "Guellala", "El Ghriba", "Houmt Souk"], included: ["hotel transfers", "vehicle and guide", "Ksar Hadada and El Ghriba visits", "lunch depends on the selected option"], excluded: ["drinks", "separate local guide in Chenini"] },
  t1336481: { stops: ["Ksar Ghilane", "sunset in the dunes"], included: ["quad outing", "camel ride", "dinner"] },
  t808314: { stops: ["horse riding", "camel riding"] },
  t816321: { stops: ["carriage ride", "Blue Lagoon"], included: ["seafood lunch"] },
};
export function getOwnedOffer(slug: string) {
  const item = inventory.listings.find((candidate) => candidate.cards > 0 && independentSlug(candidate.id) === slug);
  return item ? { ...item, ...supplements[item.id] } : undefined;
}
export function ownedTitle(item: SourceOffer, lang: ActiveLocale) {
  const name = names[item.id as keyof typeof names];
  if (!name) throw new Error(`Missing Adaymore title for ${item.id}`);
  return name[lang === "bs" ? 1 : 0];
}

export function ownedPrice(item: SourceOffer) {
  const { currency, regular, promo, unit } = item.price;
  const base = typeof promo === "number" ? Math.min(regular ?? promo, promo) : regular;
  if (currency !== "EUR" || typeof base !== "number" || base <= 10) return null;
  const group = /^per group up to ([1-9]\d*)$/.exec(unit);
  if (unit !== "per person" && !group) return null;
  return { amount: (Math.round(base * 100) - 1000) / 100, groupCapacity: group ? Number(group[1]) : null };
}

// 873361: captured EUR 99 buys transport only, not the overnight programme.
// 809885: source title and inclusions disagree on the quad/camel option.
export function comparableOfferPrice(offer: SourceOffer) {
  return ["t873361", "t809885"].includes(offer.id) ? null : ownedPrice(offer);
}

// Existing Adaymore destination imagery, not photographs of a promised vehicle or boat.
const coverIds: Record<string, string> = {
  t804696: "ksar-ghilane-oasis", t1058220: "matmata-troglodyte-pit", t869054: "djerba-crocodile-park-pool",
  t875556: "chebika-mountain-oasis", t812375: "tataouine-ksar-ouled-soltane", t805773: "djerba-el-ghriba",
  t1068195: "guellala-potter-workshop", t875481: "douz-desert-gateway", t1135393: "matmata-sidi-driss",
  t1378045: "djerba-blue-windows", t1067404: "guellala-pottery-yard", t813882: "ksar-ghilane-tents-sunset",
  t804674: "guermessa-sunset", t1514241: "chenini-village", t871495: "chenini-mosque-sunset",
  t1134738: "ksar-hadada", t869586: "tataouine-ksar-ouled-soltane", t1068236: "ksar-ghilane-oasis",
  t1051141: "ksar-ghilane-oasis", t1514286: "djerba-el-ghriba", t1355021: "mides-oasis",
  t809885: "hero-sahara-dunes", t1054570: "djerba-blue-door", t1058293: "sidi-bou-said-rooftops",
  t1058355: "zaghouan-zriba-el-oulia", t873361: "tozeur-oasis-palms", t874709: "tunis-medina-souks",
  t1058311: "carthage-antonine-baths", t1135500: "el-jem-exterior", t873790: "chebika-mountain-oasis",
  t1353618: "ksar-ghilane-tents-sunset", t1365297: "djerba-dome-shrine", t1135082: "guermessa-sunset",
  t813684: "chenini-village", t817137: "ksar-ghilane-tents-sunset", t1051007: "ksar-hadada",
  t875987: "hero-sahara-dunes", t1536147: "matmata-troglodyte-pit", t1051058: "djerba-crocodile-park-pool",
  t876561: "douz-desert-dunes", t1378063: "djerba-fishing-boat", t1150159: "hammamet-kasbah-medina",
  t811692: "djerba-beach", t869617: "djerba-beach", t1353415: "djerba-fishing-boat",
  t1346718: "djerba-beach", t1054655: "djerba-fishing-boat", t1054623: "djerba-beach",
  t1058014: "djerba-el-ghriba", t810818: "djerba-beach", t841243: "djerba-sidi-yati-dusk",
  t1048555: "djerba-blue-door", t814992: "djerba-beach", t804712: "djerba-sidi-yati-dusk",
  t1336481: "ksar-ghilane-oasis", t816473: "djerba-beach", t808314: "djerba-sidi-yati-dusk",
  t816321: "djerba-beach", t1048528: "djerba-beach", t1599784: "ksar-ghilane-tents-sunset",
  t1608999: "hero-sahara-dunes", t1135058: "djerba-roman-causeway",
};

export function makeOwnedCard(card: ReturnType<typeof getSupplierCards>[number], lang: ActiveLocale): SupplierReferenceCardData {
  const price = comparableOfferPrice(card);
  const [, , , , , , , , , person, group] = supplierCatalogueCopy[lang];
  const hours = /^(\d+(?:\.\d+)?)\s*hours?$/i.exec(card.duration);
  const days = /^(\d+)\s*days?$/i.exec(card.duration);
  const isJourney = card.id !== "t1058014" && /^(?:[2-9]|1[0-9])\s*days?\b/i.test(card.duration);
  const onIsland = card.departsFrom.includes("Djerba") &&
    /island|evening walk|craft|cooking|restaurant|boat|jet ski|buggy|^quad$|swincar|horse|carriage|scuba|transfer/i.test(card.type);
  const mediaItem = media.find((asset) => asset.id === coverIds[card.id]);
  return {
    cardId: card.cardId,
    sourceId: card.id,
    title: ownedTitle(card, lang),
    duration: card.duration.replace(/(\d+(?:\.\d+)?)\s*(hours?|days?)\b/gi, (_, n: string, unit: string) =>
      new Intl.NumberFormat(lang, { style: "unit", unit: unit.startsWith("hour") ? "hour" : "day", unitDisplay: "long" }).format(Number(n))),
    departure: card.departsFrom.filter((city) => knownCities[city] || city === "Kairouan" || city === "Sfax meeting point")
      .map((city) => lang === "bs" && city === "Djerba" ? "Džerba" : city).join(", "),
    cities: card.departsFrom.flatMap((city) => knownCities[city] ? [knownCities[city]] : []),
    group: isJourney ? "journeys" : onIsland ? "island" : "days",
    href: `/tours/${independentSlug(card.id)}`,
    price: price ? new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(price.amount) : null,
    amount: price?.amount ?? null,
    perPerson: price !== null && price.groupCapacity === null,
    hours: hours ? Number(hours[1]) : null,
    days: days ? Number(days[1]) : null,
    legacySlug: card.slug ?? undefined,
    cover: mediaItem ? { src: mediaItem.path, alt: mediaItem.alt } : undefined,
    unit: price ? price.groupCapacity ? group.replace("{n}", String(price.groupCapacity)) : person : "",
  };
}
