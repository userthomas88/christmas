import type { PersistedState } from '@/types';
import { openXmasDB } from './db';
import { memoryRepository } from './memoryRepository';
import type { PersistenceAdapter, PhotoBlobs } from './types';

/** IndexedDB 实现：状态与照片二进制分两个 store，改文案不重写图片 */
export const idbRepository: PersistenceAdapter = {
  async load() {
    const db = await openXmasDB();
    const record = await db.get('kv', 'state');
    return record?.value ?? null;
  },
  async save(state: PersistedState) {
    const db = await openXmasDB();
    await db.put('kv', { key: 'state', value: state });
  },
  async clear() {
    const db = await openXmasDB();
    const tx = db.transaction(['kv', 'photos'], 'readwrite');
    await Promise.all([tx.objectStore('kv').clear(), tx.objectStore('photos').clear(), tx.done]);
  },
  async putPhoto(id: string, blob: Blob, thumb: Blob) {
    const db = await openXmasDB();
    await db.put('photos', { id, blob, thumb, bytes: blob.size });
  },
  async getPhoto(id: string): Promise<PhotoBlobs | null> {
    const db = await openXmasDB();
    const record = await db.get('photos', id);
    return record ? { blob: record.blob, thumb: record.thumb } : null;
  },
  async deletePhoto(id: string) {
    const db = await openXmasDB();
    await db.delete('photos', id);
  },
  async estimate() {
    if (!navigator.storage?.estimate) return null;
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  },
  isPersistent() {
    return true;
  },
};

/** 启动时探测：IndexedDB 不可用则整体降级到内存实现 */
export async function resolveRepository(): Promise<{
  adapter: PersistenceAdapter;
  persistent: boolean;
}> {
  try {
    const db = await openXmasDB();
    await db.get('kv', 'state');
    return { adapter: idbRepository, persistent: true };
  } catch {
    return { adapter: memoryRepository, persistent: false };
  }
}

/** 尽量申请持久化配额（失败不影响功能） */
export async function requestPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* 忽略：部分浏览器不支持 */
  }
}
