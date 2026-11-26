import { Component, type ReactNode } from 'react'

/** Se qualcosa si rompe, mostra un messaggio invece di una pagina vuota. I dati restano in IndexedDB. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 text-center">
        <h1 className="text-2xl font-semibold">Qualcosa è andato storto</h1>
        <p className="mt-2 text-muted">I tuoi dati sono al sicuro. Ricarica l'app per continuare.</p>
        <p className="mt-2 break-words text-sm text-muted">{this.state.error.message}</p>
        <button type="button" className="btn-lime mt-6 px-8" onClick={() => location.reload()}>
          Ricarica
        </button>
      </div>
    )
  }
}
