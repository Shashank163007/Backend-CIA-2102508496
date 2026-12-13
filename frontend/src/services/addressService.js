import { apiRequest } from './apiClient.js'

export const addressService = {
  async getAddresses() {
    const res = await apiRequest('/addresses')
    return Array.isArray(res.data) ? res.data : []
  },

  async createAddress(payload) {
    const res = await apiRequest('/addresses', {
      method: 'POST',
      body: payload,
    })
    return res.data
  },

  async updateAddress(id, payload) {
    const res = await apiRequest(`/addresses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data
  },

  async deleteAddress(id) {
    await apiRequest(`/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}
