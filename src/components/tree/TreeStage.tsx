import { useRef } from 'react';
import { ORNAMENT_LABELS } from '@/features/ornaments/catalog';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useTreeStore } from '@/store/useTreeStore';
import { MAX_TREE_PHOTOS } from '@/types/limits';
import { ChristmasTree } from './ChristmasTree';
import { LightString } from './LightString';
import { OrnamentLayer } from './OrnamentLayer';
import { PhotoLayer } from './PhotoLayer';
import { Snowfall } from './Snowfall';
import styles from './TreeStage.module.css';

/** 主视觉区：整棵树是点亮热区，装饰与照片在各自图层上拦截事件 */
export function TreeStage() {
  const lit = useTreeStore((state) => state.lit);
  const toggleLights = useTreeStore((state) => state.toggleLights);
  const ornaments = useTreeStore((state) => state.ornaments);
  const selectedId = useTreeStore((state) => state.selectedOrnamentId);
  const removeOrnament = useTreeStore((state) => state.removeOrnament);
  const photos = useTreeStore((state) => state.photos);
  const reduced = useReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);

  const selected = ornaments.find((item) => item.id === selectedId);
  const overflow = Math.max(0, photos.length - MAX_TREE_PHOTOS);

  const scrollToGallery = () => {
    document
      .getElementById('gallery')
      ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };

  return (
    <div className={styles.stage} data-lit={lit ? 'on' : 'off'}>
      <Snowfall active={lit && !reduced} />
      <div className={styles.halo} aria-hidden="true" />

      <div className={styles.frame} ref={frameRef} onClick={toggleLights}>
        <ChristmasTree />
        <LightString />
        <OrnamentLayer frameRef={frameRef} />
        <PhotoLayer />
      </div>

      <button
        type="button"
        className={styles.lightSwitch}
        onClick={toggleLights}
        aria-pressed={lit}
        data-lit={lit}
      >
        <span className={styles.dot} aria-hidden="true" />
        {lit ? '熄灭灯串' : '轻触点亮'}
      </button>

      {overflow > 0 ? (
        <button type="button" className={styles.more} onClick={scrollToGallery}>
          树上只挂了 {MAX_TREE_PHOTOS} 张，还有 {overflow} 张在回顾里
        </button>
      ) : null}

      {selected ? (
        <div className={styles.selectedBar}>
          <span>
            已选「{ORNAMENT_LABELS[selected.kind]}」，可拖动微调
          </span>
          <button type="button" onClick={() => removeOrnament(selected.id)}>
            移除
          </button>
        </div>
      ) : null}
    </div>
  );
}
