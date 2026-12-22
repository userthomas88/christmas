export interface PhotoUrls {
  thumb: string;
  full: string;
}

/** id → objectURL 缓存；上限 40 条，超出按插入顺序淘汰 */
const cache = new Map<string, PhotoUrls>();
const MAX_ENTRIES = 40;

export function registerPhotoUrls(id: string, blob: Blob, thumb: Blob): PhotoUrls {
  const existing = cache.get(id);
  if (existing) return existing;
  const urls: PhotoUrls = {
    thumb: URL.createObjectURL(thumb),
    full: URL.createObjectURL(blob),
  };
  cache.set(id, urls);
  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (!oldest.done) releasePhotoUrls(oldest.value);
  }
  return urls;
}

export function getPhotoUrls(id: string): PhotoUrls | undefined {
  return cache.get(id);
}

export function releasePhotoUrls(id: string): void {
  const urls = cache.get(id);
  if (!urls) return;
  URL.revokeObjectURL(urls.thumb);
  URL.revokeObjectURL(urls.full);
  cache.delete(id);
}

export function revokeAllPhotoUrls(): void {
  cache.forEach((urls) => {
    URL.revokeObjectURL(urls.thumb);
    URL.revokeObjectURL(urls.full);
  });
  cache.clear();
}
