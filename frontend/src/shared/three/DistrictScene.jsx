import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color } from 'three';
import { useZoneColors } from './zones.js';

const SPACING = 1.25;
const COLUMNS = 4;

/** Block height from a farmer count. The tallest block is always 2.2 units, so the scene fits. */
function heightOf(farmers, max) {
  return 0.25 + (max ? (farmers / max) * 1.95 : 0);
}

function Blocks({ blocks, drift }) {
  const group = useRef();
  const colors = useZoneColors();
  const max = Math.max(...blocks.map((block) => block.farmers), 0);
  const rows = Math.ceil(blocks.length / COLUMNS);
  const placed = useMemo(
    () =>
      blocks.map((block, index) => ({
        ...block,
        x: ((index % COLUMNS) - (COLUMNS - 1) / 2) * SPACING,
        z: (Math.floor(index / COLUMNS) - (rows - 1) / 2) * SPACING,
        height: heightOf(block.farmers, max),
      })),
    [blocks, max, rows],
  );
  useFrame((state) => {
    if (group.current && drift) {
      group.current.rotation.y = Math.PI / 5 + Math.sin(state.clock.elapsedTime * 0.25) * 0.12;
    }
  });
  return (
    <group ref={group} rotation={[0, Math.PI / 5, 0]}>
      {placed.map((block) => {
        const [r, g, b] = colors[block.zone] ?? colors.none;
        return (
          <mesh key={block.id} position={[block.x, block.height / 2, block.z]}>
            <boxGeometry args={[1, block.height, 1]} />
            <meshStandardMaterial color={new Color().setRGB(r, g, b, 'srgb')} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Schematic taluk blocks: column height is the farmer count and colour is the worst zone. It is not a map and
 * not to scale. Loaded lazily by `District3D`; never imported directly.
 */
export default function DistrictScene({ blocks, drift, active, onReady }) {
  return (
    <Canvas
      frameloop={drift && active ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 6.5, 8.5], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={onReady}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 3]} intensity={1.6} />
      <Blocks blocks={blocks} drift={drift} />
    </Canvas>
  );
}
