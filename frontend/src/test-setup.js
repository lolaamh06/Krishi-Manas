// jsdom has no IntersectionObserver, which framer-motion uses for in-view animations.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};

// jsdom has no ResizeObserver, which Radix uses to size radio and select controls.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom cannot create WebGL contexts and logs a warning when asked; answer "none" quietly.
HTMLCanvasElement.prototype.getContext = () => null;
