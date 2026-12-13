import { apiRequest } from './apiClient.js'

export const orderService = {
  async getOrders(params = {}) {
    const res = await apiRequest('/orders', { params })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async getOrderById(id) {
    const res = await apiRequest(`/orders/${encodeURIComponent(id)}`)
    return res.data
  },

  async cancelOrder(id, reason) {
    const res = await apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: { reason },
    })
    return res.data
  },
}
