import '@xyflow/react/dist/style.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { startCommands } from './commands'
import ErrorBoundary from './components/ErrorBoundary'
import { log } from './log'
import AppThemeProvider from './styles/Theme'

window.addEventListener('error', (event) => log.error(event.error ?? event.message))
window.addEventListener('unhandledrejection', (event) => log.error(event.reason))

startCommands()

void window.api.getThemePreference().then((initialPreference) => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <AppThemeProvider initialPreference={initialPreference}>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </AppThemeProvider>
    </StrictMode>,
  )
})
