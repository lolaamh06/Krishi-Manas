import { useEffect, useState } from 'react';
import { afterPaint } from '../lib/afterPaint.js';
import { useReducedMotion } from '../motion/index.js';

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function saveData() {
  return Boolean(navigator.connection?.saveData);
}

/**
 * True when a 3D scene may be loaded: after first paint, with WebGL, without reduced motion,
 * and when the connection is not asking to save data. Otherwise the 2D fallback stays.
 */
export function useCan3D() {
  const reduced = useReducedMotion();
  const [capable, setCapable] = useState(false);
  useEffect(() => afterPaint(() => setCapable(!saveData() && hasWebGL())), []);
  return capable && !reduced;
}
