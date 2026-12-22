import { COMPRESS_MAX_SIDE, JPEG_QUALITY, THUMB_MAX_SIDE } from '@/types/limits';

export interface CompressedImage {
  blob: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

function fitWithin(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function render(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('当前浏览器不支持图片处理');
  // PNG 透明区域铺白，避免 JPEG 编码后变黑
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('图片编码失败'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/** 优先 createImageBitmap；iOS Safari 上不可用时回退 <img> 解码 */
async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      /* 回退到 <img> */
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.decoding = 'async';
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('无法读取这张图片'));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** 解码 → 长边 800 → JPEG 0.8；同时产出 240px 缩略图供树与回顾区使用 */
export async function compressImage(file: File): Promise<CompressedImage> {
  const decoded = await decode(file);
  try {
    if (!decoded.width || !decoded.height) throw new Error('无法读取这张图片');
    const full = fitWithin(decoded.width, decoded.height, COMPRESS_MAX_SIDE);
    const thumb = fitWithin(decoded.width, decoded.height, THUMB_MAX_SIDE);
    const fullCanvas = render(decoded.source, full.width, full.height);
    const thumbCanvas = render(decoded.source, thumb.width, thumb.height);
    const [blob, thumbBlob] = await Promise.all([
      encode(fullCanvas, JPEG_QUALITY),
      encode(thumbCanvas, JPEG_QUALITY),
    ]);
    return { blob, thumb: thumbBlob, width: full.width, height: full.height };
  } finally {
    decoded.release();
  }
}
