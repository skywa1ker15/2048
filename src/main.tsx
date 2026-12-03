import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/outfit';
import '@fontsource/orbitron/700.css';
import '@fontsource/orbitron/900.css';
import './styles/app.css';
import App from './App';
import { registerSW } from 'virtual:pwa-register';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator && !(window as unknown as { Capacitor?: unknown }).Capacitor) {
  registerSW({ immediate: true });
}
