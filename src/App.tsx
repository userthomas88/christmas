import { useEffect } from 'react';
import { ControlBar } from '@/components/ControlBar';
import { Gallery } from '@/components/Gallery';
import { GreetingCard } from '@/components/GreetingCard';
import { Header } from '@/components/Header';
import { Lightbox } from '@/components/Lightbox';
import { SiteFooter } from '@/components/SiteFooter';
import { Toast } from '@/components/common/Toast';
import { TreeStage } from '@/components/tree/TreeStage';
import { STORAGE_BLOCKED_NOTE } from '@/features/copy/defaults';
import { useTreeStore } from '@/store/useTreeStore';
import styles from './App.module.css';

export default function App() {
  const hydrate = useTreeStore((state) => state.hydrate);
  const storageBlocked = useTreeStore((state) => state.storageBlocked);
  const title = useTreeStore((state) => state.copy.title);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <div className={styles.page}>
      {storageBlocked ? (
        <div className={styles.banner} role="status">
          {STORAGE_BLOCKED_NOTE}
        </div>
      ) : null}

      <main className={styles.shell}>
        <div className={styles.sideCol}>
          <div className={styles.headerArea}>
            <Header />
          </div>
          <div className={styles.controlsArea}>
            <ControlBar />
          </div>
          <div className={styles.greetingArea}>
            <GreetingCard />
          </div>
        </div>

        <div className={styles.stageCol}>
          <div className={styles.stageSticky}>
            <TreeStage />
          </div>
        </div>

        <div className={styles.galleryArea}>
          <Gallery />
        </div>

        <div className={styles.footerArea}>
          <SiteFooter />
        </div>
      </main>

      <Lightbox />
      <Toast />
    </div>
  );
}
