# C2 — cuentas y autenticación real

> Corte histórico. [C3 posterior](C3-RESULTADOS.md) añadió V4/órdenesDEMO ySwaggerAdmin con prueba real de navegador; no interpretar los pendientes de esta fase como estado actual.

**30/11/2026.** Rama `feature/ev3-c-plataforma-jwt`, HEAD conserva `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`. Cambios locales, sin staging/commit/push.

## Dictamen

**C2 backend implementado y verificado con MySQLtest/HTTP real.** La aplicación ya no usa la cadena temporal C1: tiene una única `SecurityConfiguration` que reutiliza la fábrica comprobada en C0, con cuentas/contraseñas persistidas y validación de cuenta vigente para cada JWT.

No es cierre integrado de EV3: sin UI/AuthProvider/guards conectados, carrito, órdenes o Swagger; seis fallos frontend siguen pendientes de B. No se ejecutó navegador real ni HTTPS. No hubo despliegue de desarrollo/producción.

## Entrega

- V3 `usuarios_roles`: rolesADMIN/VENDEDOR/CLIENTE/INVITADO; usuarios con IDBIGINT, usernameASCII único, hash, rolFK y activo. CHECK impide cuentasInvitado. V1/V2 intactas; V4órdenes/V5carrito siguen reservadas, no creadas.
- Inicializador **sólo perfil demo** para `admin.demo`, `vendedor.demo`, `cliente.demo`, elegidos con Felipe. Passwords externas aleatorias; sólo crea ausentes, sin rehash/reset, reactivación o reasignación de cuentas existentes.
- Login mediante `DaoAuthenticationProvider`, `UsuarioDetailsService` y `BCryptPasswordEncoder(12)` mantenidos por Spring, no filtro de autenticación artesanal. Datos de login validados, límite72bytesUTF-8 de BCrypt y record de entrada con toStringredactado. Sin password/hash en respuestas.
- JWT HS256 por Nimbus, con política C0 y secreto externo obligatorio. `sub` es **ID numérico canónico de usuarios, como string decimal**, no username/rol enviado por cliente. Cuenta ausente/inactiva o rol distinto del token→401. No se añaden refresh tokens ni tablas de revocación.
- El validador de cuenta corre **después** de firma y política temporal/claims; JWT inválidos/vencidos no producen lookup de cuenta. Los tokens válidos sí requieren BD: no prometer autenticación completamente offline o revocación transaccional de peticiones ya en curso.
- Cookies/CSRF reales: bootstrapraw/no-store/sin compresión en la app, rotaciónlogin, renovación sin rotaciónCSRF y logout que limpia cookies. Securetrue predeterminado; Securefalse exige perfildemo y binding127.0.0.1/::1 explícito.
- ErroresJSON de filtros/controladores. Credencial inválida401; CSRF inválido403; permiso403; entrada400. Fallo de almacenamiento/autenticación interna→503, no401, sin divulgar causaSQL. El mapeo de falloBD se verificó en una **unitaria con DAOproxy**, no apagandoMySQL durante unHTTP.
- `infra/auth.env.example` vacío y `New-AuthEnv.ps1`: secretos fuera delrepo, ACL de usuario antes de escribirlos, no sobreescribir archivo existente, sin cambios globales deExecutionPolicy.

### API disponible bajo `/api/v1`

| Método/ruta | Resultado y condiciones |
|---|---|
| GET `/auth/csrf` |Público; `{token,headerName:"X-XSRF-TOKEN"}` y cookieCSRF distinta de auth.|
| POST `/auth/login` |CSRF obligatorio; JSON `{username,password}`. Verifica contraBD; devuelve identidad+cookieHttpOnly, sin JWT enbody.|
| GET `/usuarios/me` |JWT+cuenta activa/rol coherente; identidad propia.|
| POST `/auth/renovar` |JWTvigente+CSRF+cuenta válida; identidad/expiración y nueva cookie, origen/límite sin reinicio.|
| POST `/auth/logout` |CSRF requerido, incluso sinJWTválido;204 y limpieza, no revocación de copias externas.|

IdentidadJSON: `{id,username,rol,expiraEn}`; idnúmeroBIGINT y expiraEnstringISO-8601UTC. Username canónico minúsculo de3–50caracteres ASCII del conjunto alfanumérico/`.`/`_`/`-`; login admite mayúsculas y las normaliza. Camposextra `rol`/`id` delbody no deciden identidad/permisos; se comprobó que credencialesCliente siguen produciendoCliente.

Catálogo de A conserva GETpúblicos, incluso con cookie JWT vieja. Todo lo demás continúa denegado hasta sus bloques: no se expusieron carrito, CRUDusuarios/productos u órdenes ficticias. Para B: usar principalJWT ya validado (`getSubject()`=id decimal) y autorización de carrito acordada; no aceptar usuarioId delbody ni duplicar decoder. Su política/API real aún se debe integrar/probar.

## Ejecución observada

