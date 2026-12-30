import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  server: { port: 5190, strictPort: true },
  preview: { port: 5191, strictPort: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700, // three.js, loaded after the text
    rollupOptions: { input: ['index.html', 'docs.html', 'en/index.html', 'en/docs.html', '404.html'] },
  },
});
