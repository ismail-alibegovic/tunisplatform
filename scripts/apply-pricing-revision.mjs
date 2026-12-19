// One-off commercial pricing revision (December 2026). Rewrites prices in
// data/excursions.json, removes the products the client dropped, and writes
// the before/after inventory to docs/pricing-inventory.json for the report.
//
// Rules (see docs/COMMERCIAL-PRICING-REVISION.md):
// - A client price is the product's "from" price: it replaces the cheapest
//   departure city's Standard price; other cities keep their existing transfer
//   surcharge in euros (rounded to 10 for circuits).
// - Other products: about 12.5% off (10% for 7-11 days), rounded to a
//   commercial price point, never more than 20% and never a rise.
// - VIP keeps each product's own Standard-to-VIP ratio and stays indicative.
// - Child rates keep their existing share of the adult price.
// - Two-day Sahara: hotel night 120, desert camp night 140, per person.
import { readFile, writeFile } from "node:fs/promises";

const read = async (f) => JSON.parse(await readFile(f, "utf8"));
const write = (f, data) => writeFile(f, `${JSON.stringify(data, null, 2)}\n`);

const REMOVED = {
  "private-mediterranean-yacht-charter": "Client: remove (PDF p.1, \"Izbaciti\")",
  "four-day-new-year-in-the-sahara": "Client: remove (PDF p.2, \"4 day new year izbaciti\")",
  "seven-day-sahara-camel-expedition": "Client: remove (PDF p.2, \"ovo nista, izbaciti\")",
  "mediterranean-catamaran-sailing":
    "Client: remove the half-day excursion shown on PDF p.1 (Port El Kantaoui, 2h 30m, out 10:00, back 12:30, spring to autumn, Standard & VIP)",
};

// Standard (group) "from" prices set by the client.
const CLIENT = {
  "tunis-medina-carthage-sidi-bou-said": {
    price: 50,
    source: "PDF p.1 \"Tunis, Carthage & Sidi Bou Saïd, 50 eur grupno\". PDF p.2 also gives 55 for the same route under a French title: flagged.",
  },
  "el-jem-kairouan-day": { price: 45, source: "PDF p.1 \"El Jem & Kairouan €55, neka bude 45\"" },
  "carthage-sidi-bou-said-half-day": {
    price: 32,
    meal: 45,
    // Same roads as the Tunis full-day route, so the same transfer surcharges;
    // the old +26 from the Sahel made Carthage with lunch dearer than the fuller day.
    surcharges: { tunis: 0, hammamet: 5, sousse: 8, "port-el-kantaoui": 8, monastir: 10 },
    vipRatio: 1.5,
    source: "PDF p.1 \"bez hrane 32, a 45 sa hranom\"",
  },
  "kairouan-monastir-day": { price: 45, source: "PDF p.1 \"Kairouan & Monastir €53, nova cijena 45\"" },
  "el-jem-monastir-day": { price: 40, source: "PDF p.1 \"El Jem & Monastir €44, nova 40\"" },
  "dougga-testour-heritage-day": {
    price: 79,
    only: "hammamet",
    source: "PDF p.1 \"Testour & Dougga €89, 79\", \"samo iz Hammamet departure\"",
  },
  "zaghouan-countryside-farm-culinary-day": { price: 55, flat: true, source: "PDF p.1 \"55 eur cijena\"" },
  "friguia-animal-park-family-safari": { price: 35, source: "PDF p.3 \"35 nova cijena\"" },
  "four-day-berber-ksour-tataouine-ghilane-circuit": { price: 350, source: "PDF p.2 \"350 nova\"" },
  "four-day-northern-roman-coral-coast-unesco-circuit": { price: 360, source: "PDF p.2 \"4 day green north 360\"" },
  "five-day-star-wars-unesco-grand-tunisia-circuit": { price: 440, source: "PDF p.2 \"5 day desert south i Carthage 440\"" },
  "seven-day-north-to-south-grand-circuit": { price: 900, source: "PDF p.2 \"7 day north south 900\"" },
  "eight-day-coast-and-oasis-from-your-hotel": { price: 950, flat: true, source: "PDF p.2 \"po 950\"" },
  "ten-day-grand-tour-of-tunisia": { price: 1150, flat: true, source: "PDF p.2 \"1150 eur\"" },
  "eleven-day-coast-to-coast-road-trip": { price: 1250, flat: true, source: "PDF p.2 \"1250 eur\"" },
  "eleven-day-classic-grand-tour-cap-bon-zaghouan": { price: 1250, flat: true, source: "PDF p.2 \"1250 eur\"" },
};

