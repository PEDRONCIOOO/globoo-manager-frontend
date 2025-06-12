"use server";

import { revalidatePath } from 'next/cache';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api.type';
import { 
  Template, 
  TemplateFilters, 
  UpdateTemplateDTO,
  TemplatesResponse 
} from '@/types/template.type';

/**
 * Busca templates com filtros opcionais
 */
export async function getTemplates(filters?: TemplateFilters): Promise<TemplatesResponse | null> {
  try {
    // Usar a mesma lógica do middleware
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    
    if (filters) {
      if (filters.type) queryParams.append('type', String(filters.type));
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.name) queryParams.append('name', filters.name);
      if (filters.isActive !== undefined) queryParams.append('isActive', String(filters.isActive));
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
    }
    
    const queryString = queryParams.toString();
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const url = `${backendUrl}/api/templates${queryString ? `?${queryString}` : ''}`;
    
    // Usar fetch direto com token manual
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data && data.success) {
        return {
          templates: data.templates,
          meta: data.meta
        };
      }
    }
    
    console.error('Erro ao buscar templates:', response.status);
    return null;
  } catch (error) {
    console.error('Erro ao buscar templates:', error);
    return null;
  }
}

/**
 * Busca um template pelo ID
 */
export async function getTemplateById(id: string, includeFileData: boolean = false): Promise<Template | null> {
  try {
    // Usar a mesma lógica do middleware para obter o token
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    if (!token || !id) {
      return null;
    }
    
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const url = `${backendUrl}/api/templates/${id}${includeFileData ? '?includeFileData=true' : ''}`;
    
    // Usar fetch direto com token manual
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data && data.success) {
        return data.template;
      }
    }
    
    console.error('Erro ao buscar template por ID:', response.status);
    return null;
  } catch (error) {
    console.error('Erro ao buscar template por ID:', error);
    return null;
  }
}

/**
 * Cria um novo template - Corrigido para enviar tudo de uma vez
 */
export async function handleCreateTemplate(formData: FormData): Promise<ApiResponse> {
  try {
    // Usar a mesma lógica do middleware para obter o token
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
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
    
    if (!name || !description || !file || !category || !type) {
      return { error: "Todos os campos são obrigatórios" };
    }

    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    console.log('📤 Criando template com arquivo em uma única requisição...');

    // Criar FormData com todos os dados incluindo o arquivo
    const templateFormData = new FormData();
    templateFormData.append('name', name.toString());
    templateFormData.append('description', description.toString());
    templateFormData.append('category', category.toString());
    templateFormData.append('type', type.toString());
    templateFormData.append('file', file);

    const response = await fetch(`${backendUrl}/api/templates`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // NÃO adicione Content-Type para FormData
      },
      body: templateFormData
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Erro ao criar template:', errorData);
      return { 
        error: errorData.message || `Erro ao criar template: ${response.status}` 
      };
    }

    const result = await response.json();
    console.log('✅ Template criado com sucesso');
    
    // Atualizar cache
    revalidatePath('/pages/template');
    
    return { 
      success: true, 
      data: result.template,
      message: "Template criado com sucesso!"
    };

  } catch (error: unknown) {
    console.error('❌ Erro ao criar template:', error);
    return { 
      error: error instanceof Error ? error.message : "Erro inesperado ao enviar template"
    };
  }
}

/**
 * Atualiza um template existente
 */
export async function handleUpdateTemplate(data: UpdateTemplateDTO, file?: File): Promise<ApiResponse> {
  try {
    // Usar a mesma lógica do middleware para obter o token
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    if (!data.id) {
      return { error: "ID do template é obrigatório" };
    }
    
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const url = `${backendUrl}/api/templates/${data.id}`;
    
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
      
      // URL completa para o backend
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const url = `${backendUrl}/api/templates/${data.id}`; 

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          // NÃO adicione Content-Type para FormData
        },
        body: formData
      });
      
      const responseData = await response.json();
      
      if (!response.ok) {
        return { 
          error: responseData.message || `Erro ao atualizar template: ${response.status}` 
        };
      }
      
      revalidatePath('/pages/template');
      return { 
        success: true, 
        data: responseData.template,
        message: "Template atualizado com sucesso!"
      };
    } else {
      // Se não houver arquivo, enviar como JSON normal
      const { id, ...updateData } = data; // Remover id dos dados
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });
      console.log(id);
      
      const responseData = await response.json();
      
      if (!response.ok) {
        return { 
          error: responseData.message || `Erro ao atualizar template: ${response.status}` 
        };
      }
      
      revalidatePath('/pages/template');
      return { 
        success: true, 
        data: responseData.template,
        message: "Template atualizado com sucesso!"
      };
    }
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

/**
 * Exclui um template
 */
export async function handleDeleteTemplate(id: string): Promise<ApiResponse> {
  try {
    // Usar a mesma lógica do middleware para obter o token
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    if (!id) {
      return { error: "ID do template é obrigatório" };
    }
    
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const url = `${backendUrl}/api/templates/${id}`;
    
    // Usar fetch direto com token manual
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const responseData = await response.json();
      return { 
        error: responseData.message || `Erro ao excluir template: ${response.status}` 
      };
    }
    
    revalidatePath('/pages/template');
    return { 
      success: true,
      message: "Template excluído com sucesso!" 
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

/**
 * Gera URL para visualização de um template
 */
export async function getTemplateViewUrl(id: string): Promise<string> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  return `${baseUrl}/api/templates/${id}/view`;
}
