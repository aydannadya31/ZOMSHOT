import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { NativeAuthBridge } from './components/NativeAuthBridge.tsx';
import { isNativeAuthBridgeMode } from './game/nativeAuth.ts';
import './index.css';

const isNativeAuthMode = isNativeAuthBridgeMode(window.location.search);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>{isNativeAuthMode ? <NativeAuthBridge /> : <App />}</ErrorBoundary>
);
