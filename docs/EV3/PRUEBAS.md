# EV3 — pruebas y aceptación v2, 01/12/2026

[Contrato](CONTRATOS.md) y [resultados vigentes del carrito](CARRITO-RESULTADOS.md): **383/383 frontend, 33 archivos; 61 sin BD + 47 IT = 108 backend**, sin fallos/errores/omitidas. Build375 y lint correctos. Fuente final validada en corrida4; corridas2/3 también completas, con ampliaciones posteriores de controles/UI. No sumar repeticiones.

Cortes anteriores: [App sin carrito](APP-REAL-RESULTADOS.md), [UI unitaria](CONSUMIDORES-UI-RESULTADOS.md) y C0–C4. Sus cifras/pending describen esos cortes, no el actual.

## Política

Felipe sustituyó el límite antiguo de quince pruebas por las **pruebas críticas del alcance actualizado**. Mantener regresión y distinguir mocks, HTTP aislado y aplicación/BD/browser reales. Sin cobertura porcentual exigida o acreditada. No borrar, saltar o agrupar casos para aparentar cifras.

## Controles observados y pendientes

| Control | Evidencia |
|---|---|
| Catálogo/T01 | GET Spring/MySQL y App por Vite; producto/precio/oferta/categoría, migración/validate/reinicio. Catálogo no se reemplaza por fallback. |
| HTTP común/C0–C4 | Cookie/CSRF/protocolo/401/403/red/cancelación/generación/authbusy y ausencia de retry. Mocks JS y fixtures HTTP aislados no equivalen a BD. |
| Carrito CRUD | 15 CarritoMySqlIT reales + App nativa: consulta sin crear filas, POST suma, PUT absoluto, DELETE idempotente, recarga/relogin/reinicio Spring. |
| Ownership | Dos clientes y Admin separados; Vendedor/guest rechazados, campos ajenos del body rechazados y query no cambia dueño. |
| Stock/importes | Servidor calcula precio/oferta/subtotal/total;409 sin estado parcial. GET con stock reducido conserva cantidades/advierte; sin reserva/descuento. |
| Concurrencia | Ocho POST del mismo producto y seis alternados al primer carrito; todos200, sumas correctas, un carrito y líneas sin duplicados. No prueba de carga. |
| JWT/CSRF | Tres roles, BD/hash/decoder reales, claims/expiración, cuenta activa/rol actual, mutaciones con/sin/malCSRF. Fixtures C0/C2 conservados. |
| UI y respuesta incierta | 9 cartService +9 RemoteCartProvider; bloqueo/mutex/no optimismo, fallo parcial de vaciado, snapshot por cuenta. App: POST realmente procesado con entrega fallada por CDP, GET recupera sin POST duplicado. |
| Auth/órdenes | App recarga identidad, roles, renovación, logout incierto recuperado, órdenes DEMO/950/404;503 inyectado no se afirma caída real DB. |
| Swagger | Admin-only spec/assets/UI,13paths/14ops, referencias resueltas; GETcarrito Try it out real200, gates previos CSRF renovaciones intactos. |
| Conservación | Fixtures sólo por sus IDs, guardas comparan cuentas/hashes/catálogo/órdenes/carritos previos/historial1–4/secretos; única adición V5. |
| Entrega colectiva | **Pendiente** aceptación, instalación por otro integrante, documentos/plantillas finales y defensa15+5. No afirmar cierre por suites verdes. |

## Comandos y conteo

```bash
npm run test -- --run
npm run lint
npm run build
cd backend
./mvnw -B -ntp test
# Sólo con MySQLtest y secretos autorizados/preparados:
./mvnw -B -ntp -Pintegration verify
```

Windows usa `mvnw.cmd`; variables/perfiles en [ARRANQUE-C2.md](ARRANQUE-C2.md). Los comandos escritos no autorizan iniciar servicios. No H2, MySQLdev o skips como sustituto; Node24 y Edge/Chrome dedicados requeridos para gates reales, que fallan en lugar de omitirse silenciosamente.

- Sin BD: **61** =47 previos (incluyen36C0 HTTP aislado) +10CarritoService mock +4CarritoRequests JSON. No son61 «unitarias puras».
- Integración: **47** =1T01+16auth+13órdenes/Swagger+1SDKC4+1AppUI+15carrito. Los3casos browser están incluidos; sus subcomprobaciones/repeticiones no se suman otra vez.
- Frontend: **383** =365 previas+18 nuevas,33archivos; segúnarchivo jsdom/mock, no por sí solos HTTP/BD.
- Surefire/Failsafe XML en `backend/target` ignorado; logs sanitizados privados en FelipeLearn `.cache/huertohogar-carrito/`. No tests/drivers/fixtures en JAR productivo.

## Incidencias y entorno

Primera frontend382/383 falló por escape de regex del test. Primera integración (107 en ese momento) tuvo2fallos de aserciones históricas/driver: C2 negaba POSTcarrito y el check Admin miraba DOM del catálogo antes del commit de ruta. Se mantuvieron controles y corrigieron al contrato/vista actuales. Posteriormente se añadió el caso15 de reinicio:108finales. Logs fallidos conservados.

Windows/Edge158 y MySQL8.4 reales. Fuentes Google bloqueadas sólo en el gate con fallback sistema; no tipografía CDN certificada. Sin Linux/HTTPS/segunda instalación/auditoría productiva. Avisos Maven/Flyway/springdoc/Mockito existentes no suprimidos; lint/build frontend sin advertencias no significa Maven sin avisos.

MySQLtest detenido, volumen conservado; Spring/Vite/Edge cerrados y perfiles eliminados. No MySQLdev/servicios permanentes/recursos ajenos. V5 ya aplicada es inmutable, al igual que V1–V4. No nueva ejecución por iniciativa al leer este checklist.
