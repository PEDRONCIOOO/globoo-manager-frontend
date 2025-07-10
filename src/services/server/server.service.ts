import axios from "axios";
import { cookies } from 'next/headers';

// Versão server-side do serviço de API
export const serverApi = (token?: string) => {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  
  // Verifica se o token foi passado, caso contrário tenta obter do cookie
  const api = axios.create({
    baseURL: `${baseURL}/api`,
    timeout: 120000, // Aumentado para 120 segundos
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    }
  });

  return api;
};

// Função helper para obter token do servidor
export const getServerToken = async () => {
  const cookieStore = await cookies();
  return cookieStore.get('session')?.value;
};