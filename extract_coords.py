import pdfplumber
import sys

file_path = sys.argv[1]

with pdfplumber.open(file_path) as pdf:
    for page_num, page in enumerate(pdf.pages):
        print(f"--- Page {page_num} ---")
        words = page.extract_words()
        for word in words:
            text = word['text']
            if text in ['Name', 'Location', 'Project', 'Classification', 'Owner', 'Developer', 'Principal', 'Address', 'Authorized', 'Representative', 'Email', 'Cellphone']:
                print(f"'{text}': x0={word['x0']:.1f}, top={word['top']:.1f}, bottom={word['bottom']:.1f}")
