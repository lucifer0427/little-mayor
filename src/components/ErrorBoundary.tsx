import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  message?: string;
  onFallback?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  fallbackActive: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      fallbackActive: false,
    };
  }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, info);
  }

  render(): React.ReactNode {
    const { hasError, fallbackActive } = this.state;
    const {
      children,
      title = '哎呀，畫面遇到了一點小狀況！',
      message = '別擔心，你的選戰進度都有自動存檔喔！可以試著重新載入畫面。',
      onFallback,
    } = this.props;

    if (fallbackActive) {
      return (
        <div
          className="city-viewport"
          style={{
            display: 'grid',
            placeItems: 'center',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div className="clay-card" style={{ maxWidth: 420 }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🗺️✨</div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>已切換為右側清單模式</h2>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              一樣可以點擊右側「今日行程」清單拜訪寶島幸福市所有地點喔！
            </p>
          </div>
        </div>
      );
    }

    if (hasError) {
      return (
        <div
          className={onFallback ? 'city-viewport' : 'game-stage'}
          style={{
            display: 'grid',
            placeItems: 'center',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div className="clay-card" style={{ maxWidth: 460, width: '100%' }}>
            <div style={{ fontSize: '2.6rem', marginBottom: '0.5rem' }}>🧸🛠️</div>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>{title}</h2>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
              {message}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="clay-btn clay-btn--orange"
                onClick={() => window.location.reload()}
              >
                🔄 重新載入
              </button>
              {onFallback && (
                <button
                  type="button"
                  className="clay-btn clay-btn--blue"
                  onClick={() => {
                    this.setState({ fallbackActive: true });
                    onFallback();
                  }}
                >
                  📋 改用右側清單模式
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return children;
  }
}
