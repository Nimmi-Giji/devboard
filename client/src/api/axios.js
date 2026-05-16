import axios from 'axios'

// All API calls go through this instance
const api = axios.create({
  baseURL: 'http://localhost:4000/api/v1',
  withCredentials: true,   // send the refreshToken cookie on every request
})

// Request interceptor
// Attach the access token to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor
// If we get a 401, try to refresh the token once, then retry
let isRefreshing = false
let failedQueue  = []   // requests that arrived while refresh was in flight

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else       prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,   // 2xx - pass through unchanged

  async (error) => {
    const originalRequest = error.config

    // Only intercept 401s that haven't already been retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Another refresh is already in flight; queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post(
          'http://localhost:4000/api/v1/auth/refresh',
          {},
          { withCredentials: true }   // sends the HttpOnly refresh cookie
        )

        const newToken = data.data.accessToken
        localStorage.setItem('accessToken', newToken)

        processQueue(null, newToken)

        // Retry the original request with the new token
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        // Refresh failed => clear everything and send user to login
        localStorage.removeItem('accessToken')
        const onAuthPage = ['/login', '/register'].includes(window.location.pathname)
        if (!onAuthPage) {
        window.location.href = '/login'
        }
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api