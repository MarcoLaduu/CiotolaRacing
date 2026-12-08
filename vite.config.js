import { defineConfig } from 'vite';

// base './' così funziona anche dentro la sottocartella di GitHub Pages
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
