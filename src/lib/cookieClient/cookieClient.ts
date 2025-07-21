import { getCookie, deleteCookie as deleteCookieNext, setCookie as setCookieNext } from 'cookies-next';
import { api } from '@/services/client/client.service';

// Exportar as funções de cookies para uso em outros módulos
export { deleteCookieNext as deleteCookie, setCookieNext as setCookie };

export function getCookieClient(): string | null {
  // Obtém o cookie pelo nome
  const token = getCookie("session");
  
  // Retorna o valor do cookie ou null se não existir
  return (typeof token === 'string' ? token : null);
}

export function getRefreshTokenClient(): string | null {
  // Obtém o refresh token do cookie
  const refreshToken = getCookie("refreshToken");
  
  return (typeof refreshToken === 'string' ? refreshToken : null);
}

// Função para renovar token automaticamente
async function tryRefreshToken(): Promise<boolean> {
  try {
    const refreshToken = getRefreshTokenClient();
    
    if (!refreshToken) {
      return false;
    }

    const response = await api.post('/auth/refresh', {
      refreshToken
    });    if (response.data.token && response.data.refreshToken) {
      // Atualizar cookies com novos tokens 
      setCookieNext("session", response.data.token, {
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });

      setCookieNext("refreshToken", response.data.refreshToken, {
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });

      // Atualizar dados do usuário 
      setCookieNext("user", JSON.stringify(response.data.user), {
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });

      return true;
    }

    return false;
  } catch (error) {
    console.error('Erro ao renovar token:', error);
    return false;
  }
}

// Função para validar token no cliente
export async function validateTokenClient(): Promise<boolean> {
  const token = getCookieClient();
  
  if (!token) return false;
  
  // Tenta fazer uma requisição para verificar se o token é válido
  try {
    await api.get('/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    // Se a requisição foi bem-sucedida, o token é válido
    return true;
  } catch (error: unknown) {
    console.error('Token inválido no cliente:', error);
    
    // Verificar se é erro de token expirado
    if (error && typeof error === 'object' && 'response' in error) {      const axiosError = error as { response?: { status?: number; data?: { code?: string } } };
      
      // Se for token expirado, tentar renovar
      if (axiosError.response?.status === 401 && 
          axiosError.response?.data?.code === 'TOKEN_EXPIRED') {
        
        console.log('Token expirado, tentando renovar...');
        const refreshSuccess = await tryRefreshToken();
        
        if (refreshSuccess) {
          console.log('Token renovado com sucesso');
          return true;
        }
      }
    }
      // Remove os cookies inválidos
    deleteCookieNext('session');
    deleteCookieNext('refreshToken');
    deleteCookieNext('user');
    return false;
  }
}

// Função para logout completo
export function logoutClient() {
  try {    
    deleteCookieNext('session');
    deleteCookieNext('refreshToken');
    deleteCookieNext('user');
    // Força o redirecionamento sem cache
    window.location.replace('/auth/login');
  } catch (error) {
    console.error("Erro durante o logout:", error);
    // Tentativa alternativa de redirecionamento
    window.location.href = '/auth/login';
  }
}