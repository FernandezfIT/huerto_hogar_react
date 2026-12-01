// Gate C3 de navegador REAL. Sólo Node24 estándar/CDP; sin Playwright, JWT enJS de la app o perfil personal.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, access } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

let stage = 'INICIO', browser, profile, cdp, launchFailed = false
const result = { passed: false, browser: '', ui: {}, roleChecks: {}, cookies: {}, cleanup: {} }
function ensure(value, label) { if (!value) throw new Error(label) }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(fn, label, ms = 20000) {
  const end = Date.now() + ms
  while (Date.now() < end) { if (await fn()) return; await sleep(120) }
  throw new Error(label)
}
class Cdp {
  pending = new Map(); listeners = new Map(); next = 1
  constructor(ws) {
    this.ws = ws
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data)
      if (message.id) {
        const pending = this.pending.get(message.id)
        if (pending) {
          clearTimeout(pending.timer); this.pending.delete(message.id)
          if (message.error) pending.reject(new Error('CDP_ERROR'))
          else pending.resolve(message.result)
        }
      } else for (const listener of this.listeners.get(message.method) || []) listener(message.params)
    })
    ws.addEventListener('close', () => {
      for (const pending of this.pending.values()) { clearTimeout(pending.timer); pending.reject(new Error('CDP_CERRADO')) }
      this.pending.clear()
    })
  }
  static async connect(url) {
    const ws = new WebSocket(url)
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', () => reject(new Error('CDP_CONEXION')), { once: true }) })
    return new Cdp(ws)
  }
  on(method, fn) { const list = this.listeners.get(method) || []; list.push(fn); this.listeners.set(method, list) }
  call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.next++; const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('CDP_TIMEOUT')) }, 15000)
      this.pending.set(id, { resolve, reject, timer }); this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async eval(expression) {
    const value = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    ensure(!value.exceptionDetails, 'EVALUACION_NAVEGADOR')
    return value.result.value
  }
}

