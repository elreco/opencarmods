import { connector } from './bridge.mjs'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { runCodex } from './codex.mjs'

function configureWindows() {
  if (process.platform !== 'win32') return
  if (existsSync('D:/')) {
    const temp = join('D:/CodexTemp', process.env.USERNAME || 'user', 'opencarmods-connector')
    mkdirSync(temp, { recursive: true })
    process.env.TEMP = process.env.TMP = temp
    process.env.OCM_RENDER_DIR ??= 'D:/CodexArtifacts/opencarmods/connector'
  }
  if (process.env.CODEX_BIN) return
  try {
    const root = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation',
      ],
      { windowsHide: true, encoding: 'utf8' },
    ).trim()
    const exe = join(root, 'app', 'resources', 'codex.exe')
    if (root && existsSync(exe)) process.env.CODEX_BIN = exe
  } catch {
    /* Fall back to the CLI on PATH. */
  }
}
async function start() {
  configureWindows()
  const url = new URL(process.env.OCM_ORIGIN || 'https://opencarmods.fly.dev')
  if (
    url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))
  )
    throw Error('Use HTTPS or a loopback studio.')
  const { app, pin } = connector(url.origin)
  try {
    await app.listen({ port: 49381, host: '127.0.0.1' })
  } catch (e) {
    if (e.code === 'EADDRINUSE')
      throw Error(
        'Connector already running. In OpenCarMods choose Connect AI > ChatGPT · Codex. To switch browsers, close the previous connector first.',
      )
    throw e
  }
  console.log(
    'OpenCarMods · Codex\nOnly ' + url.origin + ' can connect. Close this window to disconnect.',
  )
  const launch = process.argv.includes('--open')
  if (launch) {
    try {
      await runCodex(null, AbortSignal.timeout(15000))
    } catch {
      console.log(
        'Sign in with ChatGPT in the Codex app or run codex login, then relaunch.\nConnectez-vous dans Codex puis relancez le connecteur.',
      )
      await app.close()
      process.exitCode = 1
      return
    }
  }
  console.log('Manual pairing code / Code de secours: ' + pin)
  if (launch) {
    const target = url.origin + '/#ocm-codex=' + pin
    const cmd =
      process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
    const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', target] : [target]
    const browser = spawn(cmd, args, { windowsHide: true, stdio: 'ignore' })
    browser.on('error', () => console.log('Open ' + url.origin + ' and use the manual code.'))
  }
}
start().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
