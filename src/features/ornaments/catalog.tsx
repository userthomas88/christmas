import type { OrnamentKind } from '@/types';

export interface OrnamentDefinition {
  kind: OrnamentKind;
  label: string;
}

/** 装饰库 6 件，顺序即选择器顺序 */
export const ORNAMENTS: OrnamentDefinition[] = [
  { kind: 'candy', label: '糖果杖' },
  { kind: 'bell', label: '铃铛' },
  { kind: 'star', label: '星星' },
  { kind: 'gift', label: '礼物盒' },
  { kind: 'holly', label: '冬青叶' },
  { kind: 'snowman', label: '雪人' },
];

export const ORNAMENT_LABELS: Record<OrnamentKind, string> = {
  candy: '糖果杖',
  bell: '铃铛',
  star: '星星',
  gift: '礼物盒',
  holly: '冬青叶',
  snowman: '雪人',
};

/** 内联 SVG 装饰，颜色跟随主题令牌 */
export function OrnamentIcon({ kind }: { kind: OrnamentKind }) {
  switch (kind) {
    case 'candy':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path
            d="M32.5 11c-8.2 0-13 6.2-13 14.2v14.6a5.2 5.2 0 0 0 10.4 0V25.4c0-3.1 2.3-5 5.4-5 2.5 0 4.2 1.7 4.2 4"
            fill="none"
            stroke="#fbf5ea"
            strokeWidth="8.6"
            strokeLinecap="round"
          />
          <path
            d="M32.5 11c-8.2 0-13 6.2-13 14.2v14.6a5.2 5.2 0 0 0 10.4 0V25.4c0-3.1 2.3-5 5.4-5 2.5 0 4.2 1.7 4.2 4"
            fill="none"
            stroke="#d4544a"
            strokeWidth="8.6"
            strokeLinecap="round"
            strokeDasharray="4.5 7.5"
          />
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="orn-bell-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbe1a5" />
              <stop offset="1" stopColor="#c48f3f" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="9.5" r="3" fill="none" stroke="#e6b45a" strokeWidth="1.8" />
          <path
            d="M11 33.5c0-10.6 4.8-19 13-19s13 8.4 13 19H11Z"
            fill="url(#orn-bell-grad)"
            stroke="#a9772f"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M10 34.5h28" stroke="#a9772f" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="39" r="3.3" fill="#d8a350" stroke="#a9772f" strokeWidth="1.2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="orn-star-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff0c2" />
              <stop offset="1" stopColor="#d9a33d" />
            </linearGradient>
          </defs>
          <path
            d="M24 6.5 29.1 19l13.4 1-10.2 8.8 3.2 13.2L24 35.2 12.5 42l3.2-13.2L5.5 20l13.4-1Z"
            fill="url(#orn-star-grad)"
            stroke="#b9862f"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'gift':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <rect x="10" y="21" width="28" height="19" rx="3" fill="#c8493c" />
          <rect x="8" y="14" width="32" height="8" rx="2.4" fill="#d95b4d" />
          <rect x="21.5" y="14" width="5" height="26" fill="#e9bd6d" />
          <path
            d="M24 14c-7-7.6-14.4-3.4-10.6 1.8 1.9 2.6 6.4 2.2 10.6-1.8Zm0 0c7-7.6 14.4-3.4 10.6 1.8-1.9 2.6-6.4 2.2-10.6-1.8Z"
            fill="#e9bd6d"
          />
        </svg>
      );
    case 'holly':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path
            d="M13.5 31C7 27.4 6.4 17.4 14 14.6c5-1.8 9.6 1.2 11.8 5.6-5 1.2-9 5.4-12.3 10.8Z"
            fill="#2f7d54"
            stroke="#1f5c3d"
            strokeWidth="1.1"
          />
          <path
            d="M34.5 31c6.5-3.6 7.1-13.6-.5-16.4-5-1.8-9.6 1.2-11.8 5.6 5 1.2 9 5.4 12.3 10.8Z"
            fill="#276b48"
            stroke="#1c5336"
            strokeWidth="1.1"
          />
          <circle cx="19.5" cy="34.5" r="4.1" fill="#cf4a3d" />
          <circle cx="28.5" cy="36.5" r="3.8" fill="#c0402f" />
          <circle cx="24" cy="30.5" r="3.4" fill="#dc5a4b" />
        </svg>
      );
    case 'snowman':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <circle cx="24" cy="36.5" r="9.5" fill="#f7f4ec" stroke="#cdd8d4" strokeWidth="1.2" />
          <circle cx="24" cy="22.5" r="7.2" fill="#fbf8f1" stroke="#cdd8d4" strokeWidth="1.2" />
          <circle cx="24" cy="34" r="1.5" fill="#3d4340" />
          <circle cx="24" cy="29.5" r="1.5" fill="#3d4340" />
          <circle cx="21.5" cy="21" r="1.2" fill="#3d4340" />
          <circle cx="26.5" cy="21" r="1.2" fill="#3d4340" />
          <path d="M24 23.2 28.5 25 24 26.4Z" fill="#e08a3c" />
          <rect x="15.5" y="11.5" width="8.5" height="1.6" rx="0.8" fill="#3d4340" />
          <path d="M17.5 12.5h6.5l2.5-6.5h-8Z" fill="#3d4340" />
          <path
            d="M16.5 27.5c2-2.6 4.8-3.4 7.5-3.4s5.5.8 7.5 3.4"
            stroke="#cf4a3d"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}
