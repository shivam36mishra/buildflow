import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Enable installable production builds on secure origins (including localhost).
// Leave Vite development/HMR untouched and allow normal website use if a browser
// does not support service workers or registration fails.
if (import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    }).catch(() => {
      console.warn('BuildFlow app installation support is unavailable in this browser.')
    })
  }, { once: true })
}
