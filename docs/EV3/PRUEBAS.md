# EV3 — pruebas y aceptación v2

**01/12/2026.** [Contrato](CONTRATOS.md), [App real vigente](APP-REAL-RESULTADOS.md):365/365frontend,31archivos; **47sinBD+32IT=79backend**, cero fallos/errores/omitidas, repetición final aprobada. Build373/lint correctos.32IT=1T01+16auth+13C3+1C4SDK+1Appreal; no duplicarBrowser/47/repeticiones. CarritoAPI siguependiente. [UIunitaria](CONSUMIDORES-UI-RESULTADOS.md), C4 y C1/C0/C2/C3 conservan cortesanteriores.

## Política

Felipe autorizó sustituir el máximo antiguo de quince tests nuevos por **pruebas críticas del alcance actualizado**. Mantener regresión, evitar duplicaciones y distinguir ejecución, mocks e integración. La pauta no fija un porcentaje de cobertura ni un número de tests.

No borrar o saltar suites para aparentar éxito. El frontend de App y su composición están pendientes de B: deben verse como fallos de la suite completa, no esconderse con un subconjunto verde.

## Controles de aceptación

| Caso | Evidencia requerida | Dueño |
|---|---|---|
| T01 catálogo | GET real de producto sembrado en MySQLtest,precio/oferta/categoría; Flyway/validate y reinicio sin duplicación | A+C;implementado en C1 |
| T02 APIcaída | ErrorUI, sin catálogo ficticio ni mensaje de vacío | A |
| HTTP común | Prefijo/cookies/CSRF/protocolo/401/403/red/cancelación/sin retry | C;unitarias de cliente en C1 |
| Carrito CRUD | Crear/consultar/actualizar/quitar,con cantidades/importes de servidor y persistencia | B |
| Propiedad | No acceso a carrito ajeno,ni precio/rol enviado porcliente como autoridad | B+C |
| JWT | Login de tres roles,cuentasBD,hash/decoder reales,firma/algoritmo/claims/exp | C; C0+16IT authC2 aprobados, cuenta/rol vigentes porJWT. UIpendiente B |
| GateC0 | CookieJWTválida sinCSRF→403sinmutación;login/renovar/logout protegidos,cicloCSRFconcurrente | C;36 casos aislados preservados y controles CSRF repetidos en aplicación real C2; no prueba carrito/UI |
| Recarga | Identidad sigue válida trasreload;expirado pide login,sinrolrestauradodelstorage | HTTP con cookies y reinicio backend probados enC2; navegador/AuthProvider pendientes B+C |
| Renovación/logout | Límite absoluto no reiniciado,cookieslimpiadas yventana deJWTcopiado documentada | BackendC2 aprobado; UI/navegador pendientes B+C |
| Roles | Vendedor sólo productos/órdenes,Cliente tienda/carritopropio,Admin funciones implementadas | C3 verificado en recursos actuales; carrito/UI pendientesB+C |
| Órdenesdemo | Lista/detalle reales ymarcadosDEMO,sin compra odescuento | BackendC3 aprobado; vistasB pendientes |
| Swagger | Spec/UI/operaciones reales,Admin,no bypassdeCSRF | C3 aprobado HTTP+Edge real, incluido Try it out positivo/negativo CSRF |
| Regresión/entrega | Suitecompleta,build/lint,compilación,README porotrointegrante,evidencias ydefensa15+5 | Equipo |

C1 no demuestra JWT niCSRFautenticado por rechazar un POSTanónimo: es una barrera temporal de sólolectura. No sumar pruebas dePython/herramientas a cobertura de la app.

## Comandos

```bash
npm run test -- --run
npm run build
npm run lint
cd backend
./mvnw test
# Sólo con TEST_DB_* y MySQLtest propio preparados:
./mvnw -Pintegration verify
```

EnWindows usar `mvnw.cmd`; detalles de variables/Compose en [ARRANQUE-C1.md](ARRANQUE-C1.md). NoH2/Testcontainers ni BDdev como sustituto deMySQLtest.

`mvnw test` no ejecuta las clases*IT. Ejecuta36C0+2DTO+5política+4órdenes=**47 aprobados**, sin omitidas. C0 incluyeHTTP yórdenes usa stubs: no llamarlos47unitarias puras ni atribuir BD a stubs. Fixtures/reloj/scriptBrowser no se empaquetan en elJAR.

Perfilintegration con BD/secretos según [C2](ARRANQUE-C2.md) y **Node24+Edge/Chrome**:47anteriores+31IT=**78 backend aprobados**, sin duplicar47 oBrowser.31IT=1T01+16auth+13C3+1C4 (clientesJS reales+Vite/proxy). MismosPOM/lock/vite.config, target/puertos sólo enmemoria delgate. [Detalle C4](C4-RESULTADOS.md). No `-DskipTests` ni omisión silenciosa deBrowser.

Frontendcompleto **327aprobadas/6fallidas/333**,28archivosverdes/1fallido.32casosnuevosC4 y8HTTPexistentes (40clientes) ya están en327, no sumarlos de nuevo. Fetchmock no acreditaBD; C4IT síejercita módulosreales. Build ylintfinal correctos sinadvertencias. AppB conserva susseisfallos, no hay regresióncompleta verde.

## Evidencia por bloque

Registrar comando, entorno, fecha,cuenta/BDdeprueba sinsecretos,resultados,fallos ylimitaciones. Los reportes Surefire/Failsafe están enbackend/target —ignorado—; conservar logs porcanalprivado. README/checklist no son resultados de ejecución.
