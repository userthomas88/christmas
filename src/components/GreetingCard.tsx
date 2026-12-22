import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EditableText } from '@/components/common/EditableText';
import { useTreeStore } from '@/store/useTreeStore';
import { LIMITS } from '@/types/limits';
import styles from './GreetingCard.module.css';

/** 祝福卡：正文与署名可编辑，恢复默认需二次确认 */
export function GreetingCard() {
  const copy = useTreeStore((state) => state.copy);
  const updateCopy = useTreeStore((state) => state.updateCopy);
  const resetCopy = useTreeStore((state) => state.resetCopy);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <section className={styles.card} aria-labelledby="greeting-heading">
      <div className={styles.head}>
        <p className={styles.eyebrow}>祝福</p>
        <h2 id="greeting-heading">写给看到这棵树的人</h2>
      </div>

      <div className={styles.bodyWrap}>
        <EditableText
          value={copy.body}
          limit={LIMITS.body}
          label="祝福正文"
          multiline
          displayClassName={styles.bodyText}
          onSave={(value) => updateCopy('body', value)}
        />
      </div>

      <div className={styles.signatureRow}>
        <span className={styles.signatureLine} aria-hidden="true" />
        <EditableText
          value={copy.signature}
          limit={LIMITS.signature}
          label="署名"
          displayClassName={styles.signature}
          onSave={(value) => updateCopy('signature', value)}
        />
      </div>

      <div className={styles.footerRow}>
        <button type="button" className={styles.restore} onClick={() => setConfirmReset(true)}>
          恢复默认文案
        </button>
        <span className={styles.editTip}>点击任意文字即可编辑</span>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="恢复默认文案？"
        description="标题、祝福正文与署名都会回到内置的默认版本，你写过的内容会被覆盖。"
        confirmLabel="恢复默认"
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetCopy();
        }}
      />
    </section>
  );
}
