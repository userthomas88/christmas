import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { SafeImage } from '@/components/common/SafeImage';
import { usePhotoUrlStore } from '@/features/photos/photoUrlStore';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useTreeStore } from '@/store/useTreeStore';
import { MAX_TREE_PHOTOS } from '@/types/limits';
import styles from './Gallery.module.css';

/** 照片回顾区：横向卡片流，与树、灯箱共用同一份数据与索引 */
export function Gallery() {
  const photos = useTreeStore((state) => state.photos);
  const photoIndex = useTreeStore((state) => state.photoIndex);
  const lightboxOpen = useTreeStore((state) => state.lightboxOpen);
  const openLightbox = useTreeStore((state) => state.openLightbox);
  const urls = usePhotoUrlStore((state) => state.urls);
  const reduced = useReducedMotion();

  const stripRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (lightboxOpen || photos.length === 0) return;
    cardsRef.current[photoIndex]?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [photoIndex, photos.length, lightboxOpen, reduced]);

  const scrollBy = (direction: -1 | 1) => {
    stripRef.current?.scrollBy({
      left: direction * 280,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  return (
    <section className={styles.gallery} id="gallery" aria-labelledby="gallery-title">
      <div className={styles.head}>
        <div>
          <p className={styles.eyebrow}>回顾</p>
          <h2 id="gallery-title">这一年的照片</h2>
        </div>
        <div className={styles.meta}>
          <span>{photos.length} 张</span>
          {photos.length > 1 ? (
            <div className={styles.arrows}>
              <button type="button" onClick={() => scrollBy(-1)} aria-label="向左浏览">
                ‹
              </button>
              <button type="button" onClick={() => scrollBy(1)} aria-label="向右浏览">
                ›
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {photos.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyArt} aria-hidden="true" />
          <div>
            <h3>还没有照片</h3>
            <p>挂上第一张照片，树上和这里都会出现它。照片只留在本机浏览器。</p>
            <button type="button" onClick={() => document.getElementById('photo-input')?.click()}>
              上传照片
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.strip} ref={stripRef}>
          {photos.map((photo, index) => {
            const style = { '--delay': `${Math.min(index, 8) * 40}ms` } as CSSProperties;
            return (
              <button
                key={photo.id}
                type="button"
                ref={(element) => {
                  cardsRef.current[index] = element;
                }}
                className={styles.card}
                style={style}
                data-active={index === photoIndex}
                onClick={() => openLightbox(index)}
                aria-label={`查看第 ${index + 1} 张照片：${photo.name}`}
              >
                <SafeImage
                  src={urls[photo.id]?.thumb}
                  alt={photo.name}
                  className={styles.thumb}
                />
                <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
                <span className={styles.caption}>{photo.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {photos.length > MAX_TREE_PHOTOS ? (
        <p className={styles.note}>
          树上挂前 {MAX_TREE_PHOTOS} 张，这里可以翻看全部 {photos.length} 张。
        </p>
      ) : null}
    </section>
  );
}
