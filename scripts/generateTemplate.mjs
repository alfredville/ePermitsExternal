/**
 * generateTemplate.mjs
 *
 * Generates a clean "Order of Payment" PDF template matching the
 * DHSUD form image. Run with:  node scripts/generateTemplate.mjs
 */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Page dimensions (Letter‑ish, matching the image proportions) ─────────
const W = 468;   // width in points  (~6.5 in)
const H = 680;   // height in points (~9.4 in)

// ── Margins ──────────────────────────────────────────────────────────────
const ML = 36;   // left margin
const MR = 36;   // right margin
const CX = W / 2; // center x

// ── Colors ───────────────────────────────────────────────────────────────
const BLACK = rgb(0, 0, 0);
const DARK_BLUE = rgb(0.02, 0.12, 0.36);
const LINE_GRAY = rgb(0.3, 0.3, 0.3);

async function main() {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([W, H]);

  // Embed fonts
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // ── Helper functions ─────────────────────────────────────────────────
  const y = (fromTop) => H - fromTop;

  const drawText = (text, x, fromTop, opts = {}) => {
    const font = opts.font || timesRoman;
    const size = opts.size || 10;
    const color = opts.color || BLACK;
    page.drawText(text, { x, y: y(fromTop), size, font, color });
  };

  const drawCentered = (text, fromTop, opts = {}) => {
    const font = opts.font || timesRoman;
    const size = opts.size || 10;
    const tw = font.widthOfTextAtSize(text, size);
    drawText(text, CX - tw / 2, fromTop, opts);
  };

  const drawLine = (x1, fromTop, x2, opts = {}) => {
    const thickness = opts.thickness || 0.5;
    const color = opts.color || LINE_GRAY;
    page.drawLine({
      start: { x: x1, y: y(fromTop) },
      end: { x: x2, y: y(fromTop) },
      thickness,
      color,
    });
  };

  // ── Embed DHSUD logo ─────────────────────────────────────────────────
  const logoPath = path.resolve(__dirname, "..", "public", "dhsud-logo.png");
  let logoImage;
  try {
    const logoBytes = fs.readFileSync(logoPath);
    logoImage = await pdfDoc.embedPng(logoBytes);
  } catch {
    try {
      const logoBytes = fs.readFileSync(logoPath);
      logoImage = await pdfDoc.embedJpg(logoBytes);
    } catch {
      console.warn("Could not embed logo, skipping.");
    }
  }

  // ── Draw outer border ────────────────────────────────────────────────
  page.drawRectangle({
    x: ML - 6,
    y: y(H - MR + 6),
    width: W - ML - MR + 12,
    height: H - ML - MR + 12,
    borderColor: BLACK,
    borderWidth: 1,
    color: rgb(1, 1, 1),
    opacity: 0,
  });

  // ══════════════════════════════════════════════════════════════════════
  // HEADER SECTION
  // ══════════════════════════════════════════════════════════════════════

  let curY = 30; // current y offset from top

  // Logo
  if (logoImage) {
    const logoDim = logoImage.scaleToFit(42, 42);
    page.drawImage(logoImage, {
      x: CX - 170,
      y: y(curY + logoDim.height - 2),
      width: logoDim.width,
      height: logoDim.height,
    });
  }

  // Header text
  drawCentered("REPUBLIC OF THE PHILIPPINES", curY + 2, {
    font: helvetica, size: 6.5, color: DARK_BLUE,
  });
  drawCentered("Department of Human Settlements and Urban Development", curY + 13, {
    font: helveticaBold, size: 7.5, color: DARK_BLUE,
  });
  drawCentered("Kagawaran ng Pananahanan Pantao at Pagpapaunlad ng Kalusuran", curY + 24, {
    font: helveticaOblique, size: 6, color: DARK_BLUE,
  });

  curY += 50; // keep the rest of the template exactly where it was

  // ── No: and Date: ────────────────────────────────────────────────────
  drawText("No:", CX + 40, curY, { font: timesBold, size: 11 });
  drawLine(CX + 60, curY + 2, W - MR);

  curY += 18;
  drawText("Date:", CX + 60, curY, { font: timesRoman, size: 10 });
  drawLine(CX + 85, curY + 2, W - MR);

  // ── ORDER OF PAYMENT title ───────────────────────────────────────────
  curY += 26;
  drawCentered("ORDER OF PAYMENT", curY, { font: timesBold, size: 14 });

  // ── The Collecting Officer ───────────────────────────────────────────
  curY += 28;
  drawText("The Collecting Officer", ML, curY, { font: timesBold, size: 10 });

  curY += 16;
  drawText("Cash Division/Section", ML, curY, { font: timesRoman, size: 10 });

  // ── Please issue Official Receipt in favor of ────────────────────────
  curY += 34;
  drawText("Please issue Official Receipt in favor of", ML + 30, curY, {
    font: timesRoman, size: 10,
  });
  drawLine(ML + 250, curY + 2, W - MR);

  curY += 18;
  drawCentered("(Name of Payor)", curY, { font: timesRoman, size: 9 });

  // ── Horizontal rule ──────────────────────────────────────────────────
  curY += 16;
  drawLine(ML, curY, W - MR, { thickness: 0.5 });

  // ── Address/Office of Payor ──────────────────────────────────────────
  curY += 14;
  drawCentered("(Address/Office of Payor)", curY, { font: timesRoman, size: 9 });

  // ── in the amount of ─────────────────────────────────────────────────
  curY += 20;
  drawText("in the amount of", ML, curY, { font: timesRoman, size: 10 });
  drawLine(ML + 90, curY + 2, W - MR - 100);
  // ₱ field
  drawText("(P", W - MR - 95, curY, { font: timesRoman, size: 10 });
  drawLine(W - MR - 82, curY + 2, W - MR - 10);
  drawText(")", W - MR - 8, curY, { font: timesRoman, size: 10 });

  // ── for payment of ───────────────────────────────────────────────────
  curY += 20;
  drawText("for payment of", ML, curY, { font: timesRoman, size: 10 });
  drawLine(ML + 80, curY + 2, W - MR);

  // ── Horizontal rule ──────────────────────────────────────────────────
  curY += 16;
  drawLine(ML, curY, W - MR, { thickness: 0.5 });

  // ── (Purpose) ────────────────────────────────────────────────────────
  curY += 14;
  drawCentered("(Purpose)", curY, { font: timesRoman, size: 9 });

  // ── per Bill No. ─────────────────────────────────────────────────────
  curY += 20;
  drawText("per Bill No.", ML, curY, { font: timesRoman, size: 10 });
  drawLine(ML + 65, curY + 2, CX - 10);
  drawText("dated", CX, curY, { font: timesRoman, size: 10 });
  drawLine(CX + 30, curY + 2, W - MR - 10);
  drawText(".", W - MR - 8, curY, { font: timesRoman, size: 10 });

  // ── Please deposit the collections ───────────────────────────────────
  curY += 34;
  drawText("Please deposit the collections under Bank Account/s:", ML, curY, {
    font: timesRoman, size: 10,
  });

  // ── Bank table header ────────────────────────────────────────────────
  curY += 28;
  const col1X = ML + 20;  // No.
  const col2X = ML + 100; // Name of Bank
  const col3X = W - MR - 80; // Amount

  drawText("No.", col1X, curY, { font: timesRoman, size: 10 });
  // Underline "No."
  drawLine(col1X, curY + 3, col1X + 18, { thickness: 0.8, color: BLACK });

  drawText("Name of Bank", col2X, curY, { font: timesRoman, size: 10 });
  drawLine(col2X, curY + 3, col2X + 72, { thickness: 0.8, color: BLACK });

  drawText("Amount", col3X, curY, { font: timesRoman, size: 10 });
  drawLine(col3X, curY + 3, col3X + 40, { thickness: 0.8, color: BLACK });

  // ── Table rows (3 blank rows) ────────────────────────────────────────
  curY += 24;
  // First row with P symbol
  drawText("P", col3X, curY, { font: timesRoman, size: 10 });
  drawLine(col1X - 10, curY + 2, col1X + 40);
  drawLine(col2X - 20, curY + 2, col3X - 15);
  drawLine(col3X - 5, curY + 2, W - MR);

  for (let i = 1; i <= 2; i++) {
    curY += 24;
    drawLine(col1X - 10, curY + 2, col1X + 40);
    drawLine(col2X - 20, curY + 2, col3X - 15);
    drawLine(col3X - 5, curY + 2, W - MR);
  }

  // ── Total row ────────────────────────────────────────────────────────
  curY += 24;
  drawText("Total", ML, curY, { font: timesBold, size: 10 });
  drawText("P", col3X, curY, { font: timesRoman, size: 10 });
  drawLine(col3X - 5, curY + 2, W - MR, { thickness: 0.8 });

  // ── Authorized Signatory ─────────────────────────────────────────────
  curY += 42;
  drawLine(CX - 80, curY, CX + 80, { thickness: 0.5 });
  curY += 14;
  drawCentered("(Authorized Signatory)", curY, { font: timesRoman, size: 9 });

  curY += 14;
  drawCentered("Accounting Division/Section", curY, { font: timesRoman, size: 9 });

  // ══════════════════════════════════════════════════════════════════════
  // SAVE PDF
  // ══════════════════════════════════════════════════════════════════════
  const pdfBytes = await pdfDoc.save();
  const outPath = path.resolve(__dirname, "..", "public", "Order of Payment Template.pdf");
  fs.writeFileSync(outPath, pdfBytes);
  console.log(`✅ PDF template generated: ${outPath} (${pdfBytes.length} bytes)`);
}

main().catch(console.error);
