import { useRef, useState, type ChangeEvent } from 'react';
import { ORNAMENTS, OrnamentIcon } from '@/features/ornaments/catalog';
import { THEMES } from '@/features/theme/themes';
import { useTreeStore } from '@/store/useTreeStore';
import { MAX_ORNAMENTS, MAX_PHOTOS } from '@/types/limits';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import styles from './ControlBar.module.css';

/** 控制区：配色、装饰、上传与重置；移动端吸附成底部工具条 */
export function ControlBar() {
  const theme = useTreeStore((state) => state.theme);
  const setTheme = useTreeStore((state) => state.setTheme);
  const ornaments = useTreeStore((state) => state.ornaments);
  const addOrnament = useTreeStore((state) => state.addOrnament);
  const photos = useTreeStore((state) => state.photos);
  const uploading = useTreeStore((state) => state.uploading);
  const addPhotos = useTreeStore((state) => state.addPhotos);
  const resetAll = useTreeStore((state) => state.resetAll);

  const fileRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const full = ornaments.length >= MAX_ORNAMENTS;
  const currentTheme = THEMES.find((item) => item.id === theme);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setPickerOpen(false);
    if (files.length) void addPhotos(files);
  };

  return (
    <section className={styles.controls} data-picker={pickerOpen} aria-label="装饰与控制">
      <div className={styles.block}>
        <div className={styles.blockHead}>
          <h2>配色</h2>
          <span>{currentTheme?.label}</span>
        </div>
        <div className={styles.themes} role="group" aria-label="切换配色主题">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.themeChip}
              data-active={theme === item.id}
              aria-pressed={theme === item.id}
              onClick={() => setTheme(item.id)}
            >
              <span
                className={styles.swatch}
                style={{
                  background: `linear-gradient(135deg, ${item.swatch[0]}, ${item.swatch[1]} 55%, ${item.swatch[2]})`,
                }}
                aria-hidden="true"
              />
              <span className={styles.themeLabel}>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <div className={styles.blockHead}>
          <h2>装饰</h2>
          <span>
            {ornaments.length} / {MAX_ORNAMENTS}
          </span>
        </div>
        <div className={styles.ornaments} id="ornament-picker" role="group" aria-label="添加装饰">
          {ORNAMENTS.map((item) => (
            <button
              key={item.kind}
              type="button"
              className={styles.ornamentChip}
              disabled={full}
              onClick={() => addOrnament(item.kind)}
              aria-label={`添加${item.label}装饰`}
            >
              <span className={styles.ornamentIcon}>
                <OrnamentIcon kind={item.kind} />
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <p className={styles.tip}>
          {full ? '树上已经很热闹啦，先取下几个再添加。' : '点一个挂上树，再拖动微调位置。'}
        </p>
      </div>

      <div className={styles.block}>
        <div className={styles.blockHead}>
          <h2>照片与重置</h2>
          <span>
            {photos.length} / {MAX_PHOTOS}
          </span>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.pickerToggle}
            onClick={() => setPickerOpen((open) => !open)}
            aria-expanded={pickerOpen}
            aria-controls="ornament-picker"
          >
            装饰
          </button>
          <button
            type="button"
            className={styles.upload}
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            <span className={styles.uploadMain}>{uploading ? '正在处理…' : '上传照片'}</span>
            <span className={styles.uploadSub}>多选 · JPG / PNG / WebP</span>
          </button>
          <input
            ref={fileRef}
            id="photo-input"
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFiles}
          />
          <button type="button" className={styles.reset} onClick={() => setConfirmReset(true)}>
            重新开始
          </button>
        </div>
        <p className={styles.tip}>照片只保存在你的浏览器里，不会上传到任何服务器。</p>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="重新开始？"
        description="会清空配色、灯串状态、装饰、照片和文案，回到刚打开时的样子。此操作无法撤销。"
        confirmLabel="清空并重置"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          void resetAll();
        }}
      />
    </section>
  );
}
