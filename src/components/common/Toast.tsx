import { useTreeStore } from '@/store/useTreeStore';
import styles from './Toast.module.css';

export function Toast() {
  const toast = useTreeStore((state) => state.toast);
  const dismiss = useTreeStore((state) => state.dismissToast);

  if (!toast) return null;

  return (
    <div className={styles.toast} data-tone={toast.tone} role="status" aria-live="polite">
      <span>{toast.text}</span>
      <button type="button" className={styles.close} onClick={dismiss} aria-label="关闭提示">
        ×
      </button>
    </div>
  );
}
