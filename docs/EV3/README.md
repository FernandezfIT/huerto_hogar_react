# HuertoHogar EV3 — contrato v2 y preparación de integración local

> **Posterior a C4:** [A+B+C incorporados por Git localmente](INTEGRACION-LOCAL-2026-12-01.md), sin push ni cierre funcional. Se conservaron servicios C4 y archivos B; la adaptación de sus consumidores y el backend de carrito siguen pendientes.

**30/11/2026. Felipe asume Ruta C.** El cierre interno antiguo del25/11 no es una fecha futura; plazo docente real por confirmar.

## Leer primero

1. [CONTRATOS.md](CONTRATOS.md): fuente única de API, permisos, cookies/CSRF, entorno y reparto.
2. [COORDINACION.md](COORDINACION.md): propiedad y dependencias.
3. [INTEGRACION-LOCAL-2026-12-01.md](INTEGRACION-LOCAL-2026-12-01.md): estado actual de preparación Git. [ENTREGA-C4.md](ENTREGA-C4.md): consumo paraA/B. [C4-RESULTADOS.md](C4-RESULTADOS.md) y C1/C0/C2/C3 conservan sus cortes históricos.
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

B aún debe montar providers y actualizar la composición/tests de App. Build correcto no implica demo integrada: la suite completa conserva seis fallos de App. No usar fallback de productos para esconderlos.

La documentación anterior se conserva en [historico/2026-11-18](historico/2026-11-18/README.md); sus cláusulas incompatibles no gobiernan el trabajo actual. Las referencias de auditoría describen cortes anteriores, no el estado en vivo.
