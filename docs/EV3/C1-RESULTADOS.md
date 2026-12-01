# C1 — implementación y resultados

> Registro histórico de C1. Posteriormente se aprobaron [el gateC0 aislado](C0-RESULTADOS.md) y [C2 backend con autenticación real](C2-RESULTADOS.md); los pendientes de este corte no son el estado actual.

**Fecha:**30/11/2026. **Rama:**`feature/ev3-c-plataforma-jwt`.

Base Git: `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`. Los cambios de C1 son **locales, sin commit ni push**.

## Dictamen

**C1 de plataforma/backend está implementado y verificado.** El catálogo de A compila y responde por HTTP real contra MySQLtest. Se entregaron cliente HTTP, proxy y configuración aislada para continuar A/B.

**No es cierre integrado de la app:** B aún debe montar providers y adaptar App/tests al alcance y la asincronía. La suite frontend completa sigue fallando. Login/JWT, Swagger, carrito remoto y órdenes todavía no están implementados. No se verificó un recorrido visual en navegador.

## Alcance de los cambios

- Backend Spring Boot4.0.9/Java21, Maven Wrapper3.3.4 y Maven3.9.14 con checksum de distribución.
- Application, configuración externa, perfiltest, Flyway/validate, errores JSON y seguridad temporal de sólo lectura.
- Seguridad C1: únicamente los tres GET públicos del catálogo; el resto se deniega. Sin cuentas/passwords autogenerados, formLogin o Basic. No es la implementación JWT-cookie/CSRF de C0.
- Compose propio: MySQLdev/test con servicio, puerto, base, usuario y volumen separados. Sólo se arrancó `mysql-test`, con autorización explícita.
- `httpClient.js`: prefijo relativo, JSON/204, errores de protocolo/red, cancelación, 401 protegido, 403, cookies same-origin y preparación del bootstrapCSRF. Sin reintentos automáticos.
- `authEvents.js`: notificación de autenticación invalidada, sin guardar credenciales.
- Proxy Vite para API y paths documentales futuros. Configurarlos no significa que Swagger ya exista.
- Contratos/rutas/coordinación/pruebas actualizados; las guías anteriores se conservan en `historico/2026-11-18`.
- App, navbar, package/lock y fuentes/migraciones de A se preservaron. Se añadió el T01 compartido A+C.

## Ejecuciones observadas

| Verificación | Resultado |
|---|---|
| Generación del Wrapper | Correcta. Distribución contrastada con SHA512 publicada y SHA256 fijada. |
| `mvnw.cmd -B -ntp test` | **2 unitarias; 0 fallos, errores u omitidas.** Repetición final también aprobada. |
| `mvnw.cmd -B -ntp -Pintegration verify` | **2 unitarias +1 integración T01**, sin fallos, errores u omitidas. Empaquetado correcto. |
| `npm run test -- --run` —suite completa— | **295 aprobadas /6 fallidas /301 totales**. 24 archivos verdes y1 fallido, de25. No es regresión completa aprobada. |
| `httpClient.test.js`, dentro de esa suite | Sus8 casos pasaron. No sumarlos de nuevo a los295. |
| `npm run build` | Correcto,367 módulos. No demuestra el montaje de App. |
| `npm run lint` final | Correcto, sin advertencias en la salida final. |
| `mvnw dependency:tree` filtrado | Security7.0.8, Flyway11.14.1 y ConnectorMySQL9.7.0, gestionados por Boot4.0.9. |
| Compose `config --quiet` y healthcheck | Correctos, sin expandir secretos en la salida. |

No se midió cobertura. No confundir cantidad de pruebas con porcentaje de cobertura. No hubo instalación/actualización de paquetes frontend ni cambios de lock.

### Qué demuestra T01

Archivo: `backend/src/test/java/cl/huertohogar/backend/catalogo/CatalogoMySqlIT.java`.

