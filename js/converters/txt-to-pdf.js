import { readFileAsText } from '../utils/file-handler.js';
import { toast } from '../utils/notifications.js';

export function renderTxtToPdf(root) {
  root.innerHTML = `
    <h1 class="page-title">TXT to PDF</h1>
    <p class="muted">Turn plain text into a formatted PDF.</p>

    <div class="card">
      <div class="form-grid">
        <label class="field"><span>Upload .txt</span><input type="file" id="txt-file" accept=".txt,text/plain" class="input"></label>
        <label class="field"><span>Document title</span><input id="txt-title" class="input" value="My Document"></label>
        <label class="field"><span>Font family</span>
          <select id="txt-font" class="input">
            <option value="helvetica">Helvetica</option>
            <option value="times">Times</option>
            <option value="courier">Courier</option>
          </select>
        </label>
        <label class="field"><span>Font size</span><input id="txt-size" type="number" min="8" max="32" value="12" class="input"></label>
        <label class="field"><span>Text colour</span><input id="txt-color" type="color" value="#000000" class="input"></label>
        <label class="field"><span>Page size</span>
          <select id="txt-page" class="input">
            <option value="a4">A4</option>
            <option value="a5">A5</option>
            <option value="letter">Letter</option>
          </select>
        </label>
        <label class="field"><span>Orientation</span>
          <select id="txt-orient" class="input">
            <option value="p">Portrait</option>
            <option value="l">Landscape</option>
          </select>
        </label>
        <label class="field"><span>Margin (pt)</span><input id="txt-margin" type="number" min="0" max="100" value="40" class="input"></label>
        <label class="field"><span>Line spacing</span><input id="txt-line" type="number" min="1" max="3" step="0.1" value="1.5" class="input"></label>
      </div>
      <label class="field" style="margin-top:12px;"><span>Text</span>
        <textarea id="txt-content" class="input" rows="10" placeholder="Type or paste text…"></textarea>
      </label>
      <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
        <button id="txt-generate" class="btn btn--primary">Generate PDF</button>
        <button id="txt-download" class="btn" disabled>Download PDF</button>
        <button id="txt-print" class="btn" disabled>Print</button>
      </div>
    </div>
    <div class="ad-slot" data-ad-position="txt-bottom"><span class="ad-label">Advertisement</span></div>
  `;

  const fileInput = root.querySelector('#txt-file');
  const contentEl = root.querySelector('#txt-content');
  const generateBtn = root.querySelector('#txt-generate');
  const downloadBtn = root.querySelector('#txt-download');
  const printBtn = root.querySelector('#txt-print');

  let generatedPdf = null;

  fileInput.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      contentEl.value = await readFileAsText(file);
      root.querySelector('#txt-title').value = file.name.replace(/\.txt$/i, '');
      toast('File loaded.', 'success');
    } catch { toast('Could not read file.', 'error'); }
  });

  generateBtn.addEventListener('click', () => {
    const text = contentEl.value.trim();
    if (!text) { toast('Enter some text first.', 'error'); return; }

    const { jsPDF } = window.jspdf;
    const pageSize = root.querySelector('#txt-page').value;
    const orient = root.querySelector('#txt-orient').value;
    const fontSize = Number(root.querySelector('#txt-size').value) || 12;
    const fontFamily = root.querySelector('#txt-font').value;
    const color = root.querySelector('#txt-color').value;
    const margin = Number(root.querySelector('#txt-margin').value) || 40;
    const lineSpacing = Number(root.querySelector('#txt-line').value) || 1.5;
    const title = root.querySelector('#txt-title').value || 'document';

    const pdf = new jsPDF({ orientation: orient, unit: 'pt', format: pageSize });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const maxWidth = pageWidth - margin * 2;

    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(fontSize);
    const rgb = hexToRgb(color);
    pdf.setTextColor(rgb.r, rgb.g, rgb.b);

    const lines = pdf.splitTextToSize(text, maxWidth);
    const lineHeight = fontSize * lineSpacing;
    let y = margin + fontSize;

    lines.forEach(line => {
      if (y + lineHeight > pageHeight - margin) {
        pdf.addPage();
        y = margin + fontSize;
      }
      pdf.text(line, margin, y);
      y += lineHeight;
    });

    generatedPdf = pdf;
    downloadBtn.disabled = false;
    printBtn.disabled = false;
    toast(`PDF generated (${pdf.internal.getNumberOfPages()} page(s)).`, 'success');
  });

  downloadBtn.addEventListener('click', () => {
    if (!generatedPdf) return;
    const title = root.querySelector('#txt-title').value || 'document';
    generatedPdf.save(`${title}.pdf`);
  });

  printBtn.addEventListener('click', () => {
    if (!generatedPdf) return;
    generatedPdf.autoPrint();
    window.open(generatedPdf.output('bloburl'), '_blank');
  });
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16)
  };
}
