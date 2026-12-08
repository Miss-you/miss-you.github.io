import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'citadel-strip-shader-trailing-space',
    generateBundle(_options, bundle) {
      const script = bundle['citadel.js'];
      if (script?.type === 'chunk') script.code = script.code.replace(/[\t ]+$/gm, '');
    },
  }],
  build: {
    lib: {
      entry: 'src/architecture/lab.ts',
      name: 'CloudCitadelLab',
      formats: ['iife'],
      fileName: () => 'citadel.js',
    },
    outDir: fileURLToPath(new URL('../../static/lab/world-architecture/assets', import.meta.url)),
    emptyOutDir: true,
  },
});
