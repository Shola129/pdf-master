import { saveDocument, getDocument, getAllDocuments, deleteDocument } from '../database/indexeddb.js';
import { toast } from '../utils/notifications.js';

export async function createDocument(title = 'Untitled', content = '<p></p>') {
  const now = Date.now();
  const doc = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(now) + Math.random(),
    title,
    content,
    createdAt: now,
    updatedAt: now,
    favourite: false
  };
  await saveDocument(doc);
  return doc;
}

export async function updateDocument(doc) {
  doc.updatedAt = Date.now();
  return saveDocument(doc);
}

export async function loadDocument(id) {
  return getDocument(id);
}

export async function listDocuments() {
  const all = await getAllDocuments();
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function removeDocument(id) {
  await deleteDocument(id);
  toast('Document deleted.', 'success');
}

export async function renameDocument(doc, newTitle) {
  doc.title = newTitle;
  await updateDocument(doc);
  toast('Renamed.', 'success');
}

export async function toggleFavourite(doc) {
  doc.favourite = !doc.favourite;
  await updateDocument(doc);
  return doc.favourite;
}
