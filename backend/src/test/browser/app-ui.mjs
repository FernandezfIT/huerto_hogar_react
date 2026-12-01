import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { browserSession, ensure, until } from './browser-session.mjs'

await browserSession(process.argv[2], async ({ cdp, origin, repo, requests, responses, result, stage }) => {
  await cdp.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false })
  const has = (selector, text) => cdp.eval(`Array.from(document.querySelectorAll(${JSON.stringify(selector)})).some(e=>e.textContent.includes(${JSON.stringify(text)}))`)
  const waitText = (selector, text) => until(() => has(selector, text), 'TEXTO_UI_NO_LISTO')
  async function navigate(route) {
    const previousDocument = await cdp.eval('performance.timeOrigin')
    await cdp.call('Page.navigate', { url: origin + route })
    await until(() => cdp.eval(`performance.timeOrigin!==${previousDocument} && location.origin===${JSON.stringify(origin)} && location.pathname===${JSON.stringify(route)} && !!document.querySelector('#root main')`), 'APP_NO_MONTO_DOCUMENTO_NUEVO', 30000)
  }
  async function reloadAndWaitForMe(status) {
    const previousDocument = await cdp.eval('performance.timeOrigin'), before = responses.length
    await cdp.call('Page.reload', { ignoreCache: true })
    await until(() => cdp.eval(`performance.timeOrigin!==${previousDocument} && !!document.querySelector('#root main')`), 'RELOAD_NO_DOCUMENTO_NUEVO', 30000)
    await until(async () => apiStatusSince(before, '/api/v1/usuarios/me', status), 'RELOAD_SIN_ME_ESPERADO')
  }
  async function click(selector, text) {
    const point = await cdp.eval(`(()=>{const e=Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(x=>${text === undefined ? 'true' : `x.textContent.trim()===${JSON.stringify(text)}`});if(!e||e.disabled)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return r.width>0&&r.height>0&&x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&hit&&(hit===e||e.contains(hit))?{x,y}:null})()`)
    // Bootstrap usa scroll-behavior:smooth: medir durante la animación no es un
    // click real sobre el botón. Scroll instantáneo y hit-test antes del input.
    ensure(point, 'CONTROL_UI_FUERA_VIEWPORT_O_TAPADO')
    await cdp.call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
    await cdp.call('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 })
    await cdp.call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 })
  }
  async function login(role) {
    const username = { ADMIN: 'admin.demo', VENDEDOR: 'vendedor.demo', CLIENTE: 'cliente.demo' }[role]
    const password = process.env[`HH_DEMO_${role}_PASSWORD`]
    ensure(password, 'FALTA_PASSWORD_TEST')
    await until(() => cdp.eval(`!!document.querySelector('#loginUsername') && !document.querySelector('#loginPassword').disabled`), 'LOGIN_UI_NO_LISTO')
    await cdp.eval(`document.querySelector('#loginUsername').focus()`); await cdp.call('Input.insertText', { text: username })
    await cdp.eval(`document.querySelector('#loginPassword').focus()`); await cdp.call('Input.insertText', { text: password })
    const before = responses.length
    await click('main button', 'Entrar')
    await until(async () => responses.slice(before).some(r => r.path === '/api/v1/auth/login' && r.status === 200), 'LOGIN_UI_NO_200')
    await waitText('.navbar a', username)
  }
  async function logout() {
    const before = responses.length
    await click('.navbar button', 'Salir')
    await until(async () => responses.slice(before).some(r => r.path === '/api/v1/auth/logout' && r.status === 204), 'LOGOUT_UI_NO_204')
    await waitText('.navbar a', 'Login')
  }
  function apiStatusSince(index, endpoint, status) { return responses.slice(index).some(r => r.path === endpoint && r.status === status) }

  stage('CATALOGO_GUEST_REAL')
  await navigate('/catalogo')
  stage('GUEST_ESPERAR_IDENTIDAD'); await waitText('.navbar a', 'Login')
  await until(() => cdp.eval(`document.querySelectorAll('main button[aria-label^="Agregar "]').length===7`), 'CATALOGO_NO_7_REALES')
  ensure(responses.some(r => r.path === '/api/v1/productos' && r.status === 200), 'CATALOGO_NO_BACKEND')
  ensure(responses.some(r => r.path === '/api/v1/usuarios/me' && r.status === 401), 'BOOTSTRAP_GUEST_NO_401')
  await cdp.eval(`localStorage.setItem('huerto-hogar-cart','legacy-only-test-profile')`)
  stage('GUEST_CLICK_AGREGAR'); await click('main button[aria-label^="Agregar "]')
  stage('GUEST_ESPERAR_FORM_LOGIN'); await waitText('main h1', 'Iniciar sesion')
  result.checks.catalogAndGuestLoginReal = true

  stage('CLIENTE_LOGIN_Y_RELOAD')
  await login('CLIENTE')
  await reloadAndWaitForMe(200)
  await until(() => has('.navbar a', 'cliente.demo'), 'CLIENTE_NO_RESTAURADO')
  const cookies = (await cdp.call('Network.getCookies', { urls: [origin] })).cookies
  ensure(cookies.some(c => c.name === 'HH_AUTH' && c.httpOnly), 'JWT_NO_HTTPONLY')
  ensure(await cdp.eval(`!document.cookie.includes('HH_AUTH=') && sessionStorage.length===0 && localStorage.length===1`), 'CREDENCIALES_EN_JS_STORAGE')
  result.checks.identitySurvivesActualReload = true

  stage('CARRITO_PENDIENTE_Y_ROLES_CLIENTE')
  await navigate('/carrito'); await waitText('main h1', 'Carrito pendiente de integración')
  ensure(await cdp.eval(`localStorage.getItem('huerto-hogar-cart')==='legacy-only-test-profile' && !document.querySelector('main table')`), 'CARRO_LEGADO_MIGRADO')
  const beforeClientOrders = requests.length
  await navigate('/ordenes'); await waitText('main', 'Acceso denegado.')
  ensure(!requests.slice(beforeClientOrders).some(r => r.path === '/api/v1/ordenes'), 'CLIENTE_DISPARO_ORDENES')
  ensure(await cdp.eval(`fetch('/v3/api-docs').then(r=>r.status===403)`), 'CLIENTE_DOCS_NO_403')
  await logout()
  await reloadAndWaitForMe(401)
  await waitText('main h1', 'Iniciar sesion')
  result.checks.cartExplicitlyPendingWithoutLegacyMigration = true
  result.checks.clientOrdersAndDocsDenied = true
  result.checks.confirmedLogoutAndReload = true

  stage('VENDEDOR_ORDENES_Y_404_REALES')
  await login('VENDEDOR')
  await click('.navbar a', 'Órdenes DEMO')
  await waitText('main a', 'DEMO-001')
  ensure(await cdp.eval(`!Array.from(document.querySelectorAll('.navbar a')).some(e=>/Carrito|Swagger|Usuarios/.test(e.textContent))`), 'NAV_VENDEDOR_INCORRECTA')
  await click('main a', 'DEMO-001')
  await waitText('main h2', 'DEMO-001')
  ensure(await cdp.eval(`document.querySelector('main').textContent.includes('$950') && document.querySelector('main').textContent.includes('Órdenes de demostración; no generadas por compras en esta entrega.')`), 'DETALLE_NO_HISTORICO_DEMO')
  await navigate('/ordenes/DEMO-AUSENTE'); await waitText('main', 'Orden no encontrada.')
  ensure(responses.some(r => r.path === '/api/v1/ordenes/DEMO-AUSENTE' && r.status === 404), '404_UI_NO_BACKEND')
  await navigate('/carrito'); await waitText('main', 'Acceso denegado.')
  result.checks.sellerReadOnlyOrdersAnd404 = true

  // Fallo de identidad controlado en la red DEL NAVEGADOR, no caída real MySQL.
  stage('503_INYECTADO_EN_BROWSER_SIN_FALSO_LOGOUT')
  let mode, paused, fulfilled503 = 0
  const cancelledNetwork = new Set(), failedInterceptions = []
  cdp.on('Network.loadingFailed', p => { if (p.canceled) cancelledNetwork.add(p.requestId) })
  cdp.on('Fetch.requestPaused', p => {
    if (mode === 'me503') {
      void cdp.call('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 503,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
        body: Buffer.from(JSON.stringify({ codigo: 'SERVICIO_NO_DISPONIBLE', mensaje: 'Fallo503 inyectado por test de navegador.' })).toString('base64') }).then(() => { fulfilled503 += 1 }).catch(() => { failedInterceptions.push(p.networkId) })
    } else if (mode === 'logoutLost') paused = { id: p.requestId, status: p.responseStatusCode }
  })
  mode = 'me503'
  await cdp.call('Fetch.enable', { patterns: [{ urlPattern: '*/api/v1/usuarios/me', requestStage: 'Request' }] })
  await navigate('/perfil'); await waitText('main', 'Identidad sin confirmar.')
  ensure(await cdp.eval(`location.pathname==='/perfil' && !document.querySelector('#loginPassword')`), '503_REDIRECT_FALSO_INVITADO')
  await cdp.call('Fetch.disable'); mode = null
  await click('main button', 'Revalidar identidad')
  await waitText('main h1', 'Mi perfil'); await waitText('.navbar a', 'vendedor.demo')
  // StrictMode cancela su primer fetch. Sólo ese rechazo CDP correlacionado
  // con Network.loadingFailed(canceled) es benigno; conservar control activo503.
  ensure(fulfilled503 > 0 && responses.some(r => r.path === '/api/v1/usuarios/me' && r.status === 503), '503_NO_INYECTADO')
  ensure(failedInterceptions.every(id => id && cancelledNetwork.has(id)), 'FALLO_INTERCEPTOR_503_NO_CANCELADO')
  result.cancelled503Interceptions = failedInterceptions.length
  result.checks.browserInjected503RecoverableViaRealGetMe = true
  await logout()
  await navigate('/login')

  stage('ADMIN_ORDENES_EVIDENCIA_REAL')
  await login('ADMIN')
  await click('.navbar a', 'Órdenes DEMO'); await waitText('main a', 'DEMO-001')
  ensure(await cdp.eval(`!!Array.from(document.querySelectorAll('.navbar a')).find(e=>e.textContent.trim()==='Swagger') && !document.querySelector('input[type=password]')`), 'ADMIN_NAV_O_CREDENCIALES_VISIBLES')
  ensure(await cdp.eval(`fetch('/v3/api-docs').then(r=>r.status===200)`), 'ADMIN_DOCS_NO_200')
  const evidence = path.join(repo, 'backend/target/ui-evidence'); await mkdir(evidence, { recursive: true })
  const screenshot = await cdp.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  await writeFile(path.join(evidence, 'app-orders.png'), Buffer.from(screenshot.data, 'base64'))
  result.checks.actualAppOrdersEvidence = true

  stage('RENOVACION_UI_REAL')
  await navigate('/perfil'); await waitText('main h1', 'Mi perfil')
  const beforeRenew = responses.length
  await click('main button', 'Renovar sesión')
  await until(async () => apiStatusSince(beforeRenew, '/api/v1/auth/renovar', 200), 'RENOVAR_UI_NO_200')
  await waitText('main h1', 'Mi perfil')
  result.checks.explicitRenewThroughRenderedUi = true

  stage('LOGOUT_PROCESADO_RESPUESTA_PERDIDA')
  const logoutCount = requests.filter(r => r.method === 'POST' && r.path === '/api/v1/auth/logout').length
  mode = 'logoutLost'; paused = null
  await cdp.call('Fetch.enable', { patterns: [{ urlPattern: '*/api/v1/auth/logout', requestStage: 'Response' }] })
  await click('.navbar button', 'Salir')
  await until(async () => !!paused, 'SIN_LOGOUT_UI_RETENIDO')
  ensure(paused.status === 204, 'LOGOUT_UI_NO_PROCESADO')
  ensure(await cdp.eval(`document.querySelector('main').textContent.includes('Cargando identidad') && !document.querySelector('#loginPassword')`), 'LOGOUT_FINGIDO_ANTES_RESPUESTA')
  await cdp.call('Fetch.failRequest', { requestId: paused.id, errorReason: 'Failed' })
  await cdp.call('Fetch.disable'); mode = null
  await waitText('main', 'Identidad sin confirmar.')
  ensure(await cdp.eval(`location.pathname==='/perfil' && !document.querySelector('#loginPassword')`), 'LOGOUT_PERDIDO_FALSO_EXITO')
  ensure(requests.filter(r => r.method === 'POST' && r.path === '/api/v1/auth/logout').length === logoutCount + 1, 'REPLAY_LOGOUT_UI')
  const beforeReconcile = responses.length
  await click('main button', 'Revalidar identidad')
  await until(async () => responses.slice(beforeReconcile).some(r => r.path === '/api/v1/usuarios/me' && [200, 401].includes(r.status)), 'SIN_RECONCILIACION_REAL')
  const outcome = responses.slice(beforeReconcile).find(r => r.path === '/api/v1/usuarios/me')?.status
  result.reconciliationStatus = outcome
  if (outcome === 200) { await waitText('.navbar a', 'admin.demo'); await logout() }
  else await waitText('main h1', 'Iniciar sesion')
  result.checks.lostLogoutNotClaimedAndGetMeReconciled = true

  stage('AUDITORIA_TRANSPORTE_Y_LIMPIEZA_DATOS')
  const api = requests.filter(r => r.path.startsWith('/api/v1/') || r.path.startsWith('/v3/api-docs'))
  ensure(api.length > 0 && api.every(r => r.origin === origin && !r.bearer), 'API_FUERA_PROXY_O_BEARER')
  ensure(api.filter(r => r.method === 'POST').every(r => r.csrf), 'POST_UI_SIN_CSRF')
  ensure(!api.some(r => r.path.startsWith('/api/v1/carrito') || r.path === '/api/v1/usuarios'), 'API_NO_IMPLEMENTADA_INVOCADA')
  ensure(requests.filter(r => r.origin !== origin).every(r => ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'].includes(r.origin)), 'ASSET_EXTERNO_NO_DECLARADO')
  ensure(await cdp.eval(`localStorage.length===1 && localStorage.getItem('huerto-hogar-cart')==='legacy-only-test-profile' && sessionStorage.length===0 && !document.cookie.includes('HH_AUTH=')`), 'ALMACENAMIENTO_O_JWT_JS_INESPERADO')
  result.checks.sameOriginApiCsrfNoJwtJsOrStorage = true
})
