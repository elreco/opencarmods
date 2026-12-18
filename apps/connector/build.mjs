import { build } from 'esbuild'
import { strToU8, zipSync } from 'fflate'
import { writeFile, readFile } from 'node:fs/promises'
const result = await build({
  entryPoints: ['apps/connector/index.mjs'],
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node22',
  write: false,
  legalComments: 'inline',
})
const windows = `@echo off
setlocal
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 or newer from https://nodejs.org and relaunch.
  pause
  exit /b 1
)
node.exe "%~dp0connector.cjs" --open
if errorlevel 1 pause
`
const unix = `#!/bin/sh
cd "$(dirname "$0")" || exit 1
exec node ./connector.cjs --open
`
const zip = zipSync({
  'connector.cjs': result.outputFiles[0].contents,
  'OpenCarMods.cmd': strToU8(windows.replaceAll('\n', '\r\n')),
  'OpenCarMods.command': [strToU8(unix), { os: 3, attrs: 0o100755 << 16 }],
  'LICENSE.txt': await readFile('LICENSE'),
  'README.txt': strToU8(
    'OpenCarMods · https://github.com/elreco/opencarmods\nExtract all files. Requires Node.js 22.16+ and Codex signed in to ChatGPT.\nWindows: double-click OpenCarMods.cmd. macOS / Linux: sh OpenCarMods.command\nThe connector opens the studio and pairs this browser. Close its terminal to disconnect. Never share the pairing code.\nFor self-hosting set OCM_ORIGIN before launch.\n',
  ),
})
await writeFile('apps/web/dist/OpenCarMods-Connector.zip', zip)
