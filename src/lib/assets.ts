export interface AssetRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  createdAt: string;
}

const DB_NAME = 'noodle-assets-db';
const STORE_NAME = 'assets';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function withStore<T>(mode: IDBTransactionMode, handler: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = handler(store);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function loadAssets(): Promise<AssetRecord[]> {
  const assets = await withStore<AssetRecord[]>('readonly', (store) => store.getAll());
  return [...assets].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function saveAsset(file: File): Promise<AssetRecord> {
  const dataUrl = await readFileAsDataUrl(file);
  return saveAssetData(file.name, file.type, dataUrl, file.size);
}

export async function saveAssetData(name: string, mimeType: string, dataUrl: string, size?: number): Promise<AssetRecord> {
  const asset: AssetRecord = {
    id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    mimeType,
    size: size ?? dataUrl.length,
    dataUrl,
    createdAt: new Date().toISOString(),
  };
  await withStore('readwrite', (store) => store.put(asset));
  return asset;
}

export async function saveAssetBytes(name: string, mimeType: string, bytes: Uint8Array): Promise<AssetRecord> {
  const blob = new Blob([bytes], { type: mimeType });
  const dataUrl = await readBlobAsDataUrl(blob);
  return saveAssetData(name, mimeType, dataUrl, bytes.byteLength);
}

export async function deleteAsset(id: string): Promise<void> {
  await withStore('readwrite', (store) => store.delete(id));
}
