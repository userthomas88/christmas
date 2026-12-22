import { create } from 'zustand';
import type { PhotoBlobs } from '@/persistence/types';
import type { PhotoUrls } from './objectUrlCache';
import { registerPhotoUrls, releasePhotoUrls, revokeAllPhotoUrls } from './objectUrlCache';

interface PhotoUrlState {
  urls: Record<string, PhotoUrls>;
  add: (id: string, blobs: PhotoBlobs) => void;
  remove: (id: string) => void;
  reset: () => void;
}

/** 仅存放 objectURL 的视图缓存，持久化数据仍在主 store */
export const usePhotoUrlStore = create<PhotoUrlState>((set) => ({
  urls: {},
  add: (id, blobs) => {
    const urls = registerPhotoUrls(id, blobs.blob, blobs.thumb);
    set((state) => ({ urls: { ...state.urls, [id]: urls } }));
  },
  remove: (id) => {
    releasePhotoUrls(id);
    set((state) => {
      const next = { ...state.urls };
      delete next[id];
      return { urls: next };
    });
  },
  reset: () => {
    revokeAllPhotoUrls();
    set({ urls: {} });
  },
}));
