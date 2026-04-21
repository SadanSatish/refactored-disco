import axios from 'axios';

const TIMEOUT_QUICK = 10000;     // Auth, simple fetches
const TIMEOUT_NORMAL = 10000;    // Dashboard, lists
const TIMEOUT_AI = 30000;        // AI generation

const api = axios.create({
  baseURL: '/api',
  timeout: TIMEOUT_NORMAL,
  headers: { 'Content-Type': 'application/json' },
});

// Smart timeout based on endpoint
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sy_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  
  // Set timeout based on endpoint
  if (config.url.includes('/generate') || config.url.includes('/notes') || config.url.includes('/quiz') || config.url.includes('/practice')) {
    config.timeout = TIMEOUT_AI;
  } else if (config.url.includes('/auth')) {
    config.timeout = TIMEOUT_QUICK;
  }
  
  return config;
});

// Retry logic: exponential backoff for transient errors
let retryCount = {};
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const config = err.config;
    const key = `${config.method}_${config.url}`;
    retryCount[key] = (retryCount[key] || 0) + 1;
    const maxRetries = 3;

    // Retry on: 5xx, timeout, rate limit (429), connection errors
    const shouldRetry = 
      (err.response?.status >= 500 && err.response?.status < 600) ||
      err.response?.status === 429 ||
      err.code === 'ECONNABORTED' ||
      err.code === 'ECONNREFUSED' ||
      err.message.includes('timeout');

    if (shouldRetry && retryCount[key] <= maxRetries) {
      const delay = Math.pow(2, retryCount[key] - 1) * 1000; // 1s, 2s, 4s
      return new Promise(resolve => 
        setTimeout(() => api.request(config).then(resolve), delay)
      );
    }

    // Clear retry count on final failure
    delete retryCount[key];

    // Handle 401
    if (err.response?.status === 401) {
      localStorage.removeItem('sy_token');
      localStorage.removeItem('sy_user');
      window.location.href = '/login';
    }

    const message =
      err.response?.data?.message ||
      (err.message?.includes('timeout') ? 'Request timeout — server taking too long' : null) ||
      err.message ||
      'Something went wrong';
    
    return Promise.reject(new Error(message));
  }
);

export default api;
