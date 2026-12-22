import { create } from 'zustand';
import { DEFAULT_COPY } from '@/features/copy/defaults';
import { compressImage } from '@/features/photos/compress';
import { nextIndexAfterRemove, wrapIndex } from '@/features/photos/indexing';
import { usePhotoUrlStore } from '@/features/photos/photoUrlStore';
import { validatePhotoFile } from '@/features/photos/validate';
import { clampToCrown } from '@/features/tree/crown';
import { placeItem, rotationFor } from '@/features/tree/placement';
import { uid } from '@/lib/id';
import { CURRENT_VERSION, migrate } from '@/persistence/migrate';
import { applyDocumentTheme, readPrefs, writePrefs, clearPrefs } from '@/persistence/prefs';
import { assertEnoughSpace, describeStorageError } from '@/persistence/quota';
import { requestPersistentStorage, resolveRepository } from '@/persistence/repository';
import type { PersistenceAdapter } from '@/persistence/types';
import type {
  Copy,
  CopyField,
  OrnamentKind,
  OrnamentPlacement,
  PersistedState,
  PhotoMeta,
  ThemeId,
} from '@/types';
import {
  COPY_LABEL,
  LIGHT_TOGGLE_THROTTLE_MS,
  LIMITS,
  MAX_ORNAMENTS,
  MAX_PHOTOS,
  MAX_TREE_PHOTOS,
  SAVE_DEBOUNCE_MS,
} from '@/types/limits';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

interface XmasStore {
  hydrated: boolean;
  storageBlocked: boolean;
  uploading: boolean;
  theme: ThemeId;
  lit: boolean;
  ornaments: OrnamentPlacement[];
  photos: PhotoMeta[];
  copy: Copy;
  photoIndex: number;
  lightboxOpen: boolean;
  selectedOrnamentId: string | null;
  toast: ToastMessage | null;

  hydrate: () => Promise<void>;
  toggleLights: () => void;
  setTheme: (theme: ThemeId) => void;
  addOrnament: (kind: OrnamentKind) => void;
  removeOrnament: (id: string) => void;
  moveOrnament: (id: string, x: number, y: number) => void;
  selectOrnament: (id: string | null) => void;
  addPhotos: (files: File[]) => Promise<void>;
  removePhoto: (id: string) => Promise<void>;
  openLightbox: (index: number) => void;
  closeLightbox: () => void;
  stepPhoto: (delta: 1 | -1) => void;
  updateCopy: (field: CopyField, value: string) => void;
  resetCopy: () => void;
  resetAll: () => Promise<void>;
  dismissToast: () => void;
}

const initialPrefs = typeof window === 'undefined' ? null : readPrefs();

let adapter: PersistenceAdapter | null = null;
let hydrating = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let toastSeq = 0;
let lastToggleAt = 0;

function snapshot(state: XmasStore): PersistedState {
  return {
    version: CURRENT_VERSION,
    theme: state.theme,
    lit: state.lit,
    ornaments: state.ornaments,
    photos: state.photos,
    copy: state.copy,
    photoIndex: state.photoIndex,
  };
}

function scheduleSave(): void {
  if (!adapter) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const repo = adapter;
    if (!repo) return;
    void repo.save(snapshot(useTreeStore.getState())).catch((error: unknown) => {
      showToast(`保存失败：${describeStorageError(error)}`, 'error');
    });
  }, SAVE_DEBOUNCE_MS);
}

function showToast(text: string, tone: ToastMessage['tone'] = 'info'): void {
  toastSeq += 1;
  const toast: ToastMessage = { id: toastSeq, text, tone };
  useTreeStore.setState({ toast });
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const current = useTreeStore.getState().toast;
    if (current && current.id === toast.id) useTreeStore.setState({ toast: null });
  }, 3800);
}

function persistPrefs(theme: ThemeId, lit: boolean, silent = false): void {
  writePrefs({ theme, lit });
  applyDocumentTheme(theme, lit, silent);
}