try {
  const base = new URL(process.argv[2])
  ensure(base.protocol === 'http:' && base.hostname === '127.0.0.1' && /^\d+$/.test(base.port), 'SOLO_LOOPBACK_TEST')
  ensure(typeof WebSocket === 'function', 'REQUIERE_NODE24')
  const candidates = [process.env.HH_BROWSER_EXECUTABLE,
    ...[process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES, process.env.LOCALAPPDATA].filter(Boolean)
      .flatMap(root => [path.join(root, 'Microsoft/Edge/Application/msedge.exe'), path.join(root, 'Google/Chrome/Application/chrome.exe')]),
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].filter(Boolean)
  const executable = candidates.find(file => existsSync(file)); ensure(executable, 'FALTA_EDGE_CHROME')
  const parent = process.env.HH_BROWSER_PROFILE_ROOT || (process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA, 'HuertoHogar/c2') : path.join(os.tmpdir(), 'huertohogar-test'))
  ensure(process.platform !== 'win32' || existsSync(parent), 'FALTA_DIRECTORIO_PRIVADO')
  await mkdir(parent, { recursive: true, mode: 0o700 }); profile = await mkdtemp(path.join(parent, 'c3-browser-'))
  stage = 'ARRANQUE_NAVEGADOR'
  browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-sync', '--disable-component-update', '--metrics-recording-only',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true })
  browser.once('error', () => { launchFailed = true })
  let port
  await until(async () => {
    ensure(!launchFailed && browser.exitCode === null, 'NAVEGADOR_NO_ARRANCO')
    try { port = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); return port > 0 } catch { return false }
  }, 'SIN_PUERTO_CDP')
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  cdp = await Cdp.connect(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
  result.browser = `${path.basename(executable)} ${((await cdp.call('Browser.getVersion')).product)}`
  await cdp.call('Page.enable'); await cdp.call('Runtime.enable'); await cdp.call('Network.enable')
  const requests = new Map(), responses = [], external = []
  function meta(id) { if (!requests.has(id)) requests.set(id, {}); return requests.get(id) }
  function headerInfo(headers) {
    const entries = Object.entries(headers || {}).map(([key, value]) => [key.toLowerCase(), String(value)])
    return { cookie: entries.some(([key, value]) => key === 'cookie' && /(?:^|;\s*)HH_AUTH=/.test(value)),
      csrf: entries.some(([key]) => key === 'x-xsrf-token'), authorization: entries.some(([key]) => key === 'authorization') }
  }
  cdp.on('Network.requestWillBeSent', p => {
    const url = new URL(p.request.url)
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.origin)
    Object.assign(meta(p.requestId), { method: p.request.method, path: url.pathname, supplied: headerInfo(p.request.headers) })
  })
  cdp.on('Network.requestWillBeSentExtraInfo', p => { meta(p.requestId).actual = headerInfo(p.headers) })
  cdp.on('Network.responseReceived', p => { responses.push({ id: p.requestId, status: p.response.status }) })
  await cdp.call('Page.navigate', { url: `${base.origin}/api/v1/auth/csrf` })
  await until(async () => { try { return await cdp.eval(`location.origin===${JSON.stringify(base.origin)} && document.readyState==='complete'`) } catch { return false } }, 'ORIGEN_NO_LISTO')
  async function login(role) {
    const password = process.env[`HH_DEMO_${role}_PASSWORD`]; ensure(password, 'FALTA_PASSWORD_TEST')
    const username = { ADMIN: 'admin.demo', VENDEDOR: 'vendedor.demo', CLIENTE: 'cliente.demo' }[role]
    // Las credenciales sólo existen en memoria/protocolo de prueba local. No registrarlas ni retornarlas.
    const data = await cdp.eval(`(async()=>{
      const bootstrap=await fetch('/api/v1/auth/csrf',{credentials:'same-origin'}); const csrf=await bootstrap.json();
      const before=document.cookie;
      const response=await fetch('/api/v1/auth/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',[csrf.headerName]:csrf.token},body:JSON.stringify(${JSON.stringify({ username, password })})});
      const identity=await response.json(); return {status:response.status,role:identity.rol,rotated:before!==document.cookie};
    })()`)
    ensure(data.status === 200 && data.role === role, `LOGIN_${role}`)
    return data
  }
  async function status(url) { return cdp.eval(`fetch(${JSON.stringify(url)},{credentials:'same-origin',cache:'no-store'}).then(r=>r.status)`) }
  stage = 'LOGIN_ADMIN'
  await login('ADMIN')
  stage = 'CARGA_SWAGGER'
  await cdp.call('Page.navigate', { url: `${base.origin}/swagger-ui/index.html` })
  await until(async () => { try { return await cdp.eval(`!!window.ui && !!document.querySelector('#operations-Autenticacion-renovar') && !!document.querySelector('#operations-OrdenesDemo-ordenesLista')`) } catch { return false } }, 'UI_NO_RENDERIZADA', 30000)
  async function execute(id, method, url, expected) {
    const selector = `#operations-${id}`
    await cdp.eval(`(()=>{const root=document.querySelector(${JSON.stringify(selector)}); if(!root.classList.contains('is-open')) root.querySelector('.opblock-summary-control').click()})()`)
    await until(() => cdp.eval(`!!document.querySelector(${JSON.stringify(selector)})?.querySelector('.try-out__btn')`), 'SIN_TRY_IT_OUT')
    await cdp.eval(`(()=>{const button=document.querySelector(${JSON.stringify(selector)}).querySelector('.try-out__btn'); if(button.textContent.includes('Try it out')) button.click()})()`)
    await until(() => cdp.eval(`!!document.querySelector(${JSON.stringify(selector)})?.querySelector('button.execute')`), 'SIN_EXECUTE')
    const before = responses.length
    await cdp.eval(`document.querySelector(${JSON.stringify(selector)}).querySelector('button.execute').click()`)
    let found
    await until(async () => { found = responses.slice(before).find(r => meta(r.id).method === method && meta(r.id).path === url); return !!found }, 'NO_SALIO_PETICION_UI')
    ensure(found.status === expected, `RESPUESTA_UI_${expected}_${found.status}`)
    await until(() => cdp.eval(`document.querySelector(${JSON.stringify(selector)})?.querySelector('.live-responses-table tbody .response-col_status')?.textContent.trim().startsWith(${JSON.stringify(String(expected))})`), 'UI_NO_MUESTRA_RESPUESTA')
    return found
  }
  stage = 'TRY_GET_ORDENES'
  await execute('OrdenesDemo-ordenesLista', 'GET', '/api/v1/ordenes', 200)
  ensure(await cdp.eval(`document.querySelector('#operations-OrdenesDemo-ordenesLista .live-responses-table').textContent.includes('DEMO-001')`), 'UI_SIN_DATOS_DEMO')
  stage = 'TRY_POST_CSRF_VALIDO'
  await execute('Autenticacion-renovar', 'POST', '/api/v1/auth/renovar', 200)
  let interceptionFailed = false
  cdp.on('Fetch.requestPaused', p => {
    const headers = Object.entries(p.request.headers).filter(([key]) => key.toLowerCase() !== 'x-xsrf-token').map(([name, value]) => ({ name, value: String(value) }))
    cdp.call('Fetch.continueRequest', { requestId: p.requestId, headers }).catch(() => { interceptionFailed = true })
  })
  stage = 'TRY_POST_SIN_CSRF'
  ensure(await status('/api/v1/usuarios/me') === 200, 'JWT_NO_VALIDO_ANTES_NEGATIVO')
  await cdp.call('Fetch.enable', { patterns: [{ urlPattern: '*api/v1/auth/renovar', requestStage: 'Request' }] })
  const negative = await execute('Autenticacion-renovar', 'POST', '/api/v1/auth/renovar', 403)
  await until(async () => !!meta(negative.id).actual, 'SIN_META_NEGATIVO')
  ensure(!interceptionFailed && meta(negative.id).actual.cookie && !meta(negative.id).actual.csrf, 'NEGATIVO_NO_CONSERVA_COOKIE_JWT')
  await cdp.call('Fetch.disable')
  ensure(await status('/api/v1/usuarios/me') === 200, 'JWT_CAMBIO_EN_NEGATIVO')
  stage = 'TRY_POST_RESTAURADO'
  await execute('Autenticacion-renovar', 'POST', '/api/v1/auth/renovar', 200)
  stage = 'TRY_POST_TRAS_ROTACION_LOGIN'
  ensure((await login('ADMIN')).rotated, 'LOGIN_NO_ROTO_CSRF')
  await execute('Autenticacion-renovar', 'POST', '/api/v1/auth/renovar', 200)
  result.ui = { getOrdenes: 200, postRenovar: 200, jwtValidoSinCsrf: 403, csrfRestaurado: 200, csrfActualTrasLogin: 200 }
  const visibility = await cdp.eval(`({jwtVisible:document.cookie.includes('HH_AUTH='),local:localStorage.length,session:sessionStorage.length,persist:window.ui.getConfigs().persistAuthorization})`)
  ensure(!visibility.jwtVisible && visibility.local === 0 && visibility.session === 0 && visibility.persist === false, 'CREDENCIAL_EN_STORAGE_JS')
  result.cookies = { jwtOcultoDocumentCookie: true, sinWebStorage: true, sinAuthorizationHeader: true }
  stage = 'MATRIZ_ROLES_NAVEGADOR'
  for (const [role, orderCode] of [['VENDEDOR', 200], ['CLIENTE', 403]]) {
    await login(role)
    const spec = await status('/v3/api-docs'), html = await status('/swagger-ui/index.html'), orders = await status('/api/v1/ordenes')
    ensure(spec === 403 && html === 403 && orders === orderCode, `PERMISOS_${role}`)
    result.roleChecks[role] = { spec, html, orders }
  }
  stage = 'LOGOUT_NAVEGADOR'
  ensure(await cdp.eval(`(async()=>{const c=await (await fetch('/api/v1/auth/csrf')).json();return (await fetch('/api/v1/auth/logout',{method:'POST',headers:{[c.headerName]:c.token}})).status})()`) === 204, 'LOGOUT_NO_204')
  ensure(await status('/v3/api-docs') === 401 && await status('/api/v1/ordenes') === 401, 'ANONIMO_CON_ACCESO')
  ensure(external.length === 0, 'PETICION_A_OTRO_ORIGEN')
  ensure([...requests.values()].every(r => !r.supplied?.authorization && !r.actual?.authorization), 'APARECIO_BEARER_JS')
  result.roleChecks.ANONIMO = { spec: 401, orders: 401 }; result.ui.sinSolicitudesExternas = true
  result.passed = true
} catch (error) {
  result.passed = false; result.stage = stage
  result.reason = /^[A-Z0-9_:-]{1,100}$/.test(error.message || '') ? error.message : 'FALLO_NO_PUBLICABLE'
} finally {
  if (cdp) { try { await cdp.call('Browser.close') } catch {} try { cdp.ws.close() } catch {} }
  if (browser && !launchFailed) {
    for (let i = 0; i < 40 && browser.exitCode === null; i++) await sleep(100)
    if (browser.exitCode === null) {
      if (process.platform === 'win32') {
        const kill = spawn('taskkill', ['/PID', String(browser.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        await new Promise(resolve => { kill.once('exit', resolve); kill.once('error', resolve) })
      } else browser.kill('SIGKILL')
    }
    result.cleanup.browserClosed = browser.exitCode !== null
  }
  if (profile) {
    try { await rm(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); result.cleanup.profileRemoved = !(await access(profile).then(() => true, () => false)) }
    catch { result.cleanup.profileRemoved = false }
  }
  if (!result.cleanup.browserClosed || !result.cleanup.profileRemoved) { result.passed = false; result.cleanup.failed = true }
  console.log(JSON.stringify(result))
  process.exitCode = result.passed ? 0 : 1
}
