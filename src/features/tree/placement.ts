import type { Point } from '@/types';
import { CROWN, clampToCrown, crownHalfWidth } from './crown';

/** 挂件中心的最小间距（按椭圆比例归一，宽屏窄屏观感一致） */
const MIN_DX = 0.1;
const MIN_DY = 0.088;

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isTooClose(a: Point, b: Point): boolean {
  const dx = (a.x - b.x) / MIN_DX;
  const dy = (a.y - b.y) / MIN_DY;
  return dx * dx + dy * dy < 1;
}

function randomCandidate(random: () => number): Point {
  const y = CROWN.topY + random() * (CROWN.bottomY - CROWN.topY);
  const half = Math.max(0.012, crownHalfWidth(y) - CROWN.inset);
  const x = 0.5 + (random() * 2 - 1) * half;
  return { x, y };
}

/**
 * 拒绝采样落位：树冠内随机取点，与已有挂件保持最小间距；
 * 140 次仍失败则退化为网格里离已有挂件最远的空位。
 * 同一 id 的随机序列固定，新增时的位置可复现。
 */
export function placeItem(existing: readonly Point[], seed: string): Point {
  const random = mulberry32(hashSeed(seed));

  for (let attempt = 0; attempt < 140; attempt += 1) {
    const candidate = randomCandidate(random);
    if (existing.every((point) => !isTooClose(point, candidate))) return candidate;
  }

  let best: Point = { x: 0.5, y: 0.62 };
  let bestScore = -1;
  for (let row = 0; row < 6; row += 1) {
    const y = CROWN.topY + 0.04 + (row / 5) * (CROWN.bottomY - CROWN.topY - 0.08);
    const half = Math.max(0.018, crownHalfWidth(y) - CROWN.inset);
    for (let col = 0; col < 5; col += 1) {
      const x = 0.5 + ((col / 4) * 2 - 1) * half * 0.9;
      const candidate = { x, y };
      const score = existing.reduce(
        (min, point) =>
          Math.min(min, Math.hypot((point.x - x) / MIN_DX, (point.y - y) / MIN_DY)),
        10,
      );
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
  }
  return clampToCrown(best);
}

/** 用 id 生成稳定的轻微旋转，避免挂件像贴纸一样笔直 */
export function rotationFor(seed: string): number {
  const random = mulberry32(hashSeed(`${seed}:rot`));
  return Math.round((random() * 2 - 1) * 13);
}
