import { PHOTO_PRIVACY_NOTE } from '@/features/copy/defaults';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p>
        <span className={styles.dot} aria-hidden="true" />
        {PHOTO_PRIVACY_NOTE}
      </p>
      <p className={styles.meta}>纯静态页面 · 无需登录 · 不发起任何图片上传请求</p>
    </footer>
  );
}
