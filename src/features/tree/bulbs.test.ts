import { describe, expect, it } from 'vitest';
import { BULBS } from './bulbs';
import { LIGHT_ANIMATION_MS } from '@/types/limits';

describe('BULBS', () => {
  it('灯泡都贴在树体轮廓内', () => {
    for (const bulb of BULBS) {
      // 树体是上窄下宽的圆锥：y=0.15 为顶点，底边半宽 0.45
      const halfWidth = 0.6 * (bulb.y - 0.15);
      expect(Math.abs(bulb.x - 0.5)).toBeLessThanOrEqual(halfWidth);
    }
  });

  it('逐点延迟不超过动画总时长', () => {
    const maxDelay = Math.max(...BULBS.map((bulb) => bulb.delay));
    expect(maxDelay).toBeLessThanOrEqual(LIGHT_ANIMATION_MS);
    expect(BULBS.length).toBeGreaterThan(10);
  });
});
