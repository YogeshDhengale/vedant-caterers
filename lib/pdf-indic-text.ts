import * as hb from "harfbuzzjs";
import type { PDFFont, PDFPage, RGB } from "pdf-lib";

type Shaper = { font: hb.Font; upem: number };

const shapers = new WeakMap<PDFFont, Shaper>();

// Reuses the bytes of the font that was passed to output.embedFont().
function shaperFor(pdfFont: PDFFont): Shaper {
  let shaper = shapers.get(pdfFont);
  if (!shaper) {
    const { fontData } = (
      pdfFont as unknown as { embedder: { fontData: Uint8Array } }
    ).embedder;
    const face = new hb.Face(new hb.Blob(new Uint8Array(fontData)), 0);
    shaper = { font: new hb.Font(face), upem: face.upem };
    shapers.set(pdfFont, shaper);
  }
  return shaper;
}

export function normalizeIndicPdfText(text: string) {
  return text.normalize("NFC");
}

function shape(font: hb.Font, text: string) {
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  return buffer.getGlyphInfosAndPositions();
}

// HarfBuzz paths point y-up; pdf-lib's drawSvgPath expects y-down.
function flipY(path: string) {
  return path.replace(
    /(-?[\d.]+),(-?[\d.]+)/g,
    (_, x, y) => `${x},${-Number(y)}`,
  );
}

export function measureIndicText(pdfFont: PDFFont, text: string, size: number) {
  const { font, upem } = shaperFor(pdfFont);
  const units = shape(font, normalizeIndicPdfText(text).trim()).reduce(
    (sum, glyph) => sum + (glyph.xAdvance ?? 0),
    0,
  );
  return { width: (units * size) / upem };
}

export function drawShapedIndicText(
  page: PDFPage,
  pdfFont: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  color: RGB,
): number {
  const { font, upem } = shaperFor(pdfFont);
  const scale = size / upem;
  let penX = x;

  for (const glyph of shape(font, normalizeIndicPdfText(text).trim())) {
    const path = font.glyphToPath(glyph.codepoint);
    if (path) {
      page.drawSvgPath(flipY(path), {
        x: penX + (glyph.xOffset ?? 0) * scale,
        y: y + (glyph.yOffset ?? 0) * scale,
        scale,
        color,
        borderWidth: 0,
      });
    }
    penX += (glyph.xAdvance ?? 0) * scale;
  }

  return penX - x;
}
