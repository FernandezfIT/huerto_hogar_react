# C3 — usar y verificar Swagger protegido

**01/12/2026.** GuíaC3 conservada. [C4](C4-RESULTADOS.md) añadió clientesreales/Vite/proxy ycontrol de referenciasOpenAPI: integración actual78backend, no77. [Entrega vigente](ENTREGA-C4.md). [Resultados históricos C3](C3-RESULTADOS.md). Mantener [secretos/Compose/perfiles de C2](ARRANQUE-C2.md); no regenerar archivosC1/C2 ni editar V4 ya aplicada.

## Acceso y comportamiento

- Entrada: `/swagger-ui.html` → `/swagger-ui/index.html`.
- SpecJSON: `/v3/api-docs`; configuración: `/v3/api-docs/swagger-config`; YAML: `/v3/api-docs.yaml`.
- **Todo sólo ADMIN**, incluidosJS/CSS/HTML. Anónimo401, Cliente/Vendedor403. ÓrdenesGET sonADMIN/VENDEDOR.
- Primero autenticar ADMIN con los endpoints reales en el **mismo navegador**, usando bootstrapCSRF+POSTlogin. El gate automatizado lo hace porfetch en un perfil temporal; no se añadió una página de login alternativa ni se completó laUI deB. Abrir laURL sin ese login debe dar401.
- **No copiar JWT ni pegarlo en Authorize.** La descripción cookieAuth expresa el transporte real: cookieHttpOnly automática. Swagger no necesita leerla. No guardar JWT enlocalStorage/sessionStorage o introducirlo comoBearerAuthorization, que el servidor no acepta como transporte.
- Swagger lee XSRF-TOKEN y añade X-XSRF-TOKEN para solicitudes del mismo origen. Bootstrap público debe haberse realizado; login rotaCSRF, renovar conservaCSRF y logout lo limpia. No desactivarCSRF para Try it out.
- OpenAPI usa servidor relativo `/`: solicitudes al origen de laUI, no puerto8085 incrustado. ProxyVite deC1 ya contempla losprefijos, **pero C3 no lo arrancó/verificó en navegador**.
- API-documentada actual:3GET catálogo+5rutasauth/identidad+2GETórdenes. No carrito, checkout, CRUDusuarios/productos o POSTórdenes inventados. Ordenes sonficticias; no boletas fiscales ni compras.

## Gate de integración reproducible

Además deJava21/MySQLtest y las variablesC2:

- Node24 conWebSocket estándar, ya disponible en la máquina probada.
- Edge oChrome instalado. Detecta rutasWindows habituales; `HH_BROWSER_EXECUTABLE` puede indicar otra ruta a un binario existente. `HH_NODE_EXECUTABLE` permite indicarNode.
- Se probó **Edge158.0.4370.45 / Windows**. Las rutasLinux del test son sólo soporte previsto, no ejecución acreditada.

Con autorización para los recursos y el entorno privado importado como enC2:

```powershell
# No valores de secretos en comandos/capturas. Ver carga y parada en ARRANQUE-C2.md.
Push-Location backend
try { .\mvnw.cmd -B -ntp -Pintegration verify }
finally { Pop-Location }
```

Este comando **no levanta MySQL solo**: previamente se preparaMySQLtest segúnC2 y se detiene enfinally. No usarDBdev. Ahora ejecuta47 controles sinBD+30IT=**77 backend**, incluidos elgate de navegador. No llamarlos47unitariaspuras ni sumar de nuevo el navegador. Los cuatrotests puros de servicio deórdenes usan stubs; elHTTP/BD/browser real está enIT.

Si falta navegador oNode, el test falla con un requisito explícito: no skippedtests ni un falso «Try it out probado». No instala dependenciasNPM o toca el perfil personal. El script `backend/src/test/browser/swagger-ui.mjs` sólo usaNode/CDP; crea un perfil privado temporal y lo elimina alcerrar. Los procesos se limitan a su árbol de pruebas.

## Qué comprobar sin reducirlo a unHTTP200

1. UI cargada y operaciones visibles comoADMIN; CSS/JS/spec/config sin errores de autorización.
2. Clic real en Try it out/Execute deGETórdenes:200 y contenidoDEMO en la respuesta visible.
3. POSTrenovar conCSRF:200. Retirar **sólo** cabeceraCSRF conservandocookieJWT:403 visible. Restaurarla:200.
4. Nuevo loginADMIN rotaCSRF; el interceptor usa eltoken actual y vuelve a200.
5. document.cookie no expone HH_AUTH; no WebStorage/BearerJS. No tráfico de la página aPetstore/validadores externos.
6. LoginVendedor:órdenes200,doc403. Cliente:órdenes/doc403. Logout:401. HTML/spec/JS/CSS/YAML no quedanpúblicos por probar sólo la entrada.
7. ReiniciarSpring no duplica semilla, no altera catálogo/stock/cuentas/checksums.

El gate implementado comprueba estos puntos. Login deApp, Vite/proxy, carrito yHTTPS siguen pendientes; no afirmar que todaEV3 está integrada.

## Entrega a B y futuras API

Lista de órdenes: `{id,fecha,estado,origen,total,advertencia}`. Detalle añade `lineas:[{productoId,nombreProducto,cantidad,precioUnitario,subtotal}]`. FechaISO-8601UTC, importesCLP escala0 y textoDEMO obligatorio. `DEMO-001` conservaFR001a950 aunque catálogo tengaoferta990: no sustituir instantáneas porproducto actual.

C mantiene OpenApiConfiguration/permisos. B mantiene carritocompleto y vistas. Antes de incorporar susrutas reales, coordinar contrato, autorización y customizerOpenAPI (actualmente valida el catálogo conocido de10rutas). V5 sigue reservada; no cambiarV4 aplicada ni añadir placeholders para evitar esta coordinación.

Al terminar: cerrar sólo navegador/perfil temporales, contextosSpring yMySQLtest propios, conservando volumen. SinMySQLdev/Vite/backendpermanente, recursosajenos, commit o push por iniciativa.
