import { isValidPDF } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderRotatePdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Rotate PDF</h1>
    <p class="muted">Rotate all pages of a PDF by 90°, 180° or 270°.</p>

    <div class="card">
      <label class="field"><span>PDF file</span><input type="file" id="r-file" accept="application/pdf,.pdf" class="input"></label>
      <label class="field"><span>Rotation</span>
        <select id="r-angle" class="input">
          <option value="90">90° clockwise</option>
          <option value="180">180°</option>
          <option value="270">270° clockwise</option>
        </select>
      </label>
      <button id="r-rotate" class="btn btn--primary" style="margin-top:12px;" disabled>Rotate & Download</button>
    </div>
    <div class="ad-slot" data-ad-position="rotate-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#r-file');
  const rotateBtn = root.querySelector('#r-rotate');
  let file = null;

  fileInput.addEventListener('change', e => {
    file = e.target.files?.[0] || null;
    rotateBtn.disabled = !isValidPDF(file);
  });

  rotateBtn.addEventListener('click', async () => {
    if (!file) return;
    try {
      const { PDFDocument, degrees } = PDFLib;
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const angle = Number(root.querySelector('#r-angle').value);
      doc.getPages().forEach(p => p.setRotation(degrees((p.getRotation().angle + angle) % 360)));
      const bytes = await doc.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'rotated.pdf');
      toast('Rotated PDF downloaded.', 'success');
    } catch (err) {
      toast('Rotate failed: ' + err.message, 'error');
    }
  });
}
