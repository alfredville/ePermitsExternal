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
const DEV_FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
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

const CRLS_FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
  // Page 1 — header fields
  [0, 248, 179.4, "project_name"],
  [0, 248, 197.3, "project_location"],
  [0, 248, 236.3, "project_classification"],
  [0, 248, 255.0, "name_of_owner"],
  [0, 248, 292.4, "name_of_developer"],
  [0, 248, 329.8, "principal_address"],

  // Page 3 (index 2) — authorized representative section
  [2, 248, 232.1, "authorized_representative"],
  [2, 248, 247.3, "email_address"],
  [2, 248, 263.3, "contact_number"],
];

const CRLS_SUBDIVISION_FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
  // Page 1 — header fields
  [0, 248, 215.3, "project_name"],
  [0, 248, 233.2, "project_location"],
  [0, 248, 270.6, "project_classification"],
  [0, 248, 288.6, "name_of_owner"],
  [0, 248, 324.5, "name_of_developer"],
  [0, 248, 360.4, "principal_address"],

  // Page 3 (index 2) — authorized representative section
  [2, 248, 325.0, "authorized_representative"],
  [2, 248, 339.0, "email_address"],
  [2, 248, 352.9, "contact_number"],
];

const CRLS_CONDOMINIUM_FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
  // Page 1 — header fields
  [0, 248, 205.3, "project_name"],
  [0, 248, 223.3, "project_location"],
  [0, 248, 260.7, "project_classification"],
  [0, 248, 278.7, "name_of_owner"],
  [0, 248, 314.6, "name_of_developer"],
  [0, 248, 350.4, "principal_address"],

  // Page 2 (index 1) — authorized representative section
  [1, 248, 730.8, "authorized_representative"],
  [1, 248, 746.0, "email_address"],
  [1, 248, 761.2, "contact_number"],
];

const CRLS_COLUMBARIUM_FIELD_MAP: Array<[number, number, number, keyof Application | string]> = [
  // Page 1 — header fields
  [0, 248, 205.3, "project_name"],
  [0, 248, 223.3, "project_location"],
  [0, 248, 260.7, "project_classification"],
  [0, 248, 278.7, "name_of_owner"],
  [0, 248, 314.6, "name_of_developer"],
  [0, 248, 350.4, "principal_address"],

  // Page 3 (index 2) — authorized representative section
  [2, 248, 64.7, "authorized_representative"],
  [2, 248, 79.8, "email_address"],
  [2, 248, 95.1, "contact_number"],
];

function resolveValue(app: Application, key: keyof Application | string): string {
  // Try to get the direct value first
  if (key in app && app[key as keyof Application] != null) {
    return String(app[key as keyof Application]);
  }

  // Fallbacks for data from Step 1 (non-Dev permits)
  if (key === "name_of_owner" || key === "name_of_developer") {
    if (app.company_name) return String(app.company_name);
  }
  if (key === "project_classification") {
    if (app.application_type) return String(app.application_type);
  }

  // If it's a known Application key but no value was found, return empty string (don't print the literal key)
  const knownKeys = [
    "project_name", "project_location", "project_classification", 
    "name_of_owner", "name_of_developer", "principal_address", 
    "authorized_representative", "email_address", "contact_number",
    "company_name", "applicant_type", "region"
  ];
  if (knownKeys.includes(String(key))) {
    return "";
  }

  return String(key); // literal fallback
}

/**
 * Core: generate PDF bytes for the Application form.
 */
async function buildApplicationPdfBytes(app: Application): Promise<Uint8Array> {
  const isCRLS = app.application_type === "Certificate of Registration and License to Sell";
  let templateUrl = "/005_Application_Form.pdf";
  if (isCRLS) {
    if (app.project_classification === "Subdivision, Cemetery and/or Memorial Projects") {
      templateUrl = encodeURI("/Application forms/Application Form for CRLS for Subdivision Projects Cemetery and or Memorial Projects.pdf");
    } else if (app.project_classification === "Condominium") {
      templateUrl = encodeURI("/Application forms/Application Form for CRLS for Condominium Projects.pdf");
    } else if (app.project_classification === "Columbarium") {
      templateUrl = encodeURI("/Application forms/Application Form for CRLS for Columbarium Projects.pdf");
    } else {
      templateUrl = "/CRLSColumbarium.pdf";
    }
  }
  const templateBytes = await fetch(templateUrl).then((r) => {
    if (!r.ok) throw new Error(`Could not load PDF template: ${r.status}`);
    return r.arrayBuffer();
  });

  const pdfDoc = await PDFDocument.load(templateBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 9;

  let activeFieldMap = isCRLS ? CRLS_FIELD_MAP : DEV_FIELD_MAP;
  if (isCRLS) {
    if (app.project_classification === "Subdivision, Cemetery and/or Memorial Projects") {
      activeFieldMap = CRLS_SUBDIVISION_FIELD_MAP;
    } else if (app.project_classification === "Condominium") {
      activeFieldMap = CRLS_CONDOMINIUM_FIELD_MAP;
    } else if (app.project_classification === "Columbarium") {
      activeFieldMap = CRLS_COLUMBARIUM_FIELD_MAP;
    }
  }

  for (const [pageIndex, x, yFromTop, fieldKey] of activeFieldMap) {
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