// The client explicitly kept these two as they are (PDF p.2 screenshot).
const UNCHANGED = {
  "zaghouan-zriba-el-oulia-mountain-hike": "PDF p.2 \"Ostaviti ovo dvoje ovako\" (€52)",
  "zriba-el-oulia-zaghouan": "PDF p.2 \"Ostaviti ovo dvoje ovako\" (€48)",
};

// Interpreted from a client rule rather than a named price: still proposed.
const INDICATIVE = {
  "eight-day-deep-south-ksour-and-oases": {
    price: 950,
    source: "PDF p.2 \"Od 7 do 8: 900 do 950\" (8-day circuits at 950)",
  },
  "eight-day-roman-north-west-bizerte-dougga-sbeitla": {
    price: 950,
    source: "PDF p.2 \"Od 7 do 8: 900 do 950\" (8-day circuits at 950)",
  },
};

// Client price for the Standard VIP tier of a "private excursion" (PDF p.3).
// A client price for a private excursion, matched to our VIP version. The match
// is our reading, so the price stays "proposed" until the operator confirms it.
const CLIENT_VIP = {
  "monastir-ribat-medina-half-day": {
    price: 49,
    source: "PDF p.3 \"Excursion privée d'une demi-journée à l'authentique Monastir, 49 nova\" (private half-day in Monastir, matched to the VIP version; pending operator confirmation)",
  },
};
// Not applied: "Sousse Médina, Kantaoui et Hergla" (€39) and "Circuit Culturel à
// Sousse et Monastir" (€80) match no product's itinerary (see the report).

const SAHARA = {
  "two-day-sahara-express": ["hotel", "camp"],
  "two-day-ksar-ghilane-matmata": ["camp"],
  "two-day-star-wars-desert-oases": ["hotel"],
};
const SAHARA_PRICE = { hotel: 120, camp: 140 };

const OPTION_TEXT = {
  hotel: { en: "Hotel night", pl: "Nocleg w hotelu" },
  camp: { en: "Desert camp night", pl: "Nocleg w obozie na pustyni" },
  "without-meal": { en: "Without lunch", pl: "Bez obiadu" },
  "with-meal": { en: "With lunch", pl: "Z obiadem" },
};
const OPTION_DESC = {
  hotel: { en: "The night is spent in a hotel; the hotel is confirmed by the operator.", pl: "Nocleg w hotelu; hotel potwierdza organizator." },
  camp: { en: "The night is spent in a desert camp; the camp is confirmed by the operator.", pl: "Nocleg w obozie na pustyni; obóz potwierdza organizator." },
  "without-meal": { en: "Visits and transport, lunch not included.", pl: "Zwiedzanie i transport, bez obiadu." },
  "with-meal": { en: "Visits and transport, with a lunch included.", pl: "Zwiedzanie i transport, z obiadem." },
};

// ───────────── price points ─────────────

const endings = (p) => (p < 300 ? [5, 9] : [0]);
function candidates(around) {
  const out = [];
  for (let n = Math.max(5, Math.floor(around * 0.6)); n <= Math.ceil(around * 1.2); n += 1) {
    if (endings(n).includes(n % 10)) out.push(n);
  }
  return out;
}
/** Nearest commercial price to target, strictly below old and at most 20% off. */
export function commercial(old, target) {
  const list = candidates(target).filter((n) => n < old && n >= old * 0.8);
  if (list.length === 0) return old;
  return list.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best));
}
const nearest = (value) => {
  const list = candidates(value);
  return list.reduce((best, n) => (Math.abs(n - value) < Math.abs(best - value) ? n : best), list[0] ?? Math.round(value));
};
const halfEuro = (v) => Math.round(v * 2) / 2;

