import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const bundleName = 'windward-fortress.js';

export default defineConfig({
  plugins: [{
    name: 'fortress-strip-shader-trailing-space',
    generateBundle(_options, bundle) {
      const script = bundle[bundleName];
      if (script?.type === 'chunk') script.code = script.code.replace(/[\t ]+$/gm, '');
    },
  }],
  build: {
    lib: {
      entry: 'src/architecture/fortress-lab.ts',
      name: 'WindwardFortressLab',
      formats: ['iife'],
      fileName: () => bundleName,
    },
    outDir: fileURLToPath(new URL('../../static/lab/world-architecture/fortress-assets', import.meta.url)),
    emptyOutDir: true,
  },
});
