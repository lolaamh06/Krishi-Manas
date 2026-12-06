import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import autoprefixer from 'autoprefixer';
import tailwindcss from 'tailwindcss';
import { defineConfig } from 'vite';

/**
 * The landing chunk and the shared chunks it imports are otherwise requested only after the entry script has run,
 * which makes a download chain. On the landing route only, start them in parallel with the entry. Build only.
 */
function preloadLandingChunks() {
  return {
    name: 'preload-landing-chunks',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return html;
        const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
        const landing = chunks.find((chunk) => chunk.facadeModuleId?.endsWith('LandingPortal.jsx'));
        const entry = chunks.find((chunk) => chunk.isEntry);
        if (!landing || !entry) return html;
        const skip = new Set([entry.fileName, ...entry.imports]);
        const files = new Set();
        const visit = (name) => {
          if (files.has(name) || skip.has(name) || !bundle[name]) return;
          files.add(name);
          bundle[name].imports.forEach(visit);
        };
        visit(landing.fileName);
        const list = JSON.stringify([...files].map((file) => `/${file}`));
        const script =
          `<script>if(location.pathname==='/'){${list}.forEach(function(h){` +
          `var l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href=h;` +
          `document.head.appendChild(l)})}</script>`;
        return html.replace('</head>', `${script}</head>`);
      },
    },
  };
}

const tailwindConfig = fileURLToPath(new URL('./tailwind.config.js', import.meta.url));

export default defineConfig({
  plugins: [react(), preloadLandingChunks()],
  css: {
    postcss: {
      plugins: [tailwindcss({ config: tailwindConfig }), autoprefixer()],
    },
  },
  build: { manifest: true },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    testTimeout: 60_000,
    setupFiles: ['./src/test-setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
  },
});
