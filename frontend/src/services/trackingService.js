import { apiRequest } from './apiClient.js'

export const trackingService = {
  async trackById(trackingId) {
    const res = await apiRequest(`/track/${encodeURIComponent(trackingId.trim())}`, {
      auth: false,
    })
    return res.data
  },
}
