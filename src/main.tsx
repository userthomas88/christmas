import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { revokeAllPhotoUrls } from './features/photos/objectUrlCache';
import './styles/tokens.css';
import './styles/global.css';
import './styles/animations.css';

const container = document.getElementById('root');
if (!container) throw new Error('缺少 #root 容器');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

window.addEventListener('beforeunload', () => {
  revokeAllPhotoUrls();
});
