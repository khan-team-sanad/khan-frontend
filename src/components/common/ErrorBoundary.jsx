import { Component } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';

/** App-wide boundary: a render crash shows a recoverable error instead of a blank page. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-lg p-6">
          <ErrorState
            title="حدث خطأ غير متوقع"
            message="نعتذر. أعد تحميل الصفحة، وإن تكرر الخطأ تواصل معنا."
            onRetry={() => {
              this.setState({ error: null });
              window.location.reload();
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
