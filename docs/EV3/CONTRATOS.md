# HuertoHogar EV3 — contratos y reparto v2

**Preparado:** 30/11/2026.

> **Estado vigente 01/12:** [Carrito API/BD/V5/UI implementado y verificado](CARRITO-RESULTADOS.md), por reasignación expresa de Felipe. **383 frontend/108 backend aprobados**, build375/lint correctos; recursos cerrados. Carrito resguardado en este commit local autorizado sobre a8c9ad40, sin push (ver `git log -1`). C4 y párrafos de preparación siguientes conservan sus cortes históricos, no el estado actual.

**Ruta de Felipe:** C. Identidades y capacidad de los compañeros A/B: por confirmar.

**Estado al01/12/2026:** [C4 implementado/verificado](C4-RESULTADOS.md), con clientesauth/órdenes reales porVite/proxy/Edge, contratos y aportes documentales paraA/B. **78 controles backend aprobados**; frontend327aprobadas/6fallidas/333. No App/AuthProvider/carrito integrados: pendientesB. [Entrega C4](ENTREGA-C4.md), [arranque C2](ARRANQUE-C2.md) y [Swagger C3](SWAGGER-C3.md). No cierreEV3.

**G0 ejecutado con autorización posterior explícita:** fetch y rama local `feature/ev3-c-plataforma-jwt`, merge sin conflictos de main+A, commit `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`. Árbol limpio, main/develop intactos, sin push. El contrato v2 está ahora en esta rama local; las guías anteriores se conservan en `historico/2026-11-18`. No se ha publicado con push.

Tiene precedencia sobre las cláusulas incompatibles del plan esencial del17/11 y `docs/EV3` del18/11. Conserva el catálogo A publicado en `a815bf7076a9050d0c0a010b9d0e02e440e59624`. No autoriza por sí mismo Git, instalaciones, servicios o cambios en el proyecto.

Referencias: [auditoría](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md), [decisiones de alcance](AJUSTES-HUERTOHOGAR-EV3-2026-11-30.md), [verificación técnica](REFERENCIAS-SEGURIDAD-V2.md).

## 1. Resultado de la entrega

- React/Vite/Bootstrap existente, con catálogo real de lectura desde Spring/MySQL.
- CRUD limitado al carrito persistido: consultar, añadir, cambiar cantidad y quitar líneas.
- Login JWT con cuentas/roles de BD, recuperación de identidad tras recargar, renovación acotada, expiración y logout.
- Vendedor con lista/detalle de productos y órdenes demo; sin otras funciones de negocio.
- Swagger funcional, rutas versionadas, errores coherentes y pruebas de integración.
- MySQL en Docker Compose local; Spring/Vite como procesos locales. Sin nube obligatoria.
- ERS, manual con capturas, documentación de APIs/Excel e integración, fuentes/enlaces y defensa15+5.

**Fuera:** CRUD de productos/usuarios/categorías, registro público, edición de roles, checkout, creación de órdenes comerciales, pagos, correos, despacho, reserva/descuento de stock y sistema de refresh tokens persistidos. Las órdenes demo no se presentan como compras realizadas.

## 2. Dueños y propiedad de archivos

| Ruta | Dueño | Responsabilidad |
|---|---|---|
| **A: catálogo** | Compañero autor de Ruta A; nombre por confirmar. | Cerrar entidades/DTO/repositorios/GET/V1/V2/servicios/provider/cuatro vistas, T01 MySQL y regresión. Sin CRUD de productos. |
| **B: carrito e interfaz** | Base original del compañero; pendientes reasignados expresamente a **Felipe** el01/12. | Carrito completo API/BD/V5/cartService/UI y pruebas implementados por Felipe, reutilizando presentación B. Adaptación auth/guards/órdenes/App anterior ya resguardada en a8c9ad40. |
| **C: plataforma y seguridad** | **Felipe**. | Scaffold/config/pom/Wrapper, MySQL dev/test/Flyway, errores compartidos, usuarios/JWT/cookies/CSRF, HTTP/proxy, Swagger, órdenes demo de lectura y arranque. |

Propiedad de archivos:

