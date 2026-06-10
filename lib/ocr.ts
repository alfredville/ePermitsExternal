import Tesseract from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export interface OcrPageResult {
  page: number;
  text: string;
  confidence: number;
}

export interface OcrResult {
  text: string;
  confidence: number;
  pages: OcrPageResult[];
}

export type OcrStatus = "pending" | "processing" | "completed" | "failed";

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

async function extractTextFromImage(
  file: File | Blob,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  const result = await Tesseract.recognize(file, "eng", {
    logger: (m) => {
      if (m.status === "recognizing text" && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  return {
    text: result.data.text,
    confidence: result.data.confidence,
    pages: [
      {
        page: 1,
        text: result.data.text,
        confidence: result.data.confidence,
      },
    ],
  };
}

async function extractTextFromPdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: OcrPageResult[] = [];
  const totalPages = pdf.numPages;

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await (page.render as any)({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) continue;

    const pageResult = await extractTextFromImage(blob);
    pages.push({
      page: i,
      text: pageResult.text,
      confidence: pageResult.confidence,
    });

    if (onProgress) {
      onProgress(Math.round((i / totalPages) * 100));
    }
  }

  return {
    text: pages.map((p) => p.text).join("\n").trim(),
    confidence:
      pages.length > 0
        ? pages.reduce((sum, p) => sum + p.confidence, 0) / pages.length
        : 0,
    pages,
  };
}

export async function runOcr(
  file: File,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  if (isPdf(file)) {
    return extractTextFromPdf(file, onProgress);
  }
  return extractTextFromImage(file, onProgress);
}
