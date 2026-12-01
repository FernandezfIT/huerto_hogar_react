import { request } from './httpClient'
import { assertAuthGeneration, beginProtectedRead, orderDetail, orderList, validateOrderId } from './serviceContracts'

export async function getOrders({ signal } = {}) {
    const generation = beginProtectedRead()
    const data = await request('/ordenes', { signal, auth: true })
    assertAuthGeneration(generation)
    return orderList(data)
}

export async function getOrder(id, { signal } = {}) {
    validateOrderId(id)
    const generation = beginProtectedRead()
    const data = await request(`/ordenes/${encodeURIComponent(id)}`, { signal, auth: true })
    assertAuthGeneration(generation)
    return orderDetail(data, id)
}
