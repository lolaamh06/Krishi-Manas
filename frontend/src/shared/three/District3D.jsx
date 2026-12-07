import clsx from 'clsx';
import { Component, lazy, Suspense, useState } from 'react';
import { DistrictGrid } from './DistrictGrid.jsx';
import { useCan3D } from './useCan3D.js';

const DistrictScene = lazy(() => import('./DistrictScene.jsx'));

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The schematic district in 3D with a 2D fallback. The 2D grid is always drawn first and stays when WebGL is
 * missing, motion is reduced, data saving is on, or the chunk fails to load.
 * @param {{blocks: Array<{id: number, name: string, farmers: number, zone: string}>, className?: string}} props
 */
export function District3D({ blocks, className }) {
  const can3D = useCan3D();
  const [ready, setReady] = useState(false);
  return (
    <div aria-hidden="true" className={clsx('relative', className)}>
      <DistrictGrid
        blocks={blocks}
        className={clsx('transition-opacity duration-slow ease-out', ready && 'opacity-0')}
      />
      {can3D ? (
        <SceneBoundary>
          <Suspense fallback={null}>
            <div
              className={clsx(
                'absolute inset-0 transition-opacity duration-slow ease-out',
                ready ? 'opacity-100' : 'opacity-0',
              )}
            >
              <DistrictScene blocks={blocks} drift active onReady={() => setReady(true)} />
            </div>
          </Suspense>
        </SceneBoundary>
      ) : null}
    </div>
  );
}
