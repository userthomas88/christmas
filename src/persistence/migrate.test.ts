import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, migrate } from './migrate';
import { DEFAULT_COPY } from '@/features/copy/defaults';
import { MAX_ORNAMENTS, MAX_PHOTOS } from '@/types/limits';

const base = {
  version: 1,
  theme: 'aurora',
  lit: true,
  ornaments: [],
  photos: [],
  copy: { title: '标题', body: '正文', signature: '署名' },
  photoIndex: 0,
};

describe('migrate', () => {
  it('透传合法数据并补全版本', () => {
    const result = migrate({ ...base, version: undefined });
    expect(result?.theme).toBe('aurora');
    expect(result?.lit).toBe(true);
    expect(result?.version).toBe(CURRENT_VERSION);
  });

  it('忽略无法识别的输入', () => {
    expect(migrate(null)).toBeNull();
    expect(migrate('nope')).toBeNull();
    expect(migrate({ ...base, version: CURRENT_VERSION + 1 })).toBeNull();
  });

  it('非法主题回退到经典配色', () => {
    expect(migrate({ ...base, theme: 'neon' })?.theme).toBe('classic');
  });

  it('空文案回退默认，超长文案被截断', () => {
    const result = migrate({ ...base, copy: { title: '  ', body: 'x'.repeat(400), signature: '' } });
    expect(result?.copy.title).toBe(DEFAULT_COPY.title);
    expect(result?.copy.body).toHaveLength(300);
    expect(result?.copy.signature).toBe(DEFAULT_COPY.signature);
  });

  it('收敛数量上限与坐标范围', () => {
    const result = migrate({
      ...base,
      ornaments: Array.from({ length: MAX_ORNAMENTS + 8 }, (_, index) => ({
        id: `o-${index}`,
        kind: 'bell',
        x: 2,
        y: -1,
        rotation: 0,
      })),
      photos: Array.from({ length: MAX_PHOTOS + 5 }, (_, index) => ({
        id: `p-${index}`,
        name: `${index}.jpg`,
        x: 0.5,
        y: 0.5,
        width: 800,
        height: 600,
        bytes: 1000,
        createdAt: 1,
      })),
      photoIndex: 99,
    });
    expect(result?.ornaments).toHaveLength(MAX_ORNAMENTS);
    expect(result?.photos).toHaveLength(MAX_PHOTOS);
    expect(result?.ornaments[0]?.x).toBe(1);
    expect(result?.ornaments[0]?.y).toBe(0);
    expect(result?.photoIndex).toBe(MAX_PHOTOS - 1);
  });

  it('过滤未知装饰类型', () => {
    const result = migrate({
      ...base,
      ornaments: [{ id: 'x', kind: 'dragon', x: 0.5, y: 0.5, rotation: 0 }],
    });
    expect(result?.ornaments).toHaveLength(0);
  });
});
