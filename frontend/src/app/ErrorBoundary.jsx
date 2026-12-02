import { Component } from 'react';
import i18n from '../i18n/index.js';
import { ErrorState } from '../shared/ui/states.jsx';

/** Catches render errors anywhere below it and offers a reload. Shows no technical detail to the user. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-bg p-4">
        <ErrorState
          title={i18n.t('boundary.title')}
          body={i18n.t('boundary.body')}
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }
}
