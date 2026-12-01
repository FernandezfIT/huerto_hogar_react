# App real A+B+C — validación local, 01/12/2026

> **Corte histórico anterior al carrito.** La autorización posterior reasignó ese pendiente a Felipe: [API/BD/V5/UI ya implementadas y verificadas](CARRITO-RESULTADOS.md),383frontend/108backend, recursos cerrados y carrito resguardado en este commit local autorizado sobre a8c9ad40, sin push (ver `git log -1`). Los límites/conteos siguientes corresponden sólo al corte App anterior.

**Dictamen:** catálogo A, autenticación/seguridad/órdenes C4 y consumidores UI adaptados funcionan en el recorrido probado de App→Vite/proxy→Spring→MySQLtest. **No entrega de carrito CRUD/API/BD, no cierre EV3 o publicación.**

Rama `integration/ev3-c-local`, HEAD base de validación `822ac400562b39de41f3b060509aa0e9bc092d1a`. **Resguardo posterior autorizado:** UI, tests, evidencias y documentación quedan versionados en un commit local; consultar `git log -1` para su SHA. Sin push. Main/develop y remoto de integración intactos. [Preparación Git](INTEGRACION-LOCAL-2026-12-01.md), [adaptación UI](CONSUMIDORES-UI-RESULTADOS.md).

Felipe autorizó específicamente MySQLtest, Spring, Vite y Edge con perfil nuevo para este bloque, cerrando todo y conservando volumen/cuentas/secretos. No MySQLdev, perfiles personales, recursos de otros proyectos o servicio permanente. Después de validar, Felipe autorizó resguardar los 35 archivos en un commit local. No autoriza publicación, servicios nuevos o backend carrito.

## Resultado ejecutado y conteo

| Control | Resultado final |
|---|---|
| `npm run test -- --run` | **365/365 frontend**,31 archivos; jsdom/mocks según cada archivo, sin omitidas reportadas. |
| `npm run lint` |Correcto sin advertencias en cierre, sin supresiones/config cambiado. |
| `npm run build` |Correcto,373 módulos, sin advertencias de build. |
| `mvnw.cmd -B -ntp -Pintegration verify` |**47 sin BD +32 IT =79 backend**, cero fallos/errores/omitidas. Repetición completa final aprobada en intentos7 y8 con el mismo código final. |
| Desglose IT |1T01+16auth+13C3+1C4SDK/proxy+1AppUI/proxy =32. Los tres casos con navegador ya están incluidos; no añadirlos otra vez. |
| Entorno real |Windows, Edge158.0.4370.45, Node24.17.0, Vite8.3.1, Java21.0.6/Boot4.0.9/Security7.0.8 y MySQL8.4.9. POM/lock/proxy compartido sin cambios. |

No sumar365 a los278/333 de cortes previos o sumar79 por cada reejecución. No cobertura porcentual, carga, auditoría independiente, Linux, HTTPS o segunda instalación verificados.

## Qué ejercitó el nuevo caso AppUI

El gate abre **la App React real**, no una página vacía con import de servicios ni una maqueta. Usa clics por CDP con hit-test y teclado nativo sobre inputs/formularios. El login UI se realiza con cuentas reales de BD; el JWT no se fabrica ni se extrae para autenticar llamadas. Los secretos llegan sólo desde entorno privado del proceso y no se imprimen.

- Invitado: App monta, GETme401, catálogo/categorías reales200 y siete productos. Intento de agregar solicita login; no crea carrito local/remoto.
- Cliente: loginUI200 conCSRF, recarga de documento nuevo consulta getMe200 y restaura identidad desde cookie real. HttpOnly comprobado por metadatos del navegador; HH_AUTH no aparece en document.cookie, sin Authorization Bearer.
- Carrito: pantalla explícita pendiente, sin tabla de productos o petición aAPIcarrito. Se siembra **sólo en el perfil de test nuevo** un marcador de clave legado y se comprueba que no se migra ni borra. No se inspeccionaron carritos reales o perfiles personales.
- Cliente: ruta órdenes forzada denegada enUI sin GETórdenes; docs reales403. LogoutUI confirmado204 seguido de recarga/getMe401 confirma invitado.
- Vendedor: navbar sin carrito/Swagger/usuarios; lista/detalle de órdenes reales200, advertenciaDEMO y snapshotManzanas950. Detalle inexistente devuelve404 y mensaje propio; ruta carrito forzada denegada.
- Admin: menú Swagger y GETspec200, órdenes reales y captura App. Renovación por botón delperfil produce POST200 conCSRF y vuelve a identidad confirmada. No auto-renovación o reinicio del límite absoluto.
- Transporte: API/documentación por el origenVite, sinBearerJS; POSTUIcapturados conX-XSRF-TOKEN. No llamadas aGETusuariosgeneral oAPIcarrito inexistentes. Estado de sesión no se guarda en storage.

### Fallos controlados — no confundir con averías de infraestructura

