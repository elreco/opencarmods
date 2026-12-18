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
      transformIndexHtml(html) {
        const site = process.env.OCM_PUBLIC_ORIGIN
        if (!site) return html
        const url = new URL(site)
        if (url.protocol !== 'https:' || site !== url.origin)
          throw Error('Expected an HTTPS public origin')
        return html.replace(
          '<!-- public-origin -->',
          `
        <link rel="canonical" href="${site}/">
        <meta property="og:url" content="${site}/">
        <meta property="og:image" content="${site}/studio.jpg">
        <meta name="twitter:image" content="${site}/studio.jpg">
        <script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'OpenCarMods',
          applicationCategory: 'DesignApplication',
          operatingSystem: 'Web browser',
          url: site + '/',
          description: 'Preview virtual car modifications on your photos and compare multiple angles.',
          screenshot: site + '/studio.jpg',
          license: 'https://www.apache.org/licenses/LICENSE-2.0',
          inLanguage: ['en', 'fr'],
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            description: 'Free studio. External AI usage may cost extra.',
          },
        })}</script>`,
        )
      },
      async closeBundle() {
        const dir = new URL('./dist/', import.meta.url)
        const site = process.env.OCM_PUBLIC_ORIGIN
        if (site) {
          const compare = new URL('try/index.html', dir)
          await writeFile(
            compare,
            (await readFile(compare, 'utf8')).replace(
              '<!-- public-origin -->',
              `<link rel="canonical" href="${site}/try/">
            <meta property="og:url" content="${site}/try/">
            <meta property="og:image" content="${site}/demo/three-quarter-after.jpg">`,
            ),
          )
          await writeFile(
            new URL('robots.txt', dir),
            'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml\n',
          )
          await writeFile(
            new URL('sitemap.xml', dir),
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
              site +
              '/</loc></url><url><loc>' +
              site +
              '/try/</loc></url></urlset>',
          )
        }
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
