import { isValidPDF } from '../utils/validation.js';
import { toast } from '../utils/notifications.js';

export function renderPdfToImage(root) {
  root.innerHTML = `
    <h1 class="page-title">PDF to Images</h1>
    <p class="muted">Render PDF pages as PNG or JPG images.</p>

    <div class="card">
      <div class="form-grid">
        <label class="field"><span>PDF file</span><input type="file" id="p2i-file" accept="application/pdf,.pdf" class="input"></label>
        <label class="field"><span>Format</span>
          <select id="p2i-format" class="input">
            <option value="png">PNG</option>
            <option value="jpeg">JPG</option>
          </select>
        </label>
        <label class="field"><span>Scale</span><input id="p2i-scale" type="number" min="0.5" max="3" step="0.25" value="1.5" class="input"></label>
        <label class="field"><span>Quality (JPG)</span><input id="p2i-quality" type="number" min="0.5" max="1" step="0.1" value="0.9" class="input"></label>
      </div>
      <button id="p2i-convert" class="btn btn--primary" style="margin-top:12px;" disabled>Convert All Pages</button>
    </div>

    <div id="p2i-results" class="card-grid"></div>
    <div class="ad-slot" data-ad-position="pdf-to-image-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#p2i-file');
  const convertBtn = root.querySelector('#p2i-convert');
  const results = root.querySelector('#p2i-results');
  let selectedFile = null;

  fileInput.addEventListener('change', e => {
    selectedFile = e.target.files?.[0] || null;
    convertBtn.disabled = !isValidPDF(selectedFile);
  });

  convertBtn.addEventListener('click', async () => {
    if (!selectedFile) return;
    results.innerHTML = '<div class="skeleton">Converting…</div>';
    try {
      const pdfjs = window.pdfjsLib;
      if (!pdfjs) throw new Error('PDF.js failed to load. Check your connection and reload the page.');
      const buf = await selectedFile.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      const format = root.querySelector('#p2i-format').value;
      const scale = Number(root.querySelector('#p2i-scale').value) || 1.5;
      const quality = Number(root.querySelector('#p2i-quality').value) || 0.9;

      results.innerHTML = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        const dataUrl = canvas.toDataURL(`image/${format}`, quality);
        const card = document.createElement('div');
        card.className = 'card';
        card.style.padding = '8px';
        card.innerHTML = `
          <img src="${dataUrl}" style="max-width:100%; border-radius:4px;">
          <p style="font-size:.8rem; margin:4px 0;">Page ${i}</p>
          <button class="btn btn--sm">Download</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `page-${i}.${format === 'jpeg' ? 'jpg' : 'png'}`;
          a.click();
        });
        results.appendChild(card);
      }
      toast(`Converted ${pdf.numPages} page(s).`, 'success');
    } catch (err) {
      results.innerHTML = `<div class="error-state">Conversion failed: ${err.message}</div>`;
      toast('Conversion failed.', 'error');
    }
  });
}
