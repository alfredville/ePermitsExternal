import type { Application, Payment } from "@/lib/types";
import { generateOrderOfPaymentPdfBlobUrl } from "@/lib/generateOrderOfPaymentPdf";
import { generateApplicationPdfBlobUrl } from "@/lib/generateApplicationPdf";

export class PdfDocumentService {
  static async generateOrderOfPaymentBlob(payment: Payment, app: Application): Promise<string> {
    return generateOrderOfPaymentPdfBlobUrl(payment, app);
  }

  static async generateApplicationFormBlob(app: Application): Promise<string> {
    return generateApplicationPdfBlobUrl(app);
  }

  static revokeBlobUrl(url: string): void {
    URL.revokeObjectURL(url);
  }
}
