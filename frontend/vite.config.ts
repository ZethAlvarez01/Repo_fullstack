import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // Zeth IA usa el Worker publicado; va antes que '/api' para que no lo atrape el backend local.
      '/api/nexo': { target: 'https://zethalvarezh.com', changeOrigin: true },
      // El RAG de DataOps también pasa por ese Worker (y de ahí al túnel hacia esta compu).
      '/api/rag': { target: 'https://zethalvarezh.com', changeOrigin: true },
      '/api': 'http://127.0.0.1:8000',
    },
  },
  build: {
    rollupOptions: {
      input: {
        portfolio: fileURLToPath(new URL('./index.html', import.meta.url)),
        f1: fileURLToPath(new URL('./f1/index.html', import.meta.url)),
        chat: fileURLToPath(new URL('./chat/index.html', import.meta.url)),
        rag: fileURLToPath(new URL('./rag/index.html', import.meta.url)),
        vpet: fileURLToPath(new URL('./vpet/index.html', import.meta.url)),
        pulse: fileURLToPath(new URL('./pulse/index.html', import.meta.url)),
      },
    },
  },
})
