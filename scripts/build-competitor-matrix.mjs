// Builds the Tunezja.travel.pl comparison from the live catalogue and the recorded evidence:
//   docs/TUNEZJA-TRAVEL-PRICE-COMPARISON.csv  one row per comparable regional price point
//   docs/TUNEZJA-TRAVEL-PRODUCT-MATRIX.csv    one row per competitor product and per Adaymore product
//   data/pricing-proposals.json               proposed competitive prices (indicative, never activated)
// Read-only on the catalogue. Run: node scripts/build-competitor-matrix.mjs
import { readFile, writeFile } from "node:fs/promises";

const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const tours = await read("data/excursions.json");
const evidence = await read("docs/competitor-evidence/tunezja-travel-2026.json");
const mapping = await read("docs/competitor-evidence/tunezja-price-mapping.json");
const before = await read("docs/pricing-inventory.json");

const bySlug = new Map(tours.map((t) => [t.slug, t]));
const compById = new Map(evidence.products.map((p) => [p.id, p]));
const beforeBySlug = new Map(before.map((b) => [b.slug, b]));
const TOWN = { monastir: "Monastir", sousse: "Sousse", "port-el-kantaoui": "Port El Kantaoui", mahdia: "Mahdia", hammamet: "Hammamet", tunis: "Tunis" };
const REGION = {
  "sousse-region": "Sousse-Kantaoui-Skanes-Monastir (PDF)",
  "sousse-region-page-only": "Sousse region (product page only)",
  hammamet: "Hammamet-Nabeul (PDF)",
  mahdia: "Mahdia (PDF)",
};
const STATUS = { "client-confirmed": "APPROVED", proposed: "PROPOSED", "on-request": "ON REQUEST" };
const UNCHANGED = new Set(["zaghouan-zriba-el-oulia-mountain-hike", "zriba-el-oulia-zaghouan"]);

function standardVariant(tour, town, option) {
  const dep = tour.departureOptions.find((o) => o.citySlug === town && o.isAvailable);
  if (!dep) return undefined;
  return dep.variants.find((v) => v.tourType === "group" && (v.option ?? null) === (option ?? null));
}

function oldPrice(slug, town, option) {
  const b = beforeBySlug.get(slug)?.before?.[town];
  if (!b) return "";
  const row = b.find((r) => r.tier === "standard" && (r.option ?? null) === (option ?? null)) ?? b.find((r) => r.tier === "standard");
  return row?.price ?? "";
}

const position = (ours, theirs) => (ours < theirs ? "cheaper" : ours === theirs ? "equal" : "higher");
const pct = (ours, theirs) => Math.round(((ours - theirs) / theirs) * 1000) / 10;
const band = (days, theirs) => {
  if (days >= 3) return `3-5% below: EUR ${Math.round(theirs * 0.95)}-${Math.round(theirs * 0.97)}`;
  if (days === 2) return `EUR 5-10 below: EUR ${theirs - 10}-${theirs - 5}`;
  return `3-7% below: EUR ${Math.floor(theirs * 0.93)}-${Math.floor(theirs * 0.97)}`;
};

