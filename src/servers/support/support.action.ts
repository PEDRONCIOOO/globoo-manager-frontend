"use server";

import { revalidatePath } from 'next/cache';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { 
  Ticket,
  TicketCompleto,
  RespostaTicket,  
  EstatisticasSistema,  
  RespostaSaude, 
} from '@/types/support/support.type';
import { serverApi } from '@/services/server/server.service';
import { getAuthToken } from '@/lib/auth/auth';

// ==================== TICKETS ====================
// Busca todos os tickets com filtros opcionais
export async function getTickets(filters?: {
  status?: string;
  emailRemetente?: string;
  atendente?: string;
  dataInicio?: string;
  dataFim?: string;
  page?: number;
  limit?: number;
}): Promise<{ tickets: Ticket[]; total: number } | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
    const api = serverApi(token);
    
    // Criar parâmetros de consulta
    const queryParams = new URLSearchParams();
    if (filters) {
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.emailRemetente) queryParams.append('emailRemetente', filters.emailRemetente);
      if (filters.atendente) queryParams.append('atendente', filters.atendente);
      if (filters.dataInicio) queryParams.append('dataInicio', filters.dataInicio);
      if (filters.dataFim) queryParams.append('dataFim', filters.dataFim);
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
    }
    
    const queryString = queryParams.toString();
    const response = await api.get(`/support/tickets${queryString ? `?${queryString}` : ''}`);
    
    if (response.data && response.data.tickets) {
      return {
        tickets: response.data.tickets,
        total: response.data.total || response.data.tickets.length
      };
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar tickets:', error);
    return null;
  }
}

