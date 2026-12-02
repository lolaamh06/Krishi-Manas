import { useEffect, useState } from 'react';
import { fetchHealth } from '../shared/api/health.js';

const STATUS_TEXT = {
  checking: 'API: checking',
  ok: 'API: ok',
  unreachable: 'API: unreachable',
};

export default function App() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    fetchHealth().then((healthy) => {
      if (active) setStatus(healthy ? 'ok' : 'unreachable');
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 bg-bg p-4 text-center text-ink">
      <h1 className="text-4xl font-bold text-accent">KrishiManas</h1>
      <p className="text-muted">Phase 0 foundation</p>
      <p role="status" className="mt-4 rounded-lg bg-surface px-4 py-2 text-sm">
        {STATUS_TEXT[status]}
      </p>
    </main>
  );
}