const comparison = [];
const proposals = [];
for (const m of mapping.products) {
  const tour = bySlug.get(m.adaymore);
  const comp = compById.get(m.competitor);
  if (!tour) throw new Error(`Unknown Adaymore product ${m.adaymore}`);
  if (!comp) throw new Error(`Unknown competitor product ${m.competitor}`);
  for (const row of m.rows) {
    const variant = standardVariant(tour, row.town, m.option);
    if (!variant) throw new Error(`${m.adaymore} has no Standard ${m.option ?? ""} departure from ${row.town}`);
    const theirs = comp.prices[row.region];
    if (!theirs) throw new Error(`${m.competitor} has no price for ${row.region}`);
    const current = variant.priceRule.adultPrice;
    const status = UNCHANGED.has(tour.slug) ? "APPROVED (unchanged)" : STATUS[variant.priceRule.priceStatus] ?? variant.priceRule.priceStatus;
    const proposed = row.proposed ?? current;
    comparison.push({
      competitor_id: comp.id,
      competitor_product: comp.originalName,
      competitor_product_en: comp.english,
      competitor_region: REGION[row.region],
      competitor_adult_eur: theirs.adult,
      competitor_child_eur: theirs.child,
      competitor_source: comp.sourcePages.join(" | "),
      adaymore_slug: tour.slug,
      adaymore_product: tour.title,
      town: TOWN[row.town],
      option: m.option ?? "",
      comparability: row.comparability ?? m.comparability,
      differences: m.differences,
      old_price_eur: oldPrice(tour.slug, row.town, m.option),
      current_price_eur: current,
      current_status: status,
      diff_eur: current - theirs.adult,
      diff_pct: pct(current, theirs.adult),
      position_before: position(current, theirs.adult),
      target: band(tour.durationDays, theirs.adult),
      proposed_price_eur: proposed,
      proposed_diff_eur: proposed - theirs.adult,
      proposed_diff_pct: pct(proposed, theirs.adult),
      position_after: position(proposed, theirs.adult),
      change: row.proposed == null ? "keep" : "proposed",
      known_cost_eur: "",
      margin: "unknown (no cost data)",
      approval_status: row.proposed == null ? status : "PROPOSED (competitive) - awaiting operator approval",
      rationale: row.rationale,
    });
    if (row.proposed != null) {
      proposals.push({
        slug: tour.slug,
        town: row.town,
        tier: "standard",
        option: m.option ?? null,
        currentPrice: current,
        currentStatus: status,
        proposedPrice: row.proposed,
        competitor: { id: comp.id, name: comp.originalName, region: REGION[row.region], adult: theirs.adult },
        comparability: row.comparability ?? m.comparability,
        rationale: row.rationale,
        status: "proposed-competitive",
      });
    }
  }
}

// ── Product matrix ──
const matched = new Map();
for (const m of mapping.products) {
  if (!matched.has(m.competitor)) matched.set(m.competitor, []);
  matched.get(m.competitor).push(m);
}
const unmatched = new Map(mapping.unmatched.map((u) => [u.competitor, u]));
const ADAYMORE_SEEN = new Set(mapping.products.map((m) => m.adaymore));
const priceText = (p) => Object.entries(p.prices).map(([r, v]) => `${r}: ${v.adult}/${v.child}`).join("; ");
const matrix = [];
for (const p of evidence.products) {
  const ms = matched.get(p.id) ?? [];
  const u = unmatched.get(p.id);
  const kind = ms.length
    ? ms.some((m) => m.comparability === "exact") ? "exact equivalent" : ms.some((m) => m.comparability === "close") ? "close equivalent" : "partial equivalent"
    : u?.status === "gap" ? "genuine gap" : u?.status === "unsuitable" ? "unsuitable" : "pending confirmation";
  matrix.push({
    side: "competitor",
    competitor_product: p.originalName,
    english: p.english,
    duration: p.duration,
    days: p.days,
    departures: p.departures.join(", "),
    includes: p.includes.join(", "),
    competitor_prices_adult_child_eur: priceText(p),
    adaymore_match: ms.map((m) => m.adaymore).join(" | "),
    match_type: kind,
    notes: ms.map((m) => m.differences).join(" | ") || u?.note || "",
  });
}
for (const name of evidence.outOfScopeProducts.names) {
  matrix.push({ side: "competitor", competitor_product: name, english: "", duration: "", days: "", departures: "Djerba / Zarzis", includes: "", competitor_prices_adult_child_eur: "", adaymore_match: "", match_type: "unsuitable", notes: evidence.outOfScopeProducts.reason });
}
for (const t of tours) {
  if (ADAYMORE_SEEN.has(t.slug)) continue;
  const towns = t.departureOptions.filter((o) => o.isAvailable).map((o) => TOWN[o.citySlug]).join(", ");
  matrix.push({
    side: "adaymore",
    competitor_product: "",
    english: t.title,
    duration: t.durationLabel,
    days: "",
    departures: towns,
    includes: t.included.join(", "),
    competitor_prices_adult_child_eur: "",
    adaymore_match: t.slug,
    match_type: "unique Adaymore product",
    notes: t.durationDays >= 3 ? "Multi-day circuit; the competitor sells no circuit longer than 3 days." : "No comparable competitor product in the 2026 mainland price lists.",
  });
}

