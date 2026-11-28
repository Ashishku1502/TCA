import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

/**
 * Global React Error Boundary.
 * Catches rendering errors gracefully and displays a branded fallback UI
 * instead of a white screen. Logs errors to the monitoring system.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ errorInfo });

    // Dispatch to monitoring system
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('tca_monitoring_event', {
        detail: {
          type: 'error',
          source: 'React ErrorBoundary',
          message: `Component crash: ${error.message}`,
          payload: {
            errorName: error.name,
            stack: error.stack?.substring(0, 800),
            componentStack: errorInfo.componentStack?.substring(0, 500)
          },
          timestamp: new Date().toISOString()
        }
      });
      window.dispatchEvent(event);
    }

    console.error('[TCA ErrorBoundary] Caught render error:', error, errorInfo);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0a0a0a',
            color: '#ffffff',
            fontFamily: "'Outfit', 'Inter', sans-serif",
            padding: '24px'
          }}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              border: '1px solid rgba(255,255,255,0.1)',
              padding: '48px 40px',
              textAlign: 'center'
            }}
          >
            {/* Error icon */}
            <div
              style={{
                width: '48px',
                height: '48px',
                margin: '0 auto 24px',
                border: '2px solid #ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 900,
                color: '#ef4444'
              }}
            >
              !
            </div>

            <div
              style={{
                fontSize: '8px',
                letterSpacing: '0.3em',
                textTransform: 'uppercase' as const,
                color: 'rgba(255,255,255,0.35)',
                fontWeight: 800,
                marginBottom: '8px'
              }}
            >
              SYSTEM FAULT DETECTED
            </div>

            <h1
              style={{
                fontSize: '18px',
                fontWeight: 800,
                textTransform: 'uppercase' as const,
                letterSpacing: '0.15em',
                marginBottom: '16px'
              }}
            >
              Something Went Wrong
            </h1>

            <p
              style={{
                fontSize: '12px',
                color: 'rgba(255,255,255,0.5)',
                lineHeight: '1.8',
                marginBottom: '24px',
                fontWeight: 500
              }}
            >
              An unexpected error occurred while rendering the application. 
              Our monitoring systems have been notified. Please try reloading the page.
            </p>

            {/* Error details in monospace */}
            {this.state.error && (
              <div
                style={{
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  padding: '16px',
                  marginBottom: '24px',
                  textAlign: 'left',
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  fontSize: '10px',
                  color: '#ef4444',
                  maxHeight: '120px',
                  overflow: 'auto',
                  wordBreak: 'break-all' as const,
                  lineHeight: '1.6'
                }}
              >
                {this.state.error.message}
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={this.handleReload}
                style={{
                  padding: '12px 32px',
                  backgroundColor: '#f4f4f0',
                  color: '#000000',
                  border: '1px solid #ffffff',
                  fontSize: '9px',
                  fontWeight: 800,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase' as const,
                  cursor: 'pointer',
                  fontFamily: "'Outfit', sans-serif"
                }}
              >
                Reload Page
              </button>
              <button
                onClick={this.handleReset}
                style={{
                  padding: '12px 32px',
                  backgroundColor: 'transparent',
                  color: 'rgba(255,255,255,0.6)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  fontSize: '9px',
                  fontWeight: 800,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase' as const,
                  cursor: 'pointer',
                  fontFamily: "'Outfit', sans-serif"
                }}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
