# C4 — clientes compartidos, integración y entrega A/B

**01/12/2026.** Rama `feature/ev3-c-plataforma-jwt`, HEAD `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d` conservado. Sin staging/commit/push.

## Dictamen

**C4 implementado y verificado en su alcance C.** Se entregan `authService`, `orderService`, validación de DTO y contrato de consumo paraA/B. MódulosJS reales probados enEdge porVite/proxy contraSpring/MySQLtest, sin montar ni modificarApp. No es cierreEV3: B conserva carrito/API/BD/UI/AuthProvider/guards y seisfallosApp pendientes.

Felipe aprobó exclusión de mutacionesauth (una porvez, sincola) y autorización temporal deMySQLtest/Spring/Vite/Edge con perfil nuevo, cierre y conservación de volumen/secretos. NoMySQLdev, otroproyecto o backendpermanente.

## Archivos y contrato

- `src/services/authService.js`: getCsrf/login/getMe/renovar/logout/isAuthBusy; sólo credenciales enPOSTlogin y DTO conocido deidentidad enretorno. Sin JWT/storage/identidadglobal, timers, redirección o renovación automática.
- `src/services/orderService.js`: getOrders/getOrder, sóloGETprotegidos, sin caché de datos entrecuentas o productos de fallback. Preserva instantáneasDEMO, no utiliza preciosdeórdenes para autorizarcarrito.
- `serviceContracts.js`: valida identidad, ID seguroJS, rol/formatoUTC, datosDEMO e importesCLPenteros coherentes. Respuestas rotas→ApiErrorprotocolo, no emptylist/userfalse. No convierte unflagcliente enautorización.
- `authEvents.js`: sólo contador/ticket/listeners, sincredenciales. `{reason}` compatible con consumidores que ignoran argumentos; unsubscribe y aislamiento deexcepciones deobservadores.
- `httpClient.js`: firmaC1 preservada. Descarte de respuesta protegida de otra generación (incluido401tardío), body/abort ybootstrapCSRFobsoletos; un403CSRF invalida caché para el **próximo intento explícito**, sinreplay delPOST ni logoutfalso. ProductService/A no se reescribieron.

[ENTREGA-C4.md](ENTREGA-C4.md) es la interfaz deconsumo/errores/estado. Incluye cómo debeB bloquearacciones duranteauth, cancelar/limpiar datosanteriores y reconciliar resultados no confirmados. No sustituye AuthProvider ni coordinación automática deotraspestañas.

### Decisiones de ciclo

- Sólo una mutaciónlogin/renovar/logout en curso; segunda llamada→ApiError `AUTENTICACION_EN_CURSO`, kindprotocol/status0, sincola de passwords o nueva petición. Lecturasprotegidas de losservicios durante la transición también se rechazan.
- Login/logout resetean cachéCSRF; renovación válida conservael token. Login401 no invalida por sísolo una identidadpreexistente;401 protegido actual sínotifica.403 depermisos/CSRF no cierra una identidadválida.
- Logout sólo devuelve éxito tras204. Si elPOST pudo procesarse pero se aborta/pierde/corrompe respuesta, notifica `auth_no_confirmada` después de liberar exclusión: limpiar/revalidar UI, no afirmar logoutservidor o repetir operación. También se cubre AbortSignal conmotivo personalizado; se preserva el motivo delconsumidor, no sóloDOMException estándar.
- Generación local impide entregar401/datos anteriores tras otro login/logout; no garantiza estadoUI siBignora cancelaciones/limpieza, ni sincroniza pestañas distintas. JWT/cuenta/roles siguen validados porservidorC2.

## Evidencia ejecutada

