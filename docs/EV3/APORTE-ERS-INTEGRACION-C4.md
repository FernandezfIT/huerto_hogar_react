# Aporte C para ERS, API e integración —01/12/2026

Este documento aporta la parte **C**, no reemplaza la ERS/manual/Excel del equipo ni acredita funciones deB. Contrato: [CONTRATOS.md](CONTRATOS.md); consumoJS: [ENTREGA-C4.md](ENTREGA-C4.md). La tabla [API-C4.csv](API-C4.csv) es UTF-8 con separadorpuntoycoma, importable aExcel; **no se afirma completada una plantilla docenteExcel**.

## Requerimientos C y evidencia

| ID | Requerimiento implementado | Evidencia |
|---|---|---|
| RC01 | Backend Spring/MySQL/Flyway, HTTPJSON y DTO de catálogoA conservados | T01 real, reinicio/historial y catálogo conocido |
| RC02 | Login contraBD, BCrypt12 y tresroles con cuentasdemoseparadas | AuthMySqlIT y cookieHttpOnly real |
| RC03 | JWT HS256, issuer/audience/tiempos/sub validado contra cuenta activa/rolBD | C0/C2, expiración/renovación/inactividad/rol |
| RC04 | CSRF real en toda mutación implementada, login/logout incluidos | JWTválido sinCSRF403 ypositivo200, Edge |
| RC05 | Restauración por cookie e identidad propia, sinJWTWebStorage | HTTP/Edge y clientesreales porproxy, noAuthProviderUI todavía |
| RC06 | ÓrdenesDEMO GET Admin/Vendedor, sin compra/stock | V4, DTOs/totales/snapshots y matriz401/403/404 |
| RC07 | Swagger/spec/config/YAML/assets sóloAdmin, mismoorigen | HTTP yTryitout real, directo yporViteproxy |
| RC08 | Clientescompartidos coherentes, cancelación y descarte de respuestas viejas | Unitarias confetchmock y gateclientes/proxy real |
| RC09 | Entornoaislado/secretos fueraGit, sin resets de datos | Guardcatálogo/cuentas/hashes/secretos antes/después |

## Modelo aplicado, no modelo de compra completo

- Categorías→productos: A, V1/V2. PreciosBigDecimal/DECIMAL19,0, ofertaNULL, stock≥0.
- Roles→usuarios: C, V3. IDBIGINT, usernameASCIIúnico, hash, rolFK/activo. INVITADO sincuenta.
- ÓrdenesDEMO→líneas→producto: C,V4. Snapshotsficticios e importescoherentes, sinusuario comprador o boleta fiscal. Adaptación deAnexo1 explícitamente aprobada porFelipe.
- Carritos/propiedad/líneas/V5: **B, pendientes**. No cambiar migraciones aplicadas ni usaroutOfOrder comoarreglo. No afirmar FK/CRUDcarrito ya entregados.

## Seguridad y límites que deben mantenerse en ERS/manual

- JWT sólo cookieHttpOnly/host-only/Path=/SameSiteStrict. Securetrue predeterminado; excepciónHTTPloopback sólo perfildemo. Cookies no se aíslan porpuerto.
- Claveexterna aleatoria, noVITE_, secretosSQL, defaultspúblicos, BearerJS o copias enAuthProvider. Archivosprivados C1/C2 no se regeneran contra volumenexistente.
- El servidor verifica rol/cuenta y propiedad cuando B laimplemente; unguardUI no autoriza. Carrito sigue cerrado hasta coordinaciónB+C.
- JWT30min, límite2h desde login, renovar sólo vigente sinreiniciarorigen. Logout limpia navegador, no revoca JWTcopiado antes deexp. No refresh tokens persistidos.
- Invalidez401≠prohibición403≠falloBD503. ErrorJSONsinSQL/hashes/stack/password. Nunca reintentarPOSTautomáticamente ante timeout/403.
- Respuestas auth no confirmadas pueden significar cookiecambiada: reconciliar identidad sin anunciar logout ni repetir la operación. Generacióncliente local no sustituye protocolo servidor o coordinaciónmultitab.
- No auditar como producción:HTTPS/Linux/carga/rate-limiting/XSS/subdominios no confiables están fuera de lo demostrado. La demo supone host/orígeneslocales confiables.

## Integración C verificada vs pendiente

Implementado: transportecompartido, authService/orderService, catálogoA, authBD, roles de recursos actuales, órdenes ySwagger. Los clientes deben consumirse desdeAuthProvider/guards/vistas deB, sin otroHTTPwrapper. Vite de prueba utiliza configuraciónreal con puertos/target sobrescritos **en memoria**, no cambia vite.config.js ni montaApp.

Pendiente del equipo: montarproviders/rutas/UIlogin/carrito/guards/vistasórdenes, API/BDcarrito/ownership, seisfallosApp, UXAPIcaída, capturas deapp, recorrido porotrointegrante ydefensa15+5. No declarar esos pendientes aprobados por un test de módulos o porbuild.

## Manual y evidencia

La capturaSwagger del aporteC se identifica como capturaautomatizada real deEdge/Windows porproxy, no pantallaApp ni maqueta. Las demás pantallas yguías deusuario deben capturarse cuando B integre laUI. No publicar claves, Cookie/Set-Cookie, headersCSRF o cuerposdelogin.

C aporta requisitos/interfaces/errores/variables/comandos; A evidencia catálogo yAPIcaída; B evidencia compra excluida, carrito yguard/navegación. El manualfinal debe conservar formato docente (número,título,imagen,nota,borde1px) yseñalar funciones noimplementadas. PublicarGit/entregar documentos requiere decisión del equipo, no se ejecuta automáticamente.
