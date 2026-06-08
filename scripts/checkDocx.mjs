import fs from 'fs';
import path from 'path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

function check() {
  const p = path.resolve('./public/Order of Payment.docx');
  const content = fs.readFileSync(p, 'binary');
  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });
  
  // Docxtemplater has an internal method to get tags
  const text = doc.getFullText();
  console.log("Full text from DOCX:");
  console.log(text);
  
  // Try to find tags via regex
  const tags = text.match(/{{[^}]+}}/g);
  console.log("Tags found:", tags);
}

check();
