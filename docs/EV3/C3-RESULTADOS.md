# C3 — órdenes DEMO, permisos y Swagger Admin

> Corte histórico. [C4 posterior](C4-RESULTADOS.md) probó clientesJS porVite/proxy, añadió entregables ycorrigió referencias al esquemaApiError detectadas al inspeccionar lacaptura. No interpretar los límites/pendientes de este corte como estado actual.

**Inicio30/11, validación01/12/2026.** Rama `feature/ev3-c-plataforma-jwt`, HEAD conserva `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`. Sin staging/commit/push.

## Dictamen y alcance

**C3 implementado y verificado con MySQLtest, HTTP real y Edge headless real.** Órdenes de demostración sóloGET para ADMIN/VENDEDOR; documentación, UI y assets sóloADMIN. No es demo integrada de React ni cierreEV3: App/AuthProvider/carrito deB siguen pendientes, con seis fallos frontend conocidos.

Felipe aprobó dos órdenes DEMO con detalle/producto e instantáneas históricas, **sin comprador, boleta fiscal o compra**, y autorizó sólo MySQLtest/Spring/Edge temporales con perfil nuevo, cierre y conservación de volumen/secretos. No MySQLdev, Vite o backend permanente.

## Implementación

- V4 `ordenes_demo`: dos encabezados y tres líneas. FK línea→orden y línea→producto; importe/cantidad/subtotal positivos/coherentes. V1/V2/V3 no se modificaron. **V4 ya aplicada: no editarla**. V5 sigue reservada a B, no creada.
- Adaptación del Anexo1: BOLETA→`ordenes_demo`, DETALLE_BOLETA→`orden_demo_lineas`, referencia a PRODUCTO existente. Se omite relación a comprador/usuario con aprobación explícita: autenticación de usuarios es independiente y aquí no hay compra ni comprobante fiscal.
- Entidades Hibernate `@Immutable`, repositorios sólo lectura sin save/delete y servicio transaccional readOnly. DTO propios, no entidades JPA ni precios actuales del catálogo. Detalle comprueba suma de líneas contra total; si la instantánea es inconsistente, falla en lugar de fingir datos válidos.
- Semilla fija: DEMO-001 total2900 (FR001:2×950;FR002:1×1000), DEMO-002 total2400 (FR003:3×800). El950 es ficticio/histórico y difiere de oferta actual990: se comprobó que GET no lo recalcula. FechasUTC01/02nov, estado/origenDEMO y advertencia explícita. Sin nombres de compradores/datos personales.
- Única cadena C0/C2 ampliada por método/ruta. Swagger y sus documentos/recursos con Cache-Control:no-store, sin bypassCSRF. No se habilitaron carrito, CRUDproductos/usuarios, checkout ni otros métodos de órdenes.
- springdoc **3.0.3 fijado**, rama3.0.x compatible con Boot4.0.x según matriz oficial. Resolución real: swagger-core/annotations/models-jakarta2.2.47 y SwaggerUI5.32.2; Boot4.0.9/Security7.0.8 se conservaron, no salto a3.2.x/Boot4.2 por seguir la última versión general.
- OpenAPI describe las **10 rutas realmente implementadas**. Servidor relativo `/` para mismo origen; no Petstore ni validador externo activo. Esquema cookieAuth documenta transporte automático, no un BearerAuthorization inexistente. Password es writeOnly/formatpassword, sin ejemplo secreto; principalJWT y validación interna no aparecen como inputs. Logout204 documentado.
- Swagger usa interceptorCSRF nativo de springdoc: lee sólo XSRF-TOKEN y adjunta X-XSRF-TOKEN en solicitudes del mismo origen. No obtiene HH_AUTH desdeJS ni requiere copiarlo a Authorize/WebStorage.

### DTO para B

Lista `GET /api/v1/ordenes` → array, fecha descendente/id estable:

`{id,fecha,estado,origen,total,advertencia}`.

Detalle `GET /api/v1/ordenes/{id}` añade `lineas:[{productoId,nombreProducto,cantidad,precioUnitario,subtotal}]` en orden estable. FechaISO-8601UTC; importesCLP/BigDecimal escala0. Origen/estado `DEMO`; advertencia «Órdenes de demostración; no generadas por compras en esta entrega». No hay endpoint de creación ni edición.

## Matriz comprobada

| Recurso | Anónimo | CLIENTE | VENDEDOR | ADMIN |
|---|---|---|---|---|
| CatálogoGET |200|200|200|200|
| ÓrdenesGETlista/detalle |401|403|200|200|
| Orden ausente |401|403|404JSON|404JSON|
| SwaggerHTML/spec/config/YAML/JS/CSS |401|403|403|200; entrada.html redirige302|
| Escribir órdenes con CSRFválido |No permitido|403|403|403|
| Carrito/CRUDusuarios/productos |No habilitado|No habilitado|No habilitado|No habilitado|

La política actual del carrito sigue cerrada hasta que B entregue suAPI/BD y se coordine la activación por método/rol; no afirmar CRUD ni propiedad verificados por esta tabla. La falta de cabeceraCSRF puede causar403 antes de autenticar. CuentaAdmin inactiva/JWTinválido no mantienen acceso a Swagger.

## Evidencia ejecutada

