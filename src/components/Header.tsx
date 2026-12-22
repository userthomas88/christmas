import { LIMITS } from '@/types/limits';
import { useTreeStore } from '@/store/useTreeStore';
import { EditableText } from '@/components/common/EditableText';
import styles from './Header.module.css';

export function Header() {
  const copy = useTreeStore((state) => state.copy);
  const updateCopy = useTreeStore((state) => state.updateCopy);

  return (
    <header className={styles.header}>
      <p className={styles.eyebrow}>
        <span className={styles.rule} aria-hidden="true" />
        Merry Christmas
        <span className={styles.rule} aria-hidden="true" />
      </p>

      <h1 className={styles.title}>
        <EditableText
          value={copy.title}
          limit={LIMITS.title}
          label="主标题"
          displayClassName={styles.titleText}
          onSave={(value) => updateCopy('title', value)}
        />
      </h1>

      <p className={styles.subtitle}>
        点一下树，让灯先亮起来；把这一年的照片挂上去，再写几句想说的话。
      </p>
    </header>
  );
}
