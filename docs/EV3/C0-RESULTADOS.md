# C0 — gate JWT-cookie y CSRF

> Corte histórico de C0. Posteriormente [C2 activó y probó auth en la aplicación real](C2-RESULTADOS.md). Las referencias de este registro a appC1/C2pendiente describen aquel momento.

**30/11/2026. Rama:** `feature/ev3-c-plataforma-jwt`. HEAD `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`, sin nuevo commit/push.

## Dictamen y límite

**Gate C0 aprobado sobre Spring Security7.0.8 / Boot4.0.9 / Java21.0.6.** Se compiló y ejecutó una cadena reutilizable con JWT firmados y decoder reales, atravesada por HTTP en Tomcat11.0.27 efímero de loopback. No hay `@WithMockUser`, decoder simulado, H2, BD o carrito de prueba presentado como implementación real.

**La app normal sigue en C1, sólo lectura.** La fábrica no tiene `@Configuration` ni beans autoactivados. No se sustituyó `C1ReadOnlySecurityConfiguration`, no hay login contra BD ni escrituras habilitadas. Esto permite pasar al trabajo C2 cuando Felipe lo solicite, no certifica la futura cadena integrada ni autoriza publicar un carrito desprotegido.

## Archivos nuevos

Bajo `backend/src/main/java/cl/huertohogar/backend/security/cookie/`:

- `CookieJwtSecurityFactory.java`: filtro Bearer del framework, ProviderManager/JwtAuthenticationProvider y autorización suministrada por quien construye la cadena. Sin DSL de ResourceServer ni ignoreCSRF; SessionManagementConfigurer desactivado por completo; contexto sólo por request y NullRequestCache. CSRF SPA de Spring7 y handlers JSON explícitos de filtro/autorización/CSRF.
- `CookieJwtResolver.java`: sólo `HH_AUTH`. Ignora Authorization y query, rechaza cookies auth vacías/duplicadas. Bootstrap, login/logout y GET públicos de catálogo no quedan bloqueados por una cookie vieja; eso **no** los excluye de CSRF.
- `JwtCookieTokens.java`: Nimbus HS256 fijado en encoder/decoder, clave Base64 externa≥32bytes, issuer/audience/claims/rol/tiempos validados. Emisión y renovación son primitivas; **C2 debe validar credenciales y cuenta BD antes de emitir**, nunca aceptar un rol del body como autoridad.
- `CookieAuthTransport.java`: cookies distintas auth/CSRF; host-only, Path=/, SameSite=Strict, authHttpOnly, Max-Age acotado, bootstrap `{token,headerName}` raw para la cabecera SPA, rotación explícita en login y limpieza en logout.

Sólo en `backend/src/test/java/huertohogar/gate/`, fuera del paquete que escanea la app:

- `CookieGateApplication.java`: fixture con clave aleatoria por proceso, reloj controlable y contadores de operaciones. Su login **ficticio** selecciona un rol únicamente para ejercitar filtros; no autentica usuarios ni pretende cumplir el contrato final de login/identidad. La sonda del GET público sólo responde200 sin datos: no simula un catálogo, no alimenta el frontend y no prueba BD.
- `C0SecurityGateTest.java`: 36 casos de C0, entre HTTP real, política y estructura. Ocho POST concurrentes forman parte de **un** caso. Los 15 casos parametrizados de claims están contados por JUnit, no sumados de nuevo.

El JAR empaquetado fue inspeccionado: **no contiene las clases del fixture/gate**. Los archivos previos de C1 no tuvieron cambios de implementación; se actualizaron documentos de continuidad.

## Evidencia ejecutada