export const useTreeStore = create<XmasStore>((set, get) => ({
  hydrated: false,
  storageBlocked: false,
  uploading: false,
  theme: initialPrefs?.theme ?? 'classic',
  lit: initialPrefs?.lit ?? false,
  ornaments: [],
  photos: [],
  copy: { ...DEFAULT_COPY },
  photoIndex: 0,
  lightboxOpen: false,
  selectedOrnamentId: null,
  toast: null,

  async hydrate() {
    // StrictMode 下 effect 会执行两次，用模块级标记避免重复读库
    if (get().hydrated || hydrating) return;
    hydrating = true;
    try {
      const { adapter: repo, persistent } = await resolveRepository();
      adapter = repo;
      if (persistent) void requestPersistentStorage();

      const saved = await repo.load().catch(() => null);
      const restored = migrate(saved);

      if (restored) {
        set({
          theme: restored.theme,
          lit: restored.lit,
          ornaments: restored.ornaments,
          photos: restored.photos,
          copy: restored.copy,
          photoIndex: restored.photoIndex,
          hydrated: true,
          storageBlocked: !persistent,
        });
      } else {
        set({ hydrated: true, storageBlocked: !persistent });
      }

      // 以库内数据为准静默纠偏首屏预热缓存
      persistPrefs(get().theme, get().lit, Boolean(restored));

      const photos = get().photos;
      await Promise.all(
        photos.map(async (photo) => {
          const blobs = await repo.getPhoto(photo.id).catch(() => null);
          if (blobs) usePhotoUrlStore.getState().add(photo.id, blobs);
        }),
      );
    } finally {
      hydrating = false;
    }
  },

  toggleLights() {
    const now = Date.now();
    // 800ms 内重复点击直接忽略（不翻转状态），从根上避免动画叠加
    if (now - lastToggleAt < LIGHT_TOGGLE_THROTTLE_MS) return;
    lastToggleAt = now;
    const lit = !get().lit;
    set({ lit });
    persistPrefs(get().theme, lit);
    scheduleSave();
  },

  setTheme(theme) {
    if (get().theme === theme) return;
    set({ theme });
    persistPrefs(theme, get().lit);
    scheduleSave();
  },

  addOrnament(kind) {
    const { ornaments, photos } = get();
    if (ornaments.length >= MAX_ORNAMENTS) {
      showToast('树上已经很热闹啦，先取下几个装饰吧', 'error');
      return;
    }
    const existing = [...ornaments, ...photos.slice(0, MAX_TREE_PHOTOS)].map(({ x, y }) => ({ x, y }));
    const id = uid();
    const point = placeItem(existing, id);
    const placement: OrnamentPlacement = { id, kind, rotation: rotationFor(id), ...point };
    set({ ornaments: [...ornaments, placement], selectedOrnamentId: id });
    scheduleSave();
  },

  removeOrnament(id) {
    const { ornaments, selectedOrnamentId } = get();
    set({
      ornaments: ornaments.filter((item) => item.id !== id),
      selectedOrnamentId: selectedOrnamentId === id ? null : selectedOrnamentId,
    });
    scheduleSave();
  },

  moveOrnament(id, x, y) {
    const point = clampToCrown({ x, y });
    set({
      ornaments: get().ornaments.map((item) => (item.id === id ? { ...item, ...point } : item)),
    });
    scheduleSave();
  },

  selectOrnament(id) {
    set({ selectedOrnamentId: id });
  },

  async addPhotos(files) {
    if (!files.length || get().uploading) return;
    const current = get().photos;
    const room = MAX_PHOTOS - current.length;
    if (room <= 0) {
      showToast(`最多保存 ${MAX_PHOTOS} 张照片，先删掉一些再传吧`, 'error');
      return;
    }

    const notices: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      if (accepted.length >= room) {
        notices.push(`最多保存 ${MAX_PHOTOS} 张，多余的没有加入`);
        break;
      }
      const check = validatePhotoFile(file);
      if (!check.ok) {
        notices.push(`${file.name}：${check.reason}`);
        continue;
      }
      accepted.push(file);
    }
    if (!accepted.length) {
      showToast(notices.join('；') || '没有可用的照片', 'error');
      return;
    }

    set({ uploading: true });
    const writtenIds: string[] = [];
    try {
      const repo = adapter;
      if (!repo) throw new Error('存储尚未就绪，请稍后再试');

      const prepared: { file: File; blob: Blob; thumb: Blob; width: number; height: number }[] = [];
      let totalBytes = 0;
      // 串行压缩，避免低端机同时解码多张大图
      for (const file of accepted) {
        try {
          const compressed = await compressImage(file);
          totalBytes += compressed.blob.size;
          prepared.push({ file, ...compressed });
        } catch {
          notices.push(`${file.name}：无法读取这张图片`);
        }
      }
      if (!prepared.length) throw new Error(notices.join('；') || '没有可用的照片');

      await assertEnoughSpace(totalBytes);

      const existing = [...get().ornaments, ...current.slice(0, MAX_TREE_PHOTOS)].map(({ x, y }) => ({
        x,
        y,
      }));
      const added: PhotoMeta[] = [];
      for (const item of prepared) {
        const id = uid();
        await repo.putPhoto(id, item.blob, item.thumb);
        writtenIds.push(id);
        const point = placeItem([...existing, ...added], id);
        added.push({
          id,
          name: item.file.name,
          width: item.width,
          height: item.height,
          bytes: item.blob.size,
          createdAt: Date.now(),
          ...point,
        });
        usePhotoUrlStore.getState().add(id, { blob: item.blob, thumb: item.thumb });
      }

      set({ photos: [...current, ...added] });
      scheduleSave();
      showToast([`已挂上 ${added.length} 张照片`, ...notices].join('；'), 'info');
    } catch (error) {
      // 照片类写入失败必须回滚，不允许静默丢失（F4）
      for (const id of writtenIds) {
        await adapter?.deletePhoto(id).catch(() => undefined);
        usePhotoUrlStore.getState().remove(id);
      }
      set({ photos: current });
      showToast(describeStorageError(error), 'error');
    } finally {
      set({ uploading: false });
    }
  },

  async removePhoto(id) {
    const state = get();
    const index = state.photos.findIndex((photo) => photo.id === id);
    if (index < 0) return;
    const next = state.photos.filter((photo) => photo.id !== id);
    const nextIndex = nextIndexAfterRemove(state.photoIndex, index, next.length);
    const previousPhotos = state.photos;
    const previousIndex = state.photoIndex;

    set({
      photos: next,
      photoIndex: nextIndex,
      lightboxOpen: next.length > 0 && state.lightboxOpen,
    });
    usePhotoUrlStore.getState().remove(id);

    try {
      const repo = adapter;
      if (!repo) throw new Error('存储尚未就绪，请稍后再试');
      await repo.deletePhoto(id);
      scheduleSave();
      showToast('已移除这张照片', 'info');
    } catch (error) {
      set({ photos: previousPhotos, photoIndex: previousIndex });
      const blobs = await adapter?.getPhoto(id).catch(() => null);
      if (blobs) usePhotoUrlStore.getState().add(id, blobs);
      showToast(describeStorageError(error), 'error');
    }
  },

  openLightbox(index) {
    const { photos } = get();
    if (!photos.length) return;
    set({
      lightboxOpen: true,
      photoIndex: Math.min(Math.max(index, 0), photos.length - 1),
      selectedOrnamentId: null,
    });
  },

  closeLightbox() {
    set({ lightboxOpen: false });
    scheduleSave();
  },

  stepPhoto(delta) {
    const { photos, photoIndex } = get();
    if (photos.length <= 1) return;
    set({ photoIndex: wrapIndex(photoIndex + delta, photos.length) });
  },

  updateCopy(field, value) {
    const limit = LIMITS[field];
    const cleaned = value.slice(0, limit).replace(/\s+$/u, '');
    if (!cleaned.trim()) {
      set({ copy: { ...get().copy, [field]: DEFAULT_COPY[field] } });
      showToast(`${COPY_LABEL[field]}不能为空，已恢复默认`, 'error');
    } else {
      if (value.length > limit) showToast(`${COPY_LABEL[field]}最多 ${limit} 字，已截断`, 'error');
      set({ copy: { ...get().copy, [field]: cleaned } });
    }
    scheduleSave();
  },

  resetCopy() {
    set({ copy: { ...DEFAULT_COPY } });
    scheduleSave();
    showToast('已恢复默认文案');
  },

  async resetAll() {
    try {
      await adapter?.clear();
    } catch {
      /* 清库失败时仍重置内存，避免界面卡在旧状态 */
    }
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    usePhotoUrlStore.getState().reset();
    clearPrefs();
    lastToggleAt = 0;
    set({
      theme: 'classic',
      lit: false,
      ornaments: [],
      photos: [],
      copy: { ...DEFAULT_COPY },
      photoIndex: 0,
      lightboxOpen: false,
      selectedOrnamentId: null,
      uploading: false,
    });
    persistPrefs('classic', false);
    showToast('已经回到最初的样子');
  },

  dismissToast() {
    set({ toast: null });
  },
}));
