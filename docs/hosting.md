# Hosting the web studio

The public site is https://opencarmods.reacloud.app/ (OpenAI Sites/Cloudflare Worker). The previously shared Sites URL https://opencarmods.alexandrelecorre-pro.chatgpt.site/ remains available. The former Fly URL is retired; the automatic Fly deployment was removed to prevent accidental hosting charges. Node self-hosting and Windows build remain available.

Build the tested edge artifact from a clean checkout with Node 22.16+:

```sh
npm ci
OCM_PUBLIC_ORIGIN=https://opencarmods.reacloud.app npm run build
node scripts/build-sites.mjs
npm test
```

For PowerShell set `$env:OCM_PUBLIC_ORIGIN = 'https://opencarmods.reacloud.app'` first. The deployable `dist/server/index.js` embeds the Vite public assets. Its fetch adapter uses the existing provider schemas and store allowlists. The original Node server can still be started with `npm start`. The Site hosting manifest and managed publication live in the separate Sites checkout. No provider API key is provisioned in the hosting environment; new renders require a visitor's own key, and provider credits may cost money.

The local portable edge preview uses `OCM_EDGE_PORT=48118 node scripts/preview-edge.mjs` (PowerShell: set the environment variable separately) and can be verified with the existing Playwright suite using `BASE_URL`. Tests use simulated provider responses; they do not prove live provider access. Do not send customer photos or provider secrets into test fixtures.
