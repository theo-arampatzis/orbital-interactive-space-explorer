import { Component, type ReactNode } from 'react'

/** Shows a message in place of a blank page if the 3D view cannot start. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p className="error" role="alert">
        The 3D view could not start. Reload the page. If that does not help, check that hardware
        acceleration (WebGL) is turned on in your browser settings.
      </p>
    )
  }
}
