import type { ThemeId } from '@/types';

export interface ThemeOption {
  id: ThemeId;
  label: string;
  /** 三色色板，用于选择器色点 */
  swatch: [string, string, string];
}

export const THEMES: ThemeOption[] = [
  { id: 'classic', label: '经典红绿金', swatch: ['#0d3b28', '#c8412f', '#e6b25c'] },
  { id: 'ice', label: '冰蓝银', swatch: ['#0b2c45', '#5d9fc4', '#dcecf7'] },
  { id: 'champagne', label: '香槟暖白', swatch: ['#3a2c1d', '#c99a5b', '#f6e7c8'] },
  { id: 'aurora', label: '极光紫', swatch: ['#2c2358', '#8f7ae0', '#8fe3c8'] },
];

export const THEME_IDS = THEMES.map((t) => t.id);

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEME_IDS.includes(value as ThemeId);
}
