import React from 'react';
import LoadingIndicator from './LoadingIndicator';
import './SessionLoading.css';

export default function SessionLoading() {
  return (
    <main className="session-loading" aria-busy="true">
      <div className="session-loading__indicator" role="status" aria-live="polite">
        <LoadingIndicator />
        <span>Loading ByteSaver…</span>
      </div>
    </main>
  );
}
