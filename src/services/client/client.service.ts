import axios from "axios";

// Usar variável de ambiente ou fallback
const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
    baseURL: `${baseURL}/api`, 
    timeout: 120000, // Aumentado para 120 segundos
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para adicionar token automaticamente
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = document.cookie
      .split('; ')
      .find(row => row.startsWith('session='))
      ?.split('=')[1];
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Interceptor para lidar com erros
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    console.error('API Error:', error);
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      // Verificar se é erro de token expirado
      if (error.response?.data?.code === 'TOKEN_EXPIRED') {
        console.log('Token expirado, tentando renovar...');
        
        // Tentar renovar o token
        const refreshToken = document.cookie
          .split('; ')
          .find(row => row.startsWith('refreshToken='))
          ?.split('=')[1];
            if (refreshToken) {
          try {
            // Usar uma nova instância do axios para evitar interceptor circular
            const refreshResponse = await axios.create({
              baseURL: `${baseURL}/api`,
              timeout: 30000
            }).post('/auth/refresh', {
              refreshToken
            });
              if (refreshResponse.data.token) {
                
              // Atualizar cookies com novos tokens             
              document.cookie = `session=${refreshResponse.data.token}; path=/; secure=${process.env.NODE_ENV === 'production'}; samesite=lax`;
              document.cookie = `refreshToken=${refreshResponse.data.refreshToken}; path=/; secure=${process.env.NODE_ENV === 'production'}; samesite=lax`;
              document.cookie = `user=${JSON.stringify(refreshResponse.data.user)}; path=/; secure=${process.env.NODE_ENV === 'production'}; samesite=lax`;
              
              // Refazer a requisição original com o novo token
              originalRequest.headers.Authorization = `Bearer ${refreshResponse.data.token}`;
              return api(originalRequest);
            }
          } catch (refreshError) {
            console.error('Erro ao renovar token:', refreshError);
          }
        }
      }
      
      // Se chegou aqui, não foi possível renovar o token
      if (typeof window !== 'undefined') {
        document.cookie = 'session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'refreshToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        window.location.href = '/auth/login';
      }
    }
    
    return Promise.reject(error);
  }
);