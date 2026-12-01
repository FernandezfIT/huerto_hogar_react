# HuertoHogar — Ruta C de Felipe, versión2

> **Corte vigente autorizado:** [Carrito API/BD/V5/UI implementado por reasignación expresa a Felipe](CARRITO-RESULTADOS.md). **383 frontend/108 backend aprobados**, build375/lint correctos. Recursos cerrados, V1–V5 inmutables. Carrito resguardado en este commit local autorizado sobre a8c9ad40, sin push (ver `git log -1`); C4/merge/UI anteriores ya versionados. Pendientes revisión/documentos colectivos, no rehacer C0–C4 o inventar C5. Los cortes siguientes son históricos.

**01/12/2026.** [C4 implementado/verificado](C4-RESULTADOS.md): authService/orderService yentregaA/B, módulos reales porVite/proxy/Edge.78backendaprobados; frontend327/6/333. UI/carritoB pendientes. [Entrega](ENTREGA-C4.md)+[arranque C2](ARRANQUE-C2.md).

**Contrato vigente:** [CONTRATOS.md](CONTRATOS.md).

## 1. Tu responsabilidad

Entregar la base compartida, entorno MySQLlocal, Flyway, cuentas/JWT/cookies/CSRF, autorización, HTTP/proxy, Swagger y API de órdenes demo. El carrito era de B también en backend; Felipe reasignó expresamente ese pendiente y ya se implementó. A conserva su catálogo; no asumir otros trabajos o toda la documentación de A/B por esta excepción.

Cambios respecto de tu guía anterior:

- DockerCompose local **sí** está elegido para MySQL.
- JWTcookieHttpOnly+CSRF y restauración tras recarga, no token exclusivo en memoria con pérdida de login.
- Roles ADMIN/VENDEDOR/CLIENTE; no basta ADMIN/CLIENTE/INVITADO.
- Órdenes demo sólo lectura, sin compra; sin CRUDproductos/usuarios.
- Swagger es obligatorio para esta entrega.
- Migraciones reservadas: A V1/V2; C V3usuarios y V4órdenesdemo; B V5carrito, previa inspección de cualquier esquema ya aplicado.

## 2. Preparación Git — completada con autorización explícita

Felipe autorizó fetch, creación de rama y merge con commit local. Ejecutado sin conflictos:

- Rama activa: `feature/ev3-c-plataforma-jwt`.
- Commit: `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`.
- Padres: main `1e878534fd38718d0e728d8164b6aa954f317283` y A `a815bf7076a9050d0c0a010b9d0e02e440e59624`.
- Árbol limpio;main/develop intactos;sinpush ni cierrePR. No se ejecutaron pruebas o implementaciónnueva.
- Las diferencias respecto aA son README y documentación preservada de main;los28archivos de avanceA quedan incorporados. No repetir esta preparación.

### Registro de la preparación acordada — ya ejecutada

Situación auditada:

- Main local/remoto: `1e878534fd38718d0e728d8164b6aa954f317283`.
- A: `feature/ruta-a-catalogo-api`, `a815bf7076a9050d0c0a010b9d0e02e440e59624`, PR#5 abierta hacia develop.
- Main local limpio. Develop local antiguo, no usarlo como base sin revisión.

Propuesta:

1. Volver a comprobar status y referencias actuales.
2. Fetch de origin si Felipe lo autoriza.
3. Crear `feature/ev3-c-plataforma-jwt` desde el main actualizado de forma segura.
4. Incorporar A mediante merge normal en **esa rama**, preservando la documentación de main y el trabajo del compañero. Requiere autorización del merge/commit; no cherry-pick por defecto ni force.
5. Si aparece divergencia, cambios locales, un conflicto o una actualización remota distinta de la auditada, detenerse y revisar. No reset/stash/descarte automático.
6. No actualizar main/develop remotos ni cerrar la PR#5 o hacer push por iniciativa.

Ese merge sólo combina fuentes. A tiene dependencias pendientes; **no se presenta como integración funcional validada**.

## 3. C1 — base y primera lectura

### Antes de escribir

