import { readFile } from "node:fs/promises";
import path from "node:path";

import "regenerator-runtime/runtime";
import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";

import type { Locale } from "@/lib/i18n";
import type { PackageSlotSelections } from "@/lib/cart";
import type { MenuData } from "@/lib/menu-store";
import { localized } from "@/lib/menu-text";
import {
  parsePackageSlotPickCount,
  resolvePackageChoiceName,
} from "@/lib/package-slot-options";
import {
  drawShapedIndicText,
  measureIndicText,
  normalizeIndicPdfText,
} from "@/lib/pdf-indic-text";

const cream = rgb(0.925, 0.906, 0.882);
const menuCream = rgb(0.98, 0.957, 0.922);
const green = rgb(0.145, 0.275, 0.196);
const categoryHeading = rgb(25 / 255, 50 / 255, 35 / 255);
const itemsPerPage = 15;
/** Dish name baselines aligned to `public/menu-page.pdf` (15 rows). */
const rowBaselines = [
  738.3, 705.6, 672.9, 638.3, 603.0, 568.5, 531.5, 492.0, 456.3, 420.5, 383.5, 349.0, 314.5,
  277.5, 238.9,
];
const menuItemColumnX = 72;
const menuItemColumnWidth = 355;
const menuIncludedColumnX = 456;
const menuIncludedColumnWidth = 94;
/** Cream patch sits on the text band only — avoid painting over the horizontal rule above the row. */
const menuTextCoverYOffset = -2;
const menuTextCoverHeight = 14;
const menuIncludedCoverHeight = 16;

type MenuPdfRow =
  | { type: "section"; label: string }
  | { type: "item"; label: string };

export type ProgramPdfItem = {
  name: string;
  section: string;
  quantity: number;  
};

export type ProgramPdfLine = ProgramPdfItem & {
  key?: string;
  kind?: "package" | "dish";
  packageSelections?: PackageSlotSelections;
};

export type ProgramPdfDetails = {
  name: string;
  phone: string;
  venue: string;
  date: string;
  instructions?: string;
  locale?: Locale;
  items: ProgramPdfItem[];
};

type PdfFonts = {
  latin: PDFFont;
  latinBold: PDFFont;
  indic?: PDFFont;
};

const devanagariRe = /[\u0900-\u097F]/;

export async function buildProgramPdf(details: ProgramPdfDetails) {
  const [fillerBytes, menuBytes] = await Promise.all([
    readFile(
      path.join(
        process.cwd(),
        "public",
        details.locale === "mr" ? "filler-pages-mr.pdf" : "filler-pages.pdf",
      ),
    ),
    readFile(path.join(process.cwd(), "public", "menu-page.pdf")),
  ]);
  const filler = await PDFDocument.load(fillerBytes);
  const menu = await PDFDocument.load(menuBytes);
  const output = await PDFDocument.create();
  output.registerFontkit(fontkit);
  const fonts = await loadFonts(output, details.locale);

  const [welcome, cover, service, closing] = await output.copyPages(
    filler,
    [0, 1, 2, 3],
  );
  paintCover(cover, details, fonts);
  output.addPage(welcome);
  output.addPage(cover);

  for (const page of menuPages(details.items)) {
    const [sheet] = await output.copyPages(menu, [0]);
    paintMenuPage(sheet, page.rows, fonts);
    output.addPage(sheet);
  }

  output.addPage(service);
  output.addPage(closing);
  output.setTitle("Vedant Caterers program menu");
  return output.save();
}

