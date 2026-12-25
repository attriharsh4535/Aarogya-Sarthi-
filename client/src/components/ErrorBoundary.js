import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center',
          justifyContent: 'center', background: '#F1F5F9', padding: 24,
        }}>
          <div style={{
            background: 'white', borderRadius: 16, padding: '40px 48px',
            textAlign: 'center', maxWidth: 480, boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
            border: '1px solid #FEE2E2',
          }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
            <h2 style={{ color: '#1B3A6B', marginBottom: 8, fontSize: '1.3rem' }}>
              Something went wrong
            </h2>
            <p style={{ color: '#6B7280', marginBottom: 24, lineHeight: 1.6 }}>
              An unexpected error occurred. Please refresh the page to continue.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 28px', background: '#2563EB', color: 'white',
                border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer',
                fontSize: '0.95rem',
              }}
            >
              Refresh Page
            </button>
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <pre style={{
                marginTop: 24, textAlign: 'left', background: '#FEF2F2',
                padding: 12, borderRadius: 8, fontSize: '0.72rem',
                color: '#991B1B', overflow: 'auto', maxHeight: 160,
              }}>
                {this.state.error.toString()}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
