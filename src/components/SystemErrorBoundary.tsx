import React from 'react';
import { SystemMaintenanceView } from './SystemMaintenanceView';

interface SystemErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class SystemErrorBoundary extends React.Component<
  { children: React.ReactNode },
  SystemErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): SystemErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[WVSU-CAF OSA ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <SystemMaintenanceView
          reason="error"
          errorDetail={this.state.errorMessage}
          onRetry={() => {
            this.setState({ hasError: false, errorMessage: null });
            window.location.hash = '#home';
            window.location.reload();
          }}
        />
      );
    }

    return this.props.children;
  }
}
