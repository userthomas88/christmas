import type { Point } from '@/types';

/**
 * 树冠边界按「圆锥」而不是椭圆计算：
 * 树体上窄下宽，椭圆会在上半部分给出树身以外的位置，导致挂件飘在树外。
 */
export const CROWN = {
  apexY: 0.14,
  baseY: 0.88,
  baseHalf: 0.45,
  widthFactor: 0.86,
  topY: 0.28,
  bottomY: 0.8,
  /** 挂件中心距边缘的留白，避免挂件一半悬空 */
  inset: 0.05,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 某个高度处的树体半宽（归一化） */
export function crownHalfWidth(y: number): number {
  const ratio = (y - CROWN.apexY) / (CROWN.baseY - CROWN.apexY);
  if (ratio <= 0) return 0;
  return CROWN.baseHalf * Math.min(ratio, 1) * CROWN.widthFactor;
}

export function isInsideCrown(point: Point): boolean {
  if (point.y < CROWN.topY || point.y > CROWN.bottomY) return false;
  return Math.abs(point.x - 0.5) <= crownHalfWidth(point.y);
}

/** 树冠外的点拉回最近边界（F3：拖不出树冠） */
export function clampToCrown(point: Point): Point {
  const y = clamp(point.y, CROWN.topY, CROWN.bottomY);
  const half = Math.max(0, crownHalfWidth(y) - CROWN.inset);
  return {
    x: clamp(point.x, 0.5 - half, 0.5 + half),
    y,
  };
}
