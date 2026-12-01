# HuertoHogar EV3 — contrato v2 y preparación de integración local

> **Estado vigente:** [Carrito API/BD/V5/UI implementado y verificado](CARRITO-RESULTADOS.md) por reasignación expresa a Felipe. **383 frontend +108 backend aprobados**, build375/lint correctos; [manual/captura real](MANUAL-CARRITO.md). Carrito resguardado en este commit local autorizado sobre a8c9ad40, sin push (ver `git log -1`); C4/merge/UI anteriores ya versionados. Recursos cerrados, V1–V5 inmutables; no cierre colectivo EV3.

**30/11/2026. Felipe asume Ruta C.** El cierre interno antiguo del25/11 no es una fecha futura; plazo docente real por confirmar.

## Leer primero

1. [CONTRATOS.md](CONTRATOS.md): fuente única de API, permisos, cookies/CSRF, entorno y reparto.
2. [COORDINACION.md](COORDINACION.md): propiedad y dependencias.
3. [CARRITO-RESULTADOS.md](CARRITO-RESULTADOS.md): estado actual con servidor/BD/browser y límites. [MANUAL-CARRITO.md](MANUAL-CARRITO.md): uso y captura. [APP-REAL-RESULTADOS.md](APP-REAL-RESULTADOS.md): corte histórico anterior al carrito. [CONSUMIDORES-UI-RESULTADOS.md](CONSUMIDORES-UI-RESULTADOS.md): adaptación previa. [INTEGRACION-LOCAL-2026-12-01.md](INTEGRACION-LOCAL-2026-12-01.md): preparación Git anterior. [ENTREGA-C4.md](ENTREGA-C4.md): consumo paraA/B. [C4-RESULTADOS.md](C4-RESULTADOS.md) y C1/C0/C2/C3 conservan sus cortes históricos.
4. [ARRANQUE-C2.md](ARRANQUE-C2.md)+[SWAGGER-C3.md](SWAGGER-C3.md): secretos, perfiles y nuevo requisito de navegador para integración.
5. Ruta asignada: [A](RUTA-A-CATALOGO.md), [B](RUTA-B-CARRITO-INTERFAZ.md), [C de Felipe](RUTA-C-BACKEND-JWT.md).
6. [PRUEBAS.md](PRUEBAS.md), [auditoría de los cinco originales](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md) y [decisiones de alcance](AJUSTES-HUERTOHOGAR-EV3-2026-11-30.md).

## Alcance actual

- Catálogo de A sólo lectura desde MySQL.
- Pendientes B reasignados a Felipe: carrito propio autenticado CRUD en API/BD/V5/cartService/RemoteCartProvider, sobre presentación útil de B. Auth/UI anterior ya adaptada y versionada.
- C: plataforma, JWT en cookie HttpOnly+CSRF, persistencia ante recargas, roles, Swagger y órdenes demo sólo lectura.
- MySQL en DockerCompose propio; React/Spring locales. Sin nube obligatoria.
- Sin CRUDusuarios/productos, registro, checkout, pagos o stock transaccional.
- Admin/Cliente usan carrito propio; Vendedor sólo productos/órdenes; invitado consulta tienda y hace login para usar carrito.

## Corte histórico C4 — anterior a App/carrito,01/12/2026

Catálogo/auth/órdenesDEMO/Swagger preservados; clientesauth/órdenes yAPI común entregados. MódulosJS reales yTryitout probados enEdge **a través deVite/proxy** sin montarApp. **78 controles backend aprobados**, frontend327aprobadas/6fallidas/333. No significa todaEV3 integrada.

MySQLtest detenido, Vite/Spring/Edge cerrados yperfil eliminado; volumen/cuentas/secretos conservados. SinMySQLdev o serviciospermanentes. Aportes [ERS/integración](APORTE-ERS-INTEGRACION-C4.md), [APIimportableExcel](API-C4.csv) y [manual/captura](APORTE-MANUAL-C4.md). Pendiente coordinación/aceptaciónA/B yApp/carrito/guards. No regenerar secretos ni editarV3/V4aplicadas.

La adaptación posterior montó providers y corrigió composición/tests asíncronos:365/365frontend. El carrito queda explícitamente pendiente, sin usar localStorage como carrito de cuenta. El gate posterior ya ejecutó App contra backend/BD en Windows/Edge; falta entrega carritoAPI deB. No usar mocks/build como sustituto de ese gate o como evidencia de CRUDcarrito.

La documentación anterior se conserva en [historico/2026-11-18](historico/2026-11-18/README.md); sus cláusulas incompatibles no gobiernan el trabajo actual. Las referencias de auditoría describen cortes anteriores, no el estado en vivo.
