import { isValidPDF } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderWatermark(root) {
  root.innerHTML = `
    <h1 class="page-title">Watermark PDF</h1>
    <p class="muted">Add a text watermark to every page.</p>

    <div class="card">
      <div class="form-grid">
        <label class="field"><span>PDF file</span><input type="file" id="w-file" accept="application/pdf,.pdf" class="input"></label>
        <label class="field"><span>Watermark text</span><input id="w-text" class="input" value="CONFIDENTIAL"></label>
        <label class="field"><span>Font size</span><input id="w-size" type="number" min="8" max="120" value="48" class="input"></label>
        <label class="field"><span>Colour</span><input id="w-color" type="color" value="#ff0000" class="input"></label>
        <label class="field"><span>Opacity (0-1)</span><input id="w-opacity" type="number" min="0" max="1" step="0.1" value="0.3" class="input"></label>
        <label class="field"><span>Position</span>
          <select id="w-pos" class="input">
            <option value="center">Center</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>
      </div>
      <button id="w-apply" class="btn btn--primary" style="margin-top:12px;" disabled>Apply & Download</button>
    </div>
    <div class="ad-slot" data-ad-position="watermark-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#w-file');
  const applyBtn = root.querySelector('#w-apply');
  let file = null;

  fileInput.addEventListener('change', e => {
    file = e.target.files?.[0] || null;
    applyBtn.disabled = !isValidPDF(file);
  });

  applyBtn.addEventListener('click', async () => {
    if (!file) return;
    try {
      const { PDFDocument, rgb, StandardFonts } = PDFLib;
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const text = root.querySelector('#w-text').value || 'WATERMARK';
      const size = Number(root.querySelector('#w-size').value) || 48;
      const color = hexToRgb(root.querySelector('#w-color').value);
      const opacity = Number(root.querySelector('#w-opacity').value) || 0.3;
      const pos = root.querySelector('#w-pos').value;

      doc.getPages().forEach(page => {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, size);
        let x = (width - textWidth) / 2;
        let y = height / 2;
        if (pos === 'top') y = height - size - 40;
        if (pos === 'bottom') y = size + 40;
        page.drawText(text, {
          x, y, size, font,
          color: rgb(color.r / 255, color.g / 255, color.b / 255),
          opacity
        });
      });

      const bytes = await doc.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'watermarked.pdf');
      toast('Watermarked PDF downloaded.', 'success');
    } catch (err) {
      toast('Watermark failed: ' + err.message, 'error');
    }
  });
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return { r: parseInt(h.substring(0,2),16), g: parseInt(h.substring(2,4),16), b: parseInt(h.substring(4,6),16) };
}
