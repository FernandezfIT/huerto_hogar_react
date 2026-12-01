import { Alert, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { getOrders } from '../services/orderService'
import { useOrderRead } from '../hooks/useOrderRead'
import { formatCurrency } from '../utils/formatCurrency'
import OrderStatus from '../components/OrderStatus'

export default function OrdersPage() {
  const result = useOrderRead(getOrders)
  return <section>
    <h1>Órdenes DEMO</h1>
    <Alert variant="warning">Órdenes de demostración; no generadas por compras en esta entrega.</Alert>
    {result.status !== 'success' ? <OrderStatus {...result} /> : result.data.length === 0 ? <p>No hay órdenes para mostrar.</p> :
      <Table striped responsive><thead><tr><th>Referencia</th><th>Fecha UTC</th><th>Origen</th><th>Total histórico</th></tr></thead><tbody>
        {result.data.map((order) => <tr key={order.id}>
          <td><Link to={`/ordenes/${encodeURIComponent(order.id)}`}>{order.id}</Link></td>
          <td><time dateTime={order.fecha}>{order.fecha}</time></td><td>{order.origen}</td><td>{formatCurrency(order.total)}</td>
        </tr>)}
      </tbody></Table>}
  </section>
}