- A: `backend/.../catalogo/**`, V1/V2, `productService`, `CatalogProvider`, `useCatalog`, páginas públicas y helpers de catálogo.
- B: `backend/.../carrito/**`, V5, `cartService`, carrito React, `AuthProvider/useAuth/guards`, App/navbar y UI para órdenes.
- C: `backend/.../{config,shared,usuarios,security,ordenes}/**`, V3/V4, pom/Wrapper/configuración, Compose, clienteHTTP/authService/orderService, proxyVite y configuraciónSwagger.
- Paquete base conservado: `cl.huertohogar.backend`. No crear otro frontend/backend por ruta.
- C entrega a B un acceso compartido a la identidad validada. B no confía en un usuarioId del body ni duplica validadores JWT.
- Un editor por archivo compartido. A entrega exports; B compone providers; C modifica infraestructura/HTTP. Comunicar cambios de contrato a consumidores antes de implementarlos.

Cada autor aporta pruebas y documentación. La prohibición anterior de asumir el carrito fue reemplazada por la instrucción expresa «Avancemos con eso. No importa que sea de B». No autoriza asumir toda la documentación colectiva u otras funciones. Coordinar antes de superponer cambios del compañero; [reparto actual](COORDINACION.md).

## 3. Identidad, roles y permisos

Roles autenticados: `ADMIN`, `VENDEDOR`, `CLIENTE`. Por compatibilidad con lo acordado anteriormente, se conserva `INVITADO` en el catálogo de roles, **sin cuenta ni JWT invitado**. Sólo se emiten tokens para los otros tres roles.

Cuentas demo de los tres roles autenticados en BD, con hash adaptativo mediante PasswordEncoder y credenciales externas. Un inicializador restringido al perfil demo crea cuentas ausentes, sin resetear claves al reiniciar. Sin contraseñas claras en SQL/código/respuestas.

| Recurso /acción | Invitado | Cliente | Vendedor | Admin |
|---|---|---|---|---|
| Tienda/catálogo/detalle/ofertas | Sí | Sí | Sí | Sí |
| Login | Sí | Sí | Sí | Sí |
| Identidad propia/renovar/logout | No autenticado | Sí | Sí | Sí |
| CRUD de carrito **propio** | No; solicitar login | Sí | No | Sí |
| Lista/detalle de órdenes demo | No | No | Sí | Sí |
| Swagger/API docs | No | No | No | Sí |
| Registro/CRUDusuarios/CRUDproductos | No implementado | No implementado | No implementado | No implementado |

- Admin accede a las funcionalidades implementadas; no se inventa un mantenedor de usuarios ni acceso arbitrario a carritos ajenos.
- Vendedor no ve enlaces de carrito o administración de cuentas ni puede invocar esas API forzando la URL. Login/logout/identidad son infraestructura de acceso, no funciones extra de negocio.
- Cliente usa la tienda y su carrito, no las órdenes demo o herramientasAdmin.
- El guard React guía navegación; **el servidor autoriza cada petición**.
- Identidad y rol salen del principal JWT validado y de la cuenta BD, no de un selector/body/localStorage. En C2, `usuarios.id` es BIGINT y el `sub` JWT es su string decimal canónico; cada JWT válido comprueba cuenta activa y rol coincidente enBD. DTO propio `{id,username,rol,expiraEn}` con idnumérico y expiraciónISO-8601UTC.
- La limpieza de logout debe funcionar también si la cookie ya está vencida; no confundir esa posibilidad con acceso autenticado.

## 4. Esquema y migraciones

MySQL8.4; Flyway como único escritor de esquema, Hibernate `validate`. Conservar tipos de A: IDs productoString, preciosBigDecimal/DECIMAL(19,0), ofertaNULL y stock no negativo.

Reservas **sujetas a inspección de versiones ya aplicadas**:

| Versión | Dueño | Contenido |
|---|---|---|
| V1/V2 | A | Catálogo y semilla existentes; no reescribirlos si se aplicaron. |
| V3 | C | Roles/usuarios, username único/hash/FK. Cuentas mediante inicializador demo con secretos externos. |
| V4 | C | Órdenes demo y detalles/semilla ficticia identificada. |
| V5 | Pendiente B reasignado a Felipe | Carritos/líneas, propiedad por cuenta y restricciones. **Aplicada en MySQLtest; inmutable.** |

