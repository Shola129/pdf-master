import { isValidPDF } from '../utils/validation.js';
import { downloadBlob } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderMergePdf(root) {
  root.innerHTML = `
    <h1 class="page-title">Merge PDF</h1>
    <p class="muted">Combine multiple PDFs into one file.</p>

    <div class="card">
      <input type="file" id="m-files" accept="application/pdf,.pdf" multiple class="input">
      <div id="m-list" style="margin-top:12px;"></div>
      <button id="m-merge" class="btn btn--primary" style="margin-top:12px;" disabled>Merge & Download</button>
    </div>
    <div class="ad-slot" data-ad-position="merge-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const filesInput = root.querySelector('#m-files');
  const listEl = root.querySelector('#m-list');
  const mergeBtn = root.querySelector('#m-merge');
  let files = [];

  filesInput.addEventListener('change', e => {
    const valid = [...e.target.files].filter(isValidPDF);
    if (valid.length !== e.target.files.length) toast('Some files skipped (not PDF).', 'info');
    files.push(...valid);
    renderList();
    mergeBtn.disabled = files.length < 2;
  });

  function renderList() {
    listEl.innerHTML = files.map((f, i) => `
      <div style="display:flex; align-items:center; gap:8px; padding:8px; border-bottom:1px solid var(--border);">
        <span style="flex:1;">${i + 1}. ${f.name}</span>
        <button class="btn btn--sm" data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="btn btn--sm" data-down="${i}" ${i === files.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="btn btn--danger btn--sm" data-remove="${i}">Remove</button>
      </div>
    `).join('');
  }

  listEl.addEventListener('click', e => {
    if (e.target.closest('[data-up]')) {
      const i = Number(e.target.closest('[data-up]').dataset.up);
      [files[i - 1], files[i]] = [files[i], files[i - 1]];
      renderList();
    } else if (e.target.closest('[data-down]')) {
      const i = Number(e.target.closest('[data-down]').dataset.down);
      [files[i + 1], files[i]] = [files[i], files[i + 1]];
      renderList();
    } else if (e.target.closest('[data-remove]')) {
      files.splice(Number(e.target.closest('[data-remove]').dataset.remove), 1);
      renderList();
      mergeBtn.disabled = files.length < 2;
    }
  });

  mergeBtn.addEventListener('click', async () => {
    try {
      const { PDFDocument } = PDFLib;
      const merged = await PDFDocument.create();
      for (const file of files) {
        const buf = await file.arrayBuffer();
        const doc = await PDFDocument.load(buf);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach(p => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'merged.pdf');
      toast('Merged PDF downloaded.', 'success');
    } catch (err) {
      toast('Merge failed: ' + err.message, 'error');
    }
  });
}
