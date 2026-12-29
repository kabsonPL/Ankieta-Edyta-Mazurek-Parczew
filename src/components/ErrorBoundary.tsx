import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Wystąpił nieoczekiwany błąd aplikacji.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper px-6 py-20 flex items-center justify-center">
          <div className="max-w-lg w-full bg-surface border border-hairline rounded-lg p-8 text-center">
            <p className="text-xs font-mono tracking-wider uppercase text-ink-muted mb-3">
              Przerwa techniczna
            </p>
            <h1 className="font-serif text-2xl font-semibold text-ink mb-3">
              Nie udało się wczytać strony
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed mb-6">
              Przepraszamy za utrudnienia. Twoje zapisane lokalnie odpowiedzi nie zostały
              wysłane bez Twojej zgody. Odśwież stronę, aby spróbować ponownie.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-navy text-white rounded-md hover:bg-navy-hover transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Odśwież stronę
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
