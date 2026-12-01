import { useCallback } from 'react'
import { Alert, Table } from 'react-bootstrap'
import { Link, useParams } from 'react-router-dom'
import { getOrder } from '../services/orderService'
import { useOrderRead } from '../hooks/useOrderRead'
import { formatCurrency } from '../utils/formatCurrency'
import OrderStatus from '../components/OrderStatus'

function OrderDetail({ id }) {
  const load = useCallback((options) => getOrder(id, options), [id])
  const result = useOrderRead(load)
  return <section>
    <h1>Detalle de orden DEMO</h1>
    <Link to="/ordenes">Volver a órdenes</Link>
    {result.status !== 'success' ? <OrderStatus {...result} /> : <>
      <Alert variant="warning">{result.data.advertencia}</Alert>
      <h2>{result.data.id}</h2>
      <p>Origen: {result.data.origen}. Precios históricos, no precios del catálogo actual.</p>
      <Table striped responsive><thead><tr><th>Producto</th><th>Cantidad</th><th>Precio histórico</th><th>Subtotal</th></tr></thead><tbody>
        {result.data.lineas.map((line) => <tr key={line.productoId}>
          <td>{line.nombreProducto}</td><td>{line.cantidad}</td><td>{formatCurrency(line.precioUnitario)}</td><td>{formatCurrency(line.subtotal)}</td>
        </tr>)}
      </tbody></Table>
      <p>Total histórico: {formatCurrency(result.data.total)}</p>
    </>}
  </section>
}

export default function OrderDetailPage() {
  const { id } = useParams()
  return <OrderDetail key={id} id={id} />
}
