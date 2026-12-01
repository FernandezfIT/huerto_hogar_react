# Consumidores UI A+B+C — adaptación local, 01/12/2026

> **Estado vigente posterior:** [Carrito completo reasignado a Felipe e implementado](CARRITO-RESULTADOS.md),383frontend/108backend. Los siguientes resultados y propiedad B pendiente son el corte histórico de adaptación; no reimplementar ni retirar carrito por leerlos.

> **Validación posterior autorizada:** [App real ejecutada por proxy/Spring/MySQLtest/Edge](APP-REAL-RESULTADOS.md),79backend+365frontend aprobados y recursos cerrados. Los límites «no servidor/navegador» siguientes describen este corte unitario anterior, no el estado posterior.

## Alcance autorizado y estado

Después de la preparación Git, Felipe autorizó expresamente adaptar los consumidores B al contrato C4: composición, autenticación, errores/cancelación, guards/navegación y tests, manteniendo el backend de carrito/V5 bajo responsabilidad B, sin GET general de usuarios, push o servicios.

**Rama:** `integration/ev3-c-local`. Base HEAD `822ac400562b39de41f3b060509aa0e9bc092d1a`. Los cambios UI de este corte son **locales sin staging/commit/push**; no confundir con C4 ya versionado (`f389115`) o merge A+B+C (`38a61f0`). Main/develop y remoto permanecen intactos.

**Frontend completo: 365/365 aprobadas, 31 archivos. Build373 y lint correctos, sin advertencias en ejecución final.** Esto no acredita App con BD/cookies/navegador real, ni entrega del carrito. No es cierre EV3 o autorización para pasar a main.

## Cambios funcionales de consumidores

- **App:** Router→AuthProvider→CatalogProvider A→PendingCartProvider→rutas. Se usa el catálogo/servicio/helpers A sin reescribirlos o introducir fallback productivo.
- **AuthProvider:** bootstrap loading+getMe aunque no haya token legible; firma UI login(username,password) adaptada a C4 login({username,password},{signal}). Sin tokenStore/Bearer/storage de identidad. Roles/usuario vienen del DTO validado, no de selectors o entradas locales.
- **Sesión:** cancelación y dueño de operación para ignorar lecturas viejas; una mutación a la vez, sin cola de contraseñas. Logout espera confirmación204;403 conserva identidad válida y muestra fallo, no cierre ficticio. Login401 no borra una cuenta anterior confirmada. Renovación explícita, no timer/replay de POST.
- **Estado recuperable:** red/503/protocolo o auth_no_confirmada dejan identidad no confirmada, ocultan datos protegidos y ofrecen Revalidar identidad porGET. No convertir el error en invitado ni afirmar logout. Eventos desde authEvents, unsubscribe/abort en cleanup. Focus/visibilidad vuelven a comprobar porGET sin interrumpir/reintentar mutaciones; no se afirma sincronización infalible entre pestañas.
- **Guards:** esperan bootstrap/busy, separan error recuperable/invitado/rol denegado. Los hijos protegidos están keyed por cuenta/rol para remontarlos aunque React agrupe loading+login, evitando retener datos de otra identidad. La autorización real sigue en Spring.
- **Navbar/perfil/login:** navegación por roles, Swagger sóloAdmin, órdenes Admin/Vendedor, carrito pendiente sóloAdmin/Cliente. Login vacía el campo password al enviar y no navega desde una página desmontada; retorno sólo a rutas internas. Perfil usa expiración informativa y renovación explícita. Logout UI maneja rechazo y estado real del Provider.
- **Órdenes:** lista/detalle por orderService C4, advertencia DEMO y precios históricos sin recalcular desde catálogo. Cancelación de lecturas al desmontar/cambiar detalle. 403/404/red/protocolo se presentan como error, no lista vacía/fallback. Sin compra/checkout o mutaciones.
- **Usuarios:** enlace/lista general retirados del flujo activo; URL antigua muestra fuera de alcance, sin llamar GET /usuarios. No se implementó ese endpoint. Archivos temporales previos pueden permanecer en historia/repositorio, pero no se importan en producción.

## Carrito: pendiente explícito, no simulación de persistencia autenticada

