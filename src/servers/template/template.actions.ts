"use server";

import { revalidatePath } from 'next/cache';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { 
  Template, 
  TemplateFilters, 
  UpdateTemplateDTO,
  TemplatesResponse 
} from '@/types/template/template.type';
import { serverApi } from '@/services/server/server.service';
import { getAuthToken } from '@/lib/auth/auth';


// Busca templates com filtros opcionais
export async function getTemplates(filters?: TemplateFilters): Promise<TemplatesResponse | null> {
  try {
    const token = await getAuthToken();
    
    // Se não houver token, não podemos fazer a requisição
    if (!token) {
      return null;
    }
    
    // Configura a API com o token de autenticação
    const api = serverApi(token);
    
    // Cria os parâmetros de consulta com base nos filtros fornecidos
    const queryParams = new URLSearchParams();
    
    // Adiciona os filtros aos parâmetros de consulta
    if (filters) {
      if (filters.type) queryParams.append('type', String(filters.type));
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.name) queryParams.append('name', filters.name);
      if (filters.isActive !== undefined) queryParams.append('isActive', String(filters.isActive));
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
    }
    
    // Converte os parâmetros de consulta para uma string
    const queryString = queryParams.toString();

    // Faz a requisição para buscar os templates   
    const response = await api.get(`/templates${queryString ? `?${queryString}` : ''}`);
    
    // Verifica se a resposta contém os dados esperados
    if (response.data && response.data.success) {
      return {
        templates: response.data.templates,
        meta: response.data.meta
      };
    }
    
    // Se a resposta não for bem-sucedida, loga o erro
    console.error('Erro ao buscar templates:', response.status);
    return null;
  } catch (error) {

    // Loga o erro caso ocorra uma exceção
    console.error('Erro ao buscar templates:', error);
    return null;
  }
}


// Busca um template pelo ID
export async function getTemplateById(id: string, includeFileData: boolean = false): Promise<Template | null> {
  try {
    const token = await getAuthToken();
    
    // Se não houver token ou ID, retorna null
    if (!token || !id) {
      return null;
    }
    
    // Configura a API com o token de autenticação
    const api = serverApi(token);
    const url = `/templates/${id}${includeFileData ? '?includeFileData=true' : ''}`;
    
    // Faz a requisição para buscar o template
    const response = await api.get(url);
    
    // Verifica se a resposta contém os dados esperados
    if (response.data && response.data.success) {
      return response.data.template;
    }
    
    // Se a resposta não for bem-sucedida, loga o erro
    console.error('Erro ao buscar template por ID:', response.status);
    return null;
  } catch (error) {
    console.error('Erro ao buscar template por ID:', error);
    return null;
  }
}

// Cria um novo template
export async function handleCreateTemplate(formData: FormData): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      console.error('❌ Token não encontrado via cookies');
      return { error: "Não autorizado - faça login novamente" };
    }

    // Validações básicas
    const name = formData.get('name');
    const description = formData.get('description');
    const file = formData.get('file') as File;
    const category = formData.get('category');
    const type = formData.get('type');
    
    // Verifica se todos os campos obrigatórios estão preenchidos
    if (!name || !description || !file || !category || !type) {
      return { error: "Todos os campos são obrigatórios" };
    }    

    // Configuramos o axios sem definir o Content-Type para que ele
    // seja automaticamente definido como multipart/form-data com o boundary correto
    const api = serverApi(token);
    delete api.defaults.headers['Content-Type'];

    // Faz a requisição para criar o template
    const response = await api.post('/templates', formData);

    // Atualizar cache
    revalidatePath('/pages/template');
    
    // Verifica se a resposta contém os dados esperados
    return { 
      success: true, 
      data: response.data.template,
      message: "Template criado com sucesso!"
    };
    
  } catch (error: unknown) {
    // Loga o erro caso ocorra uma exceção
    console.error('❌ Erro ao criar template:', error);
    return { 
      error: error instanceof Error ? error.message : "Erro inesperado ao enviar template"
    };
  }
}

// Atualiza um template existente
export async function handleUpdateTemplate(data: UpdateTemplateDTO, file?: File): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    // Validações básicas
    if (!data.id) {
      return { error: "ID do template é obrigatório" };
    }
    
    // Verifica se pelo menos um campo a ser atualizado foi fornecido
    const api = serverApi(token);
    
    // Se houver arquivo, usar FormData
    if (file) {
      const formData = new FormData();
      
      // Adicionar todos os campos ao FormData (exceto id que vai na URL)
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && key !== 'id') {
          formData.append(key, value.toString());
        }
      });
      
      // Adicionar o arquivo
      formData.append('file', file);
      
      // Remover o Content-Type para que o axios defina corretamente para multipart/form-data
      delete api.defaults.headers['Content-Type'];

      // Fazer a requisição para atualizar o template
      const response = await api.put(`/templates/${data.id}`, formData);
      
      // Atualizar cache
      revalidatePath('/pages/template');
      return { 
        success: true, 
        data: response.data.template,
        message: "Template atualizado com sucesso!"
      };
    } else {
      // Se não houver arquivo, enviar como JSON normal
      const { id, ...updateData } = data; // Remover id dos dados
      
      // Fazer a requisição para atualizar o template
      const response = await api.put(`/templates/${id}`, updateData);
      
      // Atualizar cache
      revalidatePath('/pages/template');
      return { 
        success: true, 
        data: response.data.template,
        message: "Template atualizado com sucesso!"
      };
    }
  } catch (error) {
    return { error: handleApiError(error) };
  }
}


// Exclui um template
export async function handleDeleteTemplate(id: string): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    
    // Verifica se o token de autenticação está disponível
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    // Validações básicas
    if (!id) {
      return { error: "ID do template é obrigatório" };
    }
    
    // Configura a API com o token de autenticação
    const api = serverApi(token);
    
    // Faz a requisição para excluir o template
    await api.delete(`/templates/${id}`);
    
    // Atualizar cache
    revalidatePath('/pages/template');
    return { 
      success: true,
      message: "Template excluído com sucesso!" 
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}


// Gera URL para visualização de um template 
export async function getTemplateViewUrl(id: string): Promise<string> {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  return `${baseURL}/api/templates/${id}/view`;
}
