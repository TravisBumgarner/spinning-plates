import { defineConfig } from 'vite'
import { alias } from './vite.alias'

export default defineConfig({
  resolve: { alias },
  // Native, so it cannot be bundled. forge.config.ts copies it into the app.
  build: { rollupOptions: { external: ['node-pty'] } },
})
