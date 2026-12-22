import { describe, expect, it } from 'vitest';
import { nextIndexAfterRemove, wrapIndex } from './indexing';

describe('nextIndexAfterRemove', () => {
  it('删除当前项后回退到前一张', () => {
    expect(nextIndexAfterRemove(2, 2, 4)).toBe(2);
  });

  it('删除当前项且已是末尾时收敛到最后一张', () => {
    expect(nextIndexAfterRemove(4, 4, 4)).toBe(3);
  });

  it('删除前面的项时索引前移', () => {
    expect(nextIndexAfterRemove(3, 1, 4)).toBe(2);
  });

  it('删除最后一张后归零', () => {
    expect(nextIndexAfterRemove(0, 0, 0)).toBe(0);
  });
});

describe('wrapIndex', () => {
  it('首尾循环', () => {
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(-1, 5)).toBe(4);
  });

  it('没有照片时返回 0', () => {
    expect(wrapIndex(3, 0)).toBe(0);
  });
});
