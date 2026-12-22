import { useEffect, useRef, useState } from 'react';
import { SafeImage } from '@/components/common/SafeImage';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { usePhotoUrlStore } from '@/features/photos/photoUrlStore';
import { useScrollLock } from '@/lib/useScrollLock';
import { useSwipe } from '@/lib/useSwipe';
import { useTreeStore } from '@/store/useTreeStore';
import styles from './Lightbox.module.css';

/** 灯箱：原生 dialog 提供焦点陷阱与 Esc；补滚动锁定与左右滑动 */
export function Lightbox() {
  const open = useTreeStore((state) => state.lightboxOpen);
  const photos = useTreeStore((state) => state.photos);
  const index = useTreeStore((state) => state.photoIndex);
  const close = useTreeStore((state) => state.closeLightbox);
  const step = useTreeStore((state) => state.stepPhoto);
  const removePhoto = useTreeStore((state) => state.removePhoto);
  const urls = usePhotoUrlStore((state) => state.urls);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeGuard = useRef(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useScrollLock(open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step]);

  const swipe = useSwipe((direction) => {
    swipeGuard.current = true;
    step(direction === 'left' ? 1 : -1);
    window.setTimeout(() => {
      swipeGuard.current = false;
    }, 80);
  }, open);

  const current = photos[index];
  const single = photos.length <= 1;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        if (confirmRemove) setConfirmRemove(false);
        else close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      {open && current ? (
        <div
          className={styles.shell}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            if (swipeGuard.current) {
              swipeGuard.current = false;
              return;
            }
            close();
          }}
          {...swipe}
        >
          <button type="button" className={styles.close} onClick={close} aria-label="关闭灯箱">
            ×
          </button>

          {single ? null : (
            <button
              type="button"
              className={`${styles.arrow} ${styles.prev}`}
              onClick={() => step(-1)}
              aria-label="上一张照片"
            >
              ‹
            </button>
          )}

          <figure className={styles.figure}>
            <SafeImage
              src={urls[current.id]?.full}
              alt={current.name}
              className={styles.image}
              loading="eager"
            />
            <figcaption className={styles.caption}>
              <span className={styles.counter}>
                第 {index + 1} / 共 {photos.length} 张
              </span>
              <span className={styles.name}>{current.name}</span>
            </figcaption>
            <button
              type="button"
              className={styles.remove}
              onClick={() => setConfirmRemove(true)}
            >
              移除这张照片
            </button>
          </figure>

          {single ? null : (
            <button
              type="button"
              className={`${styles.arrow} ${styles.next}`}
              onClick={() => step(1)}
              aria-label="下一张照片"
            >
              ›
            </button>
          )}

          <p className={styles.swipeHint} aria-hidden="true">
            左右滑动翻看
          </p>

          <ConfirmDialog
            open={confirmRemove}
            title="移除这张照片？"
            description="会同时从树上和回顾区删除，且无法恢复。"
            confirmLabel="移除"
            danger
            onClose={() => setConfirmRemove(false)}
            onConfirm={() => {
              setConfirmRemove(false);
              void removePhoto(current.id);
            }}
          />
        </div>
      ) : null}
    </dialog>
  );
}
