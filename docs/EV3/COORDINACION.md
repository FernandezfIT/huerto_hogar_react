# EV3 — coordinación v2

**30/11/2026.** [Contrato vigente](CONTRATOS.md). Sin fecha/hora docente confirmada; no reutilizar25/11 como plazo futuro.

## Reparto

| Ruta | Dueño | Archivos / entrega |
|---|---|---|
| A | Compañero autor de Ruta A; nombre por confirmar | Catálogo, V1/V2, entidades/DTO/GET, productService/provider/hook y cuatro vistas. Preservar avance existente. |
| B | Compañero por confirmar | Carrito completo: backend/DTO/API/BD/V5 y UI; authUI/guards/App/navbar/pantallas de órdenes. |
| C | **Felipe** | Base compartida/Compose/Flyway/V3usuarios/V4órdenes, seguridad/JWT/CSRF, HTTP/proxy, Swagger, APIórdenes y arranque. |

No tres backends, no wrappers HTTP distintos. Cada autor aporta pruebas/documentación y revisa otro dominio. No cargar a C el trabajo del carrito o toda la documentación.

## Dependencias

| Tope | Entrega | Estado después de C4,01/12/2026 |
|---|---|---|
| E01 | C: base compilable/errores/config | Base compilada y pruebasunitarias aprobadas. |
| E02 | A/C: migraciones y MySQLtest | V1/V2/V3/V4 aplicadas y reinicios sinreset comprobados. V4 inmutable; V5 reservada aB. |
| E03 | A: GET productos/categorías/detalle | Verificado por HTTP real contra MySQLtest; integración de navegador aún pendiente. |
| E04 | C: request/proxy | C4 authService/orderService ytransporte robusto entregados,32nuevos testsJS, gate realVite/Edge/proxy sobreSpring/MySQL. AppB no se montó. [Consumo acordado](ENTREGA-C4.md). |
| E05 | C: JWTcookie/login/me/renovar/logout | Implementado/verificado en aplicación real+MySQLtest:16IT auth yT01, además de43 controles sinBD. idBIGINT/subdecimal, validación de cuenta activa/rol en cadaJWT; UIdeB pendiente. |
| E06 | C: roles/órdenes demo/Swagger | C3 aprobado: órdenesGET Admin/Vendedor y Swagger completo sóloAdmin;13IT C3 incluido1Edge real.77 controles backend en total. Carrito/UI aún pendientes. |
| E07 | B: composición de providers y UI | Pendiente; seis fallos de App documentados. |
| E08 | Equipo: evidencia y entrega | AportesC4 ERS/integración/CSV paraExcel/manual/captura real listos; documentos finales/aceptación A/B pendientes.78backendverdes; frontend327/6/333,no suitecompleta verde. |

## Archivos compartidos

- A no modifica App/seguridad/HTTP de C. C no modifica App/navbar o páginas del carrito por adelantarse a B.
- B monta BrowserRouter→AuthProvider→CatalogProvider→CartProvider y adapta tests de navegación/asíncronía sin preservar compras ficticias como requisito.
- V1/V2 y package-lock se conservan. No editar migraciones aplicadas; no activar outOfOrder para ocultar conflictos de versiones.
- Los contratos viejos quedan archivados; ni token sólo en memoria/perderlogin, ni catálogo CRUD, ni MySQLnativo obligatorio son instrucciones vigentes.
- Git sólo por orden específica. G0 está hecho; C1 no hizo commit o push.

## Cierre de cada bloque

Declarar archivos, pruebas observadas y bloqueos. Un fake no prueba MySQL; un build no prueba el montaje de providers. No borrar tests para ajustar cifras. Felipe autorizó abandonar el antiguo tope de quince nuevos y conservar las pruebas críticas del alcance actualizado.

Servicios: Felipe autorizó C4 MySQLtest/Spring/Vite/Edge temporales. Todos cerrados/detenidos; perfiles eliminados, volumen/cuentas/hashes/secretos conservados. Puertos/target Vite sólo enmemoria delgate, configuración compartida intacta. SinMySQLdev/backendpermanente/recursosajenos. [Resultado C4](C4-RESULTADOS.md). Próximo: coordinación e integraciónA/B por petición, no tomar susarchivos ni asumir permisoGit/servicios.