- Leer contrato v2 y revisar los archivos que realmente hay en la rama de trabajo.
- Registrar Java/Node/npm/Docker/Compose y puertos; no asumir disponibilidad de MySQL por tener Docker instalado.
- Comprobar puertos candidatos8085/3310/3311/5173 sin detener procesos ajenos.
- Conservar frontend, package-lock y V1/V2 de A. No actualizar masivamente dependencias o regenerar React.

### Entrega

- Backend Java21/MavenWrapper/SpringBoot4.0.9 según lo acordado, con resolución real de dependencias. No cambiarlo para copiar una receta sin comunicarlo.
- JPA/Validation/MySQL/Flyway y módulos de seguridad/JOSE/pruebas requeridos. Registrar versiones efectivas de SpringSecurity y springdoc.
- Compose propio de HuertoHogar para MySQLdev y test aislado. Plantillas sin credenciales reales, volumen dev persistente y binding loopback.
- Configuración dev/test y variables externas. No creer que Spring hereda automáticamente el `.env` de Compose.
- ErroresJSON y clienteHTTP con firma compatible con productService de A.
- Proxy `/api` sin quitar prefijo. B monta CatalogProvider; C no edita App simultáneamente.
- Probar el primer GET contra MySQLtest con A y preparar T01. Un repositorio mock o una compilación no acredita conexión de negocio.

**Salida observable:** backend compilable; catálogoMySQL consultable por HTTP; schema/semilla sin duplicación y cliente común entregado. Para servicios, credenciales e instalaciones se requiere el permiso correspondiente; no arrancarlos sólo por leer esta guía.

## 4. C0 — prueba de seguridad antes de extender auth

El contrato v2 incluye una advertencia verificada: el DSL habitual de ResourceServer puede excluirCSRF en peticiones reconocidas como bearer. Si el resolver extrae de cookie, «CSRF activado» no demuestra protección.

**Ejecutado:**36 casos C0 +2 unitarias existentes, sin fallos/errores/omitidas. Boot4.0.9/Security7.0.8, HTTP y JWT reales; sin BD, mocks de identidad o decoder. La fábrica `security/cookie/CookieJwtSecurityFactory` no está autoactivada. Conservar estos criterios al integrarla en C2:


- Validación por componentes JWT mantenidos de Spring, sin criptografía ni filtro JWT artesanal.
- Resolver/converter cookie y configuración que no introduzca el ignoreCSRF detectado.
- CookieJWT válida y petición mutante sin cabeceraCSRF →403 sin escritura.
- CookieJWT inválida/vencida →401 en recurso protegido; CSRF no válido puede ser rechazado antes con403. Registrar código del error, no adivinar por el status.
- Bootstrap público, login y logout protegidos; una cookie vieja no bloquea volver a iniciar sesión o limpiar el navegador.
- ErrorJSON en filtros, autorización y CSRF, no sólo ControllerAdvice.
- Una sola instalación del filtro; contexto por petición y cicloCSRF que soporte cargas concurrentes.

**Si falla:** documentar el bloqueo y corregir/revisar con Felipe antes de conectar escrituras del carrito. No desactivarCSRF, no aceptar JWT sin verificar ni afirmar que la configuración está probada por parecerse a un ejemplo.

## 5. C2 — cuentas, cookies y ciclo de autenticación

**Implementado y probado:** V3+BCrypt12+DAOreal, cincoendpoints, cuenta vigente/rolBD porJWT y única cadena reutilizada.43 controles sinBD +17IT=60 aprobados; no son pruebas deUI/producción. Se conservan los criterios siguientes como aceptación; [detalle ejecutado](C2-RESULTADOS.md).

- Roles y cuentas demo persistidos, PasswordEncoder y credenciales externas. Sin contraseñas SQL ni reinicios que reseteen claves.
- JWT HS256/issuer/audience/exp y roles validados. Clave externa aleatoria; no VITE_ ni archivos públicos.
- Cookieauth HttpOnly, SameSite y origen/Path coherentes. ExcepciónSecurefalse sólo para DEMOloopback explícita, no producción.
- Endpoints `GET /auth/csrf`, `POST /auth/login`, `GET /usuarios/me`, `POST /auth/renovar`, `POST /auth/logout`.
- Renovación sólo con JWT vigente y CSRF; preservar límite absoluto de sesión. Vencido exige login.
- No devolver JWT a React para que lo persista. B inicia recuperando identidad; el carrito se consulta sólo después de conocer la cuenta autorizada.
- Logout limpia cookies/estado visible; documentar que no revoca una copia externa delJWT.

