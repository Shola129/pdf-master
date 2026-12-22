export function isValidPDF(file) {
  return file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
}
export function isValidImage(file) {
  return file && /^image\/(jpeg|png|webp|jpg)$/.test(file.type);
}
export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B','KB','MB','GB'];
  let i = 0; let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(1)} ${units[i]}`;
}
export function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