Se reserva primero V4 de C para que esa ruta no aplique una migración posterior a una versión inferior todavía pendiente de B. No activar `outOfOrder`, editar una migración aplicada o introducir un placeholder mutable para ocultar una descoordinación.

Carrito:

- `carritos`: id interno y usuario_id FK único. Como máximo un carrito activo por cuenta.
- `carrito_lineas`: FKcarrito+FKproducto, cantidad entera>0; unicidad por(carrito,producto).
- Guardar cantidades/productos; calcular precios y totales desde el catálogo vigente, no desde valores enviados por React.
- Los detalles de órdenes demo son instantáneas coherentes de su semilla, no importes recalculados como si fueran compras nuevas.
- Sin datos personales reales. No limpiar dev, volúmenes o bases ajenas; no DROP/Flywayclean automático.

La imagen MySQL y las dependencias efectivas se registrarán al preparar el entorno. Escribir una versión aquí no demuestra resolución o compatibilidad.

## 5. API común

Prefijo: `/api/v1`. JSON UTF-8. Error común: `{codigo,mensaje}`, con campos opcionales de validación. Sin SQL, hashes, stacktraces o secretos. Estados coherentes400/401/403/404/409/500.

### 5.1 Catálogo — A

Conservar los endpoints y DTO escritos:

- `GET /productos` →200 array estable por id.
- `GET /productos/{id}` →200 producto o404.
- `GET /categorias` →200 metadatos.

Públicos también para autenticados. `precioOferta:null` se normaliza en productService para los helpers existentes. Sin fallback productivo a products.js. Vacío real≠API caída.

### 5.2 Carrito — pendiente B implementado por Felipe

La API identifica la cuenta desde autenticación: **no recibe ni acepta usuarioId como autorización**.

| Método/ruta | Entrada | Resultado |
|---|---|---|
| `GET /carrito` | Sin body. |200 contenido propio o carrito vacío; GET no crea filas.|
| `POST /carrito/lineas` | `{productoId,cantidad}` | Añade cantidad positiva; si ya existe, la suma sin duplicar línea. Crea carrito propio si falta.200 contenido confirmado.|
| `PUT /carrito/lineas/{productoId}` | `{cantidad}` | Fija cantidad absoluta positiva.200 contenido;404 si no existe la línea.|
| `DELETE /carrito/lineas/{productoId}` | Sin body. | Elimina línea propia.204, también si ya no existe, sin atribuir otros efectos.|

Ejemplo conceptual de salida —no respuesta fija ni fixture productivo—:

```json
{
  "lineas": [{
    "producto": {"id":"FR001","nombre":"Manzanas Fuji","precio":1200,"precioOferta":990,"stock":150},
    "cantidad":2,"precioUnitario":990,"subtotal":1980,"disponible":true
  }],
  "totalUnidades":2,"total":1980,"advertencias":[]
}
```

Puede reutilizarse el DTO producto completo de A en cada línea.

Reglas:

