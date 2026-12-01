# Carrito propio API/BD/UI — resultados, 01/12/2026

**CRUD implementado y verificado en Spring/MySQL y App React real por proxy.** Resultado final: **108 controles backend y 383 pruebas frontend aprobados**, build de 375 módulos y lint correctos. No checkout, pagos, nuevas órdenes ni reserva/descuento de stock. No cierre colectivo de EV3 ni certificación productiva.

## Autorización y Git

Felipe reasignó el pendiente: «Avancemos con eso. No importa que sea de B». Se reutilizó la presentación útil de B y el catálogo de A; la nueva implementación no se atribuye al compañero. También autorizó temporalmente MySQLtest/Spring/Vite/Edge y aplicar V5, conservando datos, secretos y volumen, con fixtures propios y cleanup.

Rama `integration/ev3-c-local`, HEAD base `a8c9ad40f29b64c2d6dd75cebc4f8f3af91a31c7`. **Resguardo posterior expresamente autorizado:** los 53 archivos de este bloque quedan versionados en este commit local sobre esa base; consultar `git log -1` para el SHA. Sin push. Sólo se actualizaron metadatos Git en ocho documentos antes del commit; fuente funcional, tests y evidencia sin cambios o nueva ejecución. Main/develop, rama C y referencias locales remotas preservadas. No repetir los commits anteriores C4/merge/UI.

## Contrato entregado

Prefijo `/api/v1`, cookie JWT HttpOnly y CSRF compartidos de C4. Sólo ADMIN/CLIENTE con cuenta/rol vigentes; dueño derivado del principal. Invitado 401, Vendedor 403; mutaciones sin CSRF válido: 403 sin cambio.

| Operación | Entrada | Respuesta |
|---|---|---|
| GET `/carrito` | Sin body ni ID de usuario | 200 CarritoDto, vacío real si falta. **No crea filas.** |
| POST `/carrito/lineas` | `{productoId,cantidad}` | 200 contenido confirmado. Suma sin duplicar producto. |
| PUT `/carrito/lineas/{productoId}` | `{cantidad}` | 200 contenido confirmado. Cantidad absoluta; 404 sin línea propia. |
| DELETE `/carrito/lineas/{productoId}` | Sin body | 204, también si ya no existe. Nunca elimina una línea ajena. |

`CarritoDto = {lineas:[{producto:ProductoDto,cantidad,precioUnitario,subtotal,disponible}],totalUnidades,total,advertencias}`. Sin usuarioId/hash/token. ProductoDto A conservado; ofertas NULL normalizadas en cliente. Importes actuales calculados en servidor, no desde el body.

Cantidad JSON entera positiva de 32 bits, sin coerción desde texto, boolean o decimal (también 1.0 se rechaza). ID con patrón `[A-Za-z0-9._-]{1,20}`. Campos ajenos —usuarioId, rol, precio, carritoId, etc.— rechazados con 400; sin alterar globalmente los DTO A/C. Una query de otro usuario no cambia el dueño de GET.

Errores compartidos: 400 ENTRADA_INVALIDA, 401 NO_AUTENTICADO, 403 ACCESO_DENEGADO/CSRF_INVALIDO, 404 RECURSO_NO_ENCONTRADO, 409 STOCK_INSUFICIENTE, 503 SERVICIO_NO_DISPONIBLE y 500 genérico sin SQL/secretos. Respuestas privadas no-store. No se habilitan PATCH, POSTcarrito, DELETEcarrito o POST/vaciar.

## Persistencia y concurrencia

