import type { CSSProperties } from 'react';
import { MAX_TREE_PHOTOS } from '@/types/limits';
import { usePhotoUrlStore } from '@/features/photos/photoUrlStore';
import { useTreeStore } from '@/store/useTreeStore';
import { SafeImage } from '@/components/common/SafeImage';
import styles from './PhotoLayer.module.css';

const EMPTY_SLOTS = [
  { x: 0.43, y: 0.44 },
  { x: 0.57, y: 0.58 },
  { x: 0.46, y: 0.72 },
];

const ROTATIONS = [-7, 6, -4, 8, -5, 4];

/** 照片挂饰层：树上最多 12 张，其余只在回顾区出现 */
export function PhotoLayer() {
  const photos = useTreeStore((state) => state.photos);
  const openLightbox = useTreeStore((state) => state.openLightbox);
  const urls = usePhotoUrlStore((state) => state.urls);

  const treePhotos = photos.slice(0, MAX_TREE_PHOTOS);

  if (treePhotos.length === 0) {
    return (
      <div className={styles.layer}>
        {EMPTY_SLOTS.map((slot, index) => (
          <button
            key={`empty-${index}`}
            type="button"
            className={styles.emptyFrame}
            style={{ left: `${slot.x * 100}%`, top: `${slot.y * 100}%` } as CSSProperties}
            onClick={(event) => {
              event.stopPropagation();
              document.getElementById('photo-input')?.click();
            }}
            aria-label="挂上第一张照片"
          >
            <span aria-hidden="true">+</span>
          </button>
        ))}
        <button
          type="button"
          className={styles.emptyHint}
          onClick={(event) => {
            event.stopPropagation();
            document.getElementById('photo-input')?.click();
          }}
        >
          挂上第一张照片
        </button>
      </div>
    );
  }

  return (
    <div
      className={styles.layer}
      data-count={
        treePhotos.length > 7 ? 'many' : treePhotos.length > 3 ? 'medium' : 'few'
      }
    >
      {treePhotos.map((photo, index) => {
        const url = urls[photo.id]?.thumb;
        const style = {
          left: `${photo.x * 100}%`,
          top: `${photo.y * 100}%`,
          '--rot': `${ROTATIONS[index % ROTATIONS.length] ?? 0}deg`,
        } as CSSProperties;
        return (
          <button
            key={photo.id}
            type="button"
            className={styles.photo}
            style={style}
            onClick={(event) => {
              event.stopPropagation();
              openLightbox(index);
            }}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label={`打开第 ${index + 1} 张照片：${photo.name}`}
          >
            <SafeImage src={url} alt={photo.name} className={styles.image} />
          </button>
        );
      })}
    </div>
  );
}
