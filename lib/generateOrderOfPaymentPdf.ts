/**
 * generateOrderOfPaymentPdf.ts
 *
 * Generates a filled Order of Payment PDF from a payment API response.
 *
 * Place the PDF template at:
 *   /public/Order of Payment Template.pdf
 *
 * API endpoint:
 *   GET /payment/:applicationId
 *
 * Expected response shape:
 * {
 *   reference_no: string;       // e.g. "PAY-2026-0001"
 *   amount: number;             // e.g. 5000
 *   date_issued: string;        // ISO date string
 *   valid_until: string;        // ISO date string
 *   status: string;
 *   payment_method: string;
 * }
 *
 * Also accepts the Application object to fill Name of Payor and Address.
 */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { Application } from "@/lib/types";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface PaymentRecord {
  reference_no: string;
  amount: number;
  date_issued: string;
  valid_until?: string;
  status?: string;
  payment_method?: string;
  fund_cluster?: string;
  bill_no?: string;
  bank_name?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Format ISO date string → "June 1, 2026" */
function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Convert a number to words (up to millions) for the amount-in-words line. */
function amountToWords(n: number): string {
  if (n === 0) return "Zero Pesos Only";

  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
    "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety"];

  function below100(num: number): string {
    if (num < 20) return ones[num];
    return tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "");
  }

  function below1000(num: number): string {
    if (num < 100) return below100(num);
    return ones[Math.floor(num / 100)] + " Hundred" + (num % 100 ? " " + below100(num % 100) : "");
  }

  const intPart = Math.floor(n);
  const centsPart = Math.round((n - intPart) * 100);

  let words = "";
  if (intPart >= 1_000_000) words += below1000(Math.floor(intPart / 1_000_000)) + " Million ";
  if (intPart % 1_000_000 >= 1_000) words += below1000(Math.floor((intPart % 1_000_000) / 1_000)) + " Thousand ";
  if (intPart % 1_000 > 0) words += below1000(intPart % 1_000);

  words = words.trim() + " Pesos";
  if (centsPart > 0) words += " and " + below100(centsPart) + " Centavos";
  return words + " Only";
}

// Coordinates parsed from the updated Order of Payment Template.pdf
// Template size: 595.2 × 841.68 pt (A4). Origin (0,0) = bottom-left.
// Text positions extracted via pdfjs-dist getTextContent().

const PDF_H = 841.68;

function yFromTop(offset: number): number {
  return PDF_H - offset;
}

// ─── Core generation (shared) ─────────────────────────────────────────────

async function buildOrderOfPaymentBytes(
  payment: PaymentRecord,
  app: Application
): Promise<{ pdfBytes: Uint8Array; reference_no: string }> {
  const templateBytes = await fetch("/Order of Payment Template.pdf").then((r) => {
    if (!r.ok) throw new Error(`Could not load Order of Payment template: ${r.status}`);
    return r.arrayBuffer();
  });

  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPages()[0];
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 9;
  const lineColor = rgb(0.3, 0.3, 0.3);

  const draw = (text: string, xOffset: number, yOffset: number, opts?: { maxWidth?: number; size?: number }) => {
    page.drawText(String(text ?? ""), {
      x: xOffset,
      y: yFromTop(yOffset),
      size: opts?.size ?? fontSize,
      font,
      color: rgb(0, 0, 0),
      maxWidth: opts?.maxWidth ?? 280,
    });
  };

  const drawHLine = (x1: number, yTop: number, x2: number) => {
    page.drawLine({
      start: { x: x1, y: yFromTop(yTop) },
      end: { x: x2, y: yFromTop(yTop) },
      thickness: 0.5,
      color: lineColor,
    });
  };

  const paymentData = Array.isArray(payment) ? payment[0] : payment;
  const amount = Number(paymentData?.amount) || 0;
  const dateToday = fmtDate(new Date().toISOString());
  const amountWords = amountToWords(amount);
  const amountFigure = `${amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
  const payorName = app?.company_name || app?.authorized_representative || "";
  const payorAddress = app?.project_location || app?.principal_address || "";
  const purpose = app?.project_name || "";
  const billNo = paymentData?.bill_no || paymentData?.reference_no || "";
  const bankName = paymentData?.bank_name || "Landbank";

  // ── Margins ──
  const ML = 102;
  const MR = 530;

  // ── Field mapping (x, yFromTop) ──

  // "No:" at yTop:174 → reference no value
  draw(paymentData?.reference_no || "", 385, 174);
  // "Date:" at yTop:194.4 → date value
  draw(dateToday,                       410, 194.4);

  // Name of Payor — on the underline before "(Name of Payor)" at yTop:338
  draw(payorName,                       400, 326, { maxWidth: 130 });
  // Underline for Name of Payor
  drawHLine(ML, 330, MR);

  // Address — on the underline before "(Address/Office)" at yTop:375.2
  draw(payorAddress,                    ML, 362, { maxWidth: 420 });
  // Underline for Address
  drawHLine(ML, 367, MR);

  // Amount in words — after "in the amount of" at yTop:399.5
  draw(amountWords,                     220, 399.5, { maxWidth: 230 });
  // Amount in figures — inside (P___)
  draw(amountFigure,                    420, 399.5, { maxWidth: 60 });

  // Purpose — after "for payment of" at yTop:424.4
  draw(purpose,                         200, 424.4, { maxWidth: 330 });
  // Underline for Purpose
  drawHLine(ML, 440, MR);

  // Bill No — after "per Bill No." at yTop:479.9
  draw(billNo,                          165, 479.9, { maxWidth: 110 });
  // Dated — after "dated"
  draw(dateToday,                       310, 479.9);

  // ── Bank table lines ──
  // Header underlines at yTop:572
  drawHLine(115, 572, 170);    // No. column
  drawHLine(200, 572, 360);    // Name of Bank column
  drawHLine(400, 572, MR);     // Amount column

  // Row 1 data at yTop:591
  draw("3402-2870-11",                  115, 589);
  draw(bankName,                        210, 589);
  draw(amountFigure,                    410, 589);

  // Row underlines
  drawHLine(115, 597, 170);
  drawHLine(200, 597, 360);
  drawHLine(400, 597, MR);

  // Blank row 2 underlines
  drawHLine(115, 621, 170);
  drawHLine(200, 621, 360);
  drawHLine(400, 621, MR);

  // Blank row 3 underlines
  drawHLine(115, 645, 170);
  drawHLine(200, 645, 360);
  drawHLine(400, 645, MR);

  // Total row at yTop:667.7
  draw(amountFigure,                    410, 667.7);
  // Total underline
  drawHLine(400, 673, MR);

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, reference_no: paymentData?.reference_no || "OOP" };
}

// ─── Download ────────────────────────────────────────────────────────────

/**
 * Generates the Order of Payment PDF and triggers a download.
 */
export async function generateOrderOfPaymentPdf(
  payment: PaymentRecord,
  app: Application
): Promise<void> {
  const { pdfBytes, reference_no } = await buildOrderOfPaymentBytes(payment, app);
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `OrderOfPayment_${reference_no}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Preview (returns blob URL) ─────────────────────────────────────────

/**
 * Generates the Order of Payment PDF and returns a blob URL for preview.
 * Caller must revoke the URL when done via URL.revokeObjectURL(url).
 */
export async function generateOrderOfPaymentPdfBlobUrl(
  payment: PaymentRecord,
  app: Application
): Promise<string> {
  const { pdfBytes } = await buildOrderOfPaymentBytes(payment, app);
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}
