import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// Função para obter o token de autenticação (SIMPLIFICADA - SEM RENOVAÇÃO)
export async function getAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    // Se o token existe, retorna (sem verificar expiração)
    if (token) {
      return token;
    }

    // Se não tem token, redireciona para login
    console.log('Token não encontrado, redirecionando para login');
    redirect('/auth/login');
    
  } catch (error) {
    console.error('Erro ao obter token de autenticação:', error);
    
    // Se tudo falhar, redirecionar para login
    redirect('/auth/login');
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
