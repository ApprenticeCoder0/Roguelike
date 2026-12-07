import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: '#0a0807',
            color: '#e8dcc8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: 'monospace',
          }}
        >
          <div
            style={{
              maxWidth: '640px',
              border: '2px solid #c89d54',
              backgroundColor: '#17120e',
              padding: '20px',
            }}
          >
            <h1 style={{ color: '#f3d078', marginTop: 0, fontSize: '18px' }}>
              Magic Survival — Erro de Inicialização
            </h1>
            <p style={{ color: '#c4b59e', fontSize: '14px' }}>
              Ocorreu um erro ao carregar o jogo neste navegador:
            </p>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                backgroundColor: '#090705',
                padding: '12px',
                border: '1px solid #4d3b2d',
                color: '#ef4444',
                fontSize: '12px',
              }}
            >
              {this.state.error.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                marginTop: '12px',
                padding: '8px 16px',
                backgroundColor: '#781d18',
                color: '#fff5e4',
                border: '1px solid #f3d078',
                cursor: 'pointer',
                fontFamily: 'monospace',
                fontSize: '13px',
                fontWeight: 'bold',
              }}
            >
              Recarregar Jogo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
