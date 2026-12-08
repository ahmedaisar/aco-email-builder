import type { TEditorConfiguration } from '../editor/core';

export type SavedTemplate = {
  id: string;
  name: string;
  document: TEditorConfiguration;
  createdAt: string;
  updatedAt: string;
};

const DB_NAME = 'aco-email-builder';
const STORE_NAME = 'templates';
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser does not support local template storage.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open template storage.'));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const request = action(transaction.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Template storage request failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Template storage transaction failed.'));
    transaction.oncomplete = () => db.close();
  });
}

export async function listTemplates(): Promise<SavedTemplate[]> {
  const templates = await withStore<SavedTemplate[]>('readonly', (store) => store.getAll());
  return templates.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getTemplate(id: string): Promise<SavedTemplate | undefined> {
  return withStore<SavedTemplate | undefined>('readonly', (store) => store.get(id));
}

export async function saveTemplate(
  name: string,
  document: TEditorConfiguration,
  id?: string | null,
): Promise<SavedTemplate> {
  const existing = id ? await getTemplate(id) : undefined;
  const now = new Date().toISOString();
  const template: SavedTemplate = {
    id: existing?.id ?? crypto.randomUUID(),
    name: name.trim(),
    document,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await withStore<IDBValidKey>('readwrite', (store) => store.put(template));
  window.dispatchEvent(new Event('saved-templates-updated'));
  return template;
}

export async function deleteTemplate(id: string): Promise<void> {
  await withStore<undefined>('readwrite', (store) => store.delete(id));
  window.dispatchEvent(new Event('saved-templates-updated'));
}
