# HuertoHogar — verificación técnica para contrato JWT-cookie y CSRF

## Actualización posterior — C4,01/12/2026

[C4](C4-RESULTADOS.md) verificó los clientesJS reales porVite/proxy/Edge, descarte de401/datos antiguos ylogoutabortado sin falsoéxito.78backendaprobados y frontend327/6/333. CapturaSwagger inspeccionada detectó referenciasApiError rotas: corregidas, con comprobación de referenciaslocales yresolvedorUI. No cambiar políticaauth/migraciones oatribuir UIApp/aceptaciónA/B a esta evidencia. Sin auditoría independiente de producción.

## Actualización anterior — C3,01/12/2026

[C3](C3-RESULTADOS.md) añadió springdoc3.0.3/SwaggerUI5.32.2 sobreBoot4.0.9/Security7.0.8 y ejecutó UI/Try it out enEdge158 con CSRF/cookies reales: positivo200, cabeceraCSRF retirada conJWTválido403, restauración/rotación200.77 controles backend aprobados sin omisiones. No es prueba deApp/Vite/proxy/HTTPS ni auditoría independiente de producción. Fuentes deltransformerCSRF3.0.3 y componenteUI5.32.2 enlazadas enelinforme.

## Actualización anterior — C2 backend

[C2 se implementó y verificó](C2-RESULTADOS.md) reutilizando la fábrica de C0 en la aplicación real: BCrypt/DAO, cuenta vigente/rolBD porJWT,16IT auth+T01 y43 controles sinBD, todos aprobados. UI, carrito, Swagger/órdenes yHTTPS siguen pendientes. Esta investigación de diseño no es auditoría independiente del nuevo código ni certificación de producción.

## Actualización anterior — gate C0

Este documento conserva la investigación de diseño anterior. La versión resuelta sí se verificó después: Security7.0.8 con Boot4.0.9. Se leyeron fuentes/APIs7.0.8 y se ejecutó una cadena compartida en HTTP con decoder y JWT reales:36 casos C0 +2 unitarias existentes aprobados. Ver [C0-RESULTADOS.md](C0-RESULTADOS.md), fuentes fijadas7.0.8 y límites exactos. La aplicación sigue en C1: cuentas BD, proxy/navegador e integración final siguen pendientes; no hay certificación de producción ni auditoría independiente del código nuevo.

## Alcance de la investigación inicial — histórico

Preparación de contratos, no lección ni implementación. No se iniciaron servicios, ejecutaron builds/tests o modificaron archivos del repoHuertoHogar. Se conserva [la auditoría de rúbrica y RutaA](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md).

Dos tareas independientes al investigador `researcher`, ámbito `project`, con consultas web_search/web_fetch a documentación/código oficial. El agente principal inspeccionó sus conclusiones y gaps antes de redactar el contrato. No se afirma que el investigador haya leído archivos privados, ejecutado software o verificado el APK de otro proyecto.

## Decisiones del usuario, no hallazgos del investigador

Felipe ratificó:
- Órdenes demo ficticias persistidas, sólo lectura real, sin compras.
- Login persiste ante recarga; al vencer JWT, nuevo login. Renovar sólo mientras es válido y con límite absoluto; sin sistema de refresh tokens.
- JWT en cookie HttpOnly con protecciónCSRF. Logout del navegador no invalida inmediatamente una copiaexterna.
- MySQL en DockerCompose local, sin nube;Spring/Vite en el equipo.
- Felipe asumeRutaC;B incluye carritoAPI/BD+UI.
- Invitado sólo consulta tienda;requiere login para usar carrito persistido.

## Hallazgos retenidos