| Control | Resultado observado |
|---|---|
| `mvnw.cmd -B -ntp clean package` | **38 pruebas: 36 C0 +2 unitarias DTO existentes. 0 fallos/errores/omitidas. JAR correcto.** Repetición completa también aprobada; no son76 casos distintos. |
| JWTválido sin CSRF o cabecera incorrecta, POST/PUT/DELETE |403 JSON `CSRF_INVALIDO`; contador sin escrituras. La cookie CSRF sola tampoco basta.|
| JWT+CSRF válidos |Operaciones controladas permitidas; 8 POST concurrentes correctos, CSRF estable y sin HttpSession.|
| CSRF válido sin JWT o con JWT inválido |401 JSON `NO_AUTENTICADO`, sin escritura. Sin ambos puede actuar primero CSRF y devolver403.|
| Firma alterada/otra clave, HS384 con la misma clave, alg=none |401 en recurso protegido; sin exponer token/excepción en JSON.|
| Claims incompletos/incorrectos |401: exp ausente, issuer/audience, roles, sub, iat/nbf futuros, TTL/origen/límite absoluto inválidos.|
| Permisos de la cadena del fixture |Cliente no obtiene Admin por query; Admin sí accede; Vendedor no escribe. Roles salen del JWT validado.|
| Login/renovar/logout |No exentos de CSRF. Login rota token; cabecera vieja con cookie nueva falla. Renovación conserva origen/límite.|
| Expiración y límite absoluto |A exp exacto o al límite absoluto:401; no renovar. Cookie vencida no bloquea bootstrap, logout o nuevo login.|
| Cookies/recarga de cliente |AuthHttpOnly, separada de CSRFlegible, Path=/, sinDomain, SameSite=Strict. Cliente HTTP nuevo con las mismas cookies recupera identidad; sin JSESSIONID.|
| Logout |Limpia las cookies del cliente; una copia externa del JWT sigue válida hasta su vencimiento. Limitación deliberada y comprobada.|
| Estructura efectiva |Una cadena y un BearerFilter, CSRF antes del bearer, sin SessionManagementFilter ni bean bearer registrado además como filtroServlet.|
| Frontend completo `npm run test -- --run` |**295 aprobadas /6 fallidas /301**, 24 archivos verdes y1 fallido. Sin cambios de cifra respecto de C1.|
| `npm run lint` / `npm run build` |Correctos; lint sin advertencias y build367 módulos.|

Los seis fallos siguen en App: cinco por CatalogProvider ausente y uno por expectativa síncrona durante carga. Son pendientes B. Los ocho casos de httpClient están **dentro de los295**. No hay regresión frontend completamente verde, cobertura medida ni prueba visual.

T01/MySQL **no se reejecutó** en C0; conserva el resultado histórico de C1. `test`/`package` no activan el perfilintegration ni ejecutan clases*IT: no se añadió una exclusión para ocultarlas. No presentar38 como toda la integración con BD.

### Incidencia de la ampliación

Una corrida ampliada falló al exigir que MockHttpServletResponse serializara SameSite de una `jakarta.servlet.http.Cookie` como Tomcat11. Su cabecera mostraba XSRF sin ese atributo. Se corrigió **el test**, inspeccionando Secure/Path/Domain/HttpOnly/SameSite en la API Cookie del mock; además el bootstrap HTTP real comprueba SameSite=Strict en la cabecera de Tomcat. No se retiró el requisito ni se relajó el código de cookies. La suite completa y el empaquetado finales pasaron. Se retuvo el diagnóstico fallido, no se lo presenta como aprobado.

## Decisiones verificadas para C2