// ───────────── main ─────────────

const tours = await read("data/excursions.json");
const pl = await read("data/i18n/pl/excursions.pl.json");
const routes = await read("data/routes.json");
const report = [];

const priced = (v) => v.priceRule.basis === "per-person" && v.priceRule.adultPrice > 0;
const groupOf = (option) => option.variants.find((v) => v.tourType === "group" && priced(v));
const vipOf = (option) => option.variants.find((v) => v.tourType === "private" && priced(v));
const snapshot = (tour) => {
  const rows = {};
  for (const option of tour.departureOptions) {
    rows[option.citySlug] = option.variants.map((v) => ({
      id: v.id,
      tier: v.tourType === "private" ? "vip" : "standard",
      option: v.option ?? null,
      price: priced(v) ? v.priceRule.adultPrice : null,
      child: priced(v) ? v.priceRule.childPrice : null,
    }));
  }
  return rows;
};
const setPrice = (variant, adult, status, oldAdult) => {
  const rule = variant.priceRule;
  const share = oldAdult && rule.childPrice != null ? rule.childPrice / oldAdult : 0.5;
  rule.basis = "per-person";
  rule.adultPrice = adult;
  rule.childPrice = halfEuro(adult * share);
  rule.priceStatus = status;
};
const plVariant = (tour, city, id) => {
  const opt = (pl[tour.slug].departureOptions ??= {})[city] ??= {};
  return ((opt.variants ??= {})[id] ??= {});
};
/** Adds an option variant cloned from base, in both languages. */
const addOption = (tour, option, base, key, adult, status) => {
  const clone = structuredClone(base);
  clone.id = `${base.id}-${key}`;
  clone.option = key;
  setPrice(clone, adult, status, base.priceRule.adultPrice);
  const baseOverlay = plVariant(tour, option.citySlug, base.id);
  const overlay = plVariant(tour, option.citySlug, clone.id);
  Object.assign(overlay, structuredClone(baseOverlay));
  return clone;
};
const labelOption = (tour, city, variant, key) => {
  // The tier label is always shown beside the title, so the title names only the option.
  variant.option = key;
  variant.title = OPTION_TEXT[key].en;
  const overlay = plVariant(tour, city, variant.id);
  overlay.title = OPTION_TEXT[key].pl;
  if (variant.tourType === "group") {
    variant.description = OPTION_DESC[key].en;
    overlay.description = OPTION_DESC[key].pl;
  }
};

/** VIP keeps the product's own ratio to Standard. */
const scaleVip = (option, oldStd, newStd, status = "proposed") => {
  const vip = vipOf(option);
  if (!vip || !oldStd) return;
  const old = vip.priceRule.adultPrice;
  setPrice(vip, nearest((old * newStd) / oldStd), status, old);
};

