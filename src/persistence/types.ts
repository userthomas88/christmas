import type { PersistedState } from '@/types';

export interface PhotoBlobs {
  blob: Blob;
  thumb: Blob;
}

/** 持久化层唯一对外契约：IndexedDB 与内存实现同签名 */
export interface PersistenceAdapter {
  load(): Promise<PersistedState | null>;
  save(state: PersistedState): Promise<void>;
  clear(): Promise<void>;
  putPhoto(id: string, blob: Blob, thumb: Blob): Promise<void>;
  getPhoto(id: string): Promise<PhotoBlobs | null>;
  deletePhoto(id: string): Promise<void>;
  estimate(): Promise<{ usage: number; quota: number } | null>;
  /** 内存实现返回 false，用于触发「刷新后会还原」提示 */
  isPersistent(): boolean;
}
