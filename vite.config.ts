import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  preview: { port: 4183, strictPort: true },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
} as any);