| Control | Resultado |
|---|---|
| `mvnw.cmd -B -ntp test` |**47 controles sinBD =36C0+2DTO+5política+4órdenes**, sin fallos/errores/omitidas. C0 incluyeHTTP; las4 de órdenes usan stubs y no acreditan BD.|
| `mvnw.cmd -B -ntp -Pintegration verify` |Los47 anteriores +**30IT =1T01+16authC2+13C3**. **77 backend aprobados**, sin fallos/errores/omitidas. Repetición completa final también aprobada; no son154casos distintos. El caso de navegador está dentro de13/30/77, no se suma otra vez. JAR correcto.|
| C3 HTTP/MySQL |Matriz real, DTOs,950histórico,404JSON, bloqueo de mutaciones, FK/semilla/totales y reinicio sin duplicar. Headers no-store y aliases fuera de la entrada autorizada bloqueados.|
| Edge headless158.0.4370.45 |Swagger renderizado y clics reales Try it out/Execute: GETórdenes200, POSTrenovar200; se retira sólo cabeceraCSRF manteniendo cookieJWT→403 mostrado enUI; al restaurar→200 y tras otro login/rotaciónCSRF→200.|
| Seguridad observada en navegador |HH_AUTH no aparece en document.cookie; WebStorage vacío; sin AuthorizationBearer. Vendedor:órdenes200/docs403; Cliente:ambos403; traslogout:401. No solicitudes de la página hacia otro origen en capturaCDP.|
| Conservación externa a tests |Hash de catálogo completo antes/después de la migración/suite igual; cuentas/IDs/hashes/roles/activo iguales; archivos privadosC1/C2 sin modificación. No reset de datos.|
| Frontendcompleto |**295 aprobadas/6 fallidas/301**,24archivosverdes/1fallido. OchohttpClient ya están en295. Build367 módulos correcto; lintfinal sin advertencias.|

Los seis fallos deApp siguen siendo cinco por CatalogProvider y uno por carga asíncrona. No fallback, tests omitidos o retoques deB para obtener verde. No cobertura medida.

### Incidencias conservadas

- Primera integración: todos los controles salvo la comprobación visual pasaron. La petición real devolvía200, pero el selector buscaba la primera celda `response-col_status`, que era la cabecera «Code». Se contrastó el componente live-response de SwaggerUI5.32.2 y se corrigió a `tbody`. No se retiró la comprobación de que el usuario vea la respuesta ni se alteró la seguridad para aprobar.
- Lint detectó una expresión ternaria de efecto lateral en el clienteCDP de test; se sustituyó por if/else, sin desactivar reglas.
- En algunos arranques Compose recreó sólo el contenedor test propio, **nunca su volumen**. Historial previoV1/V2/V3 comprobado; V4 se aplicó después. Reintento sobreV1/V2/V3/V4 sin reescribir migraciones.
- Permanecen los avisos conocidos de Flyway11.14.1 sobre versión verificadaMySQL≤8.1 aunque8.4.9 pasa aquí, y el aviso de springdoc de endpoints habilitados. Estos últimos están protegidos por pruebas de autorización, no se confundió «habilitado» con «público».

## Reproducción y límites

[SWAGGER-C3.md](SWAGGER-C3.md) complementa [ARRANQUE-C2.md](ARRANQUE-C2.md). La integración ahora necesita Node24 y Edge/Chrome compatible; opcionales `HH_NODE_EXECUTABLE`/`HH_BROWSER_EXECUTABLE` para ubicar binarios existentes. Si faltan, el gate falla explícitamente, no se omite ni instala navegador por iniciativa.

El navegador utiliza perfil nuevo temporal bajo directorio privado deHuertoHogar, no el perfil personal. Login de prueba es fetch real en ese mismo navegador, **no UIlogin deApp**, que sigue pendiente B. CDP sólo retiene resumen de estados/flags; no trazas con password/JWT. Edge y perfil se cerraron/eliminaron incluso en la ejecución fallida. MySQLtest detenido, volumen conservado; contextosSpring cerrados. No servicios ajenos ni secretos regenerados.

Probado Windows/Edge directo aSpring por loopback HTTP. No Vite/proxy, UIApp, HTTPS, Linux o nuevo entorno comprobados. Cookie no aísla porpuerto; se conserva modelo de host/orígenes locales confiables deC2, no auditoría de producción/XSS/revocación completa.

**Siguiente sólo por petición:** C4, authService/orderService compartidos y entrega de interfaces/evidencias aA/B. B conserva carrito completo/API/BD/UI/App/navbar/guards. Al integrar nuevas API deberá actualizarse el contrato, la autorización y el catálogoOpenAPI; no publicarlas como endpoints ficticios ni dejar Swagger fallando por falta de coordinación. Sin commit/push automático.

Logs/inventario privados de trabajo: `.cache/huertohogar-c3/` del workspaceFelipeLearn; XML finales enbackend/target ignorado. Fuentes primarias: [matriz springdoc](https://springdoc.org/faq.html#_what_is_the_compatibility_matrix_of_springdoc_openapi_with_spring_boot), [interceptor3.0.3](https://raw.githubusercontent.com/springdoc/springdoc-openapi/v3.0.3/springdoc-openapi-starter-common/src/main/java/org/springdoc/ui/AbstractSwaggerIndexTransformer.java), [componenteUI5.32.2](https://raw.githubusercontent.com/swagger-api/swagger-ui/v5.32.2/src/core/components/live-response.jsx). Verificación de fuentes y runtime del agente principal, no auditoría independiente de producción.
