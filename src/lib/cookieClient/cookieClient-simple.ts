import { getCookie, deleteCookie } from 'cookies-next';
import { api } from '@/services/client/client.service';

export function getCookieClient() {
  const token = getCookie("session");
  return token || null;
}

// Função para validar token no cliente
export async function validateTokenClient(): Promise<boolean> {
  const token = getCookieClient();
  
  if (!token) return false;
  
  try {
    await api.get('/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    return true;
  } catch (error: unknown) {
    console.error('Token inválido no cliente:', error);
    
    // Se der erro 401, limpar cookies e redirecionar
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as { response?: { status?: number } };
      
      if (axiosError.response?.status === 401) {
        deleteCookie('session');
        deleteCookie('user');
        
        if (typeof window !== 'undefined') {
          window.location.href = '/auth/login';
        }
      }
    }
    
    return false;
  }
}

// Função para logout completo
export function logoutClient() {
  try {    
    deleteCookie('session');
    deleteCookie('user');
    window.location.replace('/auth/login');
  } catch (error) {
    console.error("Erro durante o logout:", error);
    window.location.href = '/auth/login';
  }
}
