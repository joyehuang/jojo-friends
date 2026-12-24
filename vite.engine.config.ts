import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The zero-dependency engine: one ES module, `react/jsx-runtime` replaced by plain element data.
export default defineConfig({
  publicDir: false,
  resolve: { alias: { 'react/jsx-runtime': fileURLToPath(new URL('./src/engine/jsx-runtime.ts', import.meta.url)) } },
  oxc: { jsx: { runtime: 'automatic', development: false } },
  build: {
    target: 'es2022',
    outDir: 'packages/avatar-engine/dist',
    emptyOutDir: true,
    lib: { entry: 'src/engine/index.ts', formats: ['es'], fileName: () => 'jojo-avatar.js' },
  },
})
