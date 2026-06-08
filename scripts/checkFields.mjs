import { PDFDocument } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

async function check() {
  const p = path.resolve('./public/005_Application_Form.pdf');
  const bytes = fs.readFileSync(p);
  const pdfDoc = await PDFDocument.load(bytes);
  const form = pdfDoc.getForm();
  const fields = form.getFields();
  console.log("Fields found:", fields.length);
  fields.forEach(f => {
    console.log(`- ${f.getName()} (${f.constructor.name})`);
  });
}

check().catch(console.error);
