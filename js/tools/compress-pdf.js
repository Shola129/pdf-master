import { isValidPDF, formatBytes } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderCompressPdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Compress PDF</h1>
    <p class="muted">Re-save a PDF with optimised structure. Actual size reduction depends on the document.</p>

    <div class="card">
      <label class="field"><span>PDF file</span><input type="file" id="c-file" accept="application/pdf,.pdf" class="input"></label>
      <button id="c-compress" class="btn btn--primary" style="margin-top:12px;" disabled>Compress</button>
      <div id="c-result" style="margin-top:12px;"></div>
    </div>
    <div class="ad-slot" data-ad-position="compress-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#c-file');
  const compressBtn = root.querySelector('#c-compress');
  const resultEl = root.querySelector('#c-result');
  let file = null;

  fileInput.addEventListener('change', e => {
    file = e.target.files?.[0] || null;
    compressBtn.disabled = !isValidPDF(file);
    resultEl.innerHTML = '';
  });

  compressBtn.addEventListener('click', async () => {
    if (!file) return;
    try {
      const { PDFDocument } = PDFLib;
      const buf = await file.arrayBuffer();
      const src = await PDFDocument.load(buf);
      const bytes = await src.save({ useObjectStreams: true });
      const ratio = ((1 - bytes.byteLength / file.size) * 100);
      resultEl.innerHTML = `
        <p>Original: <strong>${formatBytes(file.size)}</strong> → Result: <strong>${formatBytes(bytes.byteLength)}</strong></p>
        <p class="muted">${ratio > 0 ? `Saved ${ratio.toFixed(1)}%` : 'No size reduction achieved (document already optimised).'}</p>
      `;
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'compressed.pdf');
      toast('Compressed PDF downloaded.', 'success');
    } catch (err) {
      toast('Compress failed: ' + err.message, 'error');
    }
  });
}
