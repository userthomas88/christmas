import { DEFAULT_COPY } from '@/features/copy/defaults';
import { isThemeId } from '@/features/theme/themes';
import type { Copy, OrnamentPlacement, PersistedState, PhotoMeta } from '@/types';
import { isOrnamentKind } from '@/types';
import { LIMITS, MAX_ORNAMENTS, MAX_PHOTOS } from '@/types/limits';

/** PersistedState 结构版本，与 IndexedDB 的 DB_VERSION 相互独立 */
export const CURRENT_VERSION = 1;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function text(value: unknown, fallback: string, max: number): string {
  if (typeof value !== 'string') return fallback;
  const sliced = value.slice(0, max);
  return sliced.trim() ? sliced : fallback;
}

function readPoint(source: Record<string, unknown>): { x: number; y: number } | null {
  const x = source.x;
  const y = source.y;
  if (typeof x !== 'number' || typeof y !== 'number') return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x: clamp01(x), y: clamp01(y) };
}

function normalizeOrnaments(value: unknown): OrnamentPlacement[] {
  if (!Array.isArray(value)) return [];
  const result: OrnamentPlacement[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const point = readPoint(record);
    if (!point || typeof record.id !== 'string' || !isOrnamentKind(record.kind)) continue;
    result.push({
      id: record.id,
      kind: record.kind,
      rotation: finite(record.rotation, 0),
      ...point,
    });
    if (result.length >= MAX_ORNAMENTS) break;
  }
  return result;
}

function normalizePhotos(value: unknown): PhotoMeta[] {
  if (!Array.isArray(value)) return [];
  const result: PhotoMeta[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const point = readPoint(record);
    if (!point || typeof record.id !== 'string') continue;
    result.push({
      id: record.id,
      name: typeof record.name === 'string' ? record.name : '照片',
      width: Math.max(1, Math.round(finite(record.width, 1))),
      height: Math.max(1, Math.round(finite(record.height, 1))),
      bytes: Math.max(0, Math.round(finite(record.bytes, 0))),
      createdAt: finite(record.createdAt, Date.now()),
      ...point,
    });
    if (result.length >= MAX_PHOTOS) break;
  }
  return result;
}

function normalizeCopy(value: unknown): Copy {
  if (!value || typeof value !== 'object') return { ...DEFAULT_COPY };
  const record = value as Record<string, unknown>;
  return {
    title: text(record.title, DEFAULT_COPY.title, LIMITS.title),
    body: text(record.body, DEFAULT_COPY.body, LIMITS.body),
    signature: text(record.signature, DEFAULT_COPY.signature, LIMITS.signature),
  };
}

function normalize(data: Record<string, unknown>): PersistedState {
  const photos = normalizePhotos(data.photos);
  const index = Math.round(finite(data.photoIndex, 0));
  return {
    version: CURRENT_VERSION,
    theme: isThemeId(data.theme) ? data.theme : 'classic',
    lit: data.lit === true,
    ornaments: normalizeOrnaments(data.ornaments),
    photos,
    copy: normalizeCopy(data.copy),
    photoIndex: photos.length === 0 ? 0 : Math.min(Math.max(index, 0), photos.length - 1),
  };
}

/**
 * 版本迁移入口：v1 只需规范化，未来加版本时在此追加 v1 → v2 的转换。
 * 无法识别的数据返回 null，由调用方走默认值。
 */
export function migrate(raw: unknown): PersistedState | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const version = finite(data.version, CURRENT_VERSION);
  if (version > CURRENT_VERSION) return null;
  return normalize(data);
}
