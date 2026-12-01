# Aporte al manual — Swagger protegido y App real

> Figura1 corresponde al corteC4/Swagger; Figura2 añade la [validación App anterior al carrito](APP-REAL-RESULTADOS.md). **[Figura3 y pasos del carrito real](MANUAL-CARRITO.md)** corresponden al bloque posterior ya implementado/verificado. Estos aportes no son el manual colectivo final.

**01/12/2026. Windows / Edge158.0.4370.45.** Captura automatizada real contra Spring/MySQLtest a través delproxyVite. No es una maqueta, pantallaApp o prueba de AuthProvider/carrito deB.

<figure>
<figcaption><strong>Figura1. Swagger de HuertoHogar autorizado para ADMIN, servido por el mismo origen del frontend.</strong></figcaption>
<img src="evidencias/c4-swagger-proxy.png" alt="Swagger real de HuertoHogar sin errores de referencias, con rutas de autenticación y catálogo" style="border:1px solid #666;max-width:100%;height:auto;" />
<p><strong>Nota:</strong> se cerraron las operaciones antes de capturar para no mostrar curls/cabecerasCSRF. No se ocultó un panel de errores: el gate exige cero errores delresolvedor y referenciasOpenAPI válidas. Laimagen se revisó visualmente antes de incorporarla.</p>
</figure>

## Pasos funcionales de C

1. Autenticarse comoADMIN mediante los endpoints reales del mismonavegador, con bootstrapCSRF previo. El gate usa `authService.login`; la pantalla deApp la integraB.
2. Abrir `/swagger-ui.html`. Sin autenticación responde401; Vendedor/Cliente403. No pegarJWT enAuthorize: cookieHttpOnly automática.
3. Expandir una operación implementada y pulsar Try it out/Execute. Órdenes sóloDEMO, sin compra o comprobante fiscal. Las mutaciones requieren CSRF, añadido automáticamente porSwagger desde lacookielegible.
4. Ante403CSRF, no reintentar la operación automáticamente. Recuperar token y hacer un intento explícito. Ante401, recuperar estado deautenticación.503/red no equivalen a logoutconfirmado.
5. Logout confirmado204 limpia las cookies visibles delcliente, no datosBD ni copiasexternasJWT. Unlogoutabortado/perdido se presenta como resultado no confirmado y requiere revalidar identidad.

## Actualización posterior — App React real

<figure>
<figcaption><strong>Figura2. App real: cuenta demoAdmin y órdenes DEMO persistidas, a través del proxy Vite y Spring/MySQLtest.</strong></figcaption>
<img src="evidencias/ui-app-ordenes.png" alt="App real con menú Admin, lista de dos órdenes DEMO y aviso de que no representan compras" style="border:1px solid #666;max-width:100%;height:auto;" />
<p><strong>Nota:</strong> captura automatizada auténtica leída/inspeccionada, no maqueta. GoogleFonts se bloquearon sólo durante el test; se muestran fuentes de sistema. No aparecen campos de contraseña/JWT/cabeceras. El carrito está rotulado pendiente, no implementado.</p>
</figure>

1. Abrir la App local por Vite. Invitado consulta catálogo real; agregar solicita login, sin crear carrito local o cuenta.
2. Ingresar cuenta de BD y contraseña privada del rol. Login usa CSRF/cookieHttpOnly; no pegar JWT en el frontend. Recargar: getMe restaura identidad sin tokenJS.
3. Admin/Vendedor: entrar a ÓrdenesDEMO y abrir referencia para ver detalle/precios históricos/advertencia. Cliente no tiene permiso; no hay compra ni boleta fiscal.
4. Admin ve enlaceSwagger protegido. Perfil permite renovación explícita acotada. Carrito propio sólo se habilitará cuandoB entregue API/BD; por ahora la pantalla informa pendiente y no migra storage antiguo.
5. Salir sólo se confirma tras204. Si el resultado se pierde/aborta, revalidar identidad conGET; no mostrar éxito o repetirPOST. Un503/red permite recuperación, no es automáticamente invitado.

Esta contribución añade evidencia real deApp/auth/roles/órdenes, no carritoAPI. Faltan pantallas/pasos de eseCRUD cuandoexista, prueba por otrointegrante, aceptación yexportación final al formato docente. Mantener número/título/imagen/nota/borde1px; no insertar capturas de funciones inexistentes.
