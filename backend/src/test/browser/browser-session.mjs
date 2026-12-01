// Infraestructura CDP acotada para App real. Sin perfiles personales, trazas de
// requests, bodies, valores de cookies o credenciales en la salida.
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { createServer as netServer } from 'node:net'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
export function ensure(value, reason) { if (!value) throw new Error(reason) }
export async function until(fn, reason, ms = 20000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try { if (await fn()) return } catch (error) {
      if (!['CDP_ERROR', 'EVALUACION_NAVEGADOR'].includes(error.message)) throw error
    }
    await sleep(100)
  }
  throw new Error(reason)
}
class Cdp {
  pending = new Map(); listeners = new Map(); next = 1
  constructor(ws) {
    this.ws = ws
    ws.addEventListener('message', e => {
      const message = JSON.parse(e.data)
      if (message.id) {
        const pending = this.pending.get(message.id)
        if (pending) { clearTimeout(pending.timer); this.pending.delete(message.id)
          if (message.error) pending.reject(new Error('CDP_ERROR')); else pending.resolve(message.result) }
      } else for (const listener of this.listeners.get(message.method) || []) listener(message.params)
    })
    ws.addEventListener('close', () => { for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error('CDP_CERRADO')) }; this.pending.clear() })
  }
  static async connect(url) {
    const ws = new WebSocket(url)
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', () => reject(new Error('CDP_CONEXION')), { once: true }) })
    return new Cdp(ws)
  }
  on(method, fn) { const listeners = this.listeners.get(method) || []; listeners.push(fn); this.listeners.set(method, listeners) }
  call(method, params = {}) {
    return new Promise((resolve, reject) => { const id = this.next++, timer = setTimeout(() => { this.pending.delete(id); reject(new Error('CDP_TIMEOUT')) }, 15000)
      this.pending.set(id, { resolve, reject, timer }); this.ws.send(JSON.stringify({ id, method, params })) })
  }
  async eval(expression) {
    const response = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    ensure(!response.exceptionDetails, 'EVALUACION_NAVEGADOR'); return response.result.value
  }
}
async function availablePort() {
  return new Promise((resolve, reject) => { const server = netServer(); server.once('error', reject)
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)) }) })
}
export async function browserSession(backendAddress, run) {
  let stage = 'INICIO', vite, browser, profile, cdp, launchFailed = false
  const requests = [], responses = [], ids = new Map()
  const result = { passed: false, scope: 'APP_REAL_PROXY', checks: {}, cleanup: {} }
  try {
    const backend = new URL(backendAddress)
    ensure(backend.protocol === 'http:' && backend.hostname === '127.0.0.1' && /^\d+$/.test(backend.port), 'SOLO_BACKEND_TEST_LOOPBACK')
    const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
    const port = await availablePort()
    stage = 'VITE_TEMPORAL'
    vite = await createServer({ root: repo, configFile: path.join(repo, 'vite.config.js'), logLevel: 'silent', clearScreen: false,
      server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: { ignored: ['**/backend/**', '**/docs/**'] },
        proxy: Object.fromEntries(['/api', '/v3/api-docs', '/swagger-ui'].map(prefix => [prefix, { target: backend.origin }])) } })
    await vite.listen(); ensure(vite.httpServer.address().port === port, 'VITE_PUERTO_DISTINTO')
    const origin = `http://127.0.0.1:${port}`
    const executable = [process.env.HH_BROWSER_EXECUTABLE,
      ...[process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES, process.env.LOCALAPPDATA].filter(Boolean)
        .flatMap(root => [path.join(root, 'Microsoft/Edge/Application/msedge.exe'), path.join(root, 'Google/Chrome/Application/chrome.exe')]),
      '/usr/bin/chromium', '/usr/bin/google-chrome'].filter(Boolean).find(file => existsSync(file))
    ensure(executable, 'FALTA_EDGE_CHROME')
    const parent = process.env.HH_BROWSER_PROFILE_ROOT || path.join(process.env.LOCALAPPDATA, 'HuertoHogar/c2')
    ensure(existsSync(parent), 'FALTA_DIRECTORIO_PRIVADO'); await mkdir(parent, { recursive: true, mode: 0o700 })
    profile = await mkdtemp(path.join(parent, 'app-browser-'))
    stage = 'NAVEGADOR'
    browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
      '--disable-sync', '--disable-component-update', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true })
    browser.once('error', () => { launchFailed = true })
    let debugPort
    await until(async () => { ensure(!launchFailed && browser.exitCode === null, 'NAVEGADOR_NO_ARRANCO'); try { debugPort = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); return debugPort > 0 } catch { return false } }, 'SIN_CDP')
    const pages = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
    cdp = await Cdp.connect(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
    result.browser = (await cdp.call('Browser.getVersion')).product
    await cdp.call('Page.enable'); await cdp.call('Runtime.enable'); await cdp.call('Network.enable')
    // Dar foco ANTES de esperar/usar controles. El primer click de una ventana
    // sin foco dispara revalidación real y no equivale a click con UI ya lista.
    await cdp.call('Page.bringToFront')
    await cdp.call('Emulation.setFocusEmulationEnabled', { enabled: true })
    result.focus = 'FOREGROUND_BEFORE_UI_INTERACTION'
    // index.html hereda GoogleFonts. Se bloquean sólo esas fuentes para una prueba
    // determinista/offline, sin alterar HTML o esconder solicitudes externas/API.
    await cdp.call('Network.setBlockedURLs', { urls: ['https://fonts.googleapis.com/*', 'https://fonts.gstatic.com/*'] })
    result.fonts = 'GOOGLE_FONTS_BLOCKED_SYSTEM_FALLBACK'
    cdp.on('Network.requestWillBeSent', p => {
      const url = new URL(p.request.url)
      const metadata = { path: url.pathname, origin: url.origin, method: p.request.method,
        bearer: Object.keys(p.request.headers || {}).some(key => key.toLowerCase() === 'authorization'),
        csrf: Object.keys(p.request.headers || {}).some(key => key.toLowerCase() === 'x-xsrf-token') }
      if (['http:', 'https:'].includes(url.protocol)) requests.push(metadata)
      ids.set(p.requestId, metadata)
    })
    cdp.on('Network.responseReceived', p => responses.push({ ...(ids.get(p.requestId) || {}), status: p.response.status }))
    await run({ cdp, origin, repo, requests, responses, result, stage: name => { stage = name } })
    result.passed = true
  } catch (error) {
    result.passed = false; result.stage = stage
    result.reason = /^[A-Z0-9_:-]{1,100}$/.test(error.message || '') ? error.message : 'FALLO_NO_PUBLICABLE'
    // Sólo flags y estados HTTP: nunca DOM completo, inputs/cookies o bodies.
    result.apiStatuses = responses.filter(r => r.path?.startsWith('/api/v1/')).map(r => ({ path: r.path, status: r.status }))
    if (cdp) { try { result.uiFlags = await cdp.eval(`({path:location.pathname,focused:document.hasFocus(),main:!!document.querySelector('main'),loginForm:!!document.querySelector('#loginPassword'),loginNav:Array.from(document.querySelectorAll('.navbar a')).some(e=>e.textContent.trim()==='Login'),loading:document.body.textContent.includes('Validando identidad'),unconfirmed:document.body.textContent.includes('Identidad sin confirmar'),productButtons:document.querySelectorAll('main button[aria-label^="Agregar "]').length})`) } catch {} }
  } finally {
    if (cdp) { try { await cdp.call('Browser.close') } catch {} try { cdp.ws.close() } catch {} }
    if (browser && !launchFailed) {
      for (let i = 0; i < 40 && browser.exitCode === null; i++) await sleep(100)
      if (browser.exitCode === null && process.platform === 'win32') {
        const kill = spawn('taskkill', ['/PID', String(browser.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        await new Promise(resolve => { kill.once('exit', resolve); kill.once('error', resolve) })
      } else if (browser.exitCode === null) browser.kill('SIGKILL')
      result.cleanup.browserClosed = browser.exitCode !== null
    }
    if (profile) {
      try { await rm(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); result.cleanup.profileRemoved = !(await access(profile).then(() => true, () => false)) }
      catch { result.cleanup.profileRemoved = false }
    }
    if (vite) { try { await vite.close(); result.cleanup.viteClosed = !vite.httpServer?.listening } catch { result.cleanup.viteClosed = false } }
    if (!result.cleanup.browserClosed || !result.cleanup.profileRemoved || !result.cleanup.viteClosed) { result.passed = false; result.cleanup.failed = true }
    console.log(JSON.stringify(result)); process.exitCode = result.passed ? 0 : 1
  }
}
