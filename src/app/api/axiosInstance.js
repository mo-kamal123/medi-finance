import { toast } from '../../shared/lib/toast';
import { FORBIDDEN_MESSAGE } from '../../shared/lib/http-messages';
import axios from 'axios';
import { store } from '../store/store';
import { clearCredentials } from '../../features/auth/store/auth-slice';

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let redirectingToLogin = false;

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = /\/Auth\/login\/?$/i.test(error.config?.url || '');

    if (error.response?.status === 403) {
      error.message = FORBIDDEN_MESSAGE;
      toast.error(FORBIDDEN_MESSAGE);
    }
    // Only an expired/invalid session clears credentials. A denied operation
    // leaves the current session and company unchanged.
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      store.dispatch(clearCredentials());

      if (
        !redirectingToLogin &&
        !/^\/auth(?:\/|$)/.test(window.location.pathname)
      ) {
        redirectingToLogin = true;
        window.location.replace('/auth?sessionExpired=1');
      }
    }

    return Promise.reject(error);
  }
);
