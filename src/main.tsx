import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/App'
import '@/styles/index.css'

// Prevent a file dropped outside the picker from navigating away from an unsaved draft.
function keepFilesInTab(event: DragEvent) {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault()
}
window.addEventListener('dragover', keepFilesInTab)
window.addEventListener('drop', keepFilesInTab)
const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="shell py-12">
        <h1 className="text-2xl font-bold">This view could not load</h1>
        <p role="alert">
          Reload to start a new session. Unsaved changes will be cleared.
        </p>
        <a className="button button-link" href="/">
          Reload home
        </a>
      </main>
    ) : (
      this.props.children
    )
  }
}
createRoot(root, {
  onCaughtError: () => {
    /* Never send document context to a logger. */
  },
}).render(
  <StrictMode>
    <AppBoundary>
      <App />
    </AppBoundary>
  </StrictMode>,
)