- Cantidad JSON entera>0, producto existente y cantidad resultante≤stock visible al admitir el cambio. Stock0 no se agrega.
- Precio/oferta/totales se calculan en servidor. Un importe enviado por el cliente no es una autoridad comercial.
- No hay reserva/descuento de stock. Mostrar «total orientativo; compra no implementada».
- Si una línea guardada queda sin stock suficiente por un cambio externo, GET devuelve advertencia/estado no disponible; no borra silenciosamente el contenido ni finge reserva. La siguiente mutación valida el catálogo actual.
- Mutaciones transaccionales con bloqueo exclusivo de la cuenta y relectura activo/rol antes de buscar/crear carrito, producto refrescado bajo bloqueo compartido y restricciones únicas DB. Probadas carreras de primer carrito/productos con HTTP/MySQL reales: **@Transactional por sí solo no basta**.
- POST aditivo no es idempotente. Sin reintento automático: ante respuesta perdida, consultar GET y mostrar el estado confirmado antes de otra acción. PUT fija una cantidad absoluta.
- React no anuncia éxito ni altera el total confirmado antes de respuesta válida. Ante fallo conserva la última instantánea y ofrece actualizar.
- Disminuir cantidad1 en UI usa DELETE. Logout limpia el carrito **visible**, no sus filas en BD.
- Sin migración automática del antiguo localStorage a cuentas. No usarlo como autoridad ni borrar esa clave. RemoteCartProvider es productivo; CartProvider local/PendingCartProvider quedan históricos fuera de App.
- Cantidad JSON entera positiva32bits, sin coerción de texto/boolean/decimal; campos ajenos rechazados400. Stock insuficiente409. DTO completo reutiliza ProductoDto A; importes enteros CLP calculados por servidor.
- cartService compartido: getCart({signal}), addLine(productoId,cantidad,{signal}), setQuantity(productoId,cantidad,{signal}), removeLine(productoId,{signal}); opciones opcionales. DTO incoherente→protocolo, no vacío.
- DELETE204 requiere GET posterior en UI. Vaciar elimina líneas conocidas y consulta GET final, no atomicidad global/API nueva. Fallo parcial/resultado incierto bloquea escrituras hasta GET explícito, sin replay. [Evidencia y límites](CARRITO-RESULTADOS.md).

### 5.3 Órdenes demo — C

- `GET /ordenes` →200 lista.
- `GET /ordenes/{id}` →200 detalle o404.
- Sólo ADMIN/VENDEDOR; CLIENTE403 y anónimo401 en GET.
- Semilla con referencias `DEMO-...`, fechas/estado/importes/detalles ficticios coherentes y `origen:"DEMO"`.
- Aviso visible: «Órdenes de demostración; no generadas por compras en esta entrega».
- Sin POST/PUT/DELETEórdenes, checkout o descuento de stock. Reiniciar no duplica la semilla.
- Adaptación aprobada porFelipe y aplicada enV4: `ordenes_demo`/`orden_demo_lineas`, relaciónJPA/FK detalle→orden/producto; sin relación a comprador/usuario, boleta fiscal o lógica de compra.
- DTOlista: `{id,fecha,estado,origen,total,advertencia}`; detalle añade `lineas:[{productoId,nombreProducto,cantidad,precioUnitario,subtotal}]`. FechaISO-8601UTC, importesCLP escala0. Lista fecha descendente/id estable; líneas por número.
- Semilla fija: DEMO-001 total2900 y DEMO-002 total2400. Precio histórico ficticioFR001=950 frente a ofertaactual990; GET no recalcula snapshots ni cambia stock. V4 aplicada es inmutable; V5 carrito también ya aplicada, sin cambiar órdenes.
- C3 solo no acreditaba carrito. El bloque posterior de carrito sí implementó cuatro permisos Admin/Cliente y probó CRUD/ownership/concurrencia/reinicio en aplicación real; [resultados separados](CARRITO-RESULTADOS.md).

## 6. JWT persistente en cookie y CSRF — C

### 6.1 Decisión y parámetros de partida

Felipe eligió JWTcookieHttpOnly, recargas autenticadas y nuevo login al vencer, sin sistema adicional de refresh tokens.

**Parámetros técnicos de partida:** JWT30min y límite absoluto2h desde el login. Son decisiones de ingeniería, no cifras exigidas por la rúbrica; se revisan al materializar si el equipo necesita cambiarlas.

