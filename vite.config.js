import { defineConfig } from 'vite';

export default defineConfig({
  base: '/elprincipito/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2020',
  },
});