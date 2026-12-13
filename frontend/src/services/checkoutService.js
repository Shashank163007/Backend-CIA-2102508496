import { apiRequest } from './apiClient.js'

export const checkoutService = {
  async getQuote({ addressId, deliveryType }) {
    const res = await apiRequest('/checkout/quote', {
      method: 'POST',
      body: { addressId, deliveryType },
    })
    return res.data
  },

  async placeOrder({ addressId, deliveryType, paymentMethod = 'cod', expectedTotalPaise, idempotencyKey }) {
    const headers = {}
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey
    }
    const body = { addressId, deliveryType, paymentMethod }
    if (typeof expectedTotalPaise === 'number') {
      body.expectedTotalPaise = expectedTotalPaise
    }
    const res = await apiRequest('/orders', {
      method: 'POST',
      headers,
      body,
    })
    return res.data
  },
}
