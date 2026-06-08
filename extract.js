const fs = require('fs');
const PDFParser = require("pdf2json");

const pdfParser = new PDFParser();

pdfParser.on("pdfParser_dataError", errData => console.error(errData.parserError) );
pdfParser.on("pdfParser_dataReady", pdfData => {
    const page = pdfData.Pages[0];
    const texts = page.Texts.map(t => {
        return {
            text: decodeURIComponent(t.R[0].T),
            y: t.y,
            x: t.x
        };
    }).filter(t => t.text.includes('Project') || t.text.includes('Location') || t.text.includes('Classification') || t.text.includes('Owner') || t.text.includes('Developer') || t.text.includes('Address') || t.text.includes('Representative') || t.text.includes('Email') || t.text.includes('Cellphone'));
    
    console.log("Page 1 Fields:");
    console.log(texts);

    if (pdfData.Pages.length >= 4) {
      const page4 = pdfData.Pages[3];
      const texts4 = page4.Texts.map(t => {
          return {
              text: decodeURIComponent(t.R[0].T),
              y: t.y,
              x: t.x
          };
      }).filter(t => t.text.includes('Representative') || t.text.includes('Email') || t.text.includes('Cellphone'));
      
      console.log("Page 4 Fields:");
      console.log(texts4);
    }
});

pdfParser.loadPDF("./public/CRLSColumbarium.pdf");
