import { LIGHT_ANIMATION_MS } from '@/types/limits';

export interface Bulb {
  id: string;
  x: number;
  y: number;
  /** 1–4，对应主题里的 --bulb-* 颜色 */
  color: number;
  /** 逐点点亮的延迟（ms） */
  delay: number;
}

interface BulbRow {
  y: number;
  half: number;
  count: number;
  sag: number;
}

/** 三层灯串，沿树冠由窄到宽，带一点下垂弧度 */
const ROWS: BulbRow[] = [
  { y: 0.4, half: 0.132, count: 5, sag: 0.022 },
  { y: 0.56, half: 0.232, count: 7, sag: 0.028 },
  { y: 0.72, half: 0.332, count: 8, sag: 0.034 },
];

function buildBulbs(): Bulb[] {
  const total = ROWS.reduce((sum, row) => sum + row.count, 0);
  const step = LIGHT_ANIMATION_MS / total;
  const bulbs: Bulb[] = [];
  let index = 0;
  ROWS.forEach((row, rowIndex) => {
    for (let i = 0; i < row.count; i += 1) {
      const t = row.count === 1 ? 0.5 : i / (row.count - 1);
      bulbs.push({
        id: `bulb-${rowIndex}-${i}`,
        x: 0.5 - row.half + t * row.half * 2,
        y: row.y + Math.sin(Math.PI * t) * row.sag,
        color: (index % 4) + 1,
        delay: Math.round(index * step),
      });
      index += 1;
    }
  });
  return bulbs;
}

export const BULBS: Bulb[] = buildBulbs();
