"use server";

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api } from '@/services/client/client.service';
import { handleApiError } from '@/lib/errorHandler/errorHandler';

// Interface para a resposta de login
interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}
export async function handleLogin(formdata: FormData) {
  const email = formdata.get("email") as string;
  const password = formdata.get("password") as string;

  // Validações de entrada
  if (!email || !password) {
    return { error: "Email e senha são obrigatórios" };
  }

  if (!email.includes('@')) {
    return { error: "Email inválido" };
  }

  if (password.length < 3) {
    return { error: "Senha deve ter pelo menos 3 caracteres" };
  }

  try {
    const response = await api.post<LoginResponse>('/auth', {
      email,
      password        
    });    if (!response.data.token || !response.data.refreshToken) {      
      return { error: "Tokens não recebidos do servidor" };
    }

    // Configurações de cookie mais seguras
    const accessTokenTime = 60 * 15; // 15 minutos em segundos
    const refreshTokenTime = 60 * 60 * 24 * 7; // 7 dias em segundos
    const cookieStorage = await cookies();

    // Token de acesso (15 minutos)
    cookieStorage.set("session", response.data.token, {
      maxAge: accessTokenTime,
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    });

    // Refresh token (7 dias)
    cookieStorage.set("refreshToken", response.data.refreshToken, {
      maxAge: refreshTokenTime,
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    });

    // Armazenar dados do usuário (7 dias)
    cookieStorage.set("user", JSON.stringify({
      id: response.data.user.id,
      name: response.data.user.name,
      email: response.data.user.email,
      role: response.data.user.role
    }), {
      maxAge: refreshTokenTime,
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    });

    return { success: true };

  } catch(err) {
    return { error: handleApiError(err) };
  }
}

export async function handleLogout() {
  try {
    const cookieStorage = await cookies();
    cookieStorage.delete('session');
    cookieStorage.delete('refreshToken');
    cookieStorage.delete('user');
    
    redirect('/auth/login');
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
  }
}