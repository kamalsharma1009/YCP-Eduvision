import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ivory text-charcoal flex flex-col items-center justify-center p-6 text-center">
          <div className="h-14 w-14 rounded-2xl bg-peach flex items-center justify-center mb-4">
            <AlertTriangle className="h-7 w-7 text-charcoal" />
          </div>
          <h1 className="font-serif text-3xl font-semibold">Unexpected Interface Error</h1>
          <p className="text-sm text-muted max-w-md mt-2">
            {this.state.error?.message || 'A rendering error occurred. Reloading usually resolves this.'}
          </p>
          <Button
            className="mt-6"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.href = '/';
            }}
          >
            <RefreshCw className="h-4 w-4" /> Reload Application
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
