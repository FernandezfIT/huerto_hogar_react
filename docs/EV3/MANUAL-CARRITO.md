# Aporte al manual — carrito propio por API

**01/12/2026.** Continúa las figuras de [Swagger/App](APORTE-MANUAL-C4.md); [resultados y límites](CARRITO-RESULTADOS.md). No es manual colectivo final ni checkout.

<figure>
<figcaption><strong>Figura 3. Carrito propio confirmado por Spring/MySQL, con controles y total orientativo.</strong></figcaption>
<img src="evidencias/carrito-api-real.png" alt="App real con carrito propio, una línea Naranjas Valencia y total confirmado de 1000, sin compra implementada" style="border:1px solid #666;max-width:100%;height:auto;" />
<p><strong>Nota:</strong> captura automatizada real inspeccionada. La cuenta visible es un fixture temporal de prueba eliminado al final, no un usuario personal. Sin contraseña/JWT/cabeceras. Fuentes Google bloqueadas sólo en test, con fallback de sistema. La advertencia indica que no hay compra ni reserva de stock.</p>
</figure>

1. Invitado consulta la tienda; Agregar solicita login. Usar cuenta real Cliente/Admin y contraseña privada. Vendedor no tiene carrito; el servidor también lo deniega.
2. Tras confirmar identidad, la App consulta el carrito propio. Si no existe, devuelve vacío sin crear filas. El localStorage anterior no se migra ni borra ni se toma como dato de la cuenta.
3. Agregar envía POST; esperar respuesta. Badge y totales cambian sólo tras confirmación. No reenviar clics mientras la operación está pendiente.
4. En Carrito, +/− envían cantidad absoluta por PUT; bajar de 1 elimina con DELETE. Eliminar funciona aunque la línea ya no exista. La UI consulta el estado posterior al 204.
5. Stock insuficiente muestra conflicto/advertencias. Consultar/actualizar y, si corresponde, Ajustar a stock visible o eliminar explícitamente. GET no reduce cantidades; el carrito no reserva/descuenta stock.
6. Vaciar elimina líneas conocidas y consulta GET final. Un fallo parcial no significa vaciado confirmado: actualizar, no repetir ciegamente. Nunca vacía otra cuenta.
7. Si se pierde una respuesta POST, la UI conserva la última instantánea, bloquea escrituras y ofrece actualizar por GET. Recupera lo que quedó en BD sin repetir POST aditivo; no afirma éxito o rollback garantizado.
8. Recargar, reiniciar Spring o cerrar/reiniciar sesión conserva datos BD de esa cuenta. Logout oculta/cancela datos UI, no borra líneas. Otra cuenta carga sólo su carrito; Admin no obtiene carritos ajenos.

Total orientativo calculado por servidor con catálogo vigente, no con precios históricos de órdenes o importes del body. **Compra/checkout/pagos no implementados.** No añadir pasos que sugieran lo contrario.

Para el documento docente definitivo, mantener número/título/imagen/nota/borde de 1px, revisar numeración al combinar figuras y completar instalación/perfiles sin secretos. Arranque por otro integrante, exportación final y aceptación del equipo siguen pendientes.
