import { Button } from 'react-bootstrap'

export default function OrderStatus({ status, error, retry }) {
  if (status === 'loading') return <p role="status">Cargando órdenes DEMO...</p>
  const message = error?.status === 403 ? 'Acceso denegado a las órdenes.'
    : error?.status === 404 ? 'Orden no encontrada.'
      : error?.status === 401 ? 'Identidad no autenticada.'
        : error?.name === 'AbortError' ? 'La sesión cambió; actualiza la vista.'
          : error?.kind === 'protocol' ? 'La respuesta de órdenes no es válida.' : 'No fue posible cargar las órdenes. No se sustituyen por datos locales.'
  return <section role="alert"><p>{message}</p><Button onClick={retry} variant="outline-secondary">Actualizar órdenes</Button></section>
}
