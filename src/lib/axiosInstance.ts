import axios, { InternalAxiosRequestConfig, AxiosError } from 'axios';
import Cookies from 'js-cookie';
import { getApiBaseUrl } from './constants';

export const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// Request Interceptor: Attach Access Token & Normalize URL
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    let baseUrl = getApiBaseUrl();
    if (baseUrl && !baseUrl.endsWith('/')) {
      baseUrl = `${baseUrl}/`;
    }
    config.baseURL = baseUrl;

    if (config.url) {
      if (config.url.startsWith('/api/v1/')) {
        config.url = config.url.replace('/api/v1/', '');
      } else if (config.url.startsWith('api/v1/')) {
        config.url = config.url.replace('api/v1/', '');
      } else if (config.url.startsWith('/')) {
        config.url = config.url.substring(1);
      }
    }

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken') || Cookies.get('accessToken')
        : null;

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log(`[AXIOS OUTGOING REQUEST] ${config.method?.toUpperCase()} -> ${config.baseURL}${config.url}`, config.data || '');
    return config;
  },
  (error) => {
    console.error('[AXIOS REQUEST ERROR]', error);
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Token Refresh on 401
axiosInstance.interceptors.response.use(
  (response) => {
    console.log(`[AXIOS INCOMING RESPONSE] ${response.status} <- ${response.config.url}`, response.data);
    return response;
  },
  async (error: AxiosError) => {
    console.error(`[AXIOS RESPONSE ERROR] ${error.response?.status || 'NETWORK ERROR'} <- ${error.config?.url}`, error.response?.data || error.message);
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh-token')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return axiosInstance(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${getApiBaseUrl()}/auth/refresh-token`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = data?.data?.accessToken;

        if (newAccessToken) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('accessToken', newAccessToken);
            Cookies.set('accessToken', newAccessToken, { expires: 1 });
          }

          axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }

          processQueue(null, newAccessToken);
          return axiosInstance(originalRequest);
        } else {
          throw new Error('Refresh token request failed');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          Cookies.remove('accessToken');
          if (window.location.pathname !== '/auth/login') {
            window.location.href = '/auth/login';
          }
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
