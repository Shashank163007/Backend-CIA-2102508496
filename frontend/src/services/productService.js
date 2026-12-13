import { apiRequest } from './apiClient.js'

export const productService = {
  async getCategories() {
    const res = await apiRequest('/categories', { auth: false })
    return Array.isArray(res.data) ? res.data : []
  },

  async getProducts(params = {}) {
    const res = await apiRequest('/products', { params, auth: false })
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0 },
    }
  },

  async getProductBySlug(slug) {
    const res = await apiRequest(`/products/${encodeURIComponent(slug)}`, { auth: false })
    return res.data
  },
}
