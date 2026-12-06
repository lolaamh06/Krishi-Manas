import { Skeleton } from '../ui/Skeleton.jsx';
import { ErrorState, OfflineState } from '../ui/states.jsx';
import { isOffline } from './errors.js';

/**
 * Renders loading, offline and error states for a TanStack query, then `children(data)` once data exists.
 * `skeleton` is the loading shape; the default is two bars.
 */
export function QueryBoundary({ query, skeleton, children }) {
  if (query.isPending) {
    return (
      skeleton ?? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )
    );
  }
  if (query.isError) {
    return isOffline(query.error) ? (
      <OfflineState onRetry={() => query.refetch()} />
    ) : (
      <ErrorState onRetry={() => query.refetch()} />
    );
  }
  return children(query.data);
}
