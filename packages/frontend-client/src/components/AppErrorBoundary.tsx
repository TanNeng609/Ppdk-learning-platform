import React from 'react';

export class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeContent: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <h1>Oops, something went wrong</h1>
          <p>Let’s try opening the app again.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ padding: '14px 24px', fontSize: '1.1rem', cursor: 'pointer' }}
          >
            Try again
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