const kept = [];
for (const tour of tours) {
  if (REMOVED[tour.slug]) {
    report.push({ slug: tour.slug, title: tour.title, days: tour.durationDays, status: "removed", reason: REMOVED[tour.slug], before: snapshot(tour), after: null });
    delete pl[tour.slug];
    delete routes[tour.slug];
    continue;
  }
  kept.push(tour);
  const before = snapshot(tour);
  let status = "proposed";
  let rationale = "";

  if (UNCHANGED[tour.slug]) {
    status = "client-unchanged";
    rationale = UNCHANGED[tour.slug];
    for (const option of tour.departureOptions) {
      for (const v of option.variants) {
        if (!priced(v)) continue;
        v.priceRule.priceStatus = v.tourType === "group" ? "client-confirmed" : "proposed";
      }
    }
  } else if (SAHARA[tour.slug]) {
    status = "client-confirmed";
    const kinds = SAHARA[tour.slug];
    rationale = `Client rule for two-day Sahara trips: hotel night €120, desert camp night €140 (PDF p.2). Offered here: ${kinds.join(" and ")}. VIP keeps this product's existing ratio, indicative.`;
    for (const option of tour.departureOptions) {
      const std = groupOf(option);
      const vip = vipOf(option);
      const oldStd = std.priceRule.adultPrice;
      const oldVip = vip?.priceRule.adultPrice;
      const ratio = oldVip ? oldVip / oldStd : null;
      const next = [];
      for (const v of option.variants) {
        if (v === std) {
          kinds.forEach((kind, i) => {
            const variant = i === 0 ? v : addOption(tour, option, v, kind, SAHARA_PRICE[kind], "client-confirmed");
            if (i === 0) setPrice(variant, SAHARA_PRICE[kind], "client-confirmed", oldStd);
            labelOption(tour, option.citySlug, variant, kind);
            next.push(variant);
          });
        } else if (v === vip && ratio) {
          kinds.forEach((kind, i) => {
            const amount = nearest(SAHARA_PRICE[kind] * ratio);
            const variant = i === 0 ? v : addOption(tour, option, v, kind, amount, "proposed");
            if (i === 0) setPrice(variant, amount, "proposed", oldVip);
            labelOption(tour, option.citySlug, variant, kind);
            next.push(variant);
          });
        } else next.push(v);
      }
      option.variants = next;
    }
  } else if (CLIENT[tour.slug] || INDICATIVE[tour.slug]) {
    const rule = CLIENT[tour.slug] ?? INDICATIVE[tour.slug];
    status = CLIENT[tour.slug] ? "client-confirmed" : "proposed";
    rationale = rule.source;
    if (rule.only) {
      tour.departureOptions = tour.departureOptions.filter((o) => o.citySlug === rule.only);
      tour.departureCitySlugs = [rule.only];
      tour.primaryDepartureCity = rule.only;
      // The headline duration follows the remaining departure.
      const hours = tour.departureOptions[0].schedule.durationHours;
      const label = (h) => `${Math.floor(h)}h${h % 1 ? ` ${Math.round((h % 1) * 60)}m` : ""}`;
      tour.durationHours = hours;
      tour.durationLabel = tour.durationLabel.replace(/\d+h( \d+m)?$/, label(hours));
      pl[tour.slug].durationLabel = pl[tour.slug].durationLabel.replace(
        /\d+ godz\.( \d+ min)?$/,
        `${Math.floor(hours)} godz.${hours % 1 ? ` ${Math.round((hours % 1) * 60)} min` : ""}`,
      );
      // The first and last stops follow the remaining town's door-to-door times.
      const { departureTime, returnTime } = tour.departureOptions[0].schedule;
      const first = tour.checkpoints[0];
      const last = tour.checkpoints[tour.checkpoints.length - 1];
      const town = { en: "Hammamet / your hotel", pl: "Hammamet / Twój hotel" };
      for (const [cp, time] of [[first, departureTime], [last, returnTime]]) {
        cp.illustrativeTime = `~${time}`;
        if (/Selected Hub/.test(cp.locationName)) cp.locationName = town.en;
        const plCp = pl[tour.slug].checkpoints?.[cp.id];
        if (plCp) {
          plCp.illustrativeTime = `~${time}`;
          if (/wybrane miasto/.test(plCp.locationName ?? "")) plCp.locationName = town.pl;
        }
      }
      for (const city of Object.keys(pl[tour.slug].departureOptions ?? {})) {
        if (city !== rule.only) delete pl[tour.slug].departureOptions[city];
      }
      if (routes[tour.slug]) {
        for (const city of Object.keys(routes[tour.slug])) if (city !== rule.only) delete routes[tour.slug][city];
      }
    }
    const stds = tour.departureOptions.map(groupOf).filter(Boolean);
    const refOld = stds.length ? Math.min(...stds.map((v) => v.priceRule.adultPrice)) : null;
    const isCircuit = tour.durationDays >= 3;
    for (const option of tour.departureOptions) {
      let std = groupOf(option);
      if (!std) {
        // On request until now: the client price applies from every town.
        std = option.variants.find((v) => v.tourType === "group") ?? option.variants[0];
        setPrice(std, rule.price, status, null);
        for (const v of option.variants) if (v !== std && v.tourType === "private" && !priced(v)) v.priceRule.priceStatus = "on-request";
        continue;
      }
      const old = std.priceRule.adultPrice;
      let surcharge = rule.flat ? 0 : (rule.surcharges?.[option.citySlug] ?? old - refOld);
      if (isCircuit) surcharge = Math.round(surcharge / 10) * 10;
      const fresh = rule.price + surcharge;
      setPrice(std, fresh, status, old);
      if (rule.vipRatio) {
        const vip = vipOf(option);
        if (vip) setPrice(vip, nearest(fresh * rule.vipRatio), "proposed", vip.priceRule.adultPrice);
      } else scaleVip(option, old, fresh);
      if (rule.meal) {
        // Carthage: the lunch is an option at the client's 13-euro difference.
        const lunch = rule.meal - rule.price;
        const next = [];
        for (const v of option.variants) {
          next.push(v);
          if (!priced(v)) continue;
          labelOption(tour, option.citySlug, v, "without-meal");
          const meal = addOption(tour, option, v, "with-meal", v.priceRule.adultPrice + lunch, v.priceRule.priceStatus);
          labelOption(tour, option.citySlug, meal, "with-meal");
          next.push(meal);
        }
        option.variants = next;
      }
    }
    if (CLIENT_VIP[tour.slug]) throw new Error("both client tables");
  } else {
    const anyPriced = tour.departureOptions.some((o) => o.variants.some(priced));
    if (!anyPriced) {
      status = "on-request";
      rationale = "No operator price yet; stays on request.";
      for (const o of tour.departureOptions) for (const v of o.variants) v.priceRule.priceStatus = "on-request";
    } else {
      const cut = tour.durationDays >= 7 ? 0.1 : 0.125;
      rationale = tour.durationDays >= 3
        ? "3 to 6-day circuit: about 12.5% off, rounded to a commercial price."
        : "Day excursion: about 12.5% off, rounded to a commercial price point.";
      for (const option of tour.departureOptions) {
        const std = groupOf(option);
        if (std) {
          const old = std.priceRule.adultPrice;
          setPrice(std, commercial(old, old * (1 - cut)), "proposed", old);
          scaleVip(option, old, std.priceRule.adultPrice);
        } else {
          const vip = vipOf(option);
          if (vip) {
            const old = vip.priceRule.adultPrice;
            setPrice(vip, commercial(old, old * (1 - cut)), "proposed", old);
          }
        }
        for (const v of option.variants) {
          if (!priced(v)) v.priceRule.priceStatus = "on-request";
        }
      }
      if (CLIENT_VIP[tour.slug]) {
        // Client price for the private (VIP) version, from the cheapest town;
        // other towns keep their existing VIP surcharge.
        const rule = CLIENT_VIP[tour.slug];
        status = "client-vip";
        rationale = `${rationale} VIP: ${rule.source}.`;
        const oldVip = (city) => before[city].find((r) => r.tier === "vip" && r.price)?.price;
        const ref = Math.min(...tour.departureOptions.map((o) => oldVip(o.citySlug) ?? Infinity));
        for (const option of tour.departureOptions) {
          const vip = vipOf(option);
          if (!vip) continue;
          setPrice(vip, rule.price + (oldVip(option.citySlug) - ref), "proposed", oldVip(option.citySlug));
        }
      }
    }
  }
  report.push({ slug: tour.slug, title: tour.title, days: tour.durationDays, category: tour.category, status, reason: rationale, before, after: snapshot(tour) });
}

await write("data/excursions.json", kept);
await write("data/i18n/pl/excursions.pl.json", pl);
await writeFile("data/routes.json", `${JSON.stringify(routes, null, 1)}\n`);
await write("docs/pricing-inventory.json", report);
console.log(`kept ${kept.length}, removed ${report.filter((r) => r.status === "removed").length}`);
