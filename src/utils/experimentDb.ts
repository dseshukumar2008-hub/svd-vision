export interface StoredImageRecord {
  id: string;
  name: string;
  src: string;
  blob?: Blob;
  mimeType?: string;
  dimensions: string;
  fileSize: string;
}

export interface SavedExperiment {
  id: string;
  imageId: string;
  name: string;
  rank: number;
  reconstructedDataUrl: string;
  reconstructionError: number;
  relativeError: number;
  mse: number;
  psnr: number;
  originalScalars: number;
  svdScalars: number;
  storageReductionPercent: number;
  createdAt: string;
}

export interface HydratedExperiment extends SavedExperiment {
  image: StoredImageRecord | null;
}

const DB_NAME = 'svd_vision_db';
const DB_VERSION = 1;
const STORE_IMAGES = 'images';
const STORE_EXPERIMENTS = 'experiments';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_IMAGES)) {
        db.createObjectStore(STORE_IMAGES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_EXPERIMENTS)) {
        const expStore = db.createObjectStore(STORE_EXPERIMENTS, { keyPath: 'id' });
        expStore.createIndex('imageId', 'imageId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export function buildImageId(name: string, dimensions: string, fileSize: string): string {
  return `${name}::${dimensions}::${fileSize}`;
}

export async function saveExperimentToDb(
  image: StoredImageRecord,
  experiment: SavedExperiment
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_IMAGES, STORE_EXPERIMENTS], 'readwrite');
    tx.objectStore(STORE_IMAGES).put(image);
    tx.objectStore(STORE_EXPERIMENTS).put(experiment);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save experiment (storage quota may be exceeded).'));
    };
  });
}

export async function loadAllExperimentsFromDb(): Promise<HydratedExperiment[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_IMAGES, STORE_EXPERIMENTS], 'readonly');
    const imagesReq = tx.objectStore(STORE_IMAGES).getAll();
    const expReq = tx.objectStore(STORE_EXPERIMENTS).getAll();

    tx.oncomplete = () => {
      const images = (imagesReq.result as StoredImageRecord[]) ?? [];
      const experiments = (expReq.result as SavedExperiment[]) ?? [];
      const imageMap = new Map(
        images.map((img) => {
          let resolvedSrc = img.src;
          if (img.blob instanceof Blob) {
            resolvedSrc = URL.createObjectURL(img.blob);
          } else if (resolvedSrc.startsWith('blob:')) {
            resolvedSrc = '';
          }
          return [img.id, { ...img, src: resolvedSrc }];
        })
      );

      const hydrated: HydratedExperiment[] = experiments
        .map((exp) => ({
          ...exp,
          image: imageMap.get(exp.imageId) ?? null,
        }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      db.close();
      resolve(hydrated);
    };

    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to load experiments from IndexedDB.'));
    };
  });
}

export async function deleteExperimentFromDb(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_EXPERIMENTS], 'readwrite');
    tx.objectStore(STORE_EXPERIMENTS).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete experiment.'));
    };
  });
}