**Salida observable:** los tres roles autentican contra BD; recargar conserva identidad válida; expiración, renovación y logout respetan el contrato y sus límites.

## 6. C3 — permisos, órdenes demo y Swagger

**Implementado y probado:** V4 aplicada sin cambiarV1/V2/V3, dosórdenes/treslíneas, sóloGET, Swagger/spec/assetsAdmin y13IT C3 (incluye1navegador) aprobados.47 controles sinBD+30IT=77backend. Se comprobó enEdge la respuesta403sinCSRF conJWTválido y200alrestaurar/rotarCSRF. No UIloginApp/Vite/proxy/HTTPS todavía; ver [límites exactos](C3-RESULTADOS.md).

- Restringir recursos por método/ruta; denegar lo que no esté previsto. No permitAll general.
- A conserva catálogo público. B usa identidad validada para el carrito propio de Cliente/Admin; Vendedor no tiene ese permiso.
- C implementa GETlista/detalle de órdenes demo sóloAdmin/Vendedor; ClienteforzandoURL recibe403 y anónimo401.
- V4 con datos ficticios identificados comoDEMO. No checkout, API de creación de órdenes ni descuentos.
- Swagger con los endpoints reales; UI/spec protegidos paraAdmin y accesibles desde el mismo origen, con proxy de sus recursos.
- Probar TryItOut sin exponer JWT ni eliminar CSRF. Los ejemplos de documentación no sustituyen respuestas reales.

**Salida observable:** matriz de permisos comprobable también por llamadas directas; Swagger útil y órdenesdemo legibles sin fingir una compra.

## 7. C4 — interfaz compartida y entrega al equipo

**Implementado/verificado enparteC:** clientes ytransporte, DTO/errores/generaciones/exclusión,32unitariasJSnuevas y1ITrealVite/Edge/proxy. AportesERS/integración/CSVExcel/manual con capturaSwagger real. No aceptaciónporcompañero/ERStotal/manualApp ni carrito. [Interfaces paraB](ENTREGA-C4.md), [aporte documental](APORTE-ERS-INTEGRACION-C4.md).

- C mantiene request/authService/orderService; B cartService/AuthProvider/guards/vistas.
- Conservar la firma que A ya usa; cambiar al transporte cookie/CSRF acordado, no exigir que A cree otro HTTPwrapper.
- Si cambian datos/firmas/estados, comunicarlo antes de generar consumidores.
- C entrega ejemplosJSON reales, errores, variables sin valores y comandos de arranque observados.
- B integra App/providers/navbar; A verifica catálogo; cada autor registra sus pruebas.
- Felipe autorizó las pruebas críticas necesarias sin el antiguo tope de quince definiciones. Mantener regresión, build/lint y compilación como controles; no inventar porcentajes ni duplicar casos para inflar cifras.
- Completar aportes C para ERS/APIExcel/manual/integración. Otro integrante debe seguir README; registrar qué SO se probó.

## 8. Punto de comienzo

**C4 cerrado en suparteC:** [resultados](C4-RESULTADOS.md) y [entrega A/B](ENTREGA-C4.md). Siguiente trabajo sólo por petición: coordinar incorporación deA/B yvalidar UI/carrito/ownership. Bmantiene carritocompleto/App/navbar/guards yseisfallosApp. Vite/proxy yclientes síprobados enEdge; Appnocompuesta. No inventarC5, absorberB, repetir cortes, regenerar secretos, editarV3/V4aplicadas, publicarGit o arrancarservicios poriniciativa.

El plazo real de entrega y la disponibilidad actual todavía deben confirmarse. No prometer una fecha tomando el25/11 como objetivo futuro ni convertir esta guía en horas obligatorias para Felipe.