- Tiempo máximo JWT30min y sesión absoluta2h. Claims `auth_time` y `session_exp` numéricos enteros; la renovación no reinicia ninguno. La expiración y el límite absoluto son estrictos; iat/nbf admiten30s de tolerancia. Parámetros de ingeniería, no cifras docentes.
- `csrf.spa()` conserva el tratamiento de Spring para token XOR/SPA. Bootstrap retorna raw explícitamente, no el atributo CsrfToken XOR de la petición. El fixture no comprime esa respuesta, usa no-store y no refleja entradas del atacante. Revalidar compresión/proxy al integrar, no afirmar protección universal BREACH por usar SPA.
- CSRF se rota en login y se limpia en logout, no por cada autenticación bearer. En la renovación del mismo usuario se conserva CSRF. El cliente debe renovar su caché tras los cambios explícitos del ciclo.
- Reutilizar la fábrica **sustituyendo** la cadena temporal C1, no agregando otra. C2 debe aportar reglas reales por método/ruta, acceso del dispatcherERROR para conservar errores de negocio, credenciales BCrypt/BD, secreto externo y selección segura de Secure/entorno.
- Secure=false se seleccionó sólo para el fixture HTTP loopback. Secure=true está comprobado a nivel de construcción/API de cookies; **no hubo servidor HTTPS ni navegador real**. HttpClient CookieManager no demuestra enforcement de HttpOnly/SameSite por Chrome/Firefox.
- Host-only no aísla cookies por puerto. CookieCsrfTokenRepository no vincula criptográficamente CSRF a la sesión JWT; no presentar el double-submit como solución universal frente a cookie injection/subdominios no confiables o XSS. La demo local presupone orígenes/servicios del host confiables; un despliegue externo requiere revisar esas amenazas.
- Repetir los controles contra la aplicación C2 real con BD y posteriormente navegador/Vite/proxy. No se verificaron todavía: cuentas/passwords, DTO final de identidad, cambio/baja de cuentas, guards/providers, carrito/propiedad, Swagger u órdenes. No hay refresh tokens ni revocación inmediata.

## Fuentes y versiones

Se inspeccionaron APIs de los jars7.0.8 realmente resueltos y fuentes oficiales fijadas al mismo tag, no sólo el7.0.9 usado en el diseño:

- [ResourceServerConfigurer7.0.8](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/config/src/main/java/org/springframework/security/config/annotation/web/configurers/oauth2/server/resource/OAuth2ResourceServerConfigurer.java): exclusiónCSRF del DSL evitado.
- [BearerFilter7.0.8](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/oauth2/oauth2-resource-server/src/main/java/org/springframework/security/oauth2/server/resource/web/authentication/BearerTokenAuthenticationFilter.java) y [converter](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/oauth2/oauth2-resource-server/src/main/java/org/springframework/security/oauth2/server/resource/web/authentication/BearerTokenAuthenticationConverter.java): composición pública y contexto/errores.
- [CsrfConfigurer7.0.8](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/config/src/main/java/org/springframework/security/config/annotation/web/configurers/CsrfConfigurer.java) y [SessionManagementConfigurer](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/config/src/main/java/org/springframework/security/config/annotation/web/configurers/SessionManagementConfigurer.java): estrategias que no deben rotar CSRF por request.
- [CsrfFilter7.0.8](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/web/src/main/java/org/springframework/security/web/csrf/CsrfFilter.java) y [CookieCsrfTokenRepository](https://raw.githubusercontent.com/spring-projects/spring-security/7.0.8/web/src/main/java/org/springframework/security/web/csrf/CookieCsrfTokenRepository.java): DeferredCsrfToken, comparación y cookies.

La revisión documental inicial tuvo investigación independiente; la ejecución y revisión de estos archivos son del agente principal, no una auditoría de seguridad independiente ni una certificación de producción.

## Recursos y siguiente corte

Cada contexto efímero cerró al terminar, incluso en diagnóstico fallido; el puerto final se comprobó cerrado. No se arrancó Docker/MySQL, Vite o backend permanente, no se leyeron/regeneraron credenciales C1 y no se tocaron servicios ajenos. MySQLtest sigue detenido con volumen conservado.

Reportes finales en `backend/target/surefire-reports` —ignorados—; logs de trabajo y diagnóstico en `.cache/huertohogar-c0/` del workspace FelipeLearn, no archivos que el compañero deba copiar para reproducir. Comando reproducible desde backend: `mvnw.cmd -B -ntp clean package`, sin BD ni secretos permanentes.

**Siguiente si Felipe lo pide:** C2, cuentas/roles/passwords persistidos y endpoints reales usando esta fábrica, con nueva validación integrada. Sin avance automático de C2/B, commit o push.
