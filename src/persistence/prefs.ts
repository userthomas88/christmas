import { isThemeId } from '@/features/theme/themes';
import type { ThemeId } from '@/types';

const PREFS_KEY = 'xmas.prefs.v1';

export interface Prefs {
  theme: ThemeId;
  lit: boolean;
}

/**
 * localStorage 只镜像 { theme, lit }，用于首屏绘制前同步恢复，
 * 与 index.html 内联脚本的键名/结构必须保持一致。
 */
export function readPrefs(): Prefs | null {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    return {
      theme: isThemeId(obj.theme) ? obj.theme : 'classic',
      lit: obj.lit === true,
    };
  } catch {
    return null;
  }
}

export function writePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* 隐私模式：忽略，功能不受影响 */
  }
}

export function clearPrefs(): void {
  try {
    localStorage.removeItem(PREFS_KEY);
  } catch {
    /* 忽略 */
  }
}

export function isLocalStorageAvailable(): boolean {
  try {
    const key = 'xmas.probe';
    localStorage.setItem(key, '1');
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** 同步把主题与灯串状态写到 DOM，silent 用于 hydrate 时的静默纠偏 */
export function applyDocumentTheme(theme: ThemeId, lit: boolean, silent = false): void {
  const root = document.documentElement;
  if (silent) {
    root.dataset.noTransition = '';
    root.dataset.theme = theme;
    root.dataset.lit = lit ? 'on' : 'off';
    requestAnimationFrame(() => {
      delete root.dataset.noTransition;
    });
    return;
  }
  root.dataset.theme = theme;
  root.dataset.lit = lit ? 'on' : 'off';
}