// Busca um ticket específico por ID
export async function getTicketById(ticketId: string): Promise<TicketCompleto | null> {
  try {
    const token = await getAuthToken();
    
    if (!token || !ticketId) {
      return null;
    }
    const api = serverApi(token);
    const response = await api.get(`/support/tickets/${ticketId}`);
    
    if (response.data && response.data.ticket) {
      return response.data.ticket;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar ticket por ID:', error);
    return null;
  }
}

// Cria um novo ticket
export async function createTicket(dadosTicket: {
  assunto: string;
  conteudo: string;
  emailRemetente: string;
  prioridade?: string;
  categoria?: string;
}): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return { error: "Não autorizado - faça login novamente" };
    }
    
    if (!dadosTicket.assunto || !dadosTicket.conteudo || !dadosTicket.emailRemetente) {
      return { error: "Assunto, conteúdo e email do remetente são obrigatórios" };
    }
    
    const api = serverApi(token);
    const response = await api.post('/support/tickets', dadosTicket);
    
    revalidatePath('/pages/support');
    
    return {
      success: true,
      data: response.data,
      message: "Ticket criado com sucesso!"
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

// Atualiza um ticket
export async function updateTicket(ticketId: string, dadosAtualizacao: {
  status?: string;
  atendente?: string;
  prioridade?: string;
  categoria?: string;
}): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return { error: "Não autorizado - faça login novamente" };
    }
    
    if (!ticketId) {
      return { error: "ID do ticket é obrigatório" };
    }
    
    const api = serverApi(token);
    const response = await api.put(`/support/tickets/${ticketId}`, dadosAtualizacao);
    
    revalidatePath('/pages/support');
    revalidatePath(`/pages/support/${ticketId}`);
    
    return {
      success: true,
      data: response.data,
      message: "Ticket atualizado com sucesso!"
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

// Busca logs de um ticket
export async function getTicketLogs(ticketId: string): Promise<Array<{
  id: string;
  mensagem: string;
  tipo: string;
  createdAt: Date;
}> | null> {
  try {
    const token = await getAuthToken();
    if (!token || !ticketId) {
      return null;
    }
    const api = serverApi(token);
    const response = await api.get(`/support/tickets/${ticketId}/logs`);
    
    if (response.data && response.data.logs) {
      return response.data.logs;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar logs do ticket:', error);
    return null;
  }
}

// Busca respostas de um ticket
export async function getTicketRespostas(ticketId: string): Promise<RespostaTicket[] | null> {
  try {
    const token = await getAuthToken();
    if (!token || !ticketId) {
      return null;
    }
    const api = serverApi(token);
    const response = await api.get(`/support/tickets/${ticketId}/responses`);
    
    if (response.data && response.data.respostas) {
      return response.data.respostas;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar respostas do ticket:', error);
    return null;
  }
}

// ==================== RESPOSTAS ====================
// Envia uma resposta para um ticket
export async function enviarResposta(ticketId: string, dadosResposta: {
  conteudo: string;
  remetente: string;
  assuntoResposta?: string;
  anexos?: Array<{
    nome: string;
    conteudoBase64: string;
    tipoConteudo: string;
  }>;
  enviarViaFila?: boolean;
}): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return { error: "Não autorizado - faça login novamente" };
    }
    
    if (!ticketId || !dadosResposta.conteudo || !dadosResposta.remetente) {
      return { error: "Ticket ID, conteúdo e remetente são obrigatórios" };
    }

    // Validações adicionais
    if (dadosResposta.anexos) {
      for (const anexo of dadosResposta.anexos) {
        if (!anexo.nome || !anexo.conteudoBase64 || !anexo.tipoConteudo) {
          return { error: "Dados de anexo inválidos" };
        }
        
        // Verificar tamanho do anexo (base64)
        const sizeInBytes = (anexo.conteudoBase64.length * 3) / 4;
        const maxSizeInMB = 10; // 10MB limite
        if (sizeInBytes > maxSizeInMB * 1024 * 1024) {
          return { error: `Anexo ${anexo.nome} excede o limite de ${maxSizeInMB}MB` };
        }
      }
    }

    // Validar formato do email do remetente
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(dadosResposta.remetente)) {
      return { error: "Email do remetente inválido" };
    }

    // Validar UUID do ticket
    const isValidTicketId = await isValidUUID(ticketId);
    if (!isValidTicketId) {
      return { error: "ID do ticket inválido" };
    }
    
    const api = serverApi(token);
    
    // Log para debug
    console.log('Enviando resposta para ticket:', ticketId);
    console.log('Dados da resposta:', {
      ...dadosResposta,
      anexos: dadosResposta.anexos?.map(a => ({ 
        nome: a.nome, 
        tipoConteudo: a.tipoConteudo,
        tamanho: (a.conteudoBase64.length * 3) / 4 
      }))
    });
    
    const response = await api.post(`/support/tickets/${ticketId}/responses`, dadosResposta);
    
    revalidatePath('/pages/support');
    revalidatePath(`/pages/support/${ticketId}`);
    
    return {
      success: true,
      data: response.data,
      message: "Resposta enviada com sucesso!"
    };  } catch (error: unknown) {
    // Definir interface para erro de API
    interface ApiError {
      message?: string;
      status?: number;
      response?: {
        data?: {
          message?: string;
        };
        status?: number;
      };
      config?: {
        url?: string;
      };
    }
    
    // Type guard para verificar se é um erro de API
    const isApiError = (err: unknown): err is ApiError => {
      return typeof err === 'object' && err !== null;
    };
    
    const apiError = isApiError(error) ? error : {};
    
    // Log detalhado do erro
    console.error('Erro detalhado ao enviar resposta:', {
      ticketId,
      error: apiError.message || 'Erro desconhecido',
      status: apiError.status,
      response: apiError.response?.data,
      config: apiError.config?.url,
      dadosResposta: {
        ...dadosResposta,
        conteudo: dadosResposta.conteudo.substring(0, 100) + '...',
        anexos: dadosResposta.anexos?.length || 0
      }
    });
    
    // Tratamento específico para diferentes tipos de erro 500
    if (apiError.response?.data?.message) {
      return { error: `Erro do servidor: ${apiError.response.data.message}` };
    }
    
    if (apiError.response?.status === 500) {
      return { error: "Erro interno do servidor. Verifique os logs do backend para mais detalhes." };
    }
    
    return { error: handleApiError(error) };
  }
}

// ==================== SINCRONIZAÇÃO ====================
// Força sincronização de emails
export async function forceSyncEmails(completa: boolean = false): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    const api = serverApi(token);
    const response = await api.post('/support/sync', { completa });
    
    revalidatePath('/pages/support');
    
    return {
      success: true,
      data: response.data,
      message: "Sincronização iniciada com sucesso!"
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

// ==================== ESTATÍSTICAS ====================
// Busca estatísticas gerais do sistema
export async function getEstatisticasSistema(): Promise<EstatisticasSistema | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
    const api = serverApi(token);
    const response = await api.get('/support/statistics');
    
    if (response.data) {
      return response.data;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return null;
  }
}

// ==================== SISTEMA ====================
// Verifica saúde do sistema
export async function getSystemHealth(): Promise<RespostaSaude | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
    const api = serverApi(token);
    const response = await api.get('/support/health');
    
    if (response.data) {
      return response.data;
    }
    return null;
  } catch (error) {
    console.error('Erro ao verificar saúde do sistema:', error);
    return null;
  }
}

// ==================== UTILITÁRIOS ====================
// Formata data para o formato esperado pela API
export async function formatDateForApi(date: Date): Promise<string> {
  return date.toISOString();
}

// Valida UUID
export async function isValidUUID(uuid: string): Promise<boolean> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}