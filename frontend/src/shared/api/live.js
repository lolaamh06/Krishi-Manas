import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api } from './client.js';
import { keys } from './keys.js';

const POLL_MS = 30_000;
const BACKOFF_MS = [1000, 2000, 5000, 10_000, 30_000];

/** Which cached data a notification makes stale. */
export function keysForNotification(notification) {
  const affected = [keys.notifications, keys.farmer.case, keys.farmer.status, keys.farmer.scores];
  affected.push(['mitra', 'cases'], ['mitra', 'farmers'], ['mitra', 'analytics'], ['admin']);
  if (notification?.case_id) {
    affected.push(keys.mitra.caseDetail(notification.case_id), keys.messages(notification.case_id));
  }
  return affected;
}

/**
 * Connects to the event stream while `enabled`. Reconnects with backoff, refetching after each reconnect so
 * nothing is missed, and falls back to polling every 30 seconds while the stream is down.
 * @returns {'live' | 'reconnecting'}
 */
export function useLiveEvents(enabled) {
  const queryClient = useQueryClient();
  const [state, setState] = useState('reconnecting');
  const attempt = useRef(0);

  useEffect(() => {
    if (!enabled || typeof EventSource === 'undefined') return undefined;
    let source;
    let timer;
    let closed = false;

    const invalidate = (notification) => {
      for (const key of keysForNotification(notification)) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    };

    const connect = () => {
      source = new EventSource('/api/events');
      source.onopen = () => {
        if (attempt.current > 0) invalidate(null);
        attempt.current = 0;
        setState('live');
      };
      source.addEventListener('notification', (event) => {
        try {
          invalidate(JSON.parse(event.data));
        } catch {
          invalidate(null);
        }
      });
      source.onerror = () => {
        setState('reconnecting');
        source.close();
        if (closed) return;
        const wait = BACKOFF_MS[Math.min(attempt.current, BACKOFF_MS.length - 1)];
        attempt.current += 1;
        timer = setTimeout(connect, wait);
      };
    };
    connect();

    return () => {
      closed = true;
      clearTimeout(timer);
      source?.close();
    };
  }, [enabled, queryClient]);

  return enabled ? state : 'reconnecting';
}

/** Notifications list with a 30 second poll that only runs while the live stream is down. */
export function useNotifications(live) {
  return useQuery({
    queryKey: keys.notifications,
    queryFn: () => api.get('/api/notifications'),
    refetchInterval: live === 'live' ? false : POLL_MS,
  });
}