1. Sólo admite una URL de MySQLtest en loopback, base `huerto_hogar_test` y usuario `huerto_test`; no hereda la BDdev.
2. Arranca Spring con un puerto HTTP aleatorio en127.0.0.1, MySQL real, V1/V2 y Hibernatevalidate.
3. Consulta7 productos y4 categorías; comprueba FR001, su categoría, precio1200/oferta990 y la oferta nula deFR002.
4. Verifica404 JSON para un producto ausente,401 en identidad sin login y403 para POST sin CSRF. **Ese403 no demuestra protección de un JWT autenticado**: eso sigue pendiente de C0.
5. Compara datos y las dos migraciones aplicadas, sin fallbackJS, repositorios mock, H2 o limpieza de tablas.
6. Cierra el contexto y arranca otro sobre la misma BD: datos conservados, GET200 y Flyway sin volver a sembrar. Es **un test de integración con dos arranques**, no dos tests distintos.

### Los seis fallos de App

En `src/App.test.jsx`:

- Cinco casos encuentran `useCatalog` fuera de `CatalogProvider`.
- El caso de detalle inexistente espera una respuesta/render síncronos y observa la carga asíncrona.

B debe componer providers, adaptar expectativas/asíncronía y retirar los recorridos de compra simulada según el contrato nuevo. C1 no invadió esos archivos, desactivó tests o agregó productos ficticios para obtener verde.

## Servicios y datos al terminar

El usuario abrió Docker Desktop. Después autorizó exclusivamente MySQLtest y Spring temporal de pruebas.

- Proyecto Compose: `huertohogar-ev3`.
- Servicio/contenedor: `mysql-test` / `huertohogar-ev3-mysql-test-1`.
- Puerto: `127.0.0.1:3311`→3306. MySQL observado:8.4.9.
- Spring cerró sus dos contextos. **MySQLtest quedó detenido**, con volumen `huertohogar-ev3_mysql-test-data` conservado.
- No se arrancaron MySQLdev, Vite o backend permanente.
- Credenciales nuevas y aleatorias fuera de Git, en archivo privado con ACL de usuario: `%LOCALAPPDATA%/HuertoHogar/c1/compose.env`. No compartir valores ni reemplazarlos por una plantilla mientras exista el volumen.
- No se administraron recursos, datos o servicios de EspaLearn, Dinobox u otros proyectos.

Imagen observada: `mysql:8.4`. Digest: `sha256:c36050afdca850f23cef85703f84c7531a5ae155a11b5ee1c60acb09937c4084`. El tag puede cambiar en otra descarga; comparar versión/digest antes de atribuirle estos resultados.

## Advertencias e incidencias

- Flyway11.14.1 advierte que su versión verificada declarada para MySQL llega a8.1. Migración, validate y reinicio pasaron sobre8.4.9 aquí. No se actualizó para silenciar el aviso ni se promete compatibilidad universal.
- Dos avisos iniciales de lint sobre regex de control se corrigieron usando validación de codepoints; lint final sin advertencias.
- Un helper inicial de preparación interpretó como error la ausencia de un listener PowerShell. Falló **antes de crear credenciales o servicios**. Se corrigió y luego T01 se ejecutó con éxito; no hubo un T01 fallido presentado como aprobado.
- Security resuelto7.0.8 no es el tag7.0.9 inspeccionado durante el diseño. C0 debe verificar la cadena efectiva, especialmente la exclusiónCSRF y las estrategias de contexto. C1 no configura un resolver de JWT-cookie ni acredita ese gate.
- T01 comprueba las dos migraciones del corte inicial. Al añadir V3/V4/V5, adaptar su expectativa del historial conservando la comprobación de reinicio y no reset; no dejar un fallo futuro por un conteo antiguo ni eliminar ese control.

## Evidencia y continuación

XML en `backend/target/surefire-reports` y `failsafe-reports`, artefactos ignorados. Logs de trabajo retenidos fuera del repo en `.cache/huertohogar-c1/` del workspace FelipeLearn, sin secretos publicados.

**Siguiente C:** gateC0 sobre las versiones efectivas, antes de autenticación/escrituras; C2 de cuentas/JWT después del gate.

**Siguiente B:** montaje de providers y actualización de App para el contrato nuevo. Mantener ambas líneas separadas; no cerrar EV3 por terminar C1.

Arranque: [ARRANQUE-C1.md](ARRANQUE-C1.md). No se hizo commit, push o cambio de main/develop. Publicar requiere nueva instrucción.
