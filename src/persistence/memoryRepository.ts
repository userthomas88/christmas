import type { PersistedState } from '@/types';
import type { PersistenceAdapter, PhotoBlobs } from './types';

const state = new Map<string, PersistedState>();
const photos = new Map<string, { blob: Blob; thumb: Blob }>();

/** 禁用 IndexedDB（隐私模式 / 打不开）时的降级实现：仅本次会话有效 */
export const memoryRepository: PersistenceAdapter = {
  async load() {
    return state.get('state') ?? null;
  },
  async save(next: PersistedState) {
    state.set('state', next);
  },
  async clear() {
    state.clear();
    photos.clear();
  },
  async putPhoto(id: string, blob: Blob, thumb: Blob) {
    photos.set(id, { blob, thumb });
  },
  async getPhoto(id: string): Promise<PhotoBlobs | null> {
    return photos.get(id) ?? null;
  },
  async deletePhoto(id: string) {
    photos.delete(id);
  },
  async estimate() {
    return null;
  },
  isPersistent() {
    return false;
  },
};
