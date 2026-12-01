# HuertoHogar — Ruta B v2: carrito completo e interfaz

> **Actualización 01/12:** Felipe asumió expresamente el pendiente de B e implementó API/BD/V5/cartService/RemoteCartProvider y UI, reutilizando la base B. **383 frontend/108 backend aprobados**, build375/lint correctos. [Resultados actuales](CARRITO-RESULTADOS.md), [manual](MANUAL-CARRITO.md). V5 aplicada e inmutable; recursos cerrados. Carrito resguardado en este commit local autorizado sobre a8c9ad40, sin push; consultar `git log -1`. La ruta siguiente conserva el diseño y cortes tempranos, no pendientes actuales; aceptación/documentos de equipo siguen pendientes.

**30/11/2026. Dueño por confirmar.** [Contrato único](CONTRATOS.md) y [estado C1](C1-RESULTADOS.md).

Esta ruta reemplaza la guía anterior. B ahora posee también backend/API/BD del carrito; C entrega plataforma y seguridad. No implementar pedidos o un JWT paralelo.

## B1 — carrito persistido

- Paquete `backend/.../carrito`, DTO/controlador/servicio/repositorio y migración reservadaV5, tras inspeccionar versiones aplicadas.
- Cuenta desde principal validado; no usuarioId confiable del body o URL ni acceso a carrito ajeno.
- GET/carrito no escribe; POSTlínea suma; PUT fija cantidad; DELETE quita. Respuestas, precios/stock/totales según contrato.
- Transacciones y restricciones contra duplicados; revisar concurrencia, no atribuir todas las garantías a una anotación.
- Sin reserva/descuento de stock ni checkout. No activar escrituras sin gateC0/seguridadC.

## B2 — adaptar el carrito React existente

- Conservar componentes útiles, total mostrado y callbacks; reemplazar localStorage como autoridad por instantánea confirmada de API.
- Crea cartService sobre request de C; no fetch paralelo.
- Carga/error/vacío/confirmación honestos; no modificar UI como éxito si el servidor no confirmó.
- Sin reintento automático del POSTaditivo. Respuesta incierta→consultar estado antes de otra acción.
- Invitado debe hacer login para usarlo; Vendedor no accede; Cliente/Admin operan el suyo.
- Al cambiar de cuenta/logout, cancelar/limpiar instantánea visible; no borrar filasBD ni mezclar carritos. No migrar automáticamente el viejo storage.

## B3 — authUI y restricciones

- AuthProvider/useAuth consume authService de C cuando exista. JWT es HttpOnly, no se recibe/guarda como tokenJS.
- Al recargar, comenzar loading y restaurar identidad con/me; no declarar invitado antes de resolver ni confiar en un rol guardado.
- Login/loading/error/logout y renovación explícita; al vencer pedir login.403 de permiso no implica cerrar una identidad válida.
- Guards según matriz de roles. Servidor C/B vuelve a verificar cada operación; ocultar un link no autoriza nada.

## B4 — composición y órdenes

- B es editor de App/navbar. Montar providers de contrato; A ya entrega CatalogProvider.
- Adaptar App.test.jsx a carga asíncrona y nuevos providers; los seis fallos del corte C4 ya fueron corregidos en la adaptación UI posterior. No corregirlo con arrays productivos de fallback.
- Retirar acceso a registro/checkout/compra simulada. Perfil de identidad sólo lectura.
- Pantallas lista/detalle de órdenes usan orderService de C y aviso visibleDEMO. SóloAdmin/Vendedor.
- No vieja lista de usuariosAdmin ni CRUDusuarios: no son necesarios para demostrar estos permisos.

## B5 — pruebas y entrega

Reutilizar regresión útil y añadir controles críticos de CRUD real, persistencia/propiedad, errores/respuestas inciertas, navegación y recarga. El límite viejo de quince fue sustituido por autorización de pruebas críticas; no añadir duplicaciones para inflar cifras.

Aportar documentación de endpointscarrito, manual con capturas, matriz de permisos e integración. No dar por verificado el proyecto completo hasta que pase su composición real.

## Interfaces tempranas

C1 ya entrega request/ApiError/proxy y canal subscribeAuthInvalidated en `authEvents.js`. No tiene authService ni endpointCSRF/JWT todavía. El cliente prepara CSRF para las mutaciones, pero no constituye una autenticación implementada.

Estado de trabajo: preparado con fake→integrado real→verificado. Avisar E05/C0 si falta seguridad; no sacar escrituras desprotegidas para adelantar.
