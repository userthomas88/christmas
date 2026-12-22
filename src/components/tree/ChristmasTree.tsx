import styles from './ChristmasTree.module.css';

interface Tier {
  top: number;
  bottom: number;
  half: number;
}

const TIERS: Tier[] = [
  { top: 58, bottom: 214, half: 78 },
  { top: 152, bottom: 344, half: 126 },
  { top: 258, bottom: 450, half: 172 },
];

function tierPath({ top, bottom, half }: Tier): string {
  const rise = bottom - top;
  return [
    `M200 ${top}`,
    `C ${200 + half * 0.34} ${top + rise * 0.46} ${200 + half * 0.74} ${top + rise * 0.8} ${200 + half} ${bottom}`,
    `Q ${200 + half * 0.58} ${bottom - 16} ${200 + half * 0.36} ${bottom - 6}`,
    `Q ${200 + half * 0.14} ${bottom + 2} 200 ${bottom}`,
    `Q ${200 - half * 0.14} ${bottom + 2} ${200 - half * 0.36} ${bottom - 6}`,
    `Q ${200 - half * 0.58} ${bottom - 16} ${200 - half} ${bottom}`,
    `C ${200 - half * 0.74} ${top + rise * 0.8} ${200 - half * 0.34} ${top + rise * 0.46} 200 ${top} Z`,
  ].join(' ');
}

function snowEdge({ bottom, half }: Tier): string {
  return [
    `M ${200 - half} ${bottom}`,
    `Q ${200 - half * 0.58} ${bottom - 16} ${200 - half * 0.36} ${bottom - 6}`,
    `Q ${200 - half * 0.14} ${bottom + 2} 200 ${bottom}`,
    `Q ${200 + half * 0.14} ${bottom + 2} ${200 + half * 0.36} ${bottom - 6}`,
    `Q ${200 + half * 0.58} ${bottom - 16} ${200 + half} ${bottom}`,
  ].join(' ');
}

/** 轻量内联 SVG 树体：三层枝冠 + 落雪边缘，首屏无需任何网络资源 */
export function ChristmasTree() {
  return (
    <svg
      className={styles.svg}
      viewBox="0 0 400 520"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tree-body" x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="var(--tree-top)" />
          <stop offset="52%" stopColor="var(--tree-mid)" />
          <stop offset="100%" stopColor="var(--tree-low)" />
        </linearGradient>
        <linearGradient id="tree-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--snow)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--snow)" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="tree-star-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--star)" stopOpacity="0.7" />
          <stop offset="100%" stopColor="var(--star)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tree-inner-light" cx="45%" cy="30%" r="65%">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.16)" />
          <stop offset="70%" stopColor="rgba(255, 255, 255, 0)" />
        </radialGradient>
      </defs>

      <ellipse cx="200" cy="492" rx="150" ry="17" fill="rgba(0, 0, 0, 0.34)" />

      <g className={styles.body}>
        <rect x="186" y="432" width="28" height="56" rx="8" fill="#4a3120" />
        <rect x="186" y="432" width="11" height="56" rx="6" fill="rgba(255, 255, 255, 0.07)" />

        {TIERS.map((tier) => (
          <path key={`tier-${tier.top}`} d={tierPath(tier)} fill="url(#tree-body)" />
        ))}

        {TIERS.map((tier) => (
          <g key={`snow-${tier.top}`}>
            <path
              d={snowEdge(tier)}
              fill="none"
              stroke="url(#tree-snow)"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.46"
            />
            <path
              d={snowEdge(tier)}
              fill="none"
              stroke="rgba(4, 24, 16, 0.18)"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.26"
              transform="translate(0, 5)"
            />
          </g>
        ))}

        <path d={tierPath(TIERS[2]!)} fill="url(#tree-inner-light)" opacity="0.5" />

        <g fill="none" stroke="rgba(255, 255, 255, 0.16)" strokeLinecap="round">
          <path d="M152 292 C 172 302 228 302 248 292" strokeWidth="1.2" opacity="0.6" />
          <path d="M120 392 C 152 406 248 406 280 392" strokeWidth="1.2" opacity="0.5" />
        </g>
      </g>

      <circle className={styles.starGlow} cx="200" cy="40" r="38" fill="url(#tree-star-glow)" />
      <path
        className={styles.star}
        d="M200 12 206.8 31.6 227 32.6 211.2 45.2 216.2 64.8 200 53.8 183.8 64.8 188.8 45.2 173 32.6 193.2 31.6 Z"
        fill="var(--star)"
      />
    </svg>
  );
}
