import { defineConfig } from 'vite'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: 'studio-offline-assets',
      apply: 'build',
      async closeBundle() {
        const dir = new URL('./dist/', import.meta.url)
        const assets = (await readdir(new URL('assets/', dir))).sort().map((name) => '/assets/' + name)
        const worker = new URL('sw.js', dir)
        const template = await readFile(worker, 'utf8')
        const revision = createHash('sha256')
          .update(template)
          .update(JSON.stringify(assets))
          .digest('hex')
          .slice(0, 12)
        await writeFile(
          worker,
          template
            .replace('ocm-v1', 'ocm-v1-' + revision)
            .replace('const buildAssets = []', 'const buildAssets = ' + JSON.stringify(assets)),
        )
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          ui: ['react', 'react-dom', 'motion/react', '@radix-ui/react-dialog'],
          storage: ['dexie', 'fflate', 'zod', 'i18next'],
        },
      },
    },
  },
  server: { proxy: { '/api': 'http://127.0.0.1:8080', '/health': 'http://127.0.0.1:8080' } },
})
