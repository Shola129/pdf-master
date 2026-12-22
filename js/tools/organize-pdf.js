import { isValidPDF } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderOrganizePdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Organize PDF</h1>
    <p class="muted">Reorder, delete and rotate pages.</p>

    <div class="card">
      <input type="file" id="o-file" accept="application/pdf,.pdf" class="input">
      <div id="o-pages" class="card-grid" style="margin-top:12px;"></div>
      <button id="o-save" class="btn btn--primary" style="margin-top:12px;" disabled>Save & Download</button>
    </div>
    <div class="ad-slot" data-ad-position="organize-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#o-file');
  const pagesEl = root.querySelector('#o-pages');
  const saveBtn = root.querySelector('#o-save');
  let srcDoc = null;
  let pages = []; // { index, rotation }

  fileInput.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!isValidPDF(file)) { toast('Not a PDF.', 'error'); return; }
    try {
      const { PDFDocument } = PDFLib;
      const buf = await file.arrayBuffer();
      srcDoc = await PDFDocument.load(buf);
      pages = srcDoc.getPageIndices().map(i => ({ index: i, rotation: 0 }));
      renderPages();
      saveBtn.disabled = false;
    } catch (err) {
      toast('Load failed: ' + err.message, 'error');
    }
  });

  function renderPages() {
    pagesEl.innerHTML = pages.map((p, i) => `
      <div class="card" style="padding:8px; text-align:center;">
        <p><strong>Page ${p.index + 1}</strong></p>
        <p class="muted" style="font-size:.8rem;">Rot: ${p.rotation}°</p>
        <div style="display:flex; gap:4px; justify-content:center; flex-wrap:wrap;">
          <button class="btn btn--sm" data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="btn btn--sm" data-down="${i}" ${i === pages.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="btn btn--sm" data-rot="${i}">↻</button>
          <button class="btn btn--danger btn--sm" data-del="${i}">✕</button>
        </div>
      </div>
    `).join('');
  }

  pagesEl.addEventListener('click', e => {
    const t = e.target.closest('[data-up],[data-down],[data-rot],[data-del]');
    if (!t) return;
    if (t.dataset.up !== undefined) {
      const i = Number(t.dataset.up);
      [pages[i-1], pages[i]] = [pages[i], pages[i-1]];
    } else if (t.dataset.down !== undefined) {
      const i = Number(t.dataset.down);
      [pages[i+1], pages[i]] = [pages[i], pages[i+1]];
    } else if (t.dataset.rot !== undefined) {
      const i = Number(t.dataset.rot);
      pages[i].rotation = (pages[i].rotation + 90) % 360;
    } else if (t.dataset.del !== undefined) {
      pages.splice(Number(t.dataset.del), 1);
    }
    renderPages();
  });

  saveBtn.addEventListener('click', async () => {
    if (!srcDoc) return;
    try {
      const { PDFDocument, degrees } = PDFLib;
      const out = await PDFDocument.create();
      const copied = await out.copyPages(srcDoc, pages.map(p => p.index));
      copied.forEach((page, i) => {
        page.setRotation(degrees(pages[i].rotation));
        out.addPage(page);
      });
      const bytes = await out.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'organized.pdf');
      toast('Organized PDF downloaded.', 'success');
    } catch (err) {
      toast('Save failed: ' + err.message, 'error');
    }
  });
}
