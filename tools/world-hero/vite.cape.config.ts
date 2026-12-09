import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const bundleName = 'cape-castle.js';

export default defineConfig({
  plugins: [{
    name: 'cape-strip-shader-trailing-space',
    generateBundle(_options, bundle) {
      const script = bundle[bundleName];
      if (script?.type === 'chunk') script.code = script.code.replace(/[\t ]+$/gm, '');
    },
  }],
  build: {
    lib: {
      entry: 'src/architecture/cape/exhibit.ts',
      name: 'CapeBastionLab',
      formats: ['iife'],
      fileName: () => bundleName,
    },
    outDir: fileURLToPath(new URL('../../static/lab/world-architecture/cape-assets', import.meta.url)),
    emptyOutDir: true,
  },
});
