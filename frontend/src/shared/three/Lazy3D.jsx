import clsx from 'clsx';
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { PlotGrid } from './PlotGrid.jsx';
import { useCan3D } from './useCan3D.js';

const PlotsScene = lazy(() => import('./PlotsScene.jsx'));

/** Catches a failed chunk load or a WebGL error and drops back to the 2D plots. */
class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * A 3D plot scene with a 2D fallback. The fallback is always rendered first and stays if WebGL is missing,
 * motion is reduced, data saving is on, the scene is not yet near the viewport, or the scene fails to load.
 * The whole block is hidden from assistive technology; put a text alternative next to it.
 * @param {{layout: string[][], className?: string, whenVisible?: boolean}} props
 */
export function Lazy3D({ layout, className, whenVisible = false }) {
  const can3D = useCan3D();
  const box = useRef(null);
  const [near, setNear] = useState(!whenVisible);
  const [onScreen, setOnScreen] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: '300px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const show = can3D && near;
  return (
    <div ref={box} aria-hidden="true" className={clsx('relative', className)}>
      <PlotGrid
        layout={layout}
        className={clsx(
          'h-full w-full transition-opacity duration-slow ease-out',
          ready && 'opacity-0',
        )}
      />
      {show ? (
        <SceneBoundary>
          <Suspense fallback={null}>
            <div
              className={clsx(
                'absolute inset-0 transition-opacity duration-slow ease-out',
                ready ? 'opacity-100' : 'opacity-0',
              )}
            >
              <PlotsScene
                layout={layout}
                drift={finePointer()}
                active={onScreen}
                onReady={() => setReady(true)}
              />
            </div>
          </Suspense>
        </SceneBoundary>
      ) : null}
    </div>
  );
}
