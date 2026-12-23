import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { isDynamicImportError } from '../utils/lazyWithRetry';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Portfolio ErrorBoundary intercepted an unexpected runtime error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    if (isDynamicImportError(this.state.error) && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      const isModuleLoadFailure = isDynamicImportError(this.state.error);
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6 transition-colors duration-200">
          <div className="theme-card-surface max-w-xl w-full p-8 rounded-3xl shadow-2xl backdrop-blur-xl space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 mx-auto flex items-center justify-center text-amber-700 dark:text-amber-400 shadow-lg shadow-amber-500/10">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {isModuleLoadFailure
                  ? 'A view update needs a quick reload'
                  : 'Something encountered an unexpected pause'}
              </h1>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {isModuleLoadFailure
                  ? 'This module could not be fetched because the preview restarted or the connection paused momentarily. Reloading brings back the latest version cleanly.'
                  : 'A non-critical rendering event occurred. The portfolio recovered safely without losing application state.'}
              </p>
            </div>

            {this.state.error && (
              <div className="text-left p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono text-xs text-rose-700 dark:text-rose-300 overflow-x-auto max-h-40 space-y-2">
                <p className="font-semibold text-rose-700 dark:text-rose-400 break-words">
                  {this.state.error.name}: {this.state.error.message}
                </p>
                {this.state.errorInfo?.componentStack && (
                  <pre className="text-[10px] text-[var(--text-muted)] whitespace-pre-wrap break-words">
                    {this.state.errorInfo.componentStack.slice(0, 320)}
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="theme-btn-primary gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isModuleLoadFailure ? 'Reload & Retry' : 'Resume Session'}</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="theme-btn-secondary gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Reload Portfolio</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
