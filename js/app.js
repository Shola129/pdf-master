import { renderEditor } from './editor/document-editor.js';
import { exportAsPDF } from './editor/document-editor.js';
import { listDocuments } from './editor/document-manager.js';
import { renderReader } from './reader/pdf-reader.js';
import { renderTxtToPdf } from './converters/txt-to-pdf.js';
import { renderImageToPdf } from './converters/image-to-pdf.js';
import { renderPdfToImage } from './converters/pdf-to-image.js';
import { renderMergePdf } from './tools/merge-pdf.js';
import { renderSplitPdf } from './tools/split-pdf.js';
import { renderCompressPdf } from './tools/compress-pdf.js';
import { renderRotatePdf } from './tools/rotate-pdf.js';
import { renderWatermark } from './tools/watermark.js';
import { renderOrganizePdf } from './tools/organize-pdf.js';
import { toast } from './utils/notifications.js';
import { escapeHTML } from './utils/validation.js';
import { downloadText } from './utils/file-handler.js';

const ROUTES = {
  dashboard: renderDashboard,
  editor: renderEditor,
  documents: renderDocuments,
  reader: renderReader,
  txt: renderTxtToPdf,
  'image-to-pdf': renderImageToPdf,
  'pdf-to-image': renderPdfToImage,
  merge: renderMergePdf,
  split: renderSplitPdf,
  compress: renderCompressPdf,
  rotate: renderRotatePdf,
  watermark: renderWatermark,
  organize: renderOrganizePdf
};

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'editor', label: 'Document Writer' },
  { id: 'documents', label: 'My Documents' },
  { id: 'reader', label: 'PDF Reader' },
  { id: 'txt', label: 'TXT to PDF' },
  { id: 'image-to-pdf', label: 'Images to PDF' },
  { id: 'pdf-to-image', label: 'PDF to Images' },
  { id: 'merge', label: 'Merge PDF' },
  { id: 'split', label: 'Split PDF' },
  { id: 'compress', label: 'Compress PDF' },
  { id: 'rotate', label: 'Rotate PDF' },
  { id: 'watermark', label: 'Watermark' },
  { id: 'organize', label: 'Organize PDF' }
];

function getRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [route, ...rest] = hash.split('/');
  return { route: route || 'dashboard', params: rest };
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  const { route } = getRoute();
  sidebar.innerHTML = `
    <a class="sidebar__brand" href="#/dashboard" aria-label="PDF Master dashboard">
      <img src="assets/images/branding/logo.svg" alt="" width="34" height="34">
      <span class="sidebar__brand-name">PDF <b>Master</b></span>
    </a>
    <nav class="sidebar__nav" aria-label="Main">
      ${NAV.map(n => `<a href="#/${n.id}" ${route === n.id ? 'aria-current="page"' : ''}>${n.label}</a>`).join('')}
    </nav>
  `;
}

function renderTopbar() {
  const topbar = document.getElementById('topbar');
  const { route } = getRoute();
  const current = NAV.find(n => n.id === route);
  topbar.innerHTML = `
    <button class="topbar__menu" id="menu-btn" aria-label="Menu">☰</button>
    <span class="topbar__title">${current ? current.label : 'PDF Master'}</span>
    <div class="topbar__actions">
      <button class="btn btn--sm" id="theme-btn">🌓</button>
    </div>
  `;
  document.getElementById('menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('theme-btn').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pm_theme', next);
  });
}

