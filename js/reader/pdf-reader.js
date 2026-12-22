import { isValidPDF, formatBytes } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

let pdfDoc = null;
let currentPage = 1;
let scale = 1.2;
let rotation = 0;
let originalFile = null;
let searchTerm = '';

export function renderReader(root) {
  root.innerHTML = `
    <h1 class="page-title">PDF Reader</h1>
    <p class="muted">Open a PDF from your device. Files stay on your device — nothing is uploaded.</p>

    <div class="card">
      <div id="dropzone" style="border:2px dashed var(--border); padding:32px; text-align:center; border-radius:var(--radius);">
        <p>Drag & drop a PDF here, or</p>
        <input type="file" id="pdf-file" accept="application/pdf,.pdf" class="input">
      </div>
    </div>

    <div id="reader-controls" class="card hidden">
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
        <button id="prev-page" class="btn">← Prev</button>
        <input id="page-input" type="number" min="1" value="1" class="input" style="width:80px;">
        <span id="page-total" class="muted">/ 0</span>
        <button id="next-page" class="btn">Next →</button>
        <span class="sep"></span>
        <button id="zoom-out" class="btn">−</button>
        <button id="zoom-in" class="btn">+</button>
        <button id="fit-width" class="btn">Fit width</button>
        <button id="rotate" class="btn">Rotate</button>
        <span class="sep"></span>
        <input id="search-input" class="input" placeholder="Search text…" style="max-width:220px;">
        <button id="search-btn" class="btn">Search</button>
        <span class="sep"></span>
        <button id="download-pdf" class="btn">Download</button>
        <button id="print-pdf" class="btn">Print</button>
      </div>
      <p id="doc-meta" class="muted" style="margin-top:8px;"></p>
    </div>

    <div id="reader-view" class="card" style="min-height:400px;">
      <div class="empty-state">No PDF loaded.</div>
    </div>
    <div class="ad-slot" data-ad-position="reader-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const dropzone = root.querySelector('#dropzone');
  const fileInput = root.querySelector('#pdf-file');
  const controls = root.querySelector('#reader-controls');
  const view = root.querySelector('#reader-view');

  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.style.borderColor = 'var(--primary)'; });
  dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = 'var(--border)'; });
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.style.borderColor = 'var(--border)';
    const file = e.dataTransfer.files?.[0];
    if (file) openPDF(file);
  });
  fileInput.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) openPDF(file);
  });

  root.querySelector('#prev-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(); } });
  root.querySelector('#next-page').addEventListener('click', () => { if (pdfDoc && currentPage < pdfDoc.numPages) { currentPage++; renderPage(); } });
  root.querySelector('#page-input').addEventListener('change', e => {
    const p = parseInt(e.target.value);
    if (pdfDoc && p >= 1 && p <= pdfDoc.numPages) { currentPage = p; renderPage(); }
  });
  root.querySelector('#zoom-in').addEventListener('click', () => { scale *= 1.15; renderPage(); });
  root.querySelector('#zoom-out').addEventListener('click', () => { scale *= 0.87; renderPage(); });
  root.querySelector('#fit-width').addEventListener('click', () => {
    if (!pdfDoc) return;
    const containerWidth = view.clientWidth - 48;
    pdfDoc.getPage(currentPage).then(page => {
      const vp = page.getViewport({ scale: 1 });
      scale = containerWidth / vp.width;
      renderPage();
    });
  });
  root.querySelector('#rotate').addEventListener('click', () => { rotation = (rotation + 90) % 360; renderPage(); });

  root.querySelector('#search-btn').addEventListener('click', async () => {
    searchTerm = root.querySelector('#search-input').value.trim();
    if (!pdfDoc || !searchTerm) return;
    toast('Searching…', 'info', 1200);
    let matches = 0;
    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const text = await page.getTextContent();
      const joined = text.items.map(it => it.str).join(' ');
      if (joined.toLowerCase().includes(searchTerm.toLowerCase())) matches++;
    }
    toast(matches ? `Found on ${matches} page(s)` : 'No matches', matches ? 'success' : 'info');
  });

  root.querySelector('#download-pdf').addEventListener('click', () => {
    if (originalFile) downloadBlob(originalFile, originalFile.name);
  });

  root.querySelector('#print-pdf').addEventListener('click', () => {
    if (!pdfDoc) return;
    // Render each page to canvas, open print window
    const win = window.open('', '_blank');
    win.document.write('<title>Print</title><body style="margin:0;"></body>');
    renderAllPagesForPrint(win, pdfDoc);
  });

  async function openPDF(file) {
    if (!isValidPDF(file)) { toast('Not a PDF file.', 'error'); return; }
    originalFile = file;
    view.innerHTML = '<div class="skeleton">Loading PDF…</div>';
    try {
      const pdfjs = window.pdfjsLib;
      if (!pdfjs) throw new Error('PDF.js failed to load. Check your connection and reload the page.');
      const buf = await file.arrayBuffer();
      pdfDoc = await pdfjs.getDocument({ data: buf }).promise;
      currentPage = 1;
      rotation = 0;
      controls.classList.remove('hidden');
      root.querySelector('#page-input').max = pdfDoc.numPages;
      root.querySelector('#page-total').textContent = `/ ${pdfDoc.numPages}`;
      root.querySelector('#doc-meta').textContent = `${file.name} · ${pdfDoc.numPages} pages · ${formatBytes(file.size)}`;
      renderPage();
      toast('PDF loaded.', 'success');
    } catch (err) {
      view.innerHTML = `<div class="error-state">Failed to load PDF: ${err.message}</div>`;
      toast('Could not load PDF.', 'error');
    }
  }

  async function renderPage() {
    if (!pdfDoc) return;
    try {
      const page = await pdfDoc.getPage(currentPage);
      const vp = page.getViewport({ scale, rotation });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width; canvas.height = vp.height;
      const ctx = canvas.getContext('2d');
      view.innerHTML = '';
      view.appendChild(canvas);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      root.querySelector('#page-input').value = currentPage;
    } catch (err) {
      view.innerHTML = `<div class="error-state">Render failed: ${err.message}</div>`;
    }
  }
}

async function renderAllPagesForPrint(win, pdfDoc) {
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const vp = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    const img = new Image();
    img.src = canvas.toDataURL();
    img.style.width = '100%';
    img.style.pageBreakAfter = 'always';
    win.document.body.appendChild(img);
  }
  win.focus();
  setTimeout(() => win.print(), 500);
}
