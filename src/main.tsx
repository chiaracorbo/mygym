import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/outfit'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'

// Chiede al browser di non cancellare IndexedDB quando lo spazio scarseggia (best effort).
void navigator.storage?.persist?.().catch(() => undefined)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <App />
      </HashRouter>
    </ErrorBoundary>
  </React.StrictMode>,
)
