// jsdom has no IntersectionObserver, which framer-motion uses for in-view animations.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};
