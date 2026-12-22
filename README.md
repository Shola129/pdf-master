# PDF Master

Local-first document workspace: write documents, read PDFs, convert TXT and images to PDF, and perform common PDF operations. Everything runs in the browser with no account and no uploads.

## Features
- **Document Writer** — rich-text editor with formatting, save-on-click to IndexedDB, export to PDF/TXT/HTML, print.
- **My Documents** — search, filter, rename, delete, favourite.
- **PDF Reader** — open PDFs, navigate, zoom, rotate, search text, print, download. Powered by PDF.js.
- **TXT to PDF** — upload or type text, choose font/size/colour/page/margins, download or print.
- **Images to PDF** — combine JPG/PNG/WebP into one PDF and review it in-app before downloading.
- **PDF to Images** — render pages to PNG/JPG.
- **Merge PDF**, **Split PDF**, **Compress PDF**, **Rotate PDF**, **Watermark**, **Organize** — all via pdf-lib.
- **Local storage** — documents in IndexedDB, theme preference in localStorage.
- **Dark/light theme**, mobile-first responsive layout.

## Setup
```bash
cd pdf-master
python3 -m http.server 8000
# open http://localhost:8000