- **V5__carritos_propios.sql aplicada una sola vez en MySQLtest.** Carrito único por usuario, líneas con FK y cantidad positiva, pareja carrito/producto única; sin semilla. V1–V4 sin editar.
- Cada mutación transaccional bloquea la **cuenta** con PESSIMISTIC_WRITE antes de buscar/crear carrito y relee activo/rol. Cubre la carrera del primer carrito, no sólo filas existentes; unicidad DB como segunda barrera.
- Producto leído/refrescado con PESSIMISTIC_READ al validar stock/precio; no se escribe su stock. La suma usa long antes de validar rango/stock y convertir a int.
- GET no crea, elimina o reduce cantidades. Si cae el stock, conserva lo guardado y advierte no disponible, con importes actuales. UI permite ajuste explícito al stock visible o eliminación; el servidor revalida.
- PUT reemplaza una cantidad absoluta: no promete sumar intenciones de pestañas que leyeron la misma cantidad. POST sí suma atómicamente. Sin coordinación multitab infalible.
- **V5 aplicada es inmutable.** SHA normalizado y checksum Flyway retenidos en `.cache/huertohogar-carrito/v5-aplicada.json`. Un cambio futuro de esquema requiere migración posterior, no clean/outOfOrder/reset.

## Consumo frontend

`src/services/cartService.js` reutiliza request C4, credentials same-origin, auth:true, CSRF y generación de identidad. Sin JWT JS, segundo wrapper o storage. Firmas con opciones opcionales:

- `getCart({signal})`
- `addLine(productoId,cantidad,{signal})`
- `setQuantity(productoId,cantidad,{signal})`
- `removeLine(productoId,{signal})`: sólo confirma 204; devuelve undefined. El provider consulta GET posterior.

Valida producto/stock/importes enteros seguros JS, suma/unidades/disponibilidad/advertencias y duplicados. DTO roto produce error de protocolo, no carrito vacío o fallback. No reintenta escrituras.

`RemoteCartProvider` se monta para Cliente/Admin confirmados, keyed por id/rol; cancela y descarta la cuenta anterior al cambiar identidad o salir. Invitado solicita login al agregar; Vendedor no consulta carrito. El antiguo localStorage no se migra ni borra. CartProvider local y PendingCartProvider quedan históricos, fuera de App y sin función de fallback.

Una mutación local simultánea, sin cola de dobleclic. No aumenta cantidades/totales ni anuncia éxito antes de respuesta válida. Error de red/409/protocolo o respuesta perdida bloquea escrituras hasta **GET explícito**; conserva sólo la última instantánea del mismo dueño. DELETE204 seguido de GET fallido no finge carrito vacío.

Vaciar ejecuta DELETE de las líneas conocidas y GET final: no API inventada ni atomicidad global. Fallo intermedio implica posibles cambios parciales, no replay automático. Si otra pestaña agregó una línea, GET muestra el contenido real restante.

CartSummary productivo usa precio/subtotal/total del DTO confirmado. Se añadió sólo cableado de permisos/disabled en vistas A; backend, productService, provider y helpers A conservados. Logout oculta datos, no elimina filas BD.

## Evidencia ejecutada

