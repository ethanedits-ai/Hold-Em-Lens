import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { injectCanvasAppIcons } from './lib/iconCanvasRenderer.ts';
import './index.css';

injectCanvasAppIcons();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
