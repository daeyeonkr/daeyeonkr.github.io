import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  // The same build is served at / (a copy of index.html, see `npm run build`) and at /glass/.
  base: '/glass/',
  plugins: [tailwindcss(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { outDir: '../glass', emptyOutDir: true, rollupOptions: { input: { main: 'index.html', ravis: 'ravis.html' } } },
})
