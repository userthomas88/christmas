/** 全局领域类型：主题、挂件、照片、文案与持久化结构 */

export type ThemeId = 'classic' | 'ice' | 'champagne' | 'aurora';

export const ORNAMENT_KINDS = ['candy', 'bell', 'star', 'gift', 'holly', 'snowman'] as const;

export type OrnamentKind = (typeof ORNAMENT_KINDS)[number];

export function isOrnamentKind(value: unknown): value is OrnamentKind {
  return typeof value === 'string' && (ORNAMENT_KINDS as readonly string[]).includes(value);
}

/** 归一化坐标（0–1，相对树体容器） */
export interface Point {
  x: number;
  y: number;
}

export interface OrnamentPlacement extends Point {
  id: string;
  kind: OrnamentKind;
  /** 视觉旋转角度，仅影响观感 */
  rotation: number;
}

export interface PhotoMeta extends Point {
  id: string;
  name: string;
  width: number;
  height: number;
  /** 压缩后体积，用于配额提示 */
  bytes: number;
  createdAt: number;
}

export interface Copy {
  title: string;
  body: string;
  signature: string;
}

export type CopyField = keyof Copy;

/** 写入 IndexedDB 的全量结构（照片二进制单独存） */
export interface PersistedState {
  version: number;
  theme: ThemeId;
  lit: boolean;
  ornaments: OrnamentPlacement[];
  photos: PhotoMeta[];
  copy: Copy;
  photoIndex: number;
}