1. **GETme503 inyectado por CDP en el navegador**, no apagandoMySQL: la App muestra identidad no confirmada, mantiene la ruta sin falso redirect a invitado y permite Revalidaridentidad. Tras quitar el interceptor, getMe real200 recupera alVendedor. Esto acredita manejoUI de503, no una caídaBD porHTTP. La política503 delDAO tiene su evidencia anterior propia.
2. **Respuesta de logout perdida:** se retiene un204 **real ya procesado porSpring**, mientrasUI sigue pendiente; luego CDP hace fallar la entrega alfetch. App no declara logout exitoso y ofrece reconciliar congetMe, sin segundoPOST automático. En las dos ejecuciones finales elgetMe real respondió401 y sólo entonces elguard volvió alogin. El resultado podría depender de cuándo el navegador aplique cookies: se consulta, no se adivina ni se promete revocación de copiasJWT.

## Límites del navegador y captura

El index.html heredado incluye GoogleFonts externas. El gate bloquea **sólo esas fuentes** para evitar dependenciaCDN y renderiza con fuentes de sistema, sin modificarHTML/CSS. No afirmar «la App no usa recursos externos»: se comprobó **API mismoorigen**; las fuentesGoogle heredadas siguen siendo externas en el producto. No es validación de fidelidad visual de la tipografíaCDN.

La ventana de prueba está en primer plano emulado antes de interactuar; foco/visibilidad adicional también se cubren en testsUI. Esto no certifica sincronización multitab. Sólo recursos y perfil propio delgate.

![App real: órdenes DEMO Admin](evidencias/ui-app-ordenes.png)

Captura final leída/inspeccionada antes de copiar a documentación: muestra App real, cuenta demoAdmin, lista y avisoDEMO, carrito pendiente, sinpassword/JWT/cabeceras/DevTools. No es captura de carrito funcional. Ver [aporte al manual](APORTE-MANUAL-C4.md).

## Incidencias retenidas y corrección del driver

Los intentos fallidos se conservan, sin atribuirles un éxito global:

- Intentos1–3: el clic de agregado no llegaba al formulario. Se añadieron etapas/flags sin datos sensibles; se comprobó que la App seguía en catálogo con siete productos y401/200correctos. Dar foco antes de actuar quitó una revalidación incidental, pero no resolvió el clic.
- La causa de coordenadas fue medir `scrollIntoView` durante `scroll-behavior:smooth` deBootstrap. Se corrigió **el driver**: scrollinstantáneo, viewport/hit-test y movimientos/clics nativos. No sustituir el botón por una llamada directa aauthService ni quitar la aserción de navegación real.
- Intento4: UI503 y recuperación real ya funcionaban, pero un rechazo delinterceptor durante cancelación inicial daba fallo. El driver exige503 efectivamente entregado y admite rechazos sólo si se correlacionan con Network.loadingFailed(canceled); cualquier otro sigue fallando. En los cierres7/8 no hubo ese rechazo incidental.
- Intento5 pasó completo; intento6 de repetición detectó un chequeo de recarga demasiado temprano sobre DOM anterior. Ahora navegación/recarga esperan `performance.timeOrigin` de documento nuevo y elgetMe HTTP esperado antes de evaluar identidad. Se mantuvo la comprobación401/200, no un sleep o relajación de expectativas.
- Intentos7 y8 finales completos aprobaron. **No hubo cambios al código productivo para acomodar estos fallos deldriver**, ni suites omitidas o permisos/CSRF debilitados.

## Conservación y cierre

MySQLtest detenido/volumen conservado al finalizar cada ejecución, también las fallidas. ContextosSpringcerrados, Vitecerrado, Edgecerrado y perfilesdedicados eliminados según guards. SinMySQLdev o procesospermanentes iniciados.

Guardas externas compararon antes/después: catálogo completo, cuentas/IDs/hashes/roles/activo, secretosC1/C2, historialFlyway con checksums y datos completos deórdenes/detalles. Todo igual, V1–V4 existentes sin nuevasmigraciones. AvisosFlyway/MySQL8.4 yspringdoc conocidos permanecen, sin actualización de dependencias o supresión.

Nuevos archivos sólo de test: `AppConsumidoresProxyIT.java`, `src/test/browser/app-ui.mjs` y `browser-session.mjs`. No cambió backendprincipal, SQL, transportes C4, SpringSecurity o infraestructura por esta validación. El JAR no debe contener tests/driver/perfil/secretos.

Logs/inventarios/ZIP fuera del repo en `.cache/huertohogar-integracion-local-2026-12-01/` deFelipeLearn. XML/JAR/capturas temporales enbackend/target ignorado. Secretos privados permanecen fueraGit y no se regeneraron.

**Pendiente del equipo:** B entrega carritoAPI/BD/V5/cartService/ownership; coordinar entonces permisos/OpenAPI y comprobarlo realmente. Resguardo local de los 35 archivos autorizado y realizado sin cambios funcionales adicionales; sólo se actualizó esta metadata Git. Publicación, aceptación colectiva, documentos finales y merge a main no realizados; requieren instrucciones específicas. No inventar unC5 o absorberB porque la UI/auth ya pase.
