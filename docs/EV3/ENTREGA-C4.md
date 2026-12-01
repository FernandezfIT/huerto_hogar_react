# C4 — contrato de clientes compartidos y entrega a A/B

**01/12/2026.** Interfaz C4 implementada y verificada; [resultados exactos](C4-RESULTADOS.md). No cambiar App/navbar/guards/carrito por leer esta guía.

## Imports y firmas

```js
import { getCsrf, login, getMe, renovar, logout, isAuthBusy } from './services/authService'
import { getOrders, getOrder } from './services/orderService'
import { subscribeAuthInvalidated } from './services/authEvents'
```

| Función | Entrada | Retorno |
|---|---|---|
| `getCsrf({signal}={})` | OpcionalAbortSignal | `{token,headerName}` CSRF, noJWT. |
| `login({username,password},{signal}={})` | Sólo credenciales; no rol/id como autoridad | `{id,username,rol,expiraEn}` validado. |
| `getMe({signal}={})` | SinID/body | Identidad propia;401 comoApiError, no null o usuario falso. |
| `renovar({signal}={})` | Sólo petición explícita | Identidad/expiración; no bucle o reintento. |
| `logout({signal}={})` | CSRF automático; accesible con JWTvencido | `undefined` sólo al confirmar204. |
| `isAuthBusy()` | Ninguna | Boolean local de mutaciónauth en curso, no estado de login. |
| `getOrders({signal}={})` | Sinusuario/rol | Array válido, sin caché/fallback. |
| `getOrder(id,{signal}={})` | String `DEMO-...` | Detalle válido del mismoID;404 conserva errorHTTP. |

Todos usan el **mismo** `request(path,{method,body,signal,auth})` deC1. ProductService deA mantieneexports/firma. No JWT enJS, Authorization, storage, configuraciónVITE_ o nuevo wrapperHTTP. No llamadas externas, redirecciones automáticas o CORScomodín.

## Decisión de concurrencia aprobada por Felipe

Sólo una mutación `login`/`renovar`/`logout` simultánea. Otra llamada se rechaza **antes de red**, con ApiError `AUTENTICACION_EN_CURSO`/kindprotocol/status0. Sin cola de credenciales ni reintentos. Lecturas de identidad/órdenes durante esa transición también deben esperar a que el consumidor termine suacción; no se inicia una petición que pudiera usar otra cuenta.

El módulo sólo guarda contador de generación, token interno de exclusión y listeners: **no identidad, rol, password o JWT**. Descarta con AbortError respuestas protegidas de una generación anterior. Un401 viejo no debe invalidar un login posterior. Esto no reemplaza la limpieza/cancelación de estado deAuthProvider deB ni coordina automáticamente otraspestañas.

## CSRF y errores

- Login/logout renuevan la cachéCSRF alrededor del cambio; la renovación válida conservaCSRF. Bootstrap concurrente se comparte; cancelar un consumidor no cancela el deotros.
- Un bootstrap invalidado no entrega un token viejo. Un403 `CSRF_INVALIDO` limpia caché para el **siguiente intento explícito**, sin repetir elPOST ni cerrar identidad válida.403 depermisos tampoco cierra sesión.
- Login401 porcredenciales no invalida una identidad previa por sísolo. getMe/renovar/órdenes protegidos401 sí notifican invalidación.503/red no se convierten en401 o éxito.
- Logout204 notifica invalidación local.403/logoutfallido no debe mostrarse como «sesión cerrada». Si unPOST auth pudo procesarse pero se pierde/aborta/corrompe larespuesta, se invalida la identidad visible como **no confirmada**, sin fingir unlogout servidor; B debe reconciliar congetMe, no repetir la mutación.
- Suscriptor recibe `{reason}`: `no_autenticado`, `logout` o `auth_no_confirmada`. La notificación no contiene credenciales. Los listeners deben ser breves; un consumidor defectuoso no debe cambiar el resultadoHTTP ni impedir otroslisteners. Devolver/usar unsubscribe encleanup.
- Obsolescencia y cancelaciónestándar usanAbortError: no mostrarlas como fallo decompra/red ni actualizarUI con una respuesta antigua. Si elconsumidor usa un motivo personalizado en `controller.abort(reason)`, se preservaese motivo; consultar también `signal.aborted` en ese caso.

## DTO y validación

Identidad: idnumérico entero positivo y seguroJS, username canónico ASCII, rolADMIN/VENDEDOR/CLIENTE, expiraciónISO-8601UTC. No es una autorizacióncliente: el backend decide permisos. No restaurar identidad/rol desde storage ni asumir vigencia por el reloj local.

Ordenlista: `{id,fecha,estado,origen,total,advertencia}`; detalle añade `lineas:[{productoId,nombreProducto,cantidad,precioUnitario,subtotal}]`. SóloDEMO, CLP entero seguroJS; cantidades/precios positivos y coherencia deltotal. Los checks rechazan una respuesta rota; **no inventan precio, descuento o importecomercial**. No usar precios históricos deórdenes como precio delcarrito actual.

## Responsabilidades y secuencia de B

1. AuthProvider inicia loading, subscribe ainvalidación y ejecutagetMe.401→anonymous; red/503→estado de error recuperable, no cuenta ficticia. Durante mutaciónauth, bloquear otrasacciones y marcarpendiente.
2. Login exitoso sustituye identidad; cancelar solicitudes/limpiar instantánea visible delusuario anterior antes de cargar otra. Logout confirmado limpiaUI, no filasBD. No migrar/borrarelviejo localStorage delcarrito poriniciativa.
3. Guard espera elbootstrap; no mostrar contenido restringido durantecarga. LaUI usa rol para navegación, no como autoridad servidor. Otroscambios de pestaña/cookie requieren revalidar identidad alrecuperarfoco; no asumir coordinaciónmultitab por un contador local.
4. SóloCliente/Admin consultan carrito cuando B entregue suAPI/BD; Vendedor productos/órdenes, no carrito/Swagger. A conserva sucatálogo público y proveedor. C4 no compone providers/rutas.
5. Vistas deórdenes conservan advertenciaDEMO, gestionanAbortError,403,404/red/protocolo sin fallback. No insertar checkout/registro ni mensajes de pago.
6. Al integrar APIs nuevas deB, coordinar permisos por método ycustomizerOpenAPI deC3, actualmente10rutas conocidas. V5reservada aB; V1–V4 ya aplicadas no se reescriben. Carrito sigue cerrado mientras no exista integración coordinada.

## Entrega/documentación del equipo

C aporta contrato de servicios, errores/seguridad, Swagger, endpoints, variables sin valores y comandos dearranque. A aporta catálogo/APIcaída yregresión; B aporta carrito/ownership/UI/AuthProvider/guards y corrección de los seisfallosApp. ERS/Excel/manual/integración se cierran en equipo con capturasreales, no pantallas prometidas. No declarar prueba por otrointegrante oLinux si nadie laejecutó.

Toda ejecución debe distinguir unitarias confetchmock, HTTP/BDreal y navegador/proxy real. No sumar el mismo test dos veces ni una reejecución como casos nuevos. Ninguna guía autoriza serviciospermanentes, Git o tomar archivos deotroautor.
