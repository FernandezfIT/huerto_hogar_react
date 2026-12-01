# Evidencia Ruta B — carrito e interfaz

## Comandos ejecutados

- `npm run test -- --run` → 278 tests aprobados.
- `npm run build` → build exitoso.
- `npm run lint` → sin errores nuevos reportados por el flujo de trabajo.

## Casos cubiertos

- T03: agregar dos veces el mismo producto deja una fila con cantidad 2.
- T04: producto con stock 1 no supera la cantidad 1.
- T05: carrito guardado se recupera tras desmontar y montar.
- T15: logout elimina token/identidad y la siguiente peticion no envia Bearer (simulado con tokenStore en memoria).

## Comportamiento documentado

- Carrito local en `localStorage` con clave `huerto-hogar-cart`.
- Lineas invalidas se descartan al restaurar.
- Total orientativo; compra no implementada en esta entrega.
- Token solo en memoria; recarga vuelve a Invitado y conserva carrito.
- Invitado navega sin cuenta; Cliente no accede a Admin; Admin ve lista de solo lectura.

## Limites conocidos

- authService, tokenStore, httpClient y userService son implementaciones temporales hasta integracion con C.
- CatalogProvider de A aun no integrado; la reconciliacion del carrito queda preparada para cuando A libere E03/E07.
- Pruebas de integracion real con MySQL/JWT quedan pendientes para C.