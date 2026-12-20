import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const bundleName = 'cloud-rift-arch.js';

export default defineConfig({
  plugins: [{
    name: 'cloud-rift-strip-shader-trailing-space',
    generateBundle(_options, bundle) {
      const script = bundle[bundleName];
      if (script?.type === 'chunk') script.code = script.code.replace(/[\t ]+$/gm, '');
    },
  }],
  build: {
    lib: {
      entry: 'src/architecture/cloud-rift/study.mjs',
      name: 'CloudRiftArchLab',
      formats: ['iife'],
      fileName: () => bundleName,
    },
    outDir: fileURLToPath(new URL('../../static/lab/world-architecture/cloud-rift-assets', import.meta.url)),
    emptyOutDir: true,
  },
});
