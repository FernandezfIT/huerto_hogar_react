# Aporte C al manual — Swagger protegido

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

Esta contribución sólo cubre seguridad/API/Swagger deC. Faltan capturas y pasos reales deApp/login/carrito/guards/vistas deB, prueba por otrointegrante y exportación final al formato docente. Mantener número/título/imagen/nota/borde1px al preparar elmanual final; no insertar capturas de funciones aún inexistentes.
