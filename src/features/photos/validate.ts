import { MAX_FILE_BYTES } from '@/types/limits';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ACCEPTED_EXTENSION = /\.(jpe?g|png|webp)$/i;

export type FileCheck = { ok: true } | { ok: false; reason: string };

/** 类型白名单 + 10MB 上限；解码可用性在 compress 阶段兜底 */
export function validatePhotoFile(file: File): FileCheck {
  if (!ACCEPTED_TYPES.has(file.type) && !ACCEPTED_EXTENSION.test(file.name)) {
    return { ok: false, reason: '仅支持 JPG / PNG / WebP' };
  }
  if (file.size === 0) {
    return { ok: false, reason: '文件为空' };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, reason: '这张图太大了' };
  }
  return { ok: true };
}