1. JWT es formato de token; puede transportarse en cookie. Esto no equivale al transporteOAuthBearer predeterminado porAuthorization, que Spring puede personalizar. Cookie no invalida por sí sola el requisito técnicoJWT.
2. CookieHttpOnly persiste ante recarga mientras sea válida;React recupera identidad mediante petición al backend. MemoriaJS por sí sola no conserva esa autenticación. HttpOnly dificulta extracción porJS, pero no vuelve a la app inmune aXSS ni impide ejecutar acciones desde una app comprometida.
3. Credenciales enviadas automáticamente porcookie requieren analizarCSRF. SameSite no sustituye universalmente el tokenCSRF. Login/renovación/logout y demás operaciones inseguras necesitan protección. `permitAll` no significa ignorarCSRF.
4. JWTcopiado sigue siendo verificable hastaexp si no hay revocación estatal;ni reemplazarcookie ni logout lo invalidan por sí solos. Renovar sólo si siguevigente y conservar un límiteabsoluto desde login evita una renovación indefinida como comportamiento por defecto.
5. `OAuth2ResourceServerConfigurer` en fuentes oficiales inspeccionadas registra `CsrfConfigurer.ignoringRequestMatchers` para peticiones reconocidas por su converter/resolver. Si ese converter extrae JWT de una cookie, puede excluir deCSRF la petición antes de verificar elJWT. Mantener eseDSL y simplemente declarar `.csrf(...)` no demuestra corregir la exclusión.
6. Composición pública alternativa respaldada enSpringSecurity7.0.9: `BearerTokenAuthenticationFilter` con `AuthenticationManager`/`ProviderManager`+`JwtAuthenticationProvider`/`JwtDecoder`, `BearerTokenAuthenticationConverter` con resolver exclusivo de cookie y registro por`HttpSecurity.addFilterAt`. Sin aplicar aquel configurer no se ejecuta su método que añade elignore. Esto elimina ese bypass específico por construcción, no certifica toda la integración.
7. Orden de filtros documentado/código:contextHolder→CSRF→logout→bearer→anonymous→gestiónsesión(si se incorpora)→traducciónexcepciones→autorización. El registro manual añade, no reemplaza:comprobar una sola instalación y no doble registro de filtroServlet/Security.
8. EnSpring7 el setterdelresolver del filtro queda deprecated;el converter público es el camino inspeccionado. No importar el registro interno deordenes comoAPI, aunque sirva comoevidencia.
9. El filtrobearer y la cadena tienen distintas superficies deerror;entrypointgeneral no configura automáticamente el filtroinstanciado. CSRFusa suhandler directamente yocurre antes deltraductordeexcepciones. ProbarJSON401/403 en cada caso.
10. `STATELESS` no prohíbe que cualquierotrocomponente cree sesión ni resuelve todas las estrategias deCSRF. El investigador observó que determinadas combinaciones deSessionManagementConfigurer/CSRFpueden regenerar o borrarCSRF en autenticaciones bearer sucesivas;la consecuencia es una inferenciaestática a comprobar, no un defecto observado enHuertoHogar. No recomendar una configuración deestrategias sin verificarla.
11. Spring7ofrece `CsrfConfigurer.spa()` conCookieCsrfTokenRepository ytratamientoSPA/XOR. Unhandlerplain no es equivalente ni conserva lasmismas propiedadesBREACH. React debe añadir explícitamente lacabecera;la cookieCSRFlegible no es lacookieauthHttpOnly.
12. Logincontroller propio no obtiene automáticamente todo el ciclo deCSRF/logout/emisióndecookies por instalarunfiltrobearer. Bootstrap públicoantesdelprimerPOST,rotación/recuperacióndetoken ylogout concookievencida debencomprobarse. Delimitar extractorJWTsin excluir esasrutasdeCSRF.
13. Cookies host-only,Path/Domain coherentes yeliminación con mismosatributos. Secure+HTTPS enproducción;HTTPloopback sólo excepciónDEMO explícita. No generalizar excepciónSecure de localhost a cualquierIP/navegador sinprueba. No usar __Host- sinSecure/Path=/ ysinDomain.

## Fuentes primarias

### Estándares y seguridad

- https://www.rfc-editor.org/rfc/rfc7519.html — formatoJWT.
- https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14 — comparación con refresh/rotación;el proyecto no eligió esa alternativa.
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — cookies,expiración,HTTPS ymemoria.
- https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — CSRF ylímitesSameSite/double-submit.
- https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html — algoritmos/secretos/revocación.
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie — comportamiento/atributosdecookies.

### Spring Security

- https://docs.spring.io/spring-security/reference/7.0/servlet/oauth2/resource-server/jwt.html
- https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/bearer-tokens.html
- https://docs.spring.io/spring-security/reference/7.0/servlet/exploits/csrf.html

Código fijado al tag7.0.9, inspeccionado por el investigador:

- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/config/src/main/java/org/springframework/security/config/annotation/web/configurers/oauth2/server/resource/OAuth2ResourceServerConfigurer.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/oauth2/oauth2-resource-server/src/main/java/org/springframework/security/oauth2/server/resource/web/authentication/BearerTokenAuthenticationFilter.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/oauth2/oauth2-resource-server/src/main/java/org/springframework/security/oauth2/server/resource/web/authentication/BearerTokenAuthenticationConverter.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/oauth2/oauth2-resource-server/src/main/java/org/springframework/security/oauth2/server/resource/authentication/JwtAuthenticationProvider.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/config/src/main/java/org/springframework/security/config/annotation/web/builders/HttpSecurity.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/config/src/main/java/org/springframework/security/config/annotation/web/builders/FilterOrderRegistration.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/config/src/main/java/org/springframework/security/config/annotation/web/configurers/CsrfConfigurer.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/config/src/main/java/org/springframework/security/config/annotation/web/configurers/SessionManagementConfigurer.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/web/src/main/java/org/springframework/security/web/csrf/CsrfFilter.java
- https://raw.githubusercontent.com/spring-projects/spring-security/7.0.9/web/src/main/java/org/springframework/security/web/session/SessionManagementFilter.java

## Gaps y gate de implementación

- No se verificó la versiónSecurity efectiva que resolveráBoot4.0.9, el parcheSpringdoc o la resolución Maven. No migrar framework por reflejo para copiar un ejemplo.
- Ninguna cadena completa compilada/ejecutada. Antes de admitir autenticación/carrito como seguros deben probarse:cookieválida sinCSRF→403sinmutación;claims/firma/exp reales;erroresJSON;login/logout/bootstrap;CSRFconcurrente;cookiepaths/proxy/browser;renovación/límiteabsoluto.
- La semántica técnica de renovar unJWTválido no garantiza por sí sola la evaluaciónacadémica. La pauta menciona renovación,pero no exige explícitamente un sistema persistido de refresh tokens. No atribuir autorización docente escrita que no se inspeccionó.
- Las duraciones30min/2h,puertos candidatos ydetalledeDTO son parámetros de ingeniería delcontratov2,no mandatosinstitucionales ni valoresyacargadosenunentorno.
- No generación de app, pruebas reales o aprendizajeindividual acreditados por escribir documentación.
