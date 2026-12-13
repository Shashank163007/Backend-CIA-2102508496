import { apiRequest } from './apiClient.js'

export const adminService = {
  async getOverview() {
    const res = await apiRequest('/admin/overview')
    return res.data
  },

  async getProducts(params = {}) {
    const res = await apiRequest('/admin/products', { params })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async createProduct(payload) {
    const res = await apiRequest('/admin/products', {
      method: 'POST',
      body: payload,
    })
    return res.data
  },

  async updateProduct(id, payload) {
    const res = await apiRequest(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data
  },

  async uploadProductImage(productId, file, altText) {
    const formData = new FormData()
    formData.append('image', file)
    formData.append('altText', altText || 'Product image')
    const res = await apiRequest(`/admin/products/${encodeURIComponent(productId)}/images`, {
      method: 'POST',
      body: formData,
      isMultipart: true,
    })
    return res.data
  },

  async deleteProductImage(productId, imageId) {
    await apiRequest(
      `/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
      { method: 'DELETE' }
    )
  },

  async getCategories() {
    const res = await apiRequest('/admin/categories')
    return Array.isArray(res.data) ? res.data : []
  },

  async createCategory(payload) {
    const res = await apiRequest('/admin/categories', {
      method: 'POST',
      body: payload,
    })
    return res.data
  },

  async updateCategory(id, payload) {
    const res = await apiRequest(`/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data
  },

  async getInventory(params = {}) {
    const res = await apiRequest('/admin/inventory', { params })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async adjustInventory(payload) {
    const res = await apiRequest('/admin/inventory/adjust', {
      method: 'POST',
      body: payload,
    })
    return res.data
  },

  async getOrders(params = {}) {
    const res = await apiRequest('/admin/orders', { params })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async getOrderById(id) {
    const res = await apiRequest(`/admin/orders/${encodeURIComponent(id)}`)
    return res.data
  },

  async cancelOrder(id, reason) {
    const res = await apiRequest(`/admin/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: { reason },
    })
    return res.data
  },

  async getShipments(params = {}) {
    const res = await apiRequest('/admin/shipments', { params })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async getShipmentById(id) {
    const res = await apiRequest(`/admin/shipments/${encodeURIComponent(id)}`)
    return res.data
  },

  async updateShipmentStatus(id, payload) {
    const res = await apiRequest(`/admin/shipments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data
  },
}
