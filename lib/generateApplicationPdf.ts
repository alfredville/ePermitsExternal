/**
 * generateApplicationPdf.ts
 *
 * Generates a filled DHSUD-FORM-03-005 PDF from an Application object.
 * Uses pdf-lib to overlay text onto the static PDF template.
 *
 * Install dependency:
 *   npm install pdf-lib
 *
 * Place the PDF template at:
 *   /public/templates/005_Application_Form.pdf
 *
 * Usage (called from page.tsx):
 *   import { generateApplicationPdf } from "@/lib/generateApplicationPdf";
 *   await generateApplicationPdf(viewApp);
 */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { Application } from "@/lib/types";

// ─── Layout constants (A4: 595.32 × 841.92 pt) ─────────────────────────────
const PDF_H = 841.92;

// Text fields: [page (0-based), x, y_from_top, fieldKey]
// y values come from pdfplumber structure extraction; +4 pt nudge sits text on the underline.
const FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
  // Page 1 — header fields
  [0, 248, 208.7 + 9, "project_name"],
  [0, 248, 226.7 + 9, "project_location"],
  [0, 248, 264.0 + 9, "project_classification"],
  [0, 248, 282.0 + 9, "name_of_owner"],
  [0, 248, 317.9 + 9, "name_of_developer"],
  [0, 248, 353.8 + 9, "principal_address"],

  // Page 4 — authorized representative section
  [3, 248, 311.5 + 9, "authorized_representative"],
  [3, 248, 325.4 + 9, "email_address"],
  [3, 248, 339.3 + 9, "contact_number"],
];

/** Resolve a field value from the Application object or a literal string. */
function resolveValue(app: Application, key: keyof Application | string): string {
  if (key in app) {
    const v = app[key as keyof Application];
    return v != null ? String(v) : "";
  }
  return String(key); // literal fallback
}

/**
 * Core: generate PDF bytes for the Application form.
 */
async function buildApplicationPdfBytes(app: Application): Promise<Uint8Array> {
  const templateUrl = "/005_Application_Form.pdf";
  const templateBytes = await fetch(templateUrl).then((r) => {
    if (!r.ok) throw new Error(`Could not load PDF template: ${r.status}`);
    return r.arrayBuffer();
  });

  const pdfDoc = await PDFDocument.load(templateBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 9;

  for (const [pageIndex, x, yFromTop, fieldKey] of FIELD_MAP) {
    const page = pages[pageIndex];
    if (!page) continue;
    const text = resolveValue(app, fieldKey);
    if (!text) continue;
    const y = PDF_H - yFromTop;
    page.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0), maxWidth: 310 });
  }

  return pdfDoc.save();
}

/**
 * Fetches the PDF template, overlays application data, and triggers a browser download.
 * @param app  The Application object fetched from the API.
 */
export async function generateApplicationPdf(app: Application): Promise<void> {
  const pdfBytes = await buildApplicationPdfBytes(app);
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Application_${app.reference_no ?? app.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates the Application PDF and returns a blob URL for preview.
 * Caller must revoke the URL when done via URL.revokeObjectURL(url).
 */
export async function generateApplicationPdfBlobUrl(app: Application): Promise<string> {
  const pdfBytes = await buildApplicationPdfBytes(app);
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}
