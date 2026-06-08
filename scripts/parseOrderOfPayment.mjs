/**
 * Extract all text with coordinates from the updated Order of Payment Template
 * using pdfjs-dist (which pdf-parse depends on).
 */
import fs from "fs";
import path from "path";

async function main() {
  // Dynamic import pdfjs
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const p = path.resolve("./public/Order of Payment Template.pdf");
  const data = new Uint8Array(fs.readFileSync(p));
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdfDocument = await loadingTask.promise;

  console.log("Pages:", pdfDocument.numPages);

  for (let i = 1; i <= pdfDocument.numPages; i++) {
    const page = await pdfDocument.getPage(i);
    const content = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1.0 });

    console.log(`\n=== Page ${i} (${viewport.width.toFixed(1)} x ${viewport.height.toFixed(1)}) ===\n`);

    content.items.forEach(item => {
      const text = item.str;
      if (!text.trim()) return;

      const x = item.transform[4];
      const yFromBottom = item.transform[5];
      const yFromTop = viewport.height - yFromBottom;

      console.log(`x:${x.toFixed(1).padStart(6)} yTop:${yFromTop.toFixed(1).padStart(6)} | "${text}"`);
    });
  }
}

main().catch(console.error);
