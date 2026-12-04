import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-6">
          <div className="max-w-lg w-full p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <div className="flex items-center gap-2 text-light-error">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                error
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Something went wrong
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Maplebrook encountered an unexpected error while syncing data. Please reload the page
              to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-fit px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