function initFooter() {
  const footer = document.getElementById('site-footer');
  footer.innerHTML = `
    <div class="footer__inner">
      <section class="footer__brand" aria-label="PDF Master">
        <a class="footer__logo" href="#/dashboard">
          <img src="assets/images/branding/logo.svg" alt="" width="40" height="40">
          <span>PDF <b>Master</b></span>
        </a>
        <p>Write, read, convert and manage documents in a private, local-first workspace.</p>
      </section>
      <nav class="footer__nav" aria-label="Product">
        <h2>Product</h2>
        <a href="#/editor">Document Writer</a>
        <a href="#/reader">PDF Reader</a>
        <a href="#/merge">Merge PDF</a>
        <a href="#/txt">TXT to PDF</a>
      </nav>
      <nav class="footer__nav" aria-label="Information">
        <h2>Information</h2>
        <a href="pages/about.html">About</a>
        <a href="pages/contact.html">Contact</a>
        <a href="pages/disclaimer.html">Disclaimer</a>
      </nav>
      <nav class="footer__nav" aria-label="Legal">
        <h2>Legal</h2>
        <a href="pages/privacy.html">Privacy Policy</a>
        <a href="pages/terms.html">Terms of Service</a>
      </nav>
    </div>
    <div class="footer__bottom">
      <span>© ${new Date().getFullYear()} PDF Master</span>
      <span>Local-first document tools</span>
    </div>
  `;
}

