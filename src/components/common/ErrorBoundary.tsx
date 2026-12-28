import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--vf-bg)] text-[var(--vf-text)]">
          <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-[var(--vf-surface)] p-6 space-y-4">
            <h1 className="text-lg font-bold text-red-400">Something went wrong</h1>
            <p className="text-sm text-[var(--vf-text-muted)]">
              Your workout data is stored safely in IndexedDB. Reload to recover.
            </p>
            {this.state.errorMessage && (
              <pre className="text-xs bg-black/20 p-3 rounded-lg overflow-x-auto text-red-300">
                {this.state.errorMessage}
              </pre>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-semibold"
            >
              Reload Personall Fitness
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