| Nivel | Resultado y límites |
|---|---|
| Backend completo | `mvnw.cmd -B -ntp -Pintegration verify`: **61 sin BD + 47 IT = 108**, sin fallos/errores/omitidas. Base 47+32; nuevos 14+15. |
| Nuevas pruebas sin BD | 10 de servicio con store mock y 4 de JSON estricto. No prueban SQL/locks reales. C0 incluye HTTP aislado: no llamar a los 61 «unitarias puras». |
| CarritoMySqlIT | **15 casos** HTTP/App/JWT/CSRF/MySQL: CRUD, GET no crea, stock/precios, entrada estricta, ownership, dos clientes/Admin, roles/CSRF, ocho POST concurrentes del mismo producto y seis alternados, GET con stock reducido, logout/relogin, metadatos de restricciones V5 y reinicio real Spring conservando carrito/checksums. |
| Frontend completo | **383/383, 33 archivos**: 365 previas + 18 nuevas (9 cartService y 9 RemoteCartProvider). Mocks/jsdom según archivo; por sí solos no acreditan BD. |
| Lint/build | Correctos, sin advertencias frontend; **375 módulos**. Sin nueva dependencia o supresión para ocultar avisos. |
| App real Edge158 | Formularios, teclado/clics nativos, CRUD, recarga, badge/importe 1980, eliminar al bajar de 1, vaciado, dos clientes/Admin aislados, legado sin migrar. Cuentas fixture nuevas. Captura inspeccionada. |
| POST con entrega perdida | Servidor procesó 200 y sumó; CDP retuvo/falló entrega. UI mantuvo cantidad anterior y bloqueó escritura; GET manual recuperó la nueva cantidad sin duplicar POST. No una caída real de BD. |
| Regresiones | Catálogo, cookies, roles, órdenes con precio histórico 950/404, renovación/logout y 503 inyectado recuperado por GET real. C0–C4 conservados. |
| Swagger | **13 paths/14 operaciones**, principal JWT oculto, CarritoLineaDto separado de la línea de órdenes y referencias locales resueltas. Docs sólo Admin; Try it out GETcarrito real 200 visible y sin errores de resolvedor. Mutaciones con CSRF probadas en API/App; Swagger-renovar también conserva su gate. |

Corridas completas 2, 3 y 4 aprobaron 108. La 3 añadió el control Swagger y la 4 contextualizó el aviso del carrito/captura a 1200px. **El cierre 4 corresponde a la fuente final**, junto a frontend-final/lint-final/build-final. No sumar repeticiones ni los tres casos browser de nuevo: ya están incluidos en 47 IT. No cobertura porcentual, carga o auditoría independiente.

Incidencias retenidas: primer frontend 382/383 por regex doblemente escapada en test; primera integración aplicó V5 y pasó 14 cartIT, pero falló una aserción C2 que aún negaba POSTcart y un check Admin que observó el DOM del catálogo antes del cambio de vista. Se adaptaron las cuatro operaciones manteniendo denegación de rutas ajenas/CRUD, y el driver espera h1Carrito antes de examinar líneas. Se añadió el caso 15 de reinicio. Logs fallidos conservados; no se retiró seguridad ni se acreditó un leak de ownership.

## Conservación, recursos y entrega

Fixtures nuevos en src/test, limpieza **sólo por sus IDs**, sin registro público o reset demo. Cuentas, producto y carritos fixture eliminados al final. Guardas externas compararon catálogo completo, cuentas ID/hash/rol/activo, órdenes/detalles, historial V1–V4, carritos preexistentes y secretos: conservados. Única adición deliberada al historial: V5.

MySQLtest detenido, volumen conservado; Spring/Vite/Edge cerrados y perfiles dedicados eliminados, incluso en fallos. Sin MySQLdev, perfiles personales o recursos ajenos. Avisos conocidos de Maven/Flyway/springdoc y Mockito/ByteBuddy JDK21 de test no suprimidos: lint frontend limpio no significa Maven sin avisos.

Windows/Edge, fuentes Google heredadas bloqueadas sólo en test con fallback sistema; sin cambios HTML/CSS. No Linux/HTTPS/segunda instalación/aceptación de compañeros. No garantía universal XSS/subdominios o revocación de JWT copiados.

[Manual/captura](MANUAL-CARRITO.md), [contrato](CONTRATOS.md), [CSV importable Excel](API-C4.csv) con las cuatro operaciones. Son aportes, no plantillas docentes finales ni defensa completada. Evidencia privada en FelipeLearn `.cache/huertohogar-carrito/`: ledger, base, logs/resultados 1–4, guardas e inventario final. XML/JAR/temporales en backend/target ignorado; PNG público revisado.

**Siguiente sólo por instrucción:** revisión de equipo, documentación/instalación final y publicación Git. El resguardo local autorizado de estos 53 archivos ya está realizado; no repetirlo. No commit/push/merge a main, servicios permanentes o nuevo C5 automático. El tema académico no se marca completado por cerrar este CRUD local.
