# Integración local A+B+C — preparación, no cierre funcional

> **Actualización posterior autorizada:** [UI adaptada yApp real probada](APP-REAL-RESULTADOS.md):365frontend/79backend aprobados; avance posterior resguardado en commit local autorizado, sin push. Los seis fallos y avisos de este documento describen la preparación Git previa.

**01/12/2026. Rama local: `integration/ev3-c-local`. Sin push.**

Felipe autorizó expresamente resguardar C4 en un commit local y crear una rama desde `origin/integration/ev3` para incorporar A+B+C, sin modificar main/develop. Esta autorización no incluye reescribir archivos de B o arrancar servicios.

## Git realizado

| Hito | Referencia |
|---|---|
| Base compartida de integración (main+B) | `ff755cd0641fb875c7bc06f3b4a51f4466a9c22d` |
| B incorporado en esa base | `0a4daeaa863ccf385b5f0cec1ebda998b51d2cca` |
| A, ya incluido por la historia de C | `a815bf7076a9050d0c0a010b9d0e02e440e59624` |
| Resguardo de los 91 archivos C0–C4 | `f389115dc90c689668dcf9dcd336ac16fb567757` en `feature/ev3-c-plataforma-jwt` |
| Merge local A+C sobre integración B | `38a61f0ce66c84b4c5931e21112f9ebbcc60456a` |

Se comprobó la presencia de A, B y C como ancestros. No se recrearon ramas existentes, no hubo stash/reset/force, ni cambios en main/develop o el remoto. La rama de trabajo se creó sin tracking para no asumir un destino de push. Antes del commit se verificaron los 91 archivos contra el inventario C4 y se guardó un ZIP externo; ningún secreto generado fue detectado en los archivos publicables.

Dos conflictos add/add, resueltos exclusivamente con las versiones del commit C4:

- `src/services/authService.js`
- `src/services/httpClient.js`

No se mezcló el transporte Bearer temporal con cookies/CSRF ni se fabricó una implementación getAccessToken para simular autenticación. Los restantes archivos modificados por B quedaron idénticos a su rama. Los 91 blobs del commit C4 se conservaron íntegros en el merge; también backend, migraciones, paquetes y configuración de C. **La combinación de archivos no supone que los consumidores de B ya estén adaptados.**

## Observaciones de formato preservadas

- El chequeo de staging inicial encontró dos líneas con espacios finales en el encabezado de `AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md`, antes untracked. Se sustituyeron por separación de párrafos antes del commit C4, sin cambios de contenido/código. El ZIP externo conserva el original.
- Al importar A, `git diff --cached --check` señaló una línea vacía al final de `V2__semilla_catalogo.sql`. **No se corrigió:** es una migración aplicada, con blob idéntico a A y C. El chequeo del resto pasó; el diagnóstico completo quedó guardado. No alterar SQL aplicado sólo para obtener una salida limpia.
- Git informó normalización LF/CRLF en Windows. No se añadió renormalización masiva ni se modificó configuración Git global.

## Verificación sobre el merge local

| Comando/control | Observación |
|---|---|
| `npm run test -- --run` | **327 aprobadas / 6 fallidas / 333**, 28 archivos verdes y 1 fallido. Los seis son de App: cinco por CatalogProvider ausente y uno por expectativa síncrona del producto inexistente. No suite completa verde. |
| `npm run lint` | Exit0 **con cuatro advertencias**: imports/variable sin uso en CartPage y su test; setState síncrono en efecto de AuthProvider. No se suprimieron ni se editaron archivos B para quitarlas. |
| `npm run build` | Correcto, **370 módulos**, con una advertencia de import dinámico inefectivo de authService en AuthProvider. Compilar no demuestra funcionamiento de login/carrito. |
| Guards Git | Árbol limpio tras el merge, servicios C4 exactos, demás cambios B exactos; main/develop/remoto preservados. |
| Backend / BD / navegador | **No ejecutados en este paso.** No MySQL/Spring/Vite/navegador activos por esta preparación. Los 78 backend de C4 son evidencia histórica conservada, no una nueva ejecución. |

No sumar estos 333 casos a los 278 del snapshot B ni duplicar los tests C4 por haber cambiado de rama. Los tests de la composición/consumidores faltantes se deben reparar conforme a contratos reales, no eliminarlos, relajar expectativas o introducir datos de fallback para obtener verde.

## Lo que sigue pendiente y requiere coordinación

1. **Archivos B:** montar CatalogProvider sin duplicarlo, adaptar AuthProvider al bootstrap getMe con cookie no legible, login({username,password}), logout async confirmado, eventos authEvents y estados de error/cancelación/resultado no confirmado. No borrar un login nuevo por una respuesta cancelada anterior; 503/red no equivalen a invitado.
2. **Roles y navegación B:** cliente/admin para carrito propio; vendedor productos/órdenes, no carrito; invitado tienda/login. Órdenes DEMO y advertencia real con orderService. La lista GET /usuarios no está contratada/implementada por C: no inventar API para sostener esa pantalla sin decidir alcance.
3. **Carrito completo B:** faltan API/BD/V5/cartService/transacciones/concurrencia/ownership y consumo de respuestas confirmadas. El carrito local actual no acredita persistencia autenticada; no migrar ni borrar su clave localStorage por iniciativa. No anunciar CRUD remoto listo o usar reconciliación local como autoridad de precios/cantidades del servidor.
4. **Integración C:** cuando B entregue esa API, coordinar permisos por método y customizer OpenAPI para las cuatro operaciones aprobadas, sin abrir comodines ni editar V1–V4. No absorber el backend de B.
5. **Verificación y entrega:** pruebas reales App→Vite→Spring→MySQL con permiso temporal nuevo, regresión conjunta, propiedad entre cuentas, CSRF, expiración/recarga/error503/logout no confirmado, documentación/evidencia del equipo. Sólo entonces evaluar publicación/merge a main por instrucción explícita.

Los documentos C0–C4 conservan sus cortes históricos, incluyendo HEAD anterior/estado sin commit y pruebas de entonces. Este documento describe la preparación Git posterior; [CONTRATOS.md](CONTRATOS.md) y [ENTREGA-C4.md](ENTREGA-C4.md) siguen definiendo el consumo, no un transporte de autenticación alternativo.

Logs, ZIP e inventarios de esta operación están fuera del repo, en `.cache/huertohogar-integracion-local-2026-12-01/` de Felipe Learn. No contienen valores de los archivos privados de credenciales. No regenerar secretos, reiniciar bases ni ejecutar recursos ajenos para continuar.
