import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  server: { port: 5190, strictPort: true },
  preview: { port: 5191, strictPort: true },
  build: {
    target: 'es2022',
    rollupOptions: { input: ['index.html', 'docs.html', 'en/index.html', 'en/docs.html'] },
  },
});
