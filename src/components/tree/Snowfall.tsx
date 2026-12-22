import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import styles from './Snowfall.module.css';

interface SnowfallProps {
  active: boolean;
}

/** 点亮后出现的细雪；数量与时长固定，避免每帧计算 */
export function Snowfall({ active }: SnowfallProps) {
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, index) => {
        const left = (index * 53 + 11) % 100;
        const size = 2 + ((index * 7) % 4);
        const duration = 9 + ((index * 5) % 9);
        const delay = -((index * 3.1) % 12);
        const drift = ((index % 5) - 2) * 26;
        return { id: index, left, size, duration, delay, drift };
      }),
    [],
  );

  return (
    <div className={styles.snow} data-active={active} aria-hidden="true">
      {particles.map((particle) => {
        const style = {
          left: `${particle.left}%`,
          width: `${particle.size}px`,
          height: `${particle.size}px`,
          '--dur': `${particle.duration}s`,
          '--delay': `${particle.delay}s`,
          '--drift': `${particle.drift}px`,
        } as CSSProperties;
        return <span key={particle.id} className={styles.flake} style={style} />;
      })}
    </div>
  );
}
