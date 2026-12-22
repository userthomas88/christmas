import { useEffect, useState } from 'react';
import styles from './SafeImage.module.css';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string | undefined;
  loading?: 'lazy' | 'eager' | undefined;
}

/** 加载失败的图片显示占位图形，不出现破图图标（F5 边界） */
export function SafeImage({ src, alt, className, loading = 'lazy' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <div className={`${styles.fallback} ${className ?? ''}`} role="img" aria-label={alt} />;
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