export function expandProgramLines(
  lines: ProgramPdfLine[],
  menu: MenuData,
  locale: Locale = "en",
): ProgramPdfItem[] {
  const expanded: ProgramPdfItem[] = [];
  for (const line of lines) {
    if (line.kind === "package" && line.key?.startsWith("package:")) {
      const categoryId = line.key.slice("package:".length);
      const dishes = menu.items
        .filter((item) => item.categoryId === categoryId)
        .sort((left, right) => left.sort - right.sort);
      if (dishes.length === 0) {
        expanded.push({
          name: line.name,
          section: line.section,
          quantity: line.quantity,
        });
        continue;
      }
      const selections = line.packageSelections ?? {};
      for (let copy = 0; copy < line.quantity; copy += 1) {
        for (const dish of dishes) {
          const pickCount = parsePackageSlotPickCount(dish.name.en);
          if (pickCount > 0) {
            const picks = (selections[dish.id] ?? []).filter(Boolean);
            if (picks.length === pickCount) {
              for (const pickId of picks) {
                expanded.push({
                  name: resolvePackageChoiceName(pickId, menu, locale),
                  section: line.section,
                  quantity: 1,
                });
              }
            } else {
              expanded.push({
                name: localized(dish.name, locale),
                section: line.section,
                quantity: 1,
              });
            }
            continue;
          }
          expanded.push({
            name: localized(dish.name, locale),
            section: line.section,
            quantity: 1,
          });
        }
      }
      continue;
    }
    if (line.kind === "dish" && line.key?.startsWith("dish:")) {
      const itemId = line.key.slice("dish:".length);
      const dish = menu.items.find((item) => item.id === itemId);
      expanded.push({
        name: dish ? localized(dish.name, locale) : line.name,
        section: line.section,
        quantity: line.quantity,
      });
      continue;
    }
    expanded.push({
      name: line.name,
      section: line.section,
      quantity: line.quantity,
    });
  }
  return expanded;
}

async function loadFonts(
  output: PDFDocument,
  locale?: Locale,
): Promise<PdfFonts> {
  const latin = await output.embedFont(StandardFonts.TimesRoman);
  const latinBold = await output.embedFont(StandardFonts.TimesRomanBold);
  if (locale !== "mr" && locale !== "hi") {
    return { latin, latinBold };
  }

  const bytes = await readIndicFontBytes();
  const indic = await output.embedFont(bytes, { subset: true });
  return { latin, latinBold, indic };
}

async function readIndicFontBytes() {
  const customFont = path.join(process.cwd(), "public", "Devanagari.ttf");
  const fallbackFont = path.join(
    process.cwd(),
    "public",
    "fonts",
    "NotoSansDevanagari-Regular.ttf",
  );
  try {
    return await readFile(customFont);
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }
  return readFile(fallbackFont);
}

function isMissingFile(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function menuPages(items: ProgramPdfItem[]) {
  const flat = flattenMenuRows(items);
  return paginateMenuRows(flat).map((rows) => ({ rows }));
}

function paginateMenuRows(allRows: MenuPdfRow[]): MenuPdfRow[][] {
  const pages: MenuPdfRow[][] = [];
  let index = 0;
  let activeSection = "";

  while (index < allRows.length) {
    const page: MenuPdfRow[] = [];

    if (allRows[index]?.type === "item" && activeSection) {
      page.push({ type: "section", label: activeSection });
    }

    while (page.length < itemsPerPage && index < allRows.length) {
      const row = allRows[index]!;

      if (row.type === "section") {
        activeSection = row.label;
        const continuationHeader =
          page.at(-1)?.type === "section" && page.at(-1)?.label === row.label;
        if (continuationHeader) {
          index += 1;
          continue;
        }
        const nextIsItem = allRows[index + 1]?.type === "item";
        if (nextIsItem && page.length >= itemsPerPage - 1) {
          break;
        }
      }

      if (page.length >= itemsPerPage) break;

      page.push(row);
      index += 1;
    }

    pages.push(page);
  }

  return pages;
}

function flattenMenuRows(items: ProgramPdfItem[]): MenuPdfRow[] {
  const rows: MenuPdfRow[] = [];
  let lastSection = "";

  for (const item of items) {
    const section = item.section.trim() || "Menu";
    const label =
      item.quantity > 1 ? `${item.name} x ${item.quantity}` : item.name;

    if (section !== lastSection) {
      rows.push({ type: "section", label: section });
      lastSection = section;
    }
    rows.push({ type: "item", label });
  }

  return rows;
}

/** Rows below this baseline sit over the footer artwork — avoid wide cream clears there. */
const menuRowClearMinY = 228;

function paintCover(
  page: PDFPage,
  details: ProgramPdfDetails,
  fonts: PdfFonts,
) {
  cover(page, 100, 598, 420, 78);
  cover(page, 170, 522, 280, 72);
  const [first, second] = nameLines(details.name, fonts);
  drawCentered(page, first, 614, 42, fonts, 400, "bold");
  if (second) drawCentered(page, second, 548, 42, fonts, 400, "bold");

  replaceValue(page, 245, 299.7, details.name, fonts);
  replaceValue(page, 245, 268.9, details.phone, fonts);
  replaceValue(page, 245, 234.7, details.venue, fonts);
  replaceValue(page, 244, 209.5, displayDate(details.date), fonts);
  paintInstructions(page, details.instructions ?? "", fonts);
}

const instructionX = 139;
const instructionTop = 177.5;
const instructionSize = 12;
const instructionLeading = 16;
const instructionWidth = 390;
const instructionLineLimit = 4;

function paintInstructions(page: PDFPage, value: string, fonts: PdfFonts) {
  const lines = wrapInstructionLines(value, fonts);
  lines.forEach((line, index) => {
    drawLeft(
      page,
      instructionX,
      instructionTop - index * instructionLeading,
      line,
      fonts,
      instructionWidth,
      instructionSize,
    );
  });
}

function wrapInstructionLines(value: string, fonts: PdfFonts) {
  const words = value.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const font = pickFont(words.join(" "), fonts);
  const widthOf = (text: string) =>
    textWidth(font, encodeForFont(text, font, fonts), instructionSize, fonts);
  const lines: string[] = [];
  let current = "";
  let overflow = false;

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? "";
    const next = current ? `${current} ${word}` : word;
    if (widthOf(next) <= instructionWidth) {
      current = next;
      continue;
    }
    if (!current) {
      current = clipLine(font, word, fonts, false);
      continue;
    }
    if (lines.length === instructionLineLimit - 1) {
      overflow = true;
      break;
    }
    lines.push(current);
    current = "";
    index -= 1;
  }

  if (current && lines.length < instructionLineLimit) lines.push(current);
  else if (current) overflow = true;

  if (overflow && lines.length > 0) {
    const last = lines.length - 1;
    lines[last] = clipLine(font, lines[last] ?? "", fonts, true);
  }
  return lines;
}

