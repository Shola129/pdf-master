import { createDocument, updateDocument, loadDocument } from './document-manager.js';
import { downloadText } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';
import { escapeHTML } from '../utils/validation.js';

export async function renderEditor(root, docId = null) {
  let doc = docId ? await loadDocument(docId) : null;
  let isNewDocument = !doc;
  if (!doc) doc = { title: 'Untitled', content: '<p></p>' };

  root.innerHTML = `
    <div class="editor-layout">
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <input id="doc-title" class="input" style="max-width:360px;" value="${escapeHTML(doc.title)}" aria-label="Document title">
        <button id="save-now" class="btn btn--primary">Save</button>
        <button id="export-pdf" class="btn">Export PDF</button>
        <button id="export-txt" class="btn">Export TXT</button>
        <button id="export-html" class="btn">Export HTML</button>
        <button id="print-doc" class="btn">Print</button>
      </div>
      <div class="editor-toolbar" id="editor-toolbar">
        <button data-cmd="bold" title="Bold"><b>B</b></button>
        <button data-cmd="italic" title="Italic"><i>I</i></button>
        <button data-cmd="underline" title="Underline"><u>U</u></button>
        <span class="sep"></span>
        <select id="font-family" aria-label="Font family">
          <option value="Arial">Arial</option>
          <option value="Georgia">Georgia</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Courier New">Courier New</option>
        </select>
        <select id="font-size" aria-label="Font size">
          ${[10,12,14,16,18,24,32].map(s => `<option value="${s}" ${s===14?'selected':''}>${s}px</option>`).join('')}
        </select>
        <input type="color" id="forecolor" value="#000000" title="Text colour">
        <input type="color" id="hilite" value="#ffff00" title="Highlight">
        <span class="sep"></span>
        <button data-block="H1">H1</button>
        <button data-block="H2">H2</button>
        <button data-block="H3">H3</button>
        <button data-block="P">¶</button>
        <span class="sep"></span>
        <button data-cmd="justifyLeft" title="Align left">⇤</button>
        <button data-cmd="justifyCenter" title="Center">↔</button>
        <button data-cmd="justifyRight" title="Right">⇥</button>
        <span class="sep"></span>
        <button data-cmd="insertUnorderedList" title="Bullet list">•</button>
        <button data-cmd="insertOrderedList" title="Numbered list">1.</button>
        <span class="sep"></span>
        <button id="insert-link" title="Insert link">🔗</button>
        <button id="insert-img" title="Insert image">🖼️</button>
        <button id="insert-table" title="Insert table">▦</button>
        <button id="page-break" title="Page break">⎯</button>
        <span class="sep"></span>
        <button data-cmd="undo" title="Undo">↶</button>
        <button data-cmd="redo" title="Redo">↷</button>
        <input type="file" id="image-input" accept="image/*" hidden>
      </div>
      <div id="editor-canvas" class="editor-canvas" contenteditable="true" spellcheck="true"></div>
      <div class="editor-status">
        <span id="word-count">0 words · 0 characters</span>
        <span id="save-indicator" class="${isNewDocument ? 'unsaved' : 'saved'}">${isNewDocument ? 'Not saved' : 'Saved'}</span>
      </div>
    </div>
    <div class="ad-slot" data-ad-position="editor-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const canvas = root.querySelector('#editor-canvas');
  const titleInput = root.querySelector('#doc-title');
  const status = root.querySelector('#save-indicator');
  const wordCount = root.querySelector('#word-count');
  const saveButton = root.querySelector('#save-now');

  canvas.innerHTML = doc.content || '<p></p>';

  let editVersion = 0;
  let isSaving = false;
  function updateCounts() {
    const text = canvas.innerText || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    wordCount.textContent = `${words} words · ${text.length} characters`;
  }

  function markUnsaved() {
    editVersion++;
    status.textContent = 'Unsaved changes';
    status.className = 'unsaved';
  }

  updateCounts();

  canvas.addEventListener('input', () => {
    updateCounts();
    markUnsaved();
  });
  titleInput.addEventListener('input', markUnsaved);

  async function saveNow() {
    if (isSaving) return;
    const savedVersion = editVersion;
    const updatedDoc = {
      ...doc,
      title: titleInput.value.trim() || 'Untitled',
      content: canvas.innerHTML
    };
    isSaving = true;
    saveButton.disabled = true;
    status.textContent = 'Saving…';
    status.className = 'saving';

    try {
      doc = isNewDocument
        ? await createDocument(updatedDoc.title, updatedDoc.content)
        : await updateDocument(updatedDoc);
      isNewDocument = false;
      if (savedVersion === editVersion) {
        status.textContent = 'Saved';
        status.className = 'saved';
      } else {
        status.textContent = 'Unsaved changes';
        status.className = 'unsaved';
      }
    } catch (err) {
      status.textContent = 'Save failed';
      status.className = 'failed';
      toast('Save failed: ' + err.message, 'error');
    } finally {
      isSaving = false;
      saveButton.disabled = false;
    }
  }

  saveButton.addEventListener('click', saveNow);

  // Formatting commands
  root.querySelectorAll('[data-cmd]').forEach(btn =>
    btn.addEventListener('click', () => {
      canvas.focus();
      document.execCommand(btn.dataset.cmd, false, null);
    })
  );
  root.querySelectorAll('[data-block]').forEach(btn =>
    btn.addEventListener('click', () => {
      canvas.focus();
      document.execCommand('formatBlock', false, btn.dataset.block);
    })
  );
  root.querySelector('#font-family').addEventListener('change', e => {
    canvas.focus();
    document.execCommand('fontName', false, e.target.value);
  });
  root.querySelector('#font-size').addEventListener('change', e => {
    canvas.focus();
    document.execCommand('fontSize', false, '7');
    // Apply px size with a style wrapper (browsers only support 1-7 via execCommand)
    const sel = window.getSelection();
    if (sel.rangeCount) {
      const span = document.createElement('span');
      span.style.fontSize = e.target.value + 'px';
      const range = sel.getRangeAt(0);
      range.surroundContents(span);
    }
  });
  root.querySelector('#forecolor').addEventListener('input', e => {
    canvas.focus();
    document.execCommand('foreColor', false, e.target.value);
  });
  root.querySelector('#hilite').addEventListener('input', e => {
    canvas.focus();
    document.execCommand('hiliteColor', false, e.target.value);
  });

  root.querySelector('#insert-link').addEventListener('click', () => {
    const url = prompt('Enter URL:', 'https://');
    if (url) { canvas.focus(); document.execCommand('createLink', false, url); }
  });

  root.querySelector('#insert-img').addEventListener('click', () => root.querySelector('#image-input').click());
  root.querySelector('#image-input').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      canvas.focus();
      document.execCommand('insertImage', false, reader.result);
      updateCounts();
    };
    reader.readAsDataURL(file);
  });

  root.querySelector('#insert-table').addEventListener('click', () => {
    const rows = parseInt(prompt('Rows?', '3') || '3');
    const cols = parseInt(prompt('Columns?', '3') || '3');
    if (!rows || !cols) return;
    const html = `<table><thead><tr>${Array(cols).fill('<th>Header</th>').join('')}</tr></thead><tbody>${
      Array(rows).fill(`<tr>${Array(cols).fill('<td></td>').join('')}</tr>`).join('')
    }</tbody></table><p></p>`;
    canvas.focus();
    document.execCommand('insertHTML', false, html);
    updateCounts();
  });

  root.querySelector('#page-break').addEventListener('click', () => {
    canvas.focus();
    document.execCommand('insertHTML', false, '<hr class="pagebreak"><p></p>');
    updateCounts();
  });

  // Export handlers
  root.querySelector('#export-txt').addEventListener('click', () => {
    const text = canvas.innerText;
    downloadText(text, `${titleInput.value.trim() || 'document'}.txt`);
    toast('TXT downloaded.', 'success');
  });

  root.querySelector('#export-html').addEventListener('click', () => {
    const title = titleInput.value.trim() || 'Untitled';
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHTML(title)}</title></head><body>${canvas.innerHTML}</body></html>`;
    downloadText(html, `${title}.html`, 'text/html');
    toast('HTML downloaded.', 'success');
  });

  root.querySelector('#export-pdf').addEventListener('click', () => {
    exportAsPDF(titleInput.value.trim() || 'document', canvas);
  });

  root.querySelector('#print-doc').addEventListener('click', () => {
    const title = titleInput.value.trim() || 'Untitled';
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>${escapeHTML(title)}</title></head><body>${canvas.innerHTML}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
  });
}

export function exportAsPDF(title, canvas) {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF('p', 'pt', 'a4');
  const margin = 40;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const maxWidth = pageWidth - margin * 2;

  const plainText = canvas.innerText;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(12);

  const lines = pdf.splitTextToSize(plainText, maxWidth);
  let y = margin + 20;
  const lineHeight = 16;

  lines.forEach(line => {
    if (y + lineHeight > pageHeight - margin) {
      pdf.addPage();
      y = margin + 20;
    }
    pdf.text(line, margin, y);
    y += lineHeight;
  });

  pdf.save(`${title || 'document'}.pdf`);
  toast('PDF downloaded.', 'success');
}
