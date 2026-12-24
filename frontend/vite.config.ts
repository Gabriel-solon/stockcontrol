import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => ({
  // a demonstração vira um único arquivo HTML, que abre sem servidor
  plugins: mode === 'demo' ? [react(), viteSingleFile()] : [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
}))