async function renderDashboard(root) {
  const docs = await listDocuments();
  const recent = docs.slice(0, 5);
  root.innerHTML = `
    <h1 class="page-title">Dashboard</h1>
    <p class="muted">Your local-first document workspace.</p>

    <div class="card-grid">
      <a class="card-link" href="#/editor"><h3>📝 Document Writer</h3><p>Write, format and export documents.</p></a>
      <a class="card-link" href="#/documents"><h3>📁 My Documents</h3><p>${docs.length} document(s) stored locally.</p></a>
      <a class="card-link" href="#/reader"><h3>📖 PDF Reader</h3><p>Open and read PDFs in-app.</p></a>
      <a class="card-link" href="#/txt"><h3>📄 TXT to PDF</h3><p>Convert text into a PDF.</p></a>
      <a class="card-link" href="#/image-to-pdf"><h3>🖼️ Images to PDF</h3><p>Combine images into one PDF.</p></a>
      <a class="card-link" href="#/pdf-to-image"><h3>🎨 PDF to Images</h3><p>Render pages as PNG/JPG.</p></a>
      <a class="card-link" href="#/merge"><h3>🔗 Merge PDF</h3><p>Combine multiple PDFs.</p></a>
      <a class="card-link" href="#/split"><h3>✂️ Split PDF</h3><p>Extract page ranges.</p></a>
      <a class="card-link" href="#/compress"><h3>🗜️ Compress PDF</h3><p>Optimize PDF structure.</p></a>
      <a class="card-link" href="#/rotate"><h3>🔄 Rotate PDF</h3><p>Rotate pages.</p></a>
      <a class="card-link" href="#/watermark"><h3>💧 Watermark</h3><p>Add text watermarks.</p></a>
      <a class="card-link" href="#/organize"><h3>📑 Organize PDF</h3><p>Reorder, delete, rotate pages.</p></a>
    </div>

    <section class="card" style="margin-top:24px;">
      <h2>Recent Documents</h2>
      ${recent.length ? `
        <table class="data-table">
          <thead><tr><th>Title</th><th>Updated</th><th></th></tr></thead>
          <tbody>
            ${recent.map(d => `
              <tr>
                <td>${escapeHTML(d.title)}</td>
                <td>${new Date(d.updatedAt).toLocaleString()}</td>
                <td><a class="btn btn--sm" href="#/editor/${d.id}">Open</a></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p class="muted">No documents yet. <a href="#/editor">Create one</a>.</p>'}
    </section>
    <div class="ad-slot" data-ad-position="dashboard-bottom"><span class="ad-label">Advertisement</span></div>
  `;
}

async function renderDocuments(root) {
  const docs = await listDocuments();
  root.innerHTML = `
    <h1 class="page-title">My Documents</h1>
    <div class="card">
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
        <input id="doc-search" class="input" placeholder="Search documents…" style="max-width:280px;">
        <select id="doc-filter" class="input" style="max-width:200px;">
          <option value="all">All</option>
          <option value="favourites">Favourites</option>
        </select>
        <button id="new-doc" class="btn btn--primary">+ New Document</button>
      </div>
      <div id="doc-list"></div>
    </div>
    <div class="ad-slot" data-ad-position="documents-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const listEl = root.querySelector('#doc-list');
  const searchEl = root.querySelector('#doc-search');
  const filterEl = root.querySelector('#doc-filter');

  root.querySelector('#new-doc').addEventListener('click', () => { location.hash = '#/editor'; });

  function paint() {
    const q = (searchEl.value || '').toLowerCase().trim();
    const f = filterEl.value;
    let items = docs.filter(d => {
      const matchQ = !q || d.title.toLowerCase().includes(q);
      const matchF = f === 'all' || (f === 'favourites' && d.favourite);
      return matchQ && matchF;
    });
    if (!items.length) {
      listEl.innerHTML = `<div class="empty-state">No documents found.</div>`;
      return;
    }
    listEl.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Title</th><th>Created</th><th>Updated</th><th></th></tr></thead>
        <tbody>
          ${items.map(d => `
            <tr>
              <td>${d.favourite ? '★ ' : ''}${escapeHTML(d.title)}</td>
              <td>${new Date(d.createdAt).toLocaleDateString()}</td>
              <td>${new Date(d.updatedAt).toLocaleString()}</td>
              <td>
                <a class="btn btn--sm" href="#/editor/${d.id}">Open</a>
                <button class="btn btn--sm" data-download-txt="${d.id}">Download TXT</button>
                <button class="btn btn--sm" data-download-pdf="${d.id}">Download PDF</button>
                <button class="btn btn--sm" data-rename="${d.id}">Rename</button>
                <button class="btn btn--sm" data-fav="${d.id}">${d.favourite ? 'Unfavourite' : 'Favourite'}</button>
                <button class="btn btn--danger btn--sm" data-del="${d.id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  listEl.addEventListener('click', async e => {
    const t = e.target.closest('[data-rename],[data-fav],[data-del],[data-download-txt],[data-download-pdf]');
    if (!t) return;
    const documentId = t.dataset.downloadTxt || t.dataset.downloadPdf;
    if (documentId) {
      const savedDoc = docs.find(item => item.id === documentId);
      if (!savedDoc) return;
      const content = document.createElement('div');
      content.innerHTML = savedDoc.content || '';
      if (t.dataset.downloadTxt) {
        downloadText(content.innerText, `${savedDoc.title || 'document'}.txt`);
      } else {
        exportAsPDF(savedDoc.title || 'document', content);
      }
      return;
    }

    const { updateDocument, removeDocument } = await import('./editor/document-manager.js');
    if (t.dataset.rename) {
      const d = docs.find(x => x.id === t.dataset.rename);
      const name = prompt('New title:', d.title);
      if (name) { d.title = name; await updateDocument(d); paint(); toast('Renamed.', 'success'); }
    } else if (t.dataset.fav) {
      const d = docs.find(x => x.id === t.dataset.fav);
      d.favourite = !d.favourite; await updateDocument(d); paint();
    } else if (t.dataset.del) {
      if (confirm('Delete this document?')) {
        await removeDocument(t.dataset.del);
        docs.splice(docs.findIndex(x => x.id === t.dataset.del), 1);
        paint();
      }
    }
  });

  searchEl.addEventListener('input', paint);
  filterEl.addEventListener('change', paint);
  paint();
}

function router() {
  const { route, params } = getRoute();
  const root = document.getElementById('view');
  renderSidebar();
  renderTopbar();
  const fn = ROUTES[route] || renderDashboard;
  try { fn(root, params[0]); }
  catch (err) { root.innerHTML = `<div class="error-state">Error: ${err.message}</div>`; }
  document.getElementById('sidebar').classList.remove('open');
}

window.addEventListener('hashchange', router);
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('pm_theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  initFooter();
  router();
});
