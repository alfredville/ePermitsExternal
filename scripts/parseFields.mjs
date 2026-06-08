import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

async function parse() {
  const p = path.resolve('./public/005_Application_Form.pdf');
  const data = new Uint8Array(fs.readFileSync(p));
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdfDocument = await loadingTask.promise;

  console.log("Pages:", pdfDocument.numPages);

  const targetLabels = [
    "Name of Project:",
    "Location:",
    "Project Classification:",
    "Name of Owner",
    "Name of Developer",
    "Principal Address",
    "Authorized Representative:",
    "Email Address",
    "Cellphone Number/s",
  ];

  for (let i = 1; i <= 1; i++) {
    const page = await pdfDocument.getPage(i);
    const content = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1.0 });
    
    content.items.forEach(item => {
      const text = item.str.trim();
      if (!text) return;
      const yFromBottom = item.transform[5];
      const yFromTop = viewport.height - yFromBottom;
      if (yFromTop > 200 && yFromTop < 400) {
        console.log(`"${text}" | yFromTop: ${yFromTop.toFixed(1)}`);
      }
    });
  }
}

parse().catch(console.error);
