"use server";

import { api } from '@/services/client/client.service';
import { getAuthToken, getAuthHeaders } from '@/lib/auth/auth';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { AxiosError } from 'axios';
import { 
  TimeSheet, 
  CreateTimeSheetDTO, 
  UpdateTimeSheetDTO, 
  TimeSheetFilters,
  TimeSheetResponse 
} from '@/types/timeSheet/timeSheet.type';
import { timeSheetCache } from '@/lib/timeSheet/cache/timeSheetCache';

// Extrai dados de TimeSheet da resposta da API, lidando com diferentes formatos
// que o backend pode retornar (logs, timeSheets, etc.)
function extractTimeSheetData(responseData: TimeSheetResponse): TimeSheet[] | TimeSheet | null {
  if (!responseData || !responseData.success) {
    return null;
  }
  
  // Para arrays (múltiplos registros)
  if (Array.isArray(responseData.TimeSheet)) return responseData.TimeSheet;
  if (Array.isArray(responseData.timeSheets)) return responseData.timeSheets;
  if (Array.isArray(responseData.logs)) return responseData.logs;
  
  // Para objetos únicos
  if (responseData.log) return responseData.log;
  if (responseData.timeSheet) return responseData.timeSheet;
  if (responseData.TimeSheet && !Array.isArray(responseData.TimeSheet)) return responseData.TimeSheet;
  
  return null;
}


// Busca todos os registros de ponto com filtragem opcional
export async function getTimeSheets(filters?: TimeSheetFilters): Promise<TimeSheet[]> {
  try {
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      console.error('Token de autenticação não encontrado');
      return [];
    }    // Gera uma chave única para o cache baseada nos filtros
    const cacheKey = `all-timesheets-${JSON.stringify(filters || {})}`;
    
    // OTIMIZAÇÃO: Cache específico para dados de hoje
    const today = new Date().toISOString().split('T')[0];
    const isToday = filters?.startDate === today && filters?.endDate === today;
    
    if (isToday) {
      const cachedToday = timeSheetCache.getTodayTimeSheets() as TimeSheet[] | null;
      if (cachedToday) return cachedToday;
    } else {
      const cached = timeSheetCache.get<TimeSheet[]>(cacheKey);
      if (cached) return cached;
    }

    // Construir parâmetros de consulta
    const queryParams = new URLSearchParams();
    
    // Adiciona filtros aos parâmetros de consulta, se fornecidos
    if (filters) {
      if (filters.workerId) queryParams.append('workerId', filters.workerId);
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (filters.isAbsent !== undefined) queryParams.append('isAbsent', String(filters.isAbsent));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
      if (filters.page) queryParams.append('page', String(filters.page));
    }
    
    // Converte os parâmetros de consulta para uma string
    const queryString = queryParams.toString();
    // Usando a rota correta conforme definida no backend 
    const url = `/timeSheets${queryString ? `?${queryString}` : ''}`;
    
    // Faz a requisição GET para buscar os registros de ponto
    const response = await api.get<TimeSheetResponse>(url, {
      headers: getAuthHeaders(token)
    });

    // Extrai os dados de TimeSheet da resposta
    const timeSheets = extractTimeSheetData(response.data);
      // Verifica se a resposta contém um array de registros
    if (Array.isArray(timeSheets)) {
      // OTIMIZAÇÃO: Cache específico para dados de hoje
      if (isToday) {
        timeSheetCache.setTodayTimeSheets(timeSheets);
      } else {
        timeSheetCache.set(cacheKey, timeSheets);
      }
      
      // Se for busca por worker, salva também no cache específico
      if (filters?.workerId) {
        timeSheetCache.setWorkerTimeSheets(filters.workerId, timeSheets);
      }
      return timeSheets;
    }
    
    // Se a resposta contiver um único registro, retorna como um array
    console.error('Resposta da API não contém registros válidos:', response.data);
    return [];
  } catch (error) {
    console.error('Erro na API ao buscar registros de ponto:', error);
    return [];
  }
}