- HS256 exclusivamente; clave aleatoria externa≥32bytes decodificados, formatoBase64 documentado. NimbusJwtEncoder/JwtDecoder y validadores mantenidos; no criptografía propia.
- Claims: sub canónico, iat, exp obligatorio, iss=`huerto-hogar-local`, aud=`huerto-hogar-web`, roles y origen/límite absoluto necesarios para renovar. Validar firma, algoritmo, tiempos, issuer, audience y límites. Sin información sensible.
- Mapear a ROLE_ADMIN/ROLE_VENDEDOR/ROLE_CLIENTE explícitamente; no confiar en SCOPE_ predeterminado o rol de React.
- Cookie propuesta `HH_AUTH`: HttpOnly, SameSite=Strict, Path=/, sinDomain —host-only—, Max-Age≤vigencia restante. Path=/ permite compartir identidad con Swagger bajo el mismo origen.
- Producción: HTTPS+Secure. PerfilDEMO HTTPloopback explícito: Securefalse si es necesario y sólo allí. No usar prefijo __Host- sin sus requisitos ni presentar HTTP como producción segura.
- JWT no vuelve en body para almacenarlo con JavaScript: ni WebStorage, URL o segunda copia en AuthProvider.
- Recarga: AuthProvider comienza `loading` y consulta identidad con la cookie antes de decidir anonymous/authenticated. No restaurar roles de storage.
- Logout borra cookies por el mismo nombre/Path y limpia React. No revoca inmediatamente copias externas. Reemplazar un JWT al renovarlo tampoco invalida automáticamente el anterior; documentar esa ventana.

### 6.2 Endpoints de autenticación

| Método/ruta | Acceso y CSRF | Respuesta |
|---|---|---|
| `GET /auth/csrf` | Público; bootstrapCSRF. |200 token/header para el siguiente POST; no autentica ni emite JWT.|
| `POST /auth/login` | Público por permiso, pero **CSRF obligatorio**; username/password. |200 usuario/expiración+Set-Cookieauth;401 credenciales,400 entrada. Actualizar CSRF mediante mecanismo coordinado.|
| `GET /usuarios/me` | JWTválido de los tres roles. |200 `{id,username,rol,expiraEn}`;401 ausente/inválido/vencido.|
| `POST /auth/renovar` | JWTtodavía válido+CSRF. |200 identidad/expiración+cookie nueva; no superar ni reiniciar límite absoluto. Vencido/límite alcanzado→401.|
| `POST /auth/logout` | CSRF obligatorio; accesible para limpiar el navegador aunque ya no tenga JWTválido. |204 y limpieza de cookies/contexto; no revoca copias externas.|

- Renovación explícita desde UI antes de expirar. Sin bucle indefinido, refresh tokens o repetición automática de escrituras comerciales.
- Al vencer, limpiar identidad visible y pedir login; no borrar carritoBD.
- La extracción JWT no debe impedir bootstrap/login/logout por una cookie vencida: delimitar esas rutas sin excluirlas de CSRF. La lectura pública de catálogo tampoco debe requerir JWT válido por accidente.

### 6.3 Gate de seguridad C0

**«CSRF habilitado» no basta.** La revisión del código oficial halló que OAuth2ResourceServerConfigurer añade una exclusiónCSRF para peticiones reconocidas por su resolver/converter. Usarlo sin revisión con un resolver de cookie puede saltar el control donde se necesita.

Aceptación antes de integrar auth/carrito:

1. CookieJWT válida+POST/PUT/DELETE sin CSRF o con CSRF incorrecto → **403 sin mutación**.
2. Login, renovación y logout protegidos. `permitAll` no los hace exentos de CSRF.
3. GET/HEAD no generan mutaciones de negocio.
4. CookieCSRF legible y cookieauthHttpOnly son diferentes. React envía explícitamente la cabecera esperada; hay bootstrap y recuperación de token tras login/logout.
5. Una sola instalación de autenticaciónJWT, decoder real y JSON coherente en errores de bearer, CSRF y permisos.
6. Verificar el ciclo CSRF con peticiones concurrentes: no borrar/regenerar el token en cada petición autenticada rompiendo otras cargas de SPA. STATELESS no resuelve esos detalles por sí solo.

**Composición compilada y ejercitada en C0:** BearerTokenAuthenticationFilter del framework, AuthenticationConverter/resolver exclusivo de cookie, ProviderManager/JwtAuthenticationProvider/JwtDecoder y addFilterAt, **sin el configurer que agrega ese ignore**. Boot4.0.9 resolvió Security7.0.8; la fábrica desactiva SessionManagementConfigurer, usa contexto por request/NullRequestCache y CSRF SPA. [36 casos C0 aprobados](C0-RESULTADOS.md); no criptografía/filtro JWT artesanal ni CSRF desactivado.

