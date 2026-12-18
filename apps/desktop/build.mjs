import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { cp, mkdir, rename, writeFile, copyFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
const require = createRequire(import.meta.url)
const folder = join(import.meta.dirname, 'dist')
const bundle = join(folder, 'studio')
await mkdir(bundle, { recursive: true })
await build({
  entryPoints: ['apps/desktop/main.mjs'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  external: ['electron'],
  outfile: join(bundle, 'main.mjs'),
  legalComments: 'inline',
})
await copyFile('apps/desktop/preload.cjs', join(bundle, 'preload.cjs'))
await copyFile('LICENSE', join(bundle, 'LICENSE'))
await writeFile(
  join(bundle, 'package.json'),
  JSON.stringify({
    name: 'opencarmods',
    productName: 'OpenCarMods',
    type: 'module',
    version: require('./package.json').version,
    main: 'main.mjs',
  }),
)
await cp('apps/web/dist', join(bundle, 'web'), { recursive: true })
const exe = require('electron')
if (process.platform === 'win32') {
  const target = join(folder, 'OpenCarMods')
  await cp(dirname(exe), target, { recursive: true, filter: (src) => !src.endsWith('default_app.asar') })
  await cp(bundle, join(target, 'resources', 'app'), { recursive: true })
  await rename(join(target, 'electron.exe'), join(target, 'OpenCarMods.exe'))
  console.log('OpenCarMods for Windows built in ' + target)
}
