import { app, BrowserWindow, ipcMain, net, protocol, session, shell } from 'electron'
import { execFileSync, execFile } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runCodex } from './codex.mjs'
import { job } from '../../packages/core/providers.mjs'

const origin = 'ocm://studio'
const root = join(app.getAppPath(), 'web')
const drive = process.platform === 'win32' && existsSync('D:/')
const profile =
  process.env.OCM_USER_DATA ||
  (drive
    ? join('D:/OpenCarMods', process.env.USERNAME || 'user', 'Studio')
    : join(app.getPath('appData'), 'OpenCarMods'))
mkdirSync(profile, { recursive: true })
app.setPath('userData', profile)
app.setPath('sessionData', profile)
if (drive) {
  const dir = join('D:/CodexTemp', process.env.USERNAME || 'user', 'opencarmods-desktop')
  mkdirSync(dir, { recursive: true })
  app.setPath('temp', dir)
  process.env.TEMP = process.env.TMP = dir
  process.env.OCM_RENDER_DIR ??= 'D:/CodexArtifacts/opencarmods/desktop'
}
function executable() {
  if (process.env.CODEX_BIN) return process.env.CODEX_BIN
  if (process.platform === 'win32') {
    try {
      const root = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          '(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation',
        ],
        { windowsHide: true, encoding: 'utf8', timeout: 6000 },
      ).trim()
      const exe = join(root, 'app', 'resources', 'codex.exe')
      if (root && existsSync(exe)) return exe
    } catch {
      /* Fall back to the CLI. */
    }
  }
  if (process.platform === 'darwin' && existsSync('/Applications/Codex.app/Contents/Resources/codex'))
    return '/Applications/Codex.app/Contents/Resources/codex'
  return 'codex'
}
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'ocm',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
])
const api = new Set([
  '/api/edit',
  '/api/identify',
  '/api/product',
  '/api/providers',
  '/api/catalog',
  '/api/part-photo',
])
const policy =
  "default-src 'self'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://openrouter.ai; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'"
async function local(req) {
  const u = new URL(req.url)
  if (u.host !== 'studio') return new Response(null, { status: 403 })
  if (api.has(u.pathname)) {
    // Match the web relay. The Codex path never passes through HTTP.
    const read = u.pathname === '/api/providers' || u.pathname === '/api/part-photo'
    if (req.method !== (read ? 'GET' : 'POST')) return new Response(null, { status: 405 })
    return fetch(
      'https://opencarmods.alexandrelecorre-pro.chatgpt.site' + u.pathname + (u.pathname === '/api/part-photo' ? u.search : ''),
      {
        method: req.method,
        headers: { 'content-type': 'application/json' },
        body: read ? undefined : await req.arrayBuffer(),
        signal: req.signal,
        redirect: 'error',
      },
    )
  }
  const file = resolve(root, '.' + decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname))
  if (!file.startsWith(root + sep) || !existsSync(file) || req.method !== 'GET')
    return new Response(null, { status: 404 })
  const resource = await net.fetch(pathToFileURL(file).href)
  const headers = new Headers(resource.headers)
  headers.set(
    'content-security-policy',
    policy +
      (u.pathname.startsWith('/assets/car.worker-') ? "; script-src 'self' 'wasm-unsafe-eval'" : ''),
  )
  if (file.endsWith('.wasm')) headers.set('content-type', 'application/wasm')
  return new Response(resource.body, { headers })
}
let win, active, login
function trusted(e) {
  const frame = e.senderFrame
  return (
    win &&
    !win.isDestroyed() &&
    e.sender === win.webContents &&
    frame === win.webContents.mainFrame &&
    frame.url === origin + '/'
  )
}
ipcMain.handle('codex:status', async (e) => {
  if (!trusted(e)) return false
  try {
    return !!(await runCodex(null, AbortSignal.timeout(15000))).ready
  } catch {
    return false
  }
})
ipcMain.handle('codex:login', (e) => {
  if (!trusted(e) || login) return false
  return new Promise((resolve) => {
    login = execFile(
      process.env.CODEX_BIN,
      ['login'],
      { windowsHide: true, timeout: 180000 },
      (error) => {
        login = undefined
        resolve(!error)
      },
    )
  })
})
ipcMain.handle('codex:edit', async (e, data) => {
  if (!trusted(e) || active) throw Error('Unavailable')
  const parsed = job.safeParse(data)
  if (!parsed.success) throw Error('Invalid image edit')
  active = new AbortController()
  try {
    return await runCodex(parsed.data, AbortSignal.any([active.signal, AbortSignal.timeout(300000)]))
  } catch {
    throw Error('Codex image edit unavailable')
  } finally {
    active = undefined
  }
})
ipcMain.on('codex:cancel', (e) => {
  if (trusted(e)) active?.abort()
})
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })
  app.whenReady().then(async () => {
    process.env.CODEX_BIN = executable()
    protocol.handle('ocm', local)
    session.defaultSession.setPermissionRequestHandler((contents, permission, done) =>
      done(
        contents === win?.webContents &&
          ['fullscreen', 'clipboard-sanitized-write'].includes(permission),
      ),
    )
    win = new BrowserWindow({
      width: 1460,
      height: 940,
      minWidth: 800,
      minHeight: 560,
      show: false,
      backgroundColor: '#101114',
      autoHideMenuBar: true,
      icon: join(root, 'icon-512.png'),
      webPreferences: {
        preload: join(app.getAppPath(), 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webviewTag: false,
      },
    })
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    win.webContents.on('will-redirect', (e) => e.preventDefault())
    win.on('closed', () => {
      active?.abort()
      login?.kill()
      app.quit()
    })
    win.once('ready-to-show', () => {
      if (process.env.OCM_SMOKE !== '1') win.show()
    })
    await win.loadURL(origin + '/')
  })
}