El gate aislado de C0 no demostraba cuentasBD/frontend/carrito. **C2 sustituyó la única cadena temporal** por esa fábrica y añadió16IT de autenticación sobre la aplicación/BD reales, además deT01; catálogo público preservado y otras API aún denegadas. No demuestra UI, carrito o permisosC3. Repetir controles al integrar esos bloques. FalloBD debe ser503, no401 ni cierre de sesión por credencial supuestamente inválida.

## 7. Cliente HTTP y composición React

Conservar la firma usada por A:

```text
request(path, {method='GET', body, signal, auth=false}={})
```

Cambios respecto del contrato anterior:

- Path relativo a `/api/v1`; **credentials:'same-origin'**, mismo origen medianteproxy. No `omit` ni Bearer desde almacenamientoJS.
- `auth` indica operación protegida y manejo de401; no inventa Authorization ni sustituye autorización servidor.
- POST/PUT/DELETE incluyen CSRF obtenido por bootstrap común. Compartir bootstrap concurrente; no repetir una mutación tras403/timeout automáticamente.
- Verificar response.ok, JSON/204, erroresHTTP/red/protocolo y cancelación. ApiError conserva status/codigo/message/kind.403 no cierra una identidad válida automáticamente; distinguir CSRF de permisos por código estable.
- authServiceC4: `getCsrf({signal})`, `login({username,password},{signal})`, `getMe({signal})`, `renovar({signal})`, `logout({signal})`, `isAuthBusy()`. orderServiceC4: `getOrders({signal})`, `getOrder(id,{signal})`. Opciones opcionales, contratos detallados en [ENTREGA-C4.md](ENTREGA-C4.md). cartService entregado por reasignación del pendienteB a Felipe; productServiceA intacto.
- DecisiónFelipe: una sola mutaciónauth simultánea, sincola/reintentos. Segunda olectura protegida durante transición→AUTENTICACION_EN_CURSO antes dered. Generaciónlocal descarta datos/401anteriores; no almacena identidad/token ni coordina otraspestañas.
- Logout204 confirmado notifica `{reason:'logout'}`. Resultadoauth perdido/abortado/protocolo→`auth_no_confirmada`, errorpreservado yreconciliación deB, no falso logout o reintento.401protegido actual→`no_autenticado`, login401 no invalida por sísolo unaidentidad previa. AbortSignalpersonalizado conserva sureason.
- AuthProvider comparte identidad/status/expiración/acciones, no JWTJavaScript. Guards esperan bootstrap y evitan mostrar contenido restringido durante carga.
- Composición vigente BrowserRouter→AuthProvider→CatalogProvider→RemoteCartProvider→rutas, integrada por Felipe con autorización. Consultar carrito sólo para cuentas autorizadas; al cambiar identidad, cancelar/limpiar la instantánea anterior antes de cargar otra.
- Invitado intenta agregar→login con mensaje claro. Vendedor no ve carrito. No cuenta ni carrito anónimo.
- Retirar accesos operativos a checkout/registro/resultado de compra simulado. Perfil de identidad sólo lectura; conservar código histórico aislado si corresponde.

## 8. Entorno y Swagger