// Busca um registro de ponto pelo ID
export async function getTimeSheetById(id: string): Promise<TimeSheet | null> {
  try {
    if (!id) {
      console.error('ID não fornecido para buscar registro de ponto');
      return null;
    }
    
    // Tenta obter do cache
    const cacheKey = `timesheet-${id}`;
    const cached = timeSheetCache.get<TimeSheet>(cacheKey);
    if (cached) return cached;

    // Obtém o token de autenticação
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      console.error('Token de autenticação não encontrado');
      return null;
    }
    
    // O backend utiliza /timeSheets/:id 
    const response = await api.get<TimeSheetResponse>(`/timeSheets/${id}`, {
      headers: getAuthHeaders(token)
    });

    // Extrai os dados de TimeSheet da resposta
    const timeSheet = extractTimeSheetData(response.data);
    
    // Verifica se a resposta contém um único registro
    if (timeSheet && !Array.isArray(timeSheet)) {
      timeSheetCache.set(cacheKey, timeSheet);
      return timeSheet;
    }
    
    // Se a resposta não contiver um registro válido, retorna null
    console.error('Resposta da API não contém registro válido:', response.data);
    return null;
  } catch (error) {
    console.error('Erro na API ao buscar registro de ponto por ID:', error);
    return null;
  }
}


// Cria um novo registro de ponto
export async function handleCreateTimeSheet(timeSheetData: CreateTimeSheetDTO): Promise<ApiResponse & { timeSheet?: TimeSheet }> {
  try {
    // Validação básica dos dados conforme backend exige
    if (!timeSheetData.workerId) {
      return { error: "ID do funcionário é obrigatório" };
    }
    
    // Verifica se a data é válida
    if (!timeSheetData.date) {
      return { error: "Data é obrigatória" };
    }
    
    // Verifica se o horário de entrada ou ausência foi informado
    if (!timeSheetData.entryTime && !timeSheetData.isAbsent) {
      return { error: "Horário de entrada ou indicação de ausência é obrigatório" };
    }
    
    // Obtém o token de autenticação
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      return { error: "Usuário não autenticado" };
    }
    
    // Faz a requisição POST para criar o registro de ponto
    const response = await api.post<TimeSheetResponse>('/timeSheets', timeSheetData, {
      headers: getAuthHeaders(token)
    });    // Extrai os dados de TimeSheet da resposta
    if (response.data && response.data.success) {
      const newTimeSheet = extractTimeSheetData(response.data);
      
      // Invalida cache relacionado ao worker e geral
      timeSheetCache.invalidateWorker(timeSheetData.workerId);
      timeSheetCache.invalidate('all-timesheets');
      
      if (newTimeSheet && !Array.isArray(newTimeSheet)) {
        timeSheetCache.set(`timesheet-${(newTimeSheet as TimeSheet).id}`, newTimeSheet);
        return { 
          success: true, 
          timeSheet: newTimeSheet 
        };
      }
      return { success: true };
    }
    
    // Se chegou aqui é porque o backend retornou success: false
    return { 
      error: response.data.error || response.data.message || "Falha ao criar registro de ponto" 
    };
  } catch (error) {
    // Tratamento especial para conflitos (registro duplicado)
    if ((error as AxiosError)?.response?.status === 409) {
      return { error: "Já existe um registro para este funcionário nesta data" };
    }
    
    // Tratamento genérico de erro
    return { error: handleApiError(error) };
  }
}



// Atualiza um registro de ponto existente
export async function handleUpdateTimeSheet(id: string, timeSheetData: UpdateTimeSheetDTO): Promise<ApiResponse & { timeSheet?: TimeSheet }> {
  try {
    if (!id) {
      return { error: "ID é obrigatório para atualização" };
    }
    
    // Validação básica dos dados conforme backend exige
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      return { error: "Usuário não autenticado" };
    }
    
    // Faz a requisição PUT para atualizar o registro de ponto
    const response = await api.put<TimeSheetResponse>(`/timeSheets/${id}`, timeSheetData, {
      headers: getAuthHeaders(token)
    });

    // Extrai os dados de TimeSheet da resposta
    if (response.data && response.data.success) {
      const updatedTimeSheet = extractTimeSheetData(response.data);
      
      // Invalida cache relacionado ao worker e geral
      if (timeSheetData.workerId) {
        timeSheetCache.invalidateWorker(timeSheetData.workerId);
      }
      // Invalida cache geral e específico do registro atualizado
      timeSheetCache.invalidate('all-timesheets');
      timeSheetCache.invalidate(`timesheet-${id}`);
      if (updatedTimeSheet && !Array.isArray(updatedTimeSheet)) {
        timeSheetCache.set(`timesheet-${id}`, updatedTimeSheet);
        return { 
          success: true, 
          timeSheet: updatedTimeSheet 
        };
      }
      return { success: true };
    }
    
    // Se chegou aqui é porque o backend retornou success: false
    return { 
      error: response.data.error || response.data.message || "Falha ao atualizar registro de ponto" 
    };
  } catch (error) {
    // Tratamento especial para conflitos (registro duplicado)
    if ((error as AxiosError)?.response?.status === 409) {
      return { error: "Já existe um registro para este funcionário nesta data" };
    }
    
    // Tratamento genérico de erro
    return { error: handleApiError(error) };
  }
}


