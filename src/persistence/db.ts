import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { PersistedState } from '@/types';

export interface StoredPhoto {
  id: string;
  blob: Blob;
  thumb: Blob;
  bytes: number;
}

interface XmasDB extends DBSchema {
  kv: { key: string; value: { key: string; value: PersistedState } };
  photos: { key: string; value: StoredPhoto };
}

export const DB_NAME = 'christmas';
export const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<XmasDB>> | null = null;

export function openXmasDB(): Promise<IDBPDatabase<XmasDB>> {
  if (!dbPromise) {
    dbPromise = openDB<XmasDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'id' });
        }
      },
    }).catch((error: unknown) => {
      // 打开失败不缓存 rejected promise，后续调用可重试
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
