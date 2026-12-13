import { apiRequest } from './apiClient.js'

export const profileService = {
  async getMe() {
    const res = await apiRequest('/me')
    return res.data
  },

  async updateMe(payload) {
    const res = await apiRequest('/me', {
      method: 'PATCH',
      body: payload,
    })
    return res.data
  },
}
