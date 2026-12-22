import { isValidPDF } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderSplitPdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Split PDF</h1>
    <p class="muted">Extract specific pages into a new PDF.</p>

    <div class="card">
      <label class="field"><span>PDF file</span><input type="file" id="s-file" accept="application/pdf,.pdf" class="input"></label>
      <label class="field" style="margin-top:12px;"><span>Page ranges (e.g. 1-3,5,7-9)</span>
        <input id="s-ranges" class="input" placeholder="1-3,5">
      </label>
      <button id="s-split" class="btn btn--primary" style="margin-top:12px;" disabled>Extract & Download</button>
    </div>
    <div class="ad-slot" data-ad-position="split-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#s-file');
  const rangesInput = root.querySelector('#s-ranges');
  const splitBtn = root.querySelector('#s-split');
  let file = null;

  fileInput.addEventListener('change', e => {
    file = e.target.files?.[0] || null;
    splitBtn.disabled = !isValidPDF(file);
  });

  splitBtn.addEventListener('click', async () => {
    if (!file) return;
    const rangeStr = rangesInput.value.trim();
    if (!rangeStr) { toast('Enter page ranges.', 'error'); return; }
    try {
      const { PDFDocument } = PDFLib;
      const buf = await file.arrayBuffer();
      const src = await PDFDocument.load(buf);
      const total = src.getPageCount();
      const indices = parseRanges(rangeStr, total);
      if (!indices.length) { toast('No valid pages in ranges.', 'error'); return; }
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, indices);
      pages.forEach(p => out.addPage(p));
      const bytes = await out.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'split.pdf');
      toast(`Extracted ${indices.length} page(s).`, 'success');
    } catch (err) {
      toast('Split failed: ' + err.message, 'error');
    }
  });
}

function parseRanges(str, total) {
  const pages = new Set();
  str.split(',').forEach(part => {
    part = part.trim();
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(Number);
      for (let i = a; i <= b; i++) if (i >= 1 && i <= total) pages.add(i - 1);
    } else {
      const n = Number(part);
      if (n >= 1 && n <= total) pages.add(n - 1);
    }
  });
  return [...pages].sort((a, b) => a - b);
}
