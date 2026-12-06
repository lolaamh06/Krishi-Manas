import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color } from 'three';
import { useZoneColors } from './zones.js';

const SPACING = 1.1;

function Plots({ layout, drift }) {
  const group = useRef();
  const colors = useZoneColors();
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!drift) return undefined;
    const move = (event) => {
      pointer.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: (event.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [drift]);

  useFrame((state) => {
    if (!group.current || !drift) return;
    const target =
      Math.PI / 4 + pointer.current.x * 0.25 + Math.sin(state.clock.elapsedTime * 0.2) * 0.08;
    group.current.rotation.y += (target - group.current.rotation.y) * 0.04;
    group.current.rotation.x += (pointer.current.y * 0.08 - group.current.rotation.x) * 0.04;
  });

  const rows = layout.length;
  const cols = layout[0].length;
  const plots = useMemo(
    () =>
      layout.flatMap((line, row) =>
        line.map((zone, col) => ({
          key: `${row}-${col}`,
          zone,
          x: (col - (cols - 1) / 2) * SPACING,
          z: (row - (rows - 1) / 2) * SPACING,
          height: 0.18 + ((row * 7 + col * 3) % 3) * 0.1,
        })),
      ),
    [layout, rows, cols],
  );

  return (
    <group ref={group} rotation={[0, Math.PI / 4, 0]}>
      {plots.map((plot) => {
        const [r, g, b] = colors[plot.zone];
        return (
          <mesh key={plot.key} position={[plot.x, plot.height / 2, plot.z]}>
            <boxGeometry args={[0.98, plot.height, 0.98]} />
            <meshStandardMaterial
              color={new Color().setRGB(r, g, b, 'srgb')}
              flatShading
              roughness={0.9}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Low-poly plots coloured by zone. Loaded lazily by `Lazy3D`; never imported directly.
 * `drift` follows the pointer slowly; without it the scene renders once and stays still.
 */
export default function PlotsScene({ layout, drift, active, onReady }) {
  return (
    <Canvas
      frameloop={drift && active ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 7.4, 9.8], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={onReady}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 3]} intensity={1.6} />
      <Plots layout={layout} drift={drift} />
    </Canvas>
  );
}