// ── Packages: current prices vs the proposals, with the formula of src/lib/packages.ts ──
const packages = await read("data/packages.json");
const proposalAt = new Map(proposals.map((p) => [`${p.slug}|${p.town}|${p.option ?? ""}`, p.proposedPrice]));
function baseStandard(tour, town, useProposals) {
  const dep = tour.departureOptions.find((o) => o.citySlug === town && o.isAvailable);
  if (!dep) return null;
  const priced = dep.variants.filter((v) => v.tourType === "group" && v.priceRule.basis === "per-person" && (v.priceRule.adultPrice ?? 0) > 0);
  if (priced.length === 0) return null;
  const prices = priced.map((v) => (useProposals ? proposalAt.get(`${tour.slug}|${town}|${v.option ?? ""}`) : undefined) ?? v.priceRule.adultPrice);
  return Math.min(...prices);
}
const discountFor = (d, combined) =>
  d.type === "percent" ? Math.min(Math.round((Math.round(combined * 100) * d.value) / 100 / 100), combined) : Math.min(d.amount, combined);
const packageRows = [];
for (const pkg of packages) {
  for (const town of Object.keys(TOWN)) {
    const quoteFor = (useProposals) => {
      const items = pkg.tours.map((slug) => baseStandard(bySlug.get(slug), town, useProposals));
      if (items.some((x) => x == null)) return null;
      const combined = items.reduce((a, b) => a + b, 0);
      const saving = discountFor(pkg.discount, combined);
      return { combined, saving, price: combined - saving };
    };
    const now = quoteFor(false);
    if (!now) continue;
    const next = quoteFor(true);
    packageRows.push({
      package: pkg.slug,
      town: TOWN[town],
      discount: pkg.discount.type === "percent" ? `${pkg.discount.value}%` : `EUR ${pkg.discount.amount}`,
      current_separately: now.combined,
      current_saving: now.saving,
      current_package: now.price,
      proposed_separately: next.combined,
      proposed_saving: next.saving,
      proposed_package: next.price,
      change_eur: next.price - now.price,
      status: "PROPOSED",
    });
  }
}

const quote = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
const toCsv = (rows) => {
  const cols = Object.keys(rows[0]);
  return `${[cols, ...rows.map((r) => cols.map((c) => r[c]))].map((r) => r.map(quote).join(",")).join("\n")}\n`;
};
await writeFile(new URL("../docs/TUNEZJA-TRAVEL-PRICE-COMPARISON.csv", import.meta.url), toCsv(comparison));
await writeFile(new URL("../docs/TUNEZJA-TRAVEL-PRODUCT-MATRIX.csv", import.meta.url), toCsv(matrix));
await writeFile(
  new URL("../data/pricing-proposals.json", import.meta.url),
  `${JSON.stringify(
    {
      about: "Proposed competitive Standard prices from the Tunezja.travel.pl 2026 comparison. Indicative only: shown as proposals in the demo price list, never used for booking totals. Generated by scripts/build-competitor-matrix.mjs.",
      competitorEvidenceAccessed: evidence.accessed,
      proposals,
      packages: packageRows,
    },
    null,
    2,
  )}\n`,
);

const count = (key) => comparison.reduce((acc, r) => ({ ...acc, [r[key]]: (acc[r[key]] ?? 0) + 1 }), {});
console.log(`Comparable price points: ${comparison.length}`);
console.log("Before:", count("position_before"));
console.log("After proposals:", count("position_after"));
console.log(`Proposed changes: ${proposals.length}`);
console.log("Packages (town: current -> with proposals):");
for (const r of packageRows) if (r.change_eur !== 0) console.log(`  ${r.package} ${r.town}: ${r.current_package} -> ${r.proposed_package} (saving ${r.current_saving} -> ${r.proposed_saving})`);
console.log("Product matrix:", matrix.reduce((acc, r) => ({ ...acc, [r.match_type]: (acc[r.match_type] ?? 0) + 1 }), {}));