// Remove um registro de ponto
export async function handleDeleteTimeSheet(id: string): Promise<ApiResponse> {
  try {
    if (!id) {
      return { error: "ID é obrigatório para exclusão" };
    }
    
    // Obtém o token de autenticação
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      return { error: "Usuário não autenticado" };
    }

    // Busca o registro antes de deletar para invalidar o cache do worker
    const timeSheet = await getTimeSheetById(id);
    const workerId = timeSheet && 'workerId' in timeSheet ? timeSheet.workerId : undefined;

    // Faz a requisição DELETE para remover o registro de ponto
    const response = await api.delete<TimeSheetResponse>(`/timeSheets/${id}`, {
      headers: getAuthHeaders(token)
    });

    // Verifica se a resposta indica sucesso
    if (response.data && response.data.success) {
      if (workerId) timeSheetCache.invalidateWorker(workerId);
      timeSheetCache.invalidate('all-timesheets');
      timeSheetCache.invalidate(`timesheet-${id}`);
      return { success: true };
    }
    
    // Se chegou aqui é porque o backend retornou success: false
    return { 
      error: response.data.error || response.data.message || "Falha ao excluir registro de ponto" 
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}


// Busca registros de ponto por funcionário 
export async function getTimeSheetsByWorker(workerId: string): Promise<TimeSheet[]> {
  if (!workerId) {
    console.error('ID do funcionário não fornecido');
    return [];
  }
  // Tenta cache específico do worker
  const cached = timeSheetCache.getWorkerTimeSheets(workerId) as TimeSheet[] | null;
  if (cached) return cached;
  // Chama a função TimeSheets com o filtro de Funcionário
  const result = await getTimeSheets({ workerId });
  timeSheetCache.setWorkerTimeSheets(workerId, result);
  return result;
}

// Busca registros de ponto por período
export async function getTimeSheetsByDateRange(startDate: string, endDate: string): Promise<TimeSheet[]> {
  if (!startDate || !endDate) {
    console.error('Datas de início e fim são obrigatórias');
    return [];
  }
  // Gera uma chave de cache para o período
  const cacheKey = `timesheets-range-${startDate}-${endDate}`;
  const cached = timeSheetCache.get<TimeSheet[]>(cacheKey);
  if (cached) return cached;
  const result = await getTimeSheets({ startDate, endDate });
  timeSheetCache.set(cacheKey, result);
  return result;
}

// Busca registros de ponto por funcionário e data específica
export async function getTimeSheetsByWorkerAndDate(workerId: string, date: string): Promise<TimeSheet[]> {
  if (!workerId || !date) {
    console.error('ID do funcionário e data são obrigatórios');
    return [];
  }
  // Chave de cache específica para worker+date
  const cacheKey = `worker-date-${workerId}-${date}`;
  const cached = timeSheetCache.get<TimeSheet[]>(cacheKey);
  if (cached) return cached;

  // Obtém o token de autenticação  
  try {
    const token = await getAuthToken();
    if (!token) {
      console.error('Token de autenticação não encontrado');
      return [];
    }
    let formattedDate = date;
    if (date.includes('T')) {
      formattedDate = date.split('T')[0];
    }
    const url = `/timeSheets?workerId=${workerId}&date=${formattedDate}`;
    const response = await api.get<TimeSheetResponse>(url, {
      headers: getAuthHeaders(token)
    });
    const timeSheets = extractTimeSheetData(response.data);

    if (Array.isArray(timeSheets)) {
      const filtered = timeSheets.filter(ts => {
        const tsDate = typeof ts.date === 'string' 
          ? ts.date.includes('T') ? ts.date.split('T')[0] : ts.date
          : new Date(ts.date).toISOString().split('T')[0];
        return tsDate === formattedDate;
      });
      timeSheetCache.set(cacheKey, filtered);
      return filtered;
    }
    if (timeSheets && !Array.isArray(timeSheets)) {
      const tsDate = typeof timeSheets.date === 'string' 
        ? timeSheets.date.includes('T') ? timeSheets.date.split('T')[0] : timeSheets.date
        : new Date(timeSheets.date).toISOString().split('T')[0];
      const result = tsDate === formattedDate ? [timeSheets] : [];
      timeSheetCache.set(cacheKey, result);
      return result;
    }
    return [];
  } catch (error) {
    console.error('Erro ao buscar registros por funcionário e data:', error);
    return [];
  }
}