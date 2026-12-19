// Writes the operator pricing inventory from the live catalogue data:
//   docs/OPERATOR-PRICING-INVENTORY.md  (readable, for approval)
//   docs/operator-pricing-inventory.csv (one row per product, town and option)
// Read-only on the data. Run: node scripts/export-operator-inventory.mjs
import { readFile, writeFile } from "node:fs/promises";

const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const tours = await read("data/excursions.json");
const packages = await read("data/packages.json");
const bySlug = new Map(tours.map((t) => [t.slug, t]));

const TOWNS = {
  monastir: "Monastir",
  sousse: "Sousse",
  "port-el-kantaoui": "Port El Kantaoui",
  mahdia: "Mahdia",
  hammamet: "Hammamet",
  tunis: "Tunis",
};
const SHORT = { monastir: "MON", sousse: "SOU", "port-el-kantaoui": "PEK", mahdia: "MAH", hammamet: "HAM", tunis: "TUN" };
const OPTION = { hotel: "Hotel night", camp: "Desert camp night", "without-meal": "Without lunch", "with-meal": "With lunch" };
// The two products the client asked to keep exactly as they were.
const UNCHANGED = new Set(["zaghouan-zriba-el-oulia-mountain-hike", "zriba-el-oulia-zaghouan"]);

const statusOf = (tour, variant) => {
  const s = variant.priceRule.priceStatus;
  if (variant.priceRule.basis === "on-request" || s === "on-request") return "ON REQUEST";
  if (s === "client-confirmed") return UNCHANGED.has(tour.slug) ? "APPROVED (unchanged)" : "APPROVED";
  return UNCHANGED.has(tour.slug) ? "UNCHANGED (not confirmed)" : "PROPOSED";
};
const tier = (v) => (v.tourType === "private" ? "VIP" : "Standard");
const money = (n) => (n == null ? "" : `€${Number.isInteger(n) ? n.toLocaleString("en-GB") : n.toFixed(2)}`);

// ── CSV: every price point ──
const csv = [["product", "slug", "type", "days", "town", "tier", "option", "adult_price_eur", "child_price_eur_internal_not_published", "status"]];
for (const t of tours) {
  for (const o of t.departureOptions.filter((x) => x.isAvailable)) {
    for (const v of o.variants) {
      csv.push([
        t.title,
        t.slug,
        t.durationDays >= 3 ? "circuit" : "excursion",
        t.durationDays,
        TOWNS[o.citySlug] ?? o.citySlug,
        tier(v),
        v.option ? OPTION[v.option] : "",
        v.priceRule.adultPrice ?? "",
        v.priceRule.childPrice ?? "",
        statusOf(t, v),
      ]);
    }
  }
}
const quote = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
await writeFile(new URL("../docs/operator-pricing-inventory.csv", import.meta.url), `${csv.map((r) => r.map(quote).join(",")).join("\n")}\n`);

// ── Markdown ──
// One cell per tier and option: prices by town, grouped when equal ("MON/SOU €49 · HAM €55").
const cell = (t, tierName, option) => {
  const byPrice = new Map();
  let status = null;
  for (const o of t.departureOptions.filter((x) => x.isAvailable)) {
    const v = o.variants.find((x) => tier(x) === tierName && (x.option ?? null) === option);
    if (!v) continue;
    status = status ?? statusOf(t, v);
    const key = v.priceRule.adultPrice == null ? "on request" : money(v.priceRule.adultPrice);
    byPrice.set(key, [...(byPrice.get(key) ?? []), SHORT[o.citySlug]]);
  }
  if (!byPrice.size) return null;
  const text = [...byPrice].map(([p, towns]) => `${towns.join("/")} ${p}`).join(" · ");
  return { text, status };
};

const rowsFor = (list) =>
  list.flatMap((t) => {
    const options = [...new Set(t.departureOptions.flatMap((o) => o.variants.map((v) => v.option ?? null)))];
    return options.map((option, i) => {
      const std = cell(t, "Standard", option);
      const vip = cell(t, "VIP", option);
      const towns = t.departureOptions.filter((o) => o.isAvailable).map((o) => SHORT[o.citySlug]).join(", ");
      const name = i === 0 ? `**${t.title}**<br>\`${t.slug}\`` : "↳ same product";
      return `| ${name} | ${i === 0 ? t.durationDays : ""} | ${i === 0 ? towns : ""} | ${option ? OPTION[option] : "—"} | ${std?.text ?? "not offered"} | ${std?.status ?? "—"} | ${vip?.text ?? "not offered"} | ${vip?.status ?? "—"} |`;
    });
  });

const header =
  "| Product | Days | Departs from | Option | Standard (per adult) | Standard status | VIP (per adult) | VIP status |\n|---|---|---|---|---|---|---|---|";
const excursions = tours.filter((t) => t.durationDays < 3);
const circuits = tours.filter((t) => t.durationDays >= 3);

