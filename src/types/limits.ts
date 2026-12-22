/** 所有会随需求调整的数字集中在此，组件与逻辑不写字面量 */

export const LIMITS = {
  title: 30,
  body: 300,
  signature: 20,
} as const;

/** 装饰上限（架构建议从 30 下调到 20） */
export const MAX_ORNAMENTS = 20;

/** 树上最多同时挂的照片数 */
export const MAX_TREE_PHOTOS = 12;

/** 回顾区最多保存的照片数 */
export const MAX_PHOTOS = 30;

/** 单张原始文件上限 10MB */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** 灯串点亮动画时长与连点节流窗口 */
export const LIGHT_ANIMATION_MS = 800;
export const LIGHT_TOGGLE_THROTTLE_MS = 800;

/** 压缩参数：长边 800 / JPEG 0.8；缩略图长边 240 */
export const COMPRESS_MAX_SIDE = 800;
export const THUMB_MAX_SIDE = 240;
export const JPEG_QUALITY = 0.8;

/** 写库防抖 */
export const SAVE_DEBOUNCE_MS = 300;

export const COPY_LABEL: Record<keyof typeof LIMITS, string> = {
  title: '标题',
  body: '祝福正文',
  signature: '署名',
};