| Control | Resultado |
|---|---|
| Cinco archivos focalizados de clientes |Primer control focalizado:38aprobados. Suite final incluye **40 casos de clientes =8HTTPexistentes+32nuevos**, todos aprobados. Fetchmock/DTO/races/eventos, no pruebaBD; ya están dentro de las327 de la suitecompleta.|
| `npm run test -- --run`, completa |**327 aprobadas/6 fallidas/333**;28archivosverdes/1fallido. Mismos cincoCatalogProvider yunoasíncrono deApp deB. No suitecompleta verde.|
| `npm run lint` |Correcto, sinadvertencias enejecución final.|
| `npm run build` |Correcto,367módulos. No demuestra montaje deApp.|
| `mvnw.cmd -B -ntp -Pintegration verify` |**47sinBD+31IT=78backend** aprobados, cero fallos/errores/omitidas, JAR correcto.31IT=1T01+16auth+13C3+1C4proxy; no sumar otra vez elcasoBrowser o los47.|
| C4Proxy/Edge real |Importación de módulosJS reales deVite, catálogoA sinregresión, login/getMe/órdenes/404 reales;401antiguo traslogin y200antiguo traslogout/cambio de cuenta descartados conAbortError.|
| Concurrencia/resultado incierto real |Renovar retenido→segundologoutbusy antesdered; logout ya procesado204 peroabortado antesdeentrega→AbortError/auth_no_confirmada, sin afirmar cierre ni repetirPOST.|
| Proxy/Swagger |Peticiones de la página sólo alorigenVite, sinBearerJS; SwaggerUI/Try it out/CSRF reales porproxy. JWT oculto a document.cookie ysinWebStorage. NoAppmontada.|
| Recursos ydatos |Vite/Edge/perfiles/Spring cerrados, MySQLtest detenido; catálogo completo/cuentas/IDs/hashes/roles/activo yarchivossecretosC1/C2 conservados. Sinmigraciones nuevas; V1–V4 intactas.|

La prueba de módulos/clientes/proxy se ejecutó más deuna vez durante elcierre; no sumar reejecuciones como casos distintos. Se probó **Windows/Edge158.0.4370.45**, Vite8.3.1, Node24.17.0, Java21.0.6/Boot4.0.9/Security7.0.8. Versiones/POM/lock yvite.config.js sin cambiosC4; targets/puertos efímeros deVite se sobreescriben sólo enmemoria deltest.

## Hallazgo y corrección real de OpenAPI

La primera captura deC4 mostró errores de resolución `#/components/schemas/ApiError`, aunque HTTP200 yTry it out funcionaban enC3. No se publicó una captura con error ni se escondió elpanel.

El customizer registraba respuestasreferenciadas después de que springdoc pudiera podar el esquema inicial no utilizado. Se registra ahora `ApiError` juntoa susreferencias en elcustomizer. **Única corrección de backendprincipal enC4:** `config/OpenApiConfiguration.java`; sin cambio de negocio, autorización, cookies, SQL oDTOfuncional.

Se amplió eltestOpenAPI real para exigir el esquema yresolver todas lasreferencias locales, con contador que evita uncontrolvacío. El nuevo gateBrowser exige cero errores delresolvedor antes de capturar. La captura final fue leída/inspeccionada y muestraSwaggerreal sin esepanel. No llamar a esto auditoría independiente ovalidación completa de toda la normaOpenAPI.

## Aportes para el equipo

- [ENTREGA-C4.md](ENTREGA-C4.md): firmasJS, errores, cancelación/concurrencia ysecuencia deB.
- [API-C4.csv](API-C4.csv): tablaUTF-8/puntoycoma importable aExcel, sinsecretos. No se afirma rellenada una plantilla docenteXLSX.
- [APORTE-ERS-INTEGRACION-C4.md](APORTE-ERS-INTEGRACION-C4.md): requisitos/modelo/seguridad y límites demostrados deC.
- [APORTE-MANUAL-C4.md](APORTE-MANUAL-C4.md): figura real con número/título/imagen/nota/borde1px, sóloSwagger. No capturasdeApp/carrito inexistentes.

A/B aún deben integrar/aceptar estosconsumos, corregirApp, entregarcarrito/propiedad y hacer pruebas/capturas deUI/otrosintegrantes. No prueba enLinux/HTTPS, carga, despliegue deproducción o segundamáquina. Código no publicadoporGit; no atribuir entrega remota ni aceptación a compañeros ausentes.

## Continuación

C1/C0/C2/C3/C4 de responsabilidadC están materializados en este corte, **no todaEV3 completada**. Próximo: revisión/entrega coordinada aA/B, integrar suscambios y verificarcarrito/UI/roles/ownership; cualquier edición aApp/B, activación deAPIcarrito, Git o serviciosrequiere petición específica. No inventarC5 ni absorber B por haber terminado losclientes.

Reproducción: preparar entorno/secretosMySQLtest según [ARRANQUE-C2.md](ARRANQUE-C2.md), requisitosBrowser de [SWAGGER-C3.md](SWAGGER-C3.md) y ejecutarverify. Ahora se añaden Vite yelgateC4 temporal; no arrancarlo porleerlaguía. Logs/inventario en `.cache/huertohogar-c4/` deFelipeLearn; reportes/artefactos temporales enbackend/target ignorado. No regenerar secretos o reescribir migraciones aplicadas.