- Spring/Vite locales; MySQLCompose de HuertoHogar con proyecto, volúmenes y credenciales propios. No reutilizar recursos de EspaLearn/Dinobox/otros.
- Puertos **candidatos por comprobar**: Vite5173, Spring8085, MySQLdev3310/test3311; escuchas127.0.0.1. Si están ocupados, acordar otros, no matar procesos.
- MySQLdev persistente y MySQLtest aislado; activar test sólo para pruebas. No Testcontainers obligatorio ni borrado de volúmenes dev por preparar tests.
- Secretos externos aGit; plantillas sin valores reales. Compose no transfiere automáticamente `.env` a Spring: documentar variables efectivas por shell.
- Viteproxy para `/api`, `/v3/api-docs` y `/swagger-ui` hacia Spring, sin borrar prefijos. Hostname/origen coherentes; no CORScomodín o exposiciónLAN para ocultar fallos.
- Swagger/OpenAPI con dependencia compatible con el Boot efectivo; verificar resolución antes de fijar parche. No Springfox/javax antiguos.
- Swagger paraAdmin bajo el mismo origen: login desde app, cookie/CSRF reales. No exponer JWT ni desactivarCSRF para TryItOut. Probar assets/especificación/operaciones; Vendedor/Cliente no obtienen acceso forzando URL.
- C3 resuelto/compilado: springdoc3.0.3 (familia3.0.x paraBoot4.0.x), swagger-core-jakarta2.2.47/SwaggerUI5.32.2, sin cambiarBoot4.0.9/Security7.0.8.
- C3 probó Windows/Edge158.0.4370.45 directo aSpring. **C4 añadió Vite/proxy reales** conimportación de módulosJS de producción ySwagger/Tryitout; sinAppmontada. HTTPS/Linux yUIApp siguen sinprobar. C4 corrigió registro del esquemaApiError y comprueba referenciaslocales/errores delresolvedor, sin ocultarpaneles.
- Carrito actualizó contrato/reglas y customizerOpenAPI: **13paths/14operaciones** reales, con esquema CarritoLineaDto separado. Try it out GETcarrito200 enSwagger y CRUD por App/HTTP/MySQL verificados. Al añadir API nuevas, coordinar y actualizar estos controles. No exponer endpoints ficticios ni olvidar esta coordinación. No prometer portabilidad o seguridad productiva por un README.

## 9. Documentación y validación

- A: modelo/DTO/GET/semilla de catálogo, capturas de lectura, T01/T02.
- B: CRUDcarrito, interfaz/manual, restricciones por rol y pruebas de carrito/navegación.
- C: seguridad/órdenes demo, arranque/variables, Swagger, cookies/CSRF/JWT y autorización.
- Equipo: ERS, Excel de endpoints, documento de APIs/integración, manual con número/título/imagen/nota/borde1px, fuentes/enlaces y defensa15+5 individual.

La pauta no fija porcentaje de cobertura. **Felipe autorizó sustituir el antiguo tope de quince tests nuevos por las pruebas críticas del alcance actualizado.** Mantener la regresión, reutilizar cobertura útil y evitar duplicaciones o cifras artificiales; no ocultar casos agrupándolos ni borrar controles para aparentar éxito.

Controles mínimos para declarar integración: catálogoMySQL/T01, APIcaída, CRUDcarrito/persistencia/cantidades/totales, propiedad de datos, JWTválido/alterado/vencido, CSRFreal, recarga autenticada, renovación acotada, logout, matriz por roles, órdenes demo, Swagger, compilación/build/lint y arranque por otro integrante. Registrar aprobado/fallido/no probado; un checklist escrito no es resultado.

## 10. Secuencia y autorización

1. **G0: completado con autorización explícita.** Rama localC en `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`, combinando main1e87853+A a815bf7 sin conflictos. Main/develop y documentación original preservados;sinpush. No repetir merge o recrear la rama. Esto no acredita integración funcional.
2. **C1: base compartida.** Scaffold/dependencias/Composeconfig/Flyway/HTTP/proxy y montajeB. Lectura real de catálogo, MySQLtest yT01. No esperar acabadoUI.
3. **C0: gateJWTcookie+CSRF.** Probar composición y validación sobre versiones efectivas antes de integrar autenticación y escrituras de carrito. Nunca exponer una API de carrito desprotegida mientras se resuelve.
4. **G2: integración funcional.** B carritoAPI/BD+UI; C auth/roles/órdenes/Swagger; A regresión de lectura. PRpequeños con propiedad de archivos.
5. **G3: verificación/documentación.** Permisos/CSRF/recarga, regresión, manual/API/ERS, arranque con compañero y ensayo.

Plazo docente y horas actuales todavía por confirmar. **No reutilizar25/11 como fecha futura ni prometer duración.** Los contratos cierran funcionalidad e interfaces; no acreditan disponibilidad del equipo o ejecución. Ningún paso autoriza por sí solo instalar, arrancar servicios o ejecutar Git.