function clipLine(
  font: PDFFont,
  text: string,
  fonts: PdfFonts,
  ellipsis: boolean,
) {
  const suffix = ellipsis ? "..." : "";
  let clipped = text.trim();
  const widthOf = (value: string) =>
    textWidth(font, encodeForFont(value, font, fonts), instructionSize, fonts);
  while (clipped.length > 1 && widthOf(`${clipped}${suffix}`) > instructionWidth) {
    clipped = clipTextEnd(clipped);
  }
  return `${clipped}${suffix}`;
}

function paintMenuPage(page: PDFPage, rows: MenuPdfRow[], fonts: PdfFonts) {
  cover(page, 70, 768, 460, 30, menuCream);

  rowBaselines.forEach((baseline, index) => {
    const row = rows[index];
    if (!row) {
      clearMenuIncludedPlaceholder(page, baseline);
      clearMenuItemPlaceholder(page, baseline);
      return;
    }
    if (row.type === "section") {
      clearMenuIncludedPlaceholder(page, baseline);
      drawLeft(
        page,
        menuItemColumnX,
        baseline + 4,
        row.label.toUpperCase(),
        fonts,
        340,
        11,
        "bold",
        categoryHeading,
      );
      return;
    }
    drawLeft(page, menuItemColumnX, baseline, row.label, fonts, 340, 12);
  });
}

function clearMenuItemPlaceholder(page: PDFPage, baseline: number) {
  if (baseline < menuRowClearMinY) return;
  cover(
    page,
    menuItemColumnX,
    baseline + menuTextCoverYOffset,
    menuItemColumnWidth,
    menuTextCoverHeight,
    menuCream,
  );
}

function clearMenuIncludedPlaceholder(page: PDFPage, baseline: number) {
  cover(
    page,
    menuIncludedColumnX,
    baseline + menuTextCoverYOffset,
    menuIncludedColumnWidth,
    menuIncludedCoverHeight,
    menuCream,
  );
}

function replaceValue(
  page: PDFPage,
  x: number,
  y: number,
  value: string,
  fonts: PdfFonts,
) {
  cover(page, x - 2, y - 3, 220, 18);
  drawLeft(page, x, y, value, fonts, 280, 13);
}

