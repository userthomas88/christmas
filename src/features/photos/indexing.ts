/** 删除照片后的索引收敛：不停在已删项，也不越界（F6 边界） */
export function nextIndexAfterRemove(previous: number, removedAt: number, remain: number): number {
  if (remain <= 0) return 0;
  const shifted = previous > removedAt ? previous - 1 : previous;
  return Math.min(Math.max(shifted, 0), remain - 1);
}

/** 灯箱首尾循环翻页 */
export function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}
