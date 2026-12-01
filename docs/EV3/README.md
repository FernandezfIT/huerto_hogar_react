# HuertoHogar EV3 — contrato v2 y preparación de integración local

> **Estado posterior:** [App real por proxy/Spring/MySQL/Edge verificada](APP-REAL-RESULTADOS.md):365frontend+79backend aprobados, build373/lint correctos. [Preparación Git A+B+C](INTEGRACION-LOCAL-2026-12-01.md); avance UI/tests/docs versionado localmente, sin push. Carrito API/BD/V5 sigueB, no cierreEV3.

**30/11/2026. Felipe asume Ruta C.** El cierre interno antiguo del25/11 no es una fecha futura; plazo docente real por confirmar.

## Leer primero

1. [CONTRATOS.md](CONTRATOS.md): fuente única de API, permisos, cookies/CSRF, entorno y reparto.
2. [COORDINACION.md](COORDINACION.md): propiedad y dependencias.
3. [APP-REAL-RESULTADOS.md](APP-REAL-RESULTADOS.md): estado actual con servidor/BD/browser y límites. [CONSUMIDORES-UI-RESULTADOS.md](CONSUMIDORES-UI-RESULTADOS.md): adaptación previa. [INTEGRACION-LOCAL-2026-12-01.md](INTEGRACION-LOCAL-2026-12-01.md): preparación Git anterior. [ENTREGA-C4.md](ENTREGA-C4.md): consumo paraA/B. [C4-RESULTADOS.md](C4-RESULTADOS.md) y C1/C0/C2/C3 conservan sus cortes históricos.
4. [ARRANQUE-C2.md](ARRANQUE-C2.md)+[SWAGGER-C3.md](SWAGGER-C3.md): secretos, perfiles y nuevo requisito de navegador para integración.
5. Ruta asignada: [A](RUTA-A-CATALOGO.md), [B](RUTA-B-CARRITO-INTERFAZ.md), [C de Felipe](RUTA-C-BACKEND-JWT.md).
6. [PRUEBAS.md](PRUEBAS.md), [auditoría de los cinco originales](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md) y [decisiones de alcance](AJUSTES-HUERTOHOGAR-EV3-2026-11-30.md).

## Alcance actual

- Catálogo de A sólo lectura desde MySQL.
- B: carrito propio autenticado con CRUD en API/BD, además de interfaz y composición React.
- C: plataforma, JWT en cookie HttpOnly+CSRF, persistencia ante recargas, roles, Swagger y órdenes demo sólo lectura.
- MySQL en DockerCompose propio; React/Spring locales. Sin nube obligatoria.
- Sin CRUDusuarios/productos, registro, checkout, pagos o stock transaccional.
- Admin/Cliente usan carrito propio; Vendedor sólo productos/órdenes; invitado consulta tienda y hace login para usar carrito.

## Estado real de C4 —01/12/2026

Catálogo/auth/órdenesDEMO/Swagger preservados; clientesauth/órdenes yAPI común entregados. MódulosJS reales yTryitout probados enEdge **a través deVite/proxy** sin montarApp. **78 controles backend aprobados**, frontend327aprobadas/6fallidas/333. No significa todaEV3 integrada.

MySQLtest detenido, Vite/Spring/Edge cerrados yperfil eliminado; volumen/cuentas/secretos conservados. SinMySQLdev o serviciospermanentes. Aportes [ERS/integración](APORTE-ERS-INTEGRACION-C4.md), [APIimportableExcel](API-C4.csv) y [manual/captura](APORTE-MANUAL-C4.md). Pendiente coordinación/aceptaciónA/B yApp/carrito/guards. No regenerar secretos ni editarV3/V4aplicadas.

La adaptación posterior montó providers y corrigió composición/tests asíncronos:365/365frontend. El carrito queda explícitamente pendiente, sin usar localStorage como carrito de cuenta. El gate posterior ya ejecutó App contra backend/BD en Windows/Edge; falta entrega carritoAPI deB. No usar mocks/build como sustituto de ese gate o como evidencia de CRUDcarrito.

La documentación anterior se conserva en [historico/2026-11-18](historico/2026-11-18/README.md); sus cláusulas incompatibles no gobiernan el trabajo actual. Las referencias de auditoría describen cortes anteriores, no el estado en vivo.
