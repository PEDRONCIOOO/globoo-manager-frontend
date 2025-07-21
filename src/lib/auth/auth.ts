import { cookies } from 'next/headers';

// Função para obter o token de autenticação (SIMPLIFICADA - SEM RENOVAÇÃO)
export async function getAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    
    if (sessionCookie?.value) {
      return sessionCookie.value;
    }

    // Log para debug
    console.log('Token não encontrado - cookies disponíveis:', cookieStore.getAll().map(c => c.name));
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
