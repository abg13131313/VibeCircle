import React, { Component, ReactNode } from 'react';
import { supabase } from '../src/config/supabase';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, resetError: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  sessionRecovered: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      sessionRecovered: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error details
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    this.setState({
      error,
      errorInfo,
    });

    // Attempt session recovery
    this.attemptSessionRecovery();
  }

  attemptSessionRecovery = async () => {
    try {
      console.log('Attempting session recovery...');

      // Try to recover session from Supabase
      const { data: { session }, error } = await supabase.auth.getSession();

      if (session && !error) {
        console.log('Session recovered successfully');
        this.setState({ sessionRecovered: true });

        // Optional: Auto-reset error after successful session recovery
        setTimeout(() => {
          this.resetError();
        }, 1000);
      } else {
        console.log('No session to recover or recovery failed:', error);
      }
    } catch (err) {
      console.error('Session recovery failed:', err);
    }
  };

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      sessionRecovered: false,
    });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      // Custom fallback UI provided by parent
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.resetError);
      }

      // Default fallback UI
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '2rem',
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '3rem',
            maxWidth: '600px',
            width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }}>
            <div style={{
              fontSize: '48px',
              marginBottom: '1rem',
              textAlign: 'center',
            }}>⚠️</div>

            <h1 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#1a202c',
              marginBottom: '1rem',
              textAlign: 'center',
            }}>
              Oops! Something went wrong
            </h1>

            <p style={{
              color: '#4a5568',
              marginBottom: '1.5rem',
              textAlign: 'center',
              lineHeight: '1.6',
            }}>
              {this.state.sessionRecovered
                ? 'Your session has been recovered. Click below to continue.'
                : 'We encountered an unexpected error. Don\'t worry, your data is safe.'}
            </p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details style={{
                background: '#f7fafc',
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1.5rem',
                fontSize: '14px',
              }}>
                <summary style={{
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  marginBottom: '0.5rem',
                  color: '#2d3748',
                }}>
                  Error Details (Development Only)
                </summary>
                <div style={{
                  color: '#c53030',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  marginTop: '0.5rem',
                }}>
                  {this.state.error.toString()}
                  {this.state.errorInfo && (
                    <pre style={{ marginTop: '0.5rem', fontSize: '11px' }}>
                      {this.state.errorInfo.componentStack}
                    </pre>
                  )}
                </div>
              </details>
            )}

            <div style={{
              display: 'flex',
              gap: '1rem',
              flexDirection: 'column',
            }}>
              <button
                onClick={this.resetError}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                {this.state.sessionRecovered ? '✓ Continue' : 'Try Again'}
              </button>

              <button
                onClick={() => window.location.reload()}
                style={{
                  background: 'transparent',
                  color: '#667eea',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: '2px solid #667eea',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#667eea';
                  e.currentTarget.style.color = 'white';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#667eea';
                }}
              >
                Reload Page
              </button>
            </div>

            {this.state.sessionRecovered && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1rem',
                background: '#c6f6d5',
                color: '#22543d',
                borderRadius: '8px',
                textAlign: 'center',
                fontSize: '14px',
              }}>
                ✓ Session recovered successfully
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
