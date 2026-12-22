export const QUOTA_MESSAGE = '本地空间不足，请先删除一些照片';

export class StorageFullError extends Error {
  constructor() {
    super(QUOTA_MESSAGE);
    this.name = 'StorageFullError';
  }
}

/**
 * 写入前预检：usage + bytes 超过配额 92% 就提前失败，
 * 避免塞满浏览器配额；拿不到 estimate 时跳过（仍有 QuotaExceededError 兜底）。
 */
export async function assertEnoughSpace(bytes: number): Promise<void> {
  if (bytes <= 0) return;
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (!estimate || !estimate.quota) return;
    const usage = estimate.usage ?? 0;
    if (usage + bytes > estimate.quota * 0.92) throw new StorageFullError();
  } catch (error) {
    if (error instanceof StorageFullError) throw error;
    /* estimate 不可用：继续尝试写入 */
  }
}

export function isQuotaError(error: unknown): boolean {
  if (error instanceof StorageFullError) return true;
  if (typeof DOMException !== 'undefined' && error instanceof DOMException) {
    return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

export function describeStorageError(error: unknown): string {
  if (isQuotaError(error)) return QUOTA_MESSAGE;
  if (error instanceof Error && error.message) return error.message;
  return '操作失败，请重试';
}
