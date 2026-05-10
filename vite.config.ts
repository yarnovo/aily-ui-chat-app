import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GH Pages SPA · base = /aily-ui-chat-app/ (yarnovo.github.io/aily-ui-chat-app/)
// dev (vite serve) 走 / · build / preview 走 /aily-ui-chat-app/ (跟 prod 真一致)
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'serve' ? '/' : '/aily-ui-chat-app/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    port: 5173,
    open: true,
  },
}))
