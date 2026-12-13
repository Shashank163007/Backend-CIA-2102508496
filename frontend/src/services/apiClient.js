import { API_BASE_URL } from '../config/env.js'
import { supabase } from '../config/supabase.js'

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = [], requestId = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
  }
}

const DEFAULT_STATUS_MESSAGES = {
  400: 'The request could not be processed. Please check your input.',
  401: 'Your session is missing or expired. Please sign in to continue.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This action conflicts with the current record state. Refresh and try again.',
  422: 'Please review the highlighted fields and correct any validation errors.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'The server encountered an unexpected error. Please try again.',
  503: 'Service is temporarily unavailable. Please try again shortly.',
}

async function getAccessToken() {
  if (!supabase) return null
  try {
    const { data } = await supabase.auth.getSession()
    return data?.session?.access_token || null
  } catch {
    return null
  }
}

function buildQuery(params) {
  if (!params) return ''
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    params,
    body,
    headers = {},
    auth = true,
    isMultipart = false,
    signal,
  } = options

  const url = `${API_BASE_URL}${path}${buildQuery(params)}`
  const requestHeaders = { ...headers }

  if (!isMultipart && body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = await getAccessToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  let response
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: isMultipart ? body : body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError(
      'Unable to reach the Shopsted API server. Verify the backend is running and reachable.',
      { status: 0, code: 'NETWORK_ERROR' }
    )
  }

  if (response.status === 204) {
    return { data: null, meta: null }
  }

  let payload = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const apiErr = payload?.error
    const code = apiErr?.code || `HTTP_${response.status}`
    const message =
      (apiErr?.message && apiErr.message !== code.replaceAll('_', ' ') ? apiErr.message : null) ||
      DEFAULT_STATUS_MESSAGES[response.status] ||
      apiErr?.message ||
      'Request failed.'
    throw new ApiError(message, {
      status: response.status,
      code,
      details: Array.isArray(apiErr?.details) ? apiErr.details : [],
      requestId: payload?.requestId || response.headers.get('X-Request-Id') || null,
    })
  }

  return {
    data: payload?.data ?? payload,
    meta: payload?.meta ?? null,
  }
}
