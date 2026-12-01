// C4: módulos REALES de src/services vía Vite/proxy, no App ni fakes de fetch.
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { createServer as netServer } from 'node:net'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, access, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

let stage = 'INICIO', vite, browser, profile, cdp, launchFailed = false
const result = { passed: false, checks: {}, cleanup: {} }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
function ensure(value, reason) { if (!value) throw new Error(reason) }
async function until(fn, reason, ms = 20000) {
  const end = Date.now() + ms
  while (Date.now() < end) { if (await fn()) return; await sleep(100) }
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
        if (pending) {
          clearTimeout(pending.timer); this.pending.delete(message.id)
          if (message.error) pending.reject(new Error('CDP_ERROR'))
          else pending.resolve(message.result)
        }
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
    return new Promise((resolve, reject) => {
      const id = this.next++, timer = setTimeout(() => { this.pending.delete(id); reject(new Error('CDP_TIMEOUT')) }, 15000)
      this.pending.set(id, { resolve, reject, timer }); this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async eval(expression) {
    const response = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    ensure(!response.exceptionDetails, 'EVALUACION_NAVEGADOR'); return response.result.value
  }
}
async function availablePort() {
  return new Promise((resolve, reject) => {
    const server = netServer(); server.once('error', reject)
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)) })
  })
}
try {
  const backend = new URL(process.argv[2])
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
  profile = await mkdtemp(path.join(parent, 'c4-browser-'))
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
  const requests = [], responses = [], ids = new Map()
  cdp.on('Network.requestWillBeSent', p => {
    const url = new URL(p.request.url)
    const metadata = { path: url.pathname, origin: url.origin, method: p.request.method,
      bearer: Object.keys(p.request.headers || {}).some(key => key.toLowerCase() === 'authorization') }
    if (url.protocol === 'http:' || url.protocol === 'https:') requests.push(metadata)
    ids.set(p.requestId, metadata)
  })
  cdp.on('Network.responseReceived', p => { responses.push({ ...(ids.get(p.requestId) || {}), status: p.response.status }) })
  await cdp.call('Page.navigate', { url: `${origin}/api/v1/auth/csrf` })
  await until(async () => { try { return await cdp.eval(`location.origin===${JSON.stringify(origin)} && document.readyState==='complete'`) } catch { return false } }, 'ORIGEN_NO_LISTO')
  stage = 'IMPORTAR_CLIENTES_REALES'
  await cdp.eval(`(async()=>{window.c4={auth:await import('/src/services/authService.js'),orders:await import('/src/services/orderService.js'),products:await import('/src/services/productService.js'),events:await import('/src/services/authEvents.js')};window.c4Events=[];c4.events.subscribeAuthInvalidated(event=>c4Events.push({reason:event.reason,busy:c4.auth.isAuthBusy()}));return true})()`)
  ensure(await cdp.eval(`c4.products.getProducts().then(p=>p.length===7 && p.find(x=>x.id==='FR002').precioOferta===undefined)`), 'REGRESION_PRODUCTSERVICE')
  ensure(await cdp.eval(`document.querySelector('#root')===null`), 'NO_MONTAR_APP')
  async function login(role) {
    const username = { ADMIN: 'admin.demo', VENDEDOR: 'vendedor.demo', CLIENTE: 'cliente.demo' }[role]
    const password = process.env[`HH_DEMO_${role}_PASSWORD`]; ensure(password, 'FALTA_PASSWORD_TEST')
    const actual = await cdp.eval(`c4.auth.login(${JSON.stringify({ username, password })}).then(value=>value.rol)`)
    ensure(actual === role, `LOGIN_${role}`)
  }
  let paused
  cdp.on('Fetch.requestPaused', p => { paused = { id: p.requestId, status: p.responseStatusCode } })
  async function hold(url) { paused = null; await cdp.call('Fetch.enable', { patterns: [{ urlPattern: `*${url}`, requestStage: 'Response' }] }) }
  async function release() { await cdp.call('Fetch.continueResponse', { requestId: paused.id }); await cdp.call('Fetch.disable') }
  stage = '401_ANTIGUO_TRAS_LOGIN'
  await hold('/api/v1/usuarios/me')
  await cdp.eval(`window.oldMe=c4.auth.getMe().then(()=>({name:'EXITO_INESPERADO'}),e=>({name:e.name,status:e.status}));void 0`)
  await until(async () => !!paused, 'SIN_401_RETENIDO'); ensure(paused.status === 401, 'NO_ERA_401_ANTIGUO')
  await login('CLIENTE'); await release()
  ensure((await cdp.eval('oldMe')).name === 'AbortError', '401_ANTIGUO_NO_DESCARTADO')
  ensure(await cdp.eval(`c4Events.length===0 && c4.auth.getMe().then(x=>x.rol==='CLIENTE')`), 'LOGIN_NUEVO_INVALIDADO')
  result.checks.old401Discarded = true
  stage = '403_REAL_SIN_INVALIDAR'
  ensure(await cdp.eval(`c4.orders.getOrders().then(()=>false,e=>e.status===403 && e.codigo==='ACCESO_DENEGADO')`), 'ORDENES_CLIENTE_NO_403')
  ensure(await cdp.eval(`c4Events.length===0`), '403_INVALIDO_IDENTIDAD')
  await login('ADMIN')
  stage = 'EXCLUSION_AUTH_REAL'
  await hold('/api/v1/auth/renovar')
  await cdp.eval(`window.pendingRenew=c4.auth.renovar().then(x=>x.rol);void 0`)
  await until(async () => !!paused, 'SIN_RENOVAR_RETENIDO'); ensure(paused.status === 200, 'RENEW_NO_200')
  const beforeLogout = requests.filter(r => r.method === 'POST' && r.path === '/api/v1/auth/logout').length
  ensure(await cdp.eval(`c4.auth.isAuthBusy() && c4.auth.logout().then(()=>false,e=>e.codigo==='AUTENTICACION_EN_CURSO')`), 'MUTACION_CONCURRENTE_NO_RECHAZADA')
  ensure(requests.filter(r => r.method === 'POST' && r.path === '/api/v1/auth/logout').length === beforeLogout, 'SEGUNDA_MUTACION_SALIO_A_RED')
  await release(); ensure(await cdp.eval('pendingRenew') === 'ADMIN', 'RENEW_FALLO')
  result.checks.singleAuthMutation = true
  stage = 'DATOS_ANTIGUOS_TRAS_CAMBIO_CUENTA'
  await hold('/api/v1/ordenes')
  await cdp.eval(`window.oldOrders=c4.orders.getOrders().then(()=>({name:'EXITO_INESPERADO'}),e=>({name:e.name}));void 0`)
  await until(async () => !!paused, 'SIN_ORDENES_RETENIDAS'); ensure(paused.status === 200, 'ORDENES_NO_200')
  await cdp.eval('c4.auth.logout()'); await login('VENDEDOR'); await release()
  ensure((await cdp.eval('oldOrders')).name === 'AbortError', 'DATOS_ANTIGUOS_NO_DESCARTADOS')
  ensure(await cdp.eval(`c4.orders.getOrders().then(x=>x.length===2 && x.every(o=>o.origen==='DEMO'))`), 'LISTA_REAL_INVALIDA')
  ensure(await cdp.eval(`c4.orders.getOrder('DEMO-001').then(x=>x.total===2900 && x.lineas[0].precioUnitario===950)`), 'INSTANTANEA_REAL_INVALIDA')
  ensure(await cdp.eval(`c4.orders.getOrder('DEMO-AUSENTE').then(()=>false,e=>e.status===404 && e.codigo==='RECURSO_NO_ENCONTRADO')`), '404_REAL_INVALIDO')
  result.checks.oldDataDiscarded = true; result.checks.realOrdersAnd404 = true
  stage = 'LOGOUT_ABORTADO_NO_CONFIRMADO'
  await hold('/api/v1/auth/logout')
  await cdp.eval(`window.cancelLogout=new AbortController();window.abortedLogout=c4.auth.logout({signal:cancelLogout.signal}).then(()=>({name:'EXITO_INESPERADO'}),e=>({name:e.name}));void 0`)
  await until(async () => !!paused, 'SIN_LOGOUT_RETENIDO'); ensure(paused.status === 204, 'LOGOUT_NO_PROCESADO')
  await cdp.eval('cancelLogout.abort()')
  ensure((await cdp.eval('abortedLogout')).name === 'AbortError', 'ABORT_NO_RESPETADO')
  await cdp.call('Fetch.continueResponse', { requestId: paused.id }).catch(() => {})
  await cdp.call('Fetch.disable')
  ensure(await cdp.eval(`c4Events.at(-1).reason==='auth_no_confirmada' && c4Events.at(-1).busy===false && c4Events.filter(e=>e.reason==='logout').length===1`), 'FALSO_LOGOUT_CONFIRMADO')
  ensure(requests.filter(r => r.method === 'POST' && r.path === '/api/v1/auth/logout').length === beforeLogout + 2, 'REINTENTO_AUTOMATICO_LOGOUT')
  result.checks.abortedLogoutNotClaimed = true
  await login('ADMIN')
  ensure(await cdp.eval(`c4.auth.getMe().then(x=>x.rol==='ADMIN')`), 'RECONCILIACION_IDENTIDAD')
  ensure(await cdp.eval(`!document.cookie.includes('HH_AUTH=') && localStorage.length===0 && sessionStorage.length===0`), 'CREDENCIAL_EN_JS_STORAGE')
  stage = 'SWAGGER_VIA_PROXY'
  await cdp.call('Page.navigate', { url: `${origin}/swagger-ui/index.html` })
  await until(async () => { try { return await cdp.eval(`!!document.querySelector('#operations-Autenticacion-renovar')`) } catch { return false } }, 'SWAGGER_PROXY_NO_CARGO', 30000)
  await cdp.eval(`document.querySelector('#operations-Autenticacion-renovar .opblock-summary-control').click()`)
  await until(() => cdp.eval(`!!document.querySelector('#operations-Autenticacion-renovar .try-out__btn')`), 'SIN_TRY_PROXY')
  await cdp.eval(`document.querySelector('#operations-Autenticacion-renovar .try-out__btn').click()`)
  await until(() => cdp.eval(`!!document.querySelector('#operations-Autenticacion-renovar button.execute')`), 'SIN_EXECUTE_PROXY')
  const beforeResponses = responses.length
  await cdp.eval(`document.querySelector('#operations-Autenticacion-renovar button.execute').click()`)
  await until(async () => responses.slice(beforeResponses).some(r => r.path === '/api/v1/auth/renovar' && r.status === 200), 'TRY_PROXY_NO_200')
  await until(() => cdp.eval(`document.querySelector('#operations-Autenticacion-renovar .live-responses-table tbody .response-col_status')?.textContent.trim().startsWith('200')`), 'UI_PROXY_NO_MUESTRA_200')
  ensure(requests.every(r => r.origin === origin && !r.bearer), 'API_FUERA_PROXY_O_BEARER_JS')
  result.checks.viteProxySameOrigin = true; result.checks.swaggerThroughProxy = true; result.checks.noAppMounted = true
  stage = 'REFERENCIAS_SWAGGER'
  ensure(await cdp.eval(`window.ui.getSystem().errSelectors.allErrors().size===0`), 'SWAGGER_REFERENCIAS_ROTAS')
  result.checks.swaggerWithoutResolverErrors = true
  stage = 'EVIDENCIA_SWAGGER'
  // Vista general auténtica: cerrar operaciones evita capturar cabecerasCSRF/curls del test.
  await cdp.eval(`document.querySelectorAll('.opblock.is-open .opblock-summary-control').forEach(button=>button.click())`)
  await until(() => cdp.eval(`document.querySelectorAll('.opblock.is-open').length===0`), 'OPERACIONES_NO_CERRADAS')
  await cdp.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false })
  await sleep(150)
  const screenshot = await cdp.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  const evidence = path.join(repo, 'backend/target/c4-evidence')
  await mkdir(evidence, { recursive: true })
  await writeFile(path.join(evidence, 'swagger-proxy.png'), Buffer.from(screenshot.data, 'base64'))
  result.checks.swaggerEvidenceCaptured = true
  result.passed = true
} catch (error) {
  result.passed = false; result.stage = stage
  result.reason = /^[A-Z0-9_:-]{1,100}$/.test(error.message || '') ? error.message : 'FALLO_NO_PUBLICABLE'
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
