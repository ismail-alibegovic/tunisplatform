import { brandConfig } from "@/config/brand";
import type { jsPDF } from "jspdf";
import { fill } from "@/lib/i18n/pages";
import type { PlanDocument } from "@/lib/planDocument";

const IVORY = "#F5F0E6";
const SAND = "#D9CEBC";
const PETROL_DEEP = "#042A30";
const ACCENT = "#A8431D";
const INK = "#202521";
const SLATE = "#4D544E";

const LEFT = 18;
const RIGHT = 192;
const WIDTH = RIGHT - LEFT;
const BOTTOM = 276;

const FONTS = [
  ["manrope-500.ttf", "Manrope", "normal"],
  ["manrope-800.ttf", "Manrope", "bold"],
  ["instrument-serif-italic.ttf", "Instrument", "italic"],
] as const;

/** Loads a font file as base64. Swapped out in tests. */
export type FontLoader = (file: string) => Promise<string>;

const fetchFont: FontLoader = async (file) => {
  const res = await fetch(`/fonts/${file}`);
  if (!res.ok) throw new Error(`Font ${file}: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};

/**
 * Prices and dates use no-break spaces, which the embedded fonts lack. jsPDF
 * drops the rest of the line at a character it cannot find, euro sign included.
 */
export function toPrintable<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value)
      .replace(/[\u00a0\u2007\u2009\u202f]/g, " ")
      // A typed name can hold anything. The set matches public/fonts.
      .replace(/[^\x20-\x7e\u00a1-\u017f–—‘’“”„…•€→×]/gu, "?"),
  ) as T;
}

/** The plan on A4. The library and fonts load only when someone asks for it. */
export async function createPlanPdf(
  source: PlanDocument,
  loadFont: FontLoader = fetchFont,
): Promise<jsPDF> {
  const doc = toPrintable(source);
  const [{ jsPDF }, ...fonts] = await Promise.all([
    import("jspdf"),
    ...FONTS.map(([file]) => loadFont(file)),
  ]);
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  FONTS.forEach(([file, family, style], i) => {
    pdf.addFileToVFS(file, fonts[i]);
    pdf.addFont(file, family, style);
  });
  pdf.setProperties({ title: `${doc.title}: ${doc.name}`, creator: brandConfig.name });

  let y = 0;
  const font = (bold: boolean, size: number, color: string) => {
    pdf.setFont("Manrope", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  };
  const lineHeight = () => pdf.getFontSize() * 0.3528 * 1.42;
  const room = (height: number) => {
    if (y + height <= BOTTOM) return;
    pdf.addPage();
    y = 22;
  };
  /** Writes wrapped text in the current font and moves down past it. */
  const write = (text: string, x: number, width: number) => {
    for (const line of pdf.splitTextToSize(text, width) as string[]) {
      room(lineHeight());
      pdf.text(line, x, y, { baseline: "top" });
      y += lineHeight();
    }
  };
  const rule = (color: string, weight: number) => {
    pdf.setDrawColor(color);
    pdf.setLineWidth(weight);
    pdf.line(LEFT, y, RIGHT, y);
  };
  const heading = (text: string) => {
    room(26);
    y += 7;
    rule(INK, 0.6);
    y += 4;
    font(true, 14, INK);
    write(text, LEFT, WIDTH);
    y += 2;
  };

  // Cover band
  pdf.setFillColor(PETROL_DEEP);
  pdf.rect(0, 0, 210, 50, "F");
  font(true, 13, IVORY);
  pdf.text(brandConfig.name, LEFT, 12, { baseline: "top" });
  font(true, 27, IVORY);
  pdf.text(doc.title, LEFT, 23, { baseline: "top" });
  pdf.setFont("Instrument", "italic");
  pdf.setFontSize(19);
  const [name] = pdf.splitTextToSize(doc.name, WIDTH) as string[];
  pdf.text(name, LEFT, 35.5, { baseline: "top" });

  // What this paper is not comes before anything it says.
  y = 57;
  font(true, 9.5, ACCENT);
  for (const notice of doc.notices) write(notice, LEFT, WIDTH);

  y += 4;
  for (const { label, value } of doc.meta) {
    room(7);
    font(false, 9.5, SLATE);
    pdf.text(label, LEFT, y, { baseline: "top" });
    font(true, 9.5, INK);
    write(value, LEFT + 42, WIDTH - 42);
    y += 1;
  }

  y += 5;
  for (const day of doc.days) {
    // Keep a day's heading with at least its first entry.
    room(18);
    rule(SAND, 0.3);
    y += 3;
    const top = y;
    font(true, 11, INK);
    pdf.text(day.label, LEFT, y, { baseline: "top" });
    font(false, 8.5, SLATE);
    pdf.text(day.date, LEFT, y + 5.5, { baseline: "top" });
    const page = pdf.getNumberOfPages();
    for (const { title, detail } of day.entries) {
      font(true, 11, INK);
      write(title, LEFT + 42, WIDTH - 42);
      if (detail) {
        font(false, 9, SLATE);
        write(detail, LEFT + 42, WIDTH - 42);
      }
      y += 1.5;
    }
    if (pdf.getNumberOfPages() === page) y = Math.max(y, top + 11);
    y += 1.5;
  }

  if (doc.prices.length > 0) {
    heading(doc.pricesTitle);
    for (const { title, amount } of doc.prices) {
      room(7);
      font(true, 10, INK);
      pdf.text(amount, RIGHT, y, { baseline: "top", align: "right" });
      font(false, 10, INK);
      write(title, LEFT, WIDTH - 45);
      y += 1;
    }
    if (doc.total) {
      room(14);
      y += 1;
      rule(SAND, 0.3);
      y += 3;
      font(true, 13, INK);
      pdf.text(doc.total.amount, RIGHT, y, { baseline: "top", align: "right" });
      write(doc.total.label, LEFT, WIDTH - 45);
      if (doc.total.note) {
        font(false, 9, SLATE);
        write(doc.total.note, LEFT, WIDTH);
      }
    }
  }

  if (doc.notes.length > 0) {
    heading(doc.notesTitle);
    font(false, 9.5, INK);
    for (const note of doc.notes) {
      room(lineHeight());
      pdf.text("•", LEFT, y, { baseline: "top" });
      write(note, LEFT + 4, WIDTH - 4);
      y += 1;
    }
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    font(false, 8, SLATE);
    pdf.text(doc.made, LEFT, 287);
    pdf.text(fill(doc.pageLabel, { page, pages }), RIGHT, 287, {
      align: "right",
    });
  }
  return pdf;
}
