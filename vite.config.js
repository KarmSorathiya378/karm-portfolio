import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        portfolio: fileURLToPath(new URL('index.html', import.meta.url)),
        studio: fileURLToPath(new URL('studio/index.html', import.meta.url)),
        workbench: fileURLToPath(new URL('studio/workbench/index.html', import.meta.url)),
      },
    },
  },
})
