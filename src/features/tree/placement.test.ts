import { describe, expect, it } from 'vitest';
import { CROWN, clampToCrown, isInsideCrown } from './crown';
import { isTooClose, placeItem, rotationFor } from './placement';

describe('crown', () => {
  it('树冠内的点保持不变', () => {
    const point = { x: 0.5, y: 0.56 };
    expect(isInsideCrown(point)).toBe(true);
    expect(clampToCrown(point)).toEqual(point);
  });

  it('把树冠外的点拉回边界内', () => {
    const clamped = clampToCrown({ x: 0.98, y: 0.05 });
    expect(isInsideCrown(clamped)).toBe(true);
    expect(clamped.x).toBeLessThan(0.98);
    expect(clamped.y).toBeGreaterThan(0.05);
  });

  it('坐标不会越出 0–1', () => {
    const clamped = clampToCrown({ x: -3, y: 4 });
    expect(clamped.x).toBeGreaterThanOrEqual(0);
    expect(clamped.y).toBeLessThanOrEqual(1);
  });

  it('越靠下树冠越宽', () => {
    const upperClamped = clampToCrown({ x: 2, y: 0.36 });
    const lowerClamped = clampToCrown({ x: 2, y: 0.76 });
    expect(lowerClamped.x).toBeGreaterThan(upperClamped.x);
  });
});

describe('placeItem', () => {
  it('新挂件总落在树冠内', () => {
    for (let index = 0; index < 60; index += 1) {
      expect(isInsideCrown(placeItem([], `seed-${index}`))).toBe(true);
    }
  });

  it('同一个 seed 落位可复现', () => {
    expect(placeItem([], 'fixed-seed')).toEqual(placeItem([], 'fixed-seed'));
  });

  it('不会和已有挂件重叠', () => {
    const anchor = { x: 0.5, y: 0.56 };
    const point = placeItem([anchor], 'avoid-center');
    expect(isTooClose(anchor, point)).toBe(false);
    expect(point.y).toBeGreaterThanOrEqual(CROWN.topY);
  });

  it('旋转角度在 ±13 度内', () => {
    expect(Math.abs(rotationFor('ornament-id'))).toBeLessThanOrEqual(13);
  });
});
