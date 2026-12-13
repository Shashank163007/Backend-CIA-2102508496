import { apiRequest } from './apiClient.js'

export const cartService = {
  async getCart() {
    const res = await apiRequest('/cart')
    return res.data
  },

  async addItem(productId, quantity = 1) {
    const res = await apiRequest('/cart/items', {
      method: 'POST',
      body: { productId, quantity },
    })
    return res.data
  },

  async updateItem(itemId, quantity) {
    const res = await apiRequest(`/cart/items/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: { quantity },
    })
    return res.data
  },

  async removeItem(itemId) {
    await apiRequest(`/cart/items/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    })
  },
}
