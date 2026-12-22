import type { Copy } from '@/types';

/** 默认祝福 A 版（产品已确认） */
export const DEFAULT_COPY: Copy = {
  title: '我们的圣诞树',
  body: [
    '今年的雪还没落下，灯先亮了。',
    '把这一年的照片挂上树，就当把想说的话，都摆在你看得见的地方。',
    '愿你十二月有人一起吃饭、有热水洗手、有早早入睡的夜晚；',
    '也愿新的一年，光一直落在你走的那条路上。',
  ].join('\n'),
  signature: '—— 圣诞快乐',
};

/** B 版备选，留给后续「换一句」入口 */
export const ALT_COPY: Copy = {
  title: '给你留了一盏灯',
  body: ['不用很热闹，亮一盏灯就够了。', '谢谢你今年也在，谢谢你把难的日子也过完了。', '圣诞快乐，新年见。'].join(
    '\n',
  ),
  signature: '—— 想你了',
};

export const PHOTO_PRIVACY_NOTE = '照片只保存在你的浏览器里，不会上传到任何服务器。';

export const STORAGE_BLOCKED_NOTE = '当前浏览器无法保存，刷新后会还原。';
