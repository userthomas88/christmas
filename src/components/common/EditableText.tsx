import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import styles from './EditableText.module.css';

interface EditableTextProps {
  value: string;
  limit: number;
  label: string;
  multiline?: boolean;
  displayClassName?: string | undefined;
  onSave: (value: string) => void;
}

/** 点击进入编辑；失焦或 Enter 保存；Esc 取消；编辑态阻止事件冒泡到树 */
export function EditableText({
  value,
  limit,
  label,
  multiline = false,
  displayClassName,
  onSave,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const startEditing = () => {
    cancelled.current = false;
    setDraft(value);
    setEditing(true);
  };

  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    setEditing(false);
    onSave(draft);
  };

  const cancel = () => {
    cancelled.current = true;
    setEditing(false);
    setDraft(value);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
      return;
    }
    if (event.key === 'Enter') {
      if (!multiline) {
        event.preventDefault();
        commit();
        return;
      }
      if (event.metaKey || event.ctrlKey) {
        event.preventDefault();
        commit();
      }
    }
  };

  return (
    <div
      className={styles.wrapper}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {editing ? (
        <>
          {multiline ? (
            <textarea
              className={`${styles.field} ${styles.bodyField}`}
              value={draft}
              rows={6}
              autoFocus
              aria-label={label}
              onChange={(event) => setDraft(event.target.value.slice(0, limit))}
              onBlur={commit}
              onKeyDown={handleKeyDown}
            />
          ) : (
            <input
              className={styles.field}
              value={draft}
              autoFocus
              aria-label={label}
              onChange={(event) => setDraft(event.target.value.slice(0, limit))}
              onBlur={commit}
              onKeyDown={handleKeyDown}
            />
          )}
          <span className={styles.counter} aria-live="polite">
            还可输入 {Math.max(0, limit - draft.length)} 字 · Esc 取消
            {multiline ? ' · Ctrl/⌘ + Enter 保存' : ''}
          </span>
        </>
      ) : (
        <button
          type="button"
          className={`${styles.display} ${displayClassName ?? ''}`}
          onClick={startEditing}
          aria-label={`${label}：${value}。点击编辑`}
        >
          <span className={styles.text}>{value}</span>
        </button>
      )}
    </div>
  );
}
