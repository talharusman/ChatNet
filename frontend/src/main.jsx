import React from 'react';
import ReactDOM from 'react-dom/client';

function renderFatalError(error) {
  const root = document.getElementById('root');
  if (!root) return;

  root.innerHTML = `
    <div style="
      min-height: 100vh;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f5f5;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: #1f2937;
      padding: 24px;
      box-sizing: border-box;
    ">
      <div style="
        width: min(760px, 100%);
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 10px;
        padding: 20px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
      ">
        <h1 style="margin: 0 0 8px 0; font-size: 22px;">ChatNet failed to load</h1>
        <p style="margin: 0 0 12px 0; color: #4b5563;">
          The app hit a startup error. Check your frontend .env values and dev server logs.
        </p>
        <pre style="
          margin: 0;
          background: #111827;
          color: #f3f4f6;
          padding: 12px;
          border-radius: 8px;
          white-space: pre-wrap;
          word-break: break-word;
          font-size: 12px;
          line-height: 1.5;
        ">${String(error?.stack || error?.message || error)}</pre>
      </div>
    </div>
  `;
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('React render error:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f5f5f5',
            padding: '24px',
            boxSizing: 'border-box',
            fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
          }}
        >
          <div
            style={{
              width: 'min(760px, 100%)',
              background: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '10px',
              padding: '20px',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.08)',
            }}
          >
            <h1 style={{ margin: '0 0 8px 0', fontSize: '22px', color: '#111827' }}>
              ChatNet crashed
            </h1>
            <p style={{ margin: '0 0 12px 0', color: '#4b5563' }}>
              A runtime error occurred while rendering.
            </p>
            <pre
              style={{
                margin: 0,
                background: '#111827',
                color: '#f3f4f6',
                padding: '12px',
                borderRadius: '8px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: '12px',
                lineHeight: 1.5,
              }}
            >
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

async function bootstrap() {
  const rootElement = document.getElementById('root');
  if (!rootElement) return;

  try {
    const { default: App } = await import('./App');

    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </React.StrictMode>
    );
  } catch (error) {
    console.error('Bootstrap error:', error);
    renderFatalError(error);
  }
}

bootstrap();
