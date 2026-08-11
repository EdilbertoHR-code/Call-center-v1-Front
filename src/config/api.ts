import axios from 'axios';

declare global {
  interface Window {
    Clerk?: {
      session?: {
        getToken: () => Promise<string | null>;
      };
    };
  }
}

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';


const headersConfig: Record<string, string> = {
  'Content-Type': 'application/json',
};

if (baseURL.includes('ngrok')) {
  headersConfig['ngrok-skip-browser-warning'] = 'true';
}

export const api = axios.create({
  baseURL,
  headers: headersConfig,
  timeout: 30000, 
});


api.interceptors.request.use(
  async (config) => {
    if (typeof window !== 'undefined' && window.Clerk?.session) {
      try {
        const token = await window.Clerk.session.getToken();
        
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error("Error obteniendo token:", error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);


api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('⚠️ Sesión expirada o no autorizada');
    }
    console.error('🚨 Error en API:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);