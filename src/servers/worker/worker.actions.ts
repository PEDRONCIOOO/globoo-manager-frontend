"use server";

import { revalidatePath } from 'next/cache';
import { api } from '@/services/client/client.service';
import { getAuthToken, getAuthHeaders } from '@/lib/auth/auth';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { Worker, CreateWorkerData, UpdateWorkerData, WorkerStats } from '@/types/worker/worker.type';
import { workerCache } from '@/lib/worker/cache/workerCache';

// Buscar todos os funcionários
export async function getWorkers(): Promise<Worker[]> {
  // Tenta pegar do cache
  const cached = workerCache.getWorkers();
  if (cached && cached.length > 0) {
    return cached as Worker[];
  }

  // Se não tiver no cache, tenta buscar do servidor
  try {
    const token = await getAuthToken();
    if (!token) {
      return [];
    }

    // Verifica se o token está disponível
    const response = await api.get('/workers', {
      headers: getAuthHeaders(token)
    });

    // Verifica se a resposta contém o formato esperado
    if (response.data && response.data.workers && Array.isArray(response.data.workers)) {
      workerCache.setWorkers(response.data.workers); 
      return response.data.workers;
    }

    // Se a resposta não contém o formato esperado, loga o erro
    console.error('Resposta da API não contém o formato esperado:', response.data);
    return [];
  } catch (error) {
    console.error('Erro ao buscar funcionários:', error);
    return [];
  }
}

// Buscar um funcionário específico
export async function getWorkerById(id: string): Promise<Worker | null> {
  const cached = workerCache.getWorkerById(id);
  if (cached) {
    return cached as Worker;
  }

  // Tenta buscar do servidor
  try {
    if (!id) return null;

    // Verifica se o ID é válido
    const token = await getAuthToken();
    if (!token) {
      return null;
    }

    // Verifica se o token está disponível
    const response = await api.get(`/workers/${id}`, {
      headers: getAuthHeaders(token)
    });

    // Verifica se a resposta contém o formato esperado
    if (response.data && response.data.success && response.data.worker) {
      const worker = response.data.worker;
      workerCache.setWorkerById(id, worker); 
      return worker;
    }

    // Se a resposta não contém o formato esperado, loga o erro
    console.error('Resposta da API não contém worker:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar funcionário ${id}:`, error);
    return null;
  }
}

// Buscar estatísticas dos funcionários
export async function getWorkerStats(): Promise<WorkerStats | null> {
  try {
    // Usa o cache para evitar múltiplas requisições
    const workers = await getWorkers();

    // Verifica se os dados foram carregados corretamente
    if (workers && Array.isArray(workers)) {
      const departments = workers.map((worker: Worker) => worker.department);
      const uniqueDepartments = [...new Set(departments)].filter((dept): dept is string =>
        typeof dept === 'string'
      );

      // Conta o número de funcionários por departamento
      const departmentCounts = uniqueDepartments.map((dept: string) => ({
        name: dept,
        count: workers.filter((w: Worker) => w.department === dept).length
      }));
      
      // Calcula as estatísticas
      return {
        totalWorkers: workers.length,
        activeWorkers: workers.filter((w: Worker) => w.status === 'ACTIVE').length,
        inactiveWorkers: workers.filter((w: Worker) => w.status === 'INACTIVE').length,
        terminatedWorkers: workers.filter((w: Worker) => w.status === 'TERMINATED').length,
        onVacationWorkers: workers.filter((w: Worker) => w.status === 'ON_VACATION').length,
        departmentsCount: uniqueDepartments.length,
        departments: departmentCounts
      };
    }

    // Se não houver dados válidos, retorna null
    return null;
  } catch (error) {
    console.error('Erro ao calcular estatísticas:', error);
    return null;
  }
}

// Criar funcionário
export async function handleCreateWorker(data: CreateWorkerData): Promise<ApiResponse> {
  if (!data.name?.trim()) {
    return { error: "Nome é obrigatório" };
  }
  // Verifica se o nome é válido
  if (!data.employeeCode?.trim()) {
    return { error: "Código de funcionário é obrigatório" };
  }
  // Verifica se o CPF do funcionário é válido
  if (!data.cpf?.trim()) {
    return { error: "CPF é obrigatório" };
  }
  // Verifica se o email é válido
  if (!data.email?.trim() || !data.email.includes('@')) {
    return { error: "Email inválido" };
  }
  // Verifica se o telefone é válido
  if (!data.phone?.trim()) {
    return { error: "Telefone é obrigatório" };
  }
  // Verifica se o departamento é válido
  if (!data.position?.trim()) {
    return { error: "Cargo é obrigatório" };
  }
  // Verifica se o salário é válido
  if (!data.salary || data.salary <= 0) {
    return { error: "Salário deve ser maior que zero" };
  }

  // Verifica se a data de admissão é válida
  try {
    const token = await getAuthToken();

    // Verifica se o token está disponível
    await api.post('/workers', data, {
      headers: getAuthHeaders(token)
    });

    // Invalida o cache após criar
    workerCache.invalidate(); 
    revalidatePath('/pages/worker');
    return { success: true };
  } catch (err) {
    return { error: handleApiError(err) };
  }
}

// Atualizar funcionário
export async function handleUpdateWorker(data: UpdateWorkerData): Promise<ApiResponse> {
  if (!data.id) {
    return { error: "ID é obrigatório" };
  }
  // Verifica se o ID é válido
  if (data.email && !data.email.includes('@')) {
    return { error: "Email inválido" };
  }
  // Verifica se o telefone é válido
  if (data.salary && data.salary <= 0) {
    return { error: "Salário deve ser maior que zero" };
  }

  // Verifica se o nome é válido
  try {
    const token = await getAuthToken();

    // Verifica se o token está disponível
    await api.put(`/workers/${data.id}`, data, {
      headers: getAuthHeaders(token)
    });

    // Invalida o cache após atualizar
    workerCache.invalidate(); 
    revalidatePath('/pages/worker');
    return { success: true };
  } catch (err) {
    return { error: handleApiError(err) };
  }
}

// Deletar funcionário
export async function handleDeleteWorker(id: string): Promise<ApiResponse> {
  if (!id) {
    return { error: "ID é obrigatório" };
  }

  // Verifica se o ID é válido
  try {
    const token = await getAuthToken();

    // Verifica se o token está disponível
    await api.delete(`/workers/${id}`, {
      headers: getAuthHeaders(token)
    });

    // Invalida o cache após deletar
    workerCache.invalidate(); 
    revalidatePath('/pages/worker');
    return { success: true };
  } catch (err) {
    return { error: handleApiError(err) };
  }
}

// Buscar funcionários ativos (helper function)
export async function getActiveWorkers(): Promise<Worker[]> {
  try {
    const workers = await getWorkers();
    return workers.filter(worker => worker.status === 'ACTIVE');
  } catch (error) {
    console.error('Erro ao buscar funcionários ativos:', error);
    return [];
  }
}

// Buscar funcionários por departamento (helper function)
export async function getWorkersByDepartment(department: string): Promise<Worker[]> {
  try {
    const workers = await getWorkers();
    return workers.filter(worker => worker.department === department);
  } catch (error) {
    console.error(`Erro ao buscar funcionários do departamento ${department}:`, error);
    return [];
  }
}