/**
 * generateOrderOfPaymentPdf.ts
 *
 * Generates a filled Order of Payment PDF from a payment API response.
 *
 * Place the PDF template at:
 *   /public/Order_of_Payment_Template.pdf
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

// ─── PDF field layout ────────────────────────────────────────────────────────
// Coordinates derived from visual analysis of the scanned template.
// Image size: 706×1000 px → PDF size: 595×842 pt
// Conversion: x_pdf = x_img * (595/706),  y_pdf = 842 - y_img * (842/1000)

const SX = 595 / 706;
const SY = 842 / 1000;
const PDF_H = 842;

function coord(ix: number, iy: number): [number, number] {
  return [ix * SX, PDF_H - iy * SY];
}

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Fetches the Order of Payment template, overlays data, and triggers a download.
 *
 * @param payment  Response from GET /payment/:id
 * @param app      The Application object (for payor name and address)
 */
export async function generateOrderOfPaymentPdf(
  payment: PaymentRecord,
  app: Application
): Promise<void> {
  // 1. Load template
  const templateBytes = await fetch("/Order_of_Payment.pdf").then((r) => {
    if (!r.ok) throw new Error(`Could not load Order of Payment template: ${r.status}`);
    return r.arrayBuffer();
  });

  // 2. Parse PDF
  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPages()[0];
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 9;

  const draw = (text: string, ix: number, iy: number) => {
    const [x, y] = coord(ix, iy);
    page.drawText(String(text ?? ""), {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
      maxWidth: 200,
    });
  };

  // 3. Fill fields
  const paymentData = Array.isArray(payment) ? payment[0] : payment;
  const amount = Number(paymentData.amount) || 0;
  const dateToday = fmtDate(new Date().toISOString());
  const amountWords = amountToWords(amount);
  const amountFigure = `${amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
  const payorName = app.company_name || app.authorized_representative || "";
  const payorAddress = app.project_location || app.principal_address || "";
  const purpose = app.project_name || "";
  const fundCluster = paymentData.fund_cluster || "";
  const bankName = paymentData.bank_name || "";
  const billNo = paymentData.bill_no || paymentData.reference_no || "";

  draw(paymentData.reference_no, 400, 115);   // Nº
  draw(dateToday,            445, 148);   // Date
  draw(fundCluster,          110, 180);   // Fund Cluster
  draw(payorName,            353, 348);   // Name of Payor
  draw(payorAddress,         353, 383);   // Address/Office
  draw(amountWords,          280, 422);   // in the amount of (words)
  draw(amountFigure,         535, 463);   // (P ___)
  draw(bankName,             160, 540);   // Name of Bank
  draw(purpose,              290, 500);   // for payment of
  draw(billNo,               160, 636);   // per Bill No.
  draw(dateToday,            120, 656);   // Dated

  // 4. Download
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `OrderOfPayment_${payment.reference_no}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