const count = { APPROVED: 0, "APPROVED (unchanged)": 0, PROPOSED: 0, "UNCHANGED (not confirmed)": 0, "ON REQUEST": 0 };
for (const row of csv.slice(1)) count[row[9]] += 1;

const cents = (e) => Math.round(e * 100);
const pkgRows = packages.map((p) => {
  const quotes = Object.keys(TOWNS).flatMap((city) => {
    const prices = p.tours.map((slug) => {
      const o = bySlug.get(slug)?.departureOptions.find((x) => x.citySlug === city && x.isAvailable);
      const ps = (o?.variants ?? []).filter((v) => v.tourType === "group" && v.priceRule.adultPrice).map((v) => v.priceRule.adultPrice);
      return ps.length ? Math.min(...ps) : null;
    });
    if (prices.some((x) => x == null)) return [];
    const combined = prices.reduce((a, b) => a + b, 0);
    const off =
      p.discount.type === "percent"
        ? Math.round((cents(combined) * p.discount.value) / 100 / 100) * 100
        : cents(p.discount.amount);
    const saving = Math.min(off, cents(combined)) / 100;
    return [{ city, combined, saving, price: combined - saving }];
  });
  const months = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) =>
    p.tours.every((s) => !bySlug.get(s)?.operatingMonths?.length || bySlug.get(s).operatingMonths.includes(m)),
  );
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const season = months.length === 12 ? "all year" : `${names[months[0] - 1]}–${names[months.at(-1) - 1]}`;
  const days = p.tours.reduce((s, slug) => s + (bySlug.get(slug)?.durationDays ?? 1), 0);
  const discount = p.discount.type === "percent" ? `${p.discount.value}%` : `€${p.discount.amount} per person`;
  const priced = quotes.map((q) => `${SHORT[q.city]} ${money(q.combined)} − ${money(q.saving)} = **${money(q.price)}**`).join("<br>");
  const items = p.tours.map((s) => bySlug.get(s)?.title ?? s).join("; ");
  return `| **${p.title.en}**<br>\`${p.slug}\` | ${items} | ${days} | ${season} | ${discount} | ${priced} | ${p.status === "proposed" ? "PROPOSED" : "APPROVED"} |`;
});

const md = `# Operator pricing inventory

Generated by \`scripts/export-operator-inventory.mjs\` from the production data (release commit \`d29ff1d\`). Every price point is also listed in [operator-pricing-inventory.csv](operator-pricing-inventory.csv), one row per product, town, tier and option, ready for a spreadsheet.

**${tours.length} products** (${excursions.length} excursions, ${circuits.length} circuits) and **${packages.length} packages**. Prices are per adult, in euros. Child rates are confirmed with each quote.

## How to read the status

| Status | Meaning | Price points |
|---|---|---|
| **APPROVED** | The client wrote this price. It can be used commercially. | ${count.APPROVED} |
| **APPROVED (unchanged)** | The client asked to keep this price as it was. | ${count["APPROVED (unchanged)"]} |
| **PROPOSED** | Calculated by us (about 12.5% off, 10% for 7+ days, commercial price points), or matched from a client line we could not confirm. **Not approved: needs operator sign-off.** | ${count.PROPOSED} |
| **UNCHANGED (not confirmed)** | The VIP price of the two products kept as they were. It is the earlier demo price, never confirmed. | ${count["UNCHANGED (not confirmed)"]} |
| **ON REQUEST** | No price. The guest asks for a quote. | ${count["ON REQUEST"]} |

Towns: MON Monastir, SOU Sousse, PEK Port El Kantaoui, MAH Mahdia, HAM Hammamet, TUN Tunis. Airports served: Monastir, Enfidha-Hammamet and Tunis-Carthage. Djerba and Zarzis are not served.

Options: the two-day Sahara trips are priced per night type (hotel or desert camp), and Carthage & Sidi Bou Saïd with or without lunch. A trip without options shows "—".

## Excursions (${excursions.length})

${header}
${rowsFor(excursions).join("\n")}

## Circuits (${circuits.length})

${header}
${rowsFor(circuits).join("\n")}

## Packages (${packages.length})

All packages are **PROPOSED**. The price is the sum of today's individual Standard prices minus the discount, once per person. The discount never applies to options (camp night, lunch) or to a second copy of a trip. A town is listed only if every trip in the package leaves from it.

| Package | Excursions | Days | Season | Discount | Price per adult, by town (separately − saving = package) | Status |
|---|---|---|---|---|---|---|
${pkgRows.join("\n")}

## Open questions

The 17 questions that decide which PROPOSED prices become APPROVED are in [RELEASE-COMMERCIAL-DEMO.md](RELEASE-COMMERCIAL-DEMO.md#operator-confirmation-questions).
`;
await writeFile(new URL("../docs/OPERATOR-PRICING-INVENTORY.md", import.meta.url), md);
console.log(`products ${tours.length}, packages ${packages.length}, price points ${csv.length - 1}`, count);