| Comando/control | Resultado |
|---|---|
| `mvnw.cmd -B -ntp test` |**43 controles sinBD**, cero fallos/errores/omitidas:36 C0 preservados+2 DTO+5 política/configuración. No son43 unitarias puras: C0 incluyeHTTP.|
| `mvnw.cmd -B -ntp -Pintegration verify` |Esos43 + **17IT:16 auth y1 T01**, todos aprobados. Total60 backend, sin sumar los43 dos veces. JAR correcto. Repetición completa también aprobada sobre V1/V2/V3 ya aplicadas y mismas credenciales; no son120 casos distintos.|
| Auth real |Tres roles, BCrypt/BD, cookies y DTO, entradas400, credenciales401, rol/id delbody sin elevación, JWTvinculado a cuenta, revocación poractivo/cambio de rol comprobados.|
| CSRF/ciclo/tiempo |JWTválido sin/malCSRF→403 sin emitir/renovar credencial; CSRFviejo traslogin falla;8GET y8renovaciones concurrentes correctos en **un caso**; sinHttpSession.30min/2h y vencimiento estricto, login/logout con cookie vencida comprobados.|
| Reinicios |T01 abre/cierra doscontextos; auth otrosdos. MismaBD, catálogo, IDs/hashes/migraciones conservados; JWT previo funciona trasreinicio usando la misma clave externa. No soncuatroIT diferentes.|
| `npm run test -- --run` |**295 aprobadas/6 fallidas/301**,24archivosverdes/1fallido, igual a C1/C0. Los8httpClient ya están incluidos en295.|
| `npm run lint` / `npm run build` |Correctos; sin advertencias delint;367módulos. No prueban montaje deApp.|
| GeneradorWindows |Ejecutado sobre archivo privado temporal, después eliminado:64bytesJWT,3passwords válidas, ACL protegida y rechazo de sobreescritura. Control de herramienta aparte, **no sumado a60 tests de app**.|

En App: cinco fallos por CatalogProvider ausente y uno por expectativa síncrona durante carga. C2 no los ocultó, saltó suites, reescribió App o añadió productos de fallback. No se midió cobertura.

La prueba deauth usa la aplicación real, no una copia de la configuración. Sólo sustituye el reloj mediante un bean de test fuera del paquete productivo; no simula repositorios/decoder/providers. Las modificacionesSQL deactivo/rol se restringen a la cuentaCliente de MySQLtest y se restauran enfinally. No hay escritura en datos de catálogo.

T01 dejó de exigir el conteo antiguo de dosmigraciones: requiereV1/V2/V3 y compara todo el historial/checksums entre arranques, conservando el control de noreset/duplicación.

## Secretos y recursos

Felipe autorizó esquema de trescuentas con secretos aleatorios fueraGit y después sólo MySQLtest/Springtemporal para validarC2.

- SecretosC1 reutilizados sin cambio; nuevos `demo.env` y `test-auth.env` independientes bajo `%LOCALAPPDATA%/HuertoHogar/c2`, con ACL deusuario. Contraseñas/claveJWT de prueba se conservan con el volumen para repetir sin reset. No copiar valores alrepo/chat.
- Compose recreó **sólo el contenedor propio mysql-test** al iniciarlo. El volumen original permaneció: se leyó historialV1/V2 **antes** de migrar y V3 se aplicó después. No se borró/recreó el volumen ni se regeneró la credencial MySQL.
- MySQL observado8.4.9, localhost3311/base `huerto_hogar_test`/usuario `huerto_test`; sin acceso a datos/servicios ajenos. MySQLtest quedó **detenido** y Spring cerró todos suscontextos.
- MySQLdev, Vite y backend permanente no se arrancaron. Generar `demo.env` no prueba cuentas enDBdev ni un frontend integrado.
- Flyway11.14.1 conserva la advertencia de verificación hastaMySQL8.1, aunque migrate/validate/reinicio sobre8.4.9 pasaron; no se cambió para silenciarla. Boot4.0.9/Security7.0.8 yPOM/lock no se actualizaron.

Logs/inventario de trabajo en `.cache/huertohogar-c2/` del workspaceFelipeLearn. ReportesSurefire/Failsafe yJAR ignorados enbackend/target. Archivos privados no son parte delrepo. [Arranque reproducible](ARRANQUE-C2.md).

## Límites y próximo bloque

HttpClient/CookieManager no equivale aChrome ni garantiza enforcementHttpOnly/SameSite del navegador. NoHTTPS, proxyVite, guard/AuthProvider real o recorrido visual. La cookie no aísla porpuerto y elCSRFcookie no está criptográficamente ligadoJWT: se conserva el modelo de demo con orígenes/host confiables delC0, no certificación universal contraXSS/cookieinjection/subdominios no confiables. No se hizo auditoría independiente de producción, rate limiting o pruebas de disponibilidad apagandoBD.

Logout/reemplazo no revocan copias externas antes deexp; desactivar cuenta/cambiarrol sí impide nuevos usos porvalidaciónBD. SinCRUDusuarios para hacerlo desdeUI. No confundir estas decisiones con revocación porpassword/porJWTindividual.

**Siguiente sólo si Felipe lo pide:** C3, permisos de recursos reales, V4 deórdenesdemo sólolectura y SwaggerAdmin conCSRF. B conserva carrito completo/API/BD/UI y composiciónApp; no absorberlo ni entrar en C3/C4, commit/push o servicios persistentes por iniciativa.
