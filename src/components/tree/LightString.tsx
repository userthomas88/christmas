import type { CSSProperties } from 'react';
import { BULBS } from '@/features/tree/bulbs';
import styles from './LightString.module.css';

/** 灯串：每个灯泡用 transition-delay 形成逐点点亮，总时长 800ms */
export function LightString() {
  return (
    <div className={styles.lights} aria-hidden="true">
      {BULBS.map((bulb) => {
        const style = {
          left: `${bulb.x * 100}%`,
          top: `${bulb.y * 100}%`,
          '--bulb-color': `var(--bulb-${bulb.color})`,
          '--delay': `${bulb.delay}ms`,
        } as CSSProperties;
        return <span key={bulb.id} className={styles.bulb} style={style} />;
      })}
    </div>
  );
}
