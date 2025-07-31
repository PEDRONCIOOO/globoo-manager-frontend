import { cookies } from 'next/headers';

// Função para obter o token de autenticação 
export async function getAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    
    // Primeiro tenta 'session', depois 'refreshToken'
    let sessionCookie = cookieStore.get('session');
    if (!sessionCookie) {
      sessionCookie = cookieStore.get('refreshToken');
    }
    
    if (sessionCookie?.value) {
      return sessionCookie.value;
    }
    
    return null;
    
  } catch (error) {
    console.error('Erro ao obter token de autenticação:', error);
    return null;
  }
}

// Função para obter os headers de autenticação
export function getAuthHeaders(token: string | null) {
  if (!token) return { 'Content-Type': 'application/json' };
  
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}
