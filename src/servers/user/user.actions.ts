"use server";

import { cookies } from 'next/headers';
import { serverApi } from '@/services/server/server.service';
import { getAuthToken } from '@/lib/auth/auth';

// Interface para os dados do usuário
export interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

// Interface para resposta da API
interface UserApiResponse {
  success: boolean;
  user: UserData;
  permissions: string[];
}

// Função para obter dados do usuário logado
export async function getCurrentUser(): Promise<UserData | null> {
  try {
    // Primeiro tenta buscar dos cookies (mais rápido)
    const cookieStorage = await cookies();
    const userCookie = cookieStorage.get('user')?.value;
    
    if (userCookie) {
      try {
        const userData = JSON.parse(userCookie);
        if (userData.email) {
          return userData;
        }
      } catch (error) {
        console.warn('Erro ao parsear dados do usuário do cookie:', error);
      }
    }    // Se não encontrou nos cookies, busca da API
    const token = await getAuthToken();
    if (!token) {
      return null;
    }

    const api = serverApi(token);
    const response = await api.get<UserApiResponse>('/me');

    if (response.data && response.data.success && response.data.user) {
      return response.data.user;
    }

    return null;
  } catch (error) {
    console.error('Erro ao buscar dados do usuário:', error);
    return null;
  }
}

// Função para obter o email do usuário logado (para usar como atendente)
export async function getCurrentUserEmail(): Promise<string | null> {
  try {
    const user = await getCurrentUser();
    return user?.email || null;
  } catch (error) {
    console.error('Erro ao buscar email do usuário:', error);
    return null;
  }
}

// Função para verificar se o usuário tem uma permissão específica
export async function checkUserPermission(permission: string): Promise<boolean> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return false;
    }    const api = serverApi(token);
    const response = await api.get<UserApiResponse>('/me');

    if (response.data && response.data.success && response.data.permissions) {
      return response.data.permissions.includes(permission);
    }

    return false;
  } catch (error) {
    console.error('Erro ao verificar permissão do usuário:', error);
    return false;
  }
}
