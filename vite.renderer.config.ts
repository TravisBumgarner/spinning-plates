import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { alias } from './vite.alias'

// 5173 belongs to todo-today, and both apps may be running.
export default defineConfig({
  plugins: [react()],
  resolve: { alias },
  root: './src/renderer',
  build: { outDir: '../../.vite/renderer/main_window', emptyOutDir: true },
  server: { port: 5183 },
})
