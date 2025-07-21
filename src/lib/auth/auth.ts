import { cookies } from 'next/headers';

// Função para obter o token de autenticação (SIMPLIFICADA - SEM RENOVAÇÃO)
export async function getAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    // Se o token existe, retorna (sem verificar expiração)
    if (token) {
      return token;
    }

    // Se não tem token, apenas retorna null (NÃO faz redirect em server components)
    console.log('Token não encontrado na função getAuthToken');
    return null;
    
  } catch (error) {
    console.error('Erro ao obter token de autenticação:', error);
    
    // Se tudo falhar, retorna null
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