`PendingCartProvider` no lee/escribe localStorage, no conserva items de otra identidad y no llama a una API inexistente. Intento de agregar como invitado solicita login; Cliente/Admin va a la pantalla de integración pendiente, sin anunciar producto añadido o importe confirmado. Vendedor no tiene enlace y el guard le deniega el acceso al carrito. Loading/error no producen mutaciones.

El CartProvider local original queda conservado y señalado como **legado para reutilización/tests**, pero **no se monta en App**. La clave antigua no se migra ni borra. Sus tests y componentes previos siguen ejecutándose como pruebas aisladas de lógica local, no como aceptación del carrito EV3. La compilación final no incluye la cadena de clave `huerto-hogar-cart`, tokensdemo o la lista general de usuarios.

B aún debe entregar backend/cartService/V5/DTO/transacciones/concurrencia/ownership, sustituir esta frontera por respuestas confirmadas y validar stock/precios del servidor. C coordinará permisos por método y OpenAPI cuando exista esa entrega. No modificar V1–V4, abrir comodines o atribuir ese desarrollo a C.

## Evidencia ejecutada

| Control | Resultado |
|---|---|
| Suite frontend completa final | **365/365**,31 archivos, sin omitidas reportadas. Son333 previos+32 nuevos, no suma de suites duplicadas. |
| Cuatro archivos focales UI |39 casos: App18, AuthProvider12, Navbar5, RequireRole4. Incluidos en365. App/Navbar reemplazan expectativas antiguas de carrito invitado por contrato vigente; los tests locales legado siguen activos, sin skips. |
| Servicios C4 |Los40 casos existentes siguen dentro de365; no nueva implementación de transporte/DTO o cambios a sus tests. |
| AuthProvider y guards |Stubs del SDK/Context, prueban estado/abort/concurrencia/errores/StrictMode y remount entre cuentas. No prueban cookies oBD. |
| App |Provider/servicios C4/HTTP/CSRF reales, fetch simulado y catálogo fixture A. Prueban login/renovación/logout, persistencia representada por getMe, roles,404/403, revalidación503/401 y no heredar/migrar carrito. No es navegador o servidor real. |
| `npm run lint` |Exit0 sin diagnósticos, sin supresiones, --quiet o cambios al config local. |
| `npm run build` |Correcto,373 módulos, sin advertencias finales. Build no certifica App→Spring/MySQL. |
| Guards |Backend/infra/migraciones/servicios C4/configVite/package/lock/páginas yproviderA sin cambios desde HEAD. Secretscan sin valores en archivos publicables, staging vacío; main/develop conservados. |

**Incidencia retenida:** primer focalizado dio32/33 por un test que colocaba StrictMode sólo dentro del wrapper. Se contrastó la implementación instalada de ReactTestingLibrary y se activó `reactStrictMode:true` en la raíz del renderHook. Se mantuvieron las aserciones de doble getMe y abort del primero. No se cambió producción para esconder el fallo. Después pasó la suite completa359/359; se añadieron seis casos de aislamiento/revalidación y la final365/365. No sumar359 a365 ni contar reejecuciones como nuevas pruebas.

Logs en `.cache/huertohogar-integracion-local-2026-12-01/` de FelipeLearn: ui-focalizado-intento1.log, ui-suite-intento2.log y ui-suite-final.log, lint/build y guardasUI. Reportes anteriores de6fallos/4warnings describen la preparación Git, no este corte posterior.

## Lo no verificado / próximo paso

- **No se arrancaron MySQL/Spring/Vite/Edge** en esta adaptación. Los78 backend C4 son evidencia histórica, no ejecución nueva. No captura App real, Linux/HTTPS/otro integrante o despliegue final.
- Falta validar el recorrido App real porproxy con cookies/sesión/roles/errores contra Spring/MySQLtest. Requiere permiso temporal nuevo y preservar secretos/volumen/cuentas; no usar demo.env para resetear la BDtest.
- Sigue pendiente carrito completo B y su integración autorizada, documentos/capturas finales y revisión del equipo. No declarar CRUD carrito probado o retiro de toda lógica EV2 del repositorio por haberla dejado sin ruta activa.
- Cambios UI aún sin commit/publicación: pedir instrucción específica antes de versionar/publicar o iniciar otro bloque. No permisos automáticos de servicios/Git por leer este resultado.
