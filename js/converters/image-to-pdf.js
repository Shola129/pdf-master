import { isValidImage } from '../utils/validation.js';
import { readFileAsDataURL } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderImageToPdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Images to PDF</h1>
    <p class="muted">Combine JPG, PNG or WebP images into a single PDF.</p>

    <div class="card">
      <div class="form-grid">
        <label class="field"><span>Page size</span>
          <select id="i-page" class="input">
            <option value="a4">A4</option>
            <option value="a5">A5</option>
            <option value="letter">Letter</option>
          </select>
        </label>
        <label class="field"><span>Orientation</span>
          <select id="i-orient" class="input">
            <option value="p">Portrait</option>
            <option value="l">Landscape</option>
          </select>
        </label>
        <label class="field"><span>Margin (pt)</span><input id="i-margin" type="number" min="0" max="100" value="20" class="input"></label>
        <label class="field"><span>Add images</span><input id="i-files" type="file" accept="image/jpeg,image/png,image/webp" multiple class="input"></label>
      </div>
      <div id="i-list" class="card-grid" style="margin-top:12px;"></div>
      <div style="display:flex; gap:8px; margin-top:12px;">
        <button id="i-generate" class="btn btn--primary" disabled>Generate PDF</button>
        <button id="i-download" class="btn" disabled>Download PDF</button>
      </div>
      <section id="i-preview-section" class="hidden" style="margin-top:20px;">
        <h2>Review your PDF</h2>
        <p class="muted">Check the generated pages below before downloading.</p>
        <iframe id="i-preview" title="Generated PDF preview" style="width:100%; height:600px; border:1px solid var(--border); border-radius:var(--radius);"></iframe>
      </section>
    </div>
    <div class="ad-slot" data-ad-position="image-to-pdf-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const filesInput = root.querySelector('#i-files');
  const listEl = root.querySelector('#i-list');
  const generateBtn = root.querySelector('#i-generate');
  const downloadBtn = root.querySelector('#i-download');
  const previewSection = root.querySelector('#i-preview-section');
  const previewFrame = root.querySelector('#i-preview');

  let images = [];
  let generatedPdf = null;
  let previewUrl = null;

  filesInput.addEventListener('change', async e => {
    const selectedFiles = [...e.target.files];
    const files = selectedFiles.filter(isValidImage);
    if (files.length !== selectedFiles.length) toast('Some files skipped (unsupported format).', 'info');
    for (const file of files) {
      const dataUrl = await readFileAsDataURL(file);
      images.push({ file, dataUrl });
    }
    renderList();
    generateBtn.disabled = images.length === 0;
    generatedPdf = null;
    downloadBtn.disabled = true;
    previewSection.classList.add('hidden');
    previewFrame.removeAttribute('src');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  });

  function renderList() {
    listEl.innerHTML = images.map((img, i) => `
      <div class="card" style="padding:8px; text-align:center;">
        <img src="${img.dataUrl}" style="max-width:100%; max-height:120px; border-radius:4px;">
        <p style="font-size:.8rem; margin:4px 0;">${img.file.name}</p>
        <button class="btn btn--danger btn--sm" data-remove="${i}">Remove</button>
      </div>
    `).join('');
  }

  listEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    images.splice(Number(btn.dataset.remove), 1);
    renderList();
    generateBtn.disabled = images.length === 0;
    generatedPdf = null;
    downloadBtn.disabled = true;
    previewSection.classList.add('hidden');
    previewFrame.removeAttribute('src');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  });

  generateBtn.addEventListener('click', async () => {
    if (!images.length) return;
    generateBtn.disabled = true;
    try {
      const { jsPDF } = window.jspdf;
      const pageSize = root.querySelector('#i-page').value;
      const orient = root.querySelector('#i-orient').value;
      const margin = Number(root.querySelector('#i-margin').value) || 20;

      const pdf = new jsPDF({ orientation: orient, unit: 'pt', format: pageSize });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();

      for (const [i, img] of images.entries()) {
        if (i > 0) pdf.addPage();
        const imgEl = await loadImage(img.dataUrl);
        const availW = pageW - margin * 2;
        const availH = pageH - margin * 2;
        const ratio = imgEl.width / imgEl.height;
        let w = availW, h = w / ratio;
        if (h > availH) { h = availH; w = h * ratio; }
        const x = (pageW - w) / 2;
        const y = (pageH - h) / 2;
        pdf.addImage(img.dataUrl, 'AUTO', x, y, w, h);
      }

      generatedPdf = pdf;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(pdf.output('blob'));
      previewFrame.src = previewUrl;
      previewSection.classList.remove('hidden');
      downloadBtn.disabled = false;
      toast(`PDF generated (${images.length} page(s)). Review it before downloading.`, 'success');
    } catch (err) {
      toast('PDF generation failed: ' + err.message, 'error');
    } finally {
      generateBtn.disabled = images.length === 0;
    }
  });

  downloadBtn.addEventListener('click', () => {
    if (generatedPdf) generatedPdf.save('images.pdf');
  });

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('An image could not be loaded for conversion.'));
      image.src = dataUrl;
    });
  }
}
