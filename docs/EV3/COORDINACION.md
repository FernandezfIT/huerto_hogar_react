# EV3 — coordinación v2, actualizada 01/12/2026

[Contrato vigente](CONTRATOS.md), [resultado del carrito](CARRITO-RESULTADOS.md). Fecha/hora docente y capacidad/nombres de compañeros todavía por confirmar; no reutilizar 25/11 como plazo futuro.

## Reparto y reasignación explícita

| Ruta | Autor/responsable | Entrega |
|---|---|---|
| A | Compañero autor; nombre por confirmar | Catálogo/V1–V2/DTO/GET/productService/provider/vistas. Backend, servicio, provider y helpers preservados; sólo cableado UI de permisos del carrito. |
| B original | Compañero por confirmar | Base de carrito local, presentación/helpers y UI. No atribuirle la API/V5 nuevas. |
| Pendientes B reasignados | **Felipe, por autorización expresa** | Adaptación auth/guards/órdenes/App ya resguardada en a8c9ad40. Ahora carrito API/V5/cartService/RemoteCartProvider/UI, concurrencia, ownership y pruebas. |
| C | **Felipe** | Plataforma/Compose/Flyway/V3–V4/JWT/CSRF/HTTP/proxy/Swagger/órdenes, ya completadas C0–C4. Integró los permisos y OpenAPI de carrito. |

«Avancemos con eso. No importa que sea de B» reemplaza la prohibición anterior de asumir el pendiente del carrito. No autoriza otras funciones, toda la documentación colectiva, publicación Git o nuevos servicios. Un editor por archivo; avisar al compañero antes de superponer ediciones. Sin backends/wrappers JWT paralelos.

## Dependencias actuales

| Tope | Estado observado |
|---|---|
| E01 base/config/errores | Compilados, regresión conservada. |
| E02 esquema | V1–V5 aplicadas en MySQLtest; V5 una sola vez, sin editar V1–V4. Todas aplicadas son inmutables. |
| E03 catálogo A | GET y App reales conservados; sin CRUD de productos. |
| E04 transporte/SDK | C4 compartido conservado; cartService valida DTO y no reintenta escrituras. |
| E05 identidad | Login/me/renovar/logout y roles vigentes BD; HttpOnly/CSRF, recarga y resultado incierto probados. |
| E06 órdenes/Swagger | DEMO lectura intacta; docs sólo Admin, 13 paths/14 operaciones. Try it out carrito GET real y controles anteriores conservados. |
| E07 carrito/composición | CRUD propio implementado: Admin/Cliente, transacciones/locks, cantidades/importes BD, cancelación por identidad, sin storage o éxito anticipado. |
| E08 evidencia/entrega | **383 frontend, 108 backend**, build375/lint correctos. [Manual](MANUAL-CARRITO.md)/CSV/aportes existentes listos; revisión de equipo, plantillas finales y arranque por otro integrante pendientes. |

## Conservación y límites

V1–V4/package-lock/infra/HTTP y SDK C4 sin cambios. V5 aplicada y congelada: usar migración posterior ante cambios de esquema. No outOfOrder, resets de DB, regeneración de claves ni limpieza global de datos. Fixtures exclusivamente nuevos con cleanup por sus IDs; cuentas/roles/hashes/catálogo/órdenes/carritos previos/secretos conservados.

MySQLtest/Spring/Vite/Edge temporales autorizados para este bloque y **ya cerrados**, perfiles eliminados, volumen conservado. No MySQLdev, servicio permanente o proyecto ajeno. Repeticiones/tests browser incluidos en los totales, no sumarlos otra vez. [Resultados y fallos retenidos](CARRITO-RESULTADOS.md).

Git sigue en `integration/ev3-c-local`; implementación de carrito y documentación **resguardadas en este commit local autorizado**, padre a8c9ad40 (ver SHA con `git log -1`), sin push. Los 53 archivos ya están versionados, no WIP; no repetirlos ni los commits anteriores C4/merge/UI. Main/develop/referencias preservados. Toda nueva acción Git o ejecución de servicios necesita instrucción propia; no cierre EV3/C5 automático.