function drawCentered(
  page: PDFPage,
  text: string,
  y: number,
  size: number,
  fonts: PdfFonts,
  maxWidth: number,
  weight: "regular" | "bold" = "regular",
) {
  const raw = text.trim();
  if (!raw) return;
  const font = pickFont(raw, fonts, weight);
  const encoded = encodeForFont(raw, font, fonts);
  const fitted = fitText(font, encoded, maxWidth, size, fonts);
  if (!fitted.text) return;
  const width = textWidth(font, fitted.text, fitted.size, fonts);
  const x = (page.getWidth() - width) / 2;
  drawTextValue(page, font, fitted.text, x, y, fitted.size, fonts, green);
}

function drawLeft(
  page: PDFPage,
  x: number,
  y: number,
  value: string,
  fonts: PdfFonts,
  maxWidth: number,
  size: number,
  weight: "regular" | "bold" = "regular",
  color: typeof green = green,
) {
  const raw = value.trim();
  if (!raw) return;
  const font = pickFont(raw, fonts, weight);
  const encoded = encodeForFont(raw, font, fonts);
  const fitted = fitText(font, encoded, maxWidth, size, fonts);
  if (!fitted.text) return;
  drawTextValue(page, font, fitted.text, x, y, fitted.size, fonts, color);
}

function pickFont(
  text: string,
  fonts: PdfFonts,
  weight: "regular" | "bold" = "regular",
) {
  if (fonts.indic && devanagariRe.test(text)) return fonts.indic;
  return weight === "bold" ? fonts.latinBold : fonts.latin;
}

function encodeForFont(text: string, font: PDFFont, fonts: PdfFonts) {
  if (fonts.indic && font === fonts.indic) {
    return normalizeIndicPdfText(text.replace(/\s+/g, " ").trim());
  }
  return winAnsi(text);
}

function drawTextValue(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  fonts: PdfFonts,
  color: typeof green,
) {
  if (fonts.indic && font === fonts.indic) {
    drawShapedIndicText(page, font, text, x, y, size, color);
    return;
  }
  try {
    page.drawText(text, { x, y, size, font, color });
  } catch {
    // Skip values the embedded font cannot encode.
  }
}

function cover(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  color = cream,
) {
  page.drawRectangle({ x, y, width, height, color, borderWidth: 0 });
}

function nameLines(name: string, fonts: PdfFonts) {
  const useIndic = Boolean(fonts.indic && devanagariRe.test(name));
  const normalized = useIndic
    ? name.trim().replace(/\s+/g, " ")
    : winAnsi(name);
  const words = (useIndic ? normalized : normalized.toUpperCase())
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= 1) return [words[0] ?? "", ""];
  return [words.slice(0, -1).join(" "), words.at(-1) ?? ""];
}

function displayDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value.trim();
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function fitText(
  font: PDFFont,
  text: string,
  maxWidth: number,
  size: number,
  fonts?: PdfFonts,
) {
  if (!text) return { text: "", size };
  let current = size;
  while (current > 8 && textWidth(font, text, current, fonts) > maxWidth)
    current -= 0.5;
  if (textWidth(font, text, current, fonts) <= maxWidth)
    return { text, size: current };

  let clipped = text;
  while (
    clipped.length > 1 &&
    textWidth(font, `${clipped}...`, current, fonts) > maxWidth
  ) {
    clipped = clipTextEnd(clipped);
  }
  return { text: `${clipped}...`, size: current };
}

function textWidth(
  font: PDFFont,
  text: string,
  size: number,
  fonts?: PdfFonts,
) {
  if (!text) return 0;
  if (fonts?.indic && font === fonts.indic) {
    return measureIndicText(font, text, size).width;
  }
  try {
    const width = font.widthOfTextAtSize(text, size);
    return Number.isFinite(width) ? width : 0;
  } catch {
    return estimateTextWidth(text, size);
  }
}

function estimateTextWidth(text: string, size: number) {
  let units = 0;
  for (const char of text) {
    units += char.charCodeAt(0) > 0x0900 ? 0.85 : 0.5;
  }
  return units * size;
}

function clipTextEnd(text: string) {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("mr", { granularity: "grapheme" });
    const parts = [...segmenter.segment(text)].map((part) => part.segment);
    if (parts.length <= 1) return "";
    return parts.slice(0, -1).join("");
  }
  return text.slice(0, Math.max(0, text.length - 1));
}

function winAnsi(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
