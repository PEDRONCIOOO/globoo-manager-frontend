"use server";
 
import { revalidatePath } from 'next/cache';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import {
  Ticket,
  TicketCompleto,
  RespostaTicket,
  EstatisticasSistema,
  EstatisticasDiarias,
  EstatisticasHistoricas,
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
}): Promise<{ tickets: Ticket[]; total: number, itensPorPagina: number, pagina: number, totalPaginas: number } | null> {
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
        total: response.data.total || response.data.tickets.length,
        itensPorPagina: response.data.itensPorPagina || 10,
        pagina: response.data.pagina || 1,
        totalPaginas: response.data.totalPaginas || Math.ceil(response.data.total / (response.data.itensPorPagina || 10))
      };
    }
    return null;
  } catch {
    return {
      tickets: [],
      total: 0,
      itensPorPagina: 10,
      pagina: 1,
      totalPaginas: 0
    };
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
    };
  } catch (error) {
    // Log detalhado do erro
    console.error('Erro detalhado ao enviar resposta:', {
      ticketId,
      dadosResposta: {
        ...dadosResposta,
        conteudo: dadosResposta.conteudo.substring(0, 100) + '...',
        anexos: dadosResposta.anexos?.length || 0
      }
    });
 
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
// Busca estatísticas consolidadas do sistema
export async function getEstatisticas(dias: number = 7): Promise<EstatisticasSistema | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
    const api = serverApi(token);
 
    const response = await api.get(`/support/statistics?dias=${dias}`);
    if (response.data) {
      return response.data;
    }
    return null;
  } catch {
    // Retornar estatísticas vazias em caso de erro para não quebrar o frontend
    return {
      tickets: {
        total: 0,
        abertos: 0,
        em_andamento: 0,
        resolvidos: 0,
        fechados: 0,
        porStatus: {
          aberto: 0,
          em_andamento: 0,
          aguardando_usuario: 0,
          pendente: 0,
          resolvido: 0,
          fechado: 0,
          respondido: 0,
        },
      },
      respostas: {
        total: 0,
        enviadas: 0,
        falhadas: 0,
        pendentes: 0,
      },
      filas: {
        emailProcessing: { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: 0 },
        responseSending: { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: 0 },
        emailSync: { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: 0 },
      },
      periodo: `Últimos ${dias} dias`,
      consultadoEm: new Date().toISOString(),
    };
  }
}
 
// Busca estatísticas diárias do suporte
export async function getEstatisticasDiarias(data?: string): Promise<EstatisticasDiarias | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
    const api = serverApi(token);
 
    // Criar parâmetros de consulta
    const queryString = data ? `?data=${data}` : '';
    const response = await api.get(`/support/statistics/daily${queryString}`);
   
    if (response.data) {
      return response.data;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas diárias:', error);
   
    // Retornar estatísticas vazias em caso de erro
    const dataAtual = data || new Date().toISOString().split('T')[0];
    return {
      data: dataAtual,
      recebidos: 0,
      abertos: 0,
      emAndamento: 0,
      respondidos: 0,
      resolvidos: 0,
      fechados: 0,
      tempoMedioResposta: null,
      ticketsComAnexos: 0,
      respostasEnviadas: 0,
      porIdioma: {},
      porAtendente: {},
    };
  }
}
 
// Busca estatísticas históricas (múltiplos dias)
export async function getEstatisticasHistoricas(dias: number = 7): Promise<EstatisticasHistoricas | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }
 
    // Validar parâmetro
    if (dias < 1 || dias > 30) {
      console.error('Número de dias deve estar entre 1 e 30');
      return null;
    }
 
    const api = serverApi(token);
    const response = await api.get(`/support/statistics/historical?dias=${dias}`);
   
    if (response.data) {
      return response.data;
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas históricas:', error);
   
    // Retornar estatísticas vazias em caso de erro
    const hoje = new Date().toISOString().split('T')[0];
    const dataInicio = new Date(Date.now() - (dias - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
   
    return {
      periodo: {
        dias,
        dataInicio,
        dataFim: hoje,
      },
      totais: {
        recebidos: 0,
        respondidos: 0,
        resolvidos: 0,
        fechados: 0,
        respostasEnviadas: 0,
      },
      estatisticasPorDia: [],
      consultadoEm: new Date().toISOString(),
    };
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