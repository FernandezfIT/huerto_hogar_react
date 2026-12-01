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

| Tope | Entrega | Estado después de integración UI/App real,01/12/2026 |
|---|---|---|
| E01 | C: base compilable/errores/config | Base compilada y pruebasunitarias aprobadas. |
| E02 | A/C: migraciones y MySQLtest | V1/V2/V3/V4 aplicadas y reinicios sinreset comprobados. V4 inmutable; V5 reservada aB. |
| E03 | A: GET productos/categorías/detalle | API y catálogo reales verificados también en App/Edge medianteVite/proxy. Páginas/provider/helpersA conservados. |
| E04 | C: request/proxy | C4 authService/orderService ytransporte robusto entregados,32nuevos testsJS, gate realVite/Edge/proxy sobreSpring/MySQL. App posterior montada y verificada conconsumidoresadaptados autorizados. [Consumo acordado](ENTREGA-C4.md). |
| E05 | C: JWTcookie/login/me/renovar/logout | Implementado/verificado en aplicación real+MySQLtest:16IT auth yT01, además de43 controles sinBD. idBIGINT/subdecimal, validación de cuenta activa/rol en cadaJWT; UIadaptada por autorizaciónposterior yprobada con los tresroles enAppreal. |
| E06 | C: roles/órdenes demo/Swagger | C3 aprobado: órdenesGET Admin/Vendedor y Swagger completo sóloAdmin;13IT C3 incluido1Edge real.79backend en corteAppreal posterior; vistasórdenes UI probadas ycarritoAPI pendienteB. |
| E07 | B: composición de providers y UI | Adaptación autorizada realizada: authC4+CatalogProvider+guardroles/órdenes;365frontendverdes ygateAppreal. Carrito es frontera pendiente, no CRUD. |
| E08 | Equipo: evidencia y entrega | AportesC4 ERS/integración/CSV paraExcel/manual/captura real listos; documentos finales/aceptación A/B pendientes.79backend y365frontendverdes, build373/lint correctos; no aceptacióncolectiva ocarritoAPI. |

## Archivos compartidos

- Un editor por archivo. Felipe autorizó en este corte adaptar consumidoresB sobreintegration/ev3-c-local; no autoriza absorber backendcarrito o nuevasAPIusuarios. Mantener coordinaciónparaevitaredicionesparalelas.
- B monta BrowserRouter→AuthProvider→CatalogProvider→CartProvider y adapta tests de navegación/asíncronía sin preservar compras ficticias como requisito.
- V1/V2 y package-lock se conservan. No editar migraciones aplicadas; no activar outOfOrder para ocultar conflictos de versiones.
- Los contratos viejos quedan archivados; ni token sólo en memoria/perderlogin, ni catálogo CRUD, ni MySQLnativo obligatorio son instrucciones vigentes.
- Git sólo por orden específica. G0 está hecho; C1 no hizo commit o push.

## Cierre de cada bloque

Declarar archivos, pruebas observadas y bloqueos. Un fake no prueba MySQL; un build no prueba el montaje de providers. No borrar tests para ajustar cifras. Felipe autorizó abandonar el antiguo tope de quince nuevos y conservar las pruebas críticas del alcance actualizado.

Servicios: Felipe autorizó de nuevo MySQLtest/Spring/Vite/Edge temporales paraAppreal. Ya cerrados/detenidos yperfileseliminados; volumen/cuentas/hashes/secretos/catálogo/órdenes/historialFlyway conservados. [Resultado actual](APP-REAL-RESULTADOS.md). Puertos/targets sólo enmemoria, sinMySQLdev/backendpermanente/recursosajenos. PreparaciónGitlocal yresguardoUI/tests/docs autorizados yahechos; avance versionado localmente, sinpush. No inferir permisoparanuevosbloques/publicación.
