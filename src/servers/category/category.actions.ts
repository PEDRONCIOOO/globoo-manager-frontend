"use server";

import { revalidatePath } from 'next/cache';
import { api } from '@/services/client/client.service';
import { getAuthToken, getAuthHeaders } from '@/lib/auth/auth';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { 
  Category, 
  CategoryFilters,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  CategoryApiResponse,
  CategoryListResponse,
  CategoryStats
} from '@/types/stock/category.type';

/**
 * Busca categorias com filtros opcionais
 */
export async function getCategories(filters?: CategoryFilters): Promise<CategoryListResponse | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    
    if (filters) {
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.isActive !== undefined) queryParams.append('isActive', String(filters.isActive));
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
      if (filters.sort) queryParams.append('sort', filters.sort);
      if (filters.order) queryParams.append('order', filters.order);
    }
    
    const queryString = queryParams.toString();
    const url = `/categories${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get(url, {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai as categorias da resposta (trata diferentes formatos de resposta)
      const categories = Array.isArray(response.data) ? response.data : 
                        (response.data.categories || response.data.data || []);
      const pagination = response.data.pagination || {
        total: categories.length,
        page: 1,
        limit: categories.length,
        totalPages: 1
      };
      
      return {
        success: true,
        categories,
        pagination
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar categorias:', error);
    return null;
  }
}

/**
 * Busca uma categoria pelo ID
 */
export async function getCategoryById(id: string): Promise<Category | null> {
  try {
    if (!id) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const response = await api.get(`/categories/${id}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data.category || response.data;
    }
    
    console.error('Resposta da API não contém categoria:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar categoria ${id}:`, error);
    return null;
  }
}

/**
 * Cria uma nova categoria
 */
export async function handleCreateCategory(data: CreateCategoryRequest): Promise<CategoryApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.name || data.name.trim() === "") {
      return { success: false, message: "Nome da categoria é obrigatório" };
    }
    
    const response = await api.post('/categories', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/category');
    revalidatePath('/pages/product');
    
    return { 
      success: true, 
      category: response.data.category || response.data,
      message: "Categoria criada com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao criar categoria:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao criar categoria"
    };
  }
}

/**
 * Atualiza uma categoria existente
 */
export async function handleUpdateCategory(id: string, data: UpdateCategoryRequest): Promise<CategoryApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }
    
    if (!id) {
      return { success: false, message: "ID da categoria é obrigatório" };
    }
    
    const response = await api.put(`/categories/${id}`, data, {
      headers: getAuthHeaders(token)
    });
    
    revalidatePath('/pages/category');
    revalidatePath('/pages/product');
    return { 
      success: true, 
      category: response.data.category || response.data,
      message: "Categoria atualizada com sucesso!"
    };
  } catch (error) {
    return { 
      success: false,
      message: handleApiError(error)
    };
  }
}

/**
 * Exclui uma categoria
 */
export async function handleDeleteCategory(id: string): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    if (!id) {
      return { error: "ID da categoria é obrigatório" };
    }
    
    await api.delete(`/categories/${id}`, {
      headers: getAuthHeaders(token)
    });
    
    revalidatePath('/pages/category');
    revalidatePath('/pages/product');
    return { 
      success: true,
      message: "Categoria excluída com sucesso!" 
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

/**
 * Busca estatísticas de categorias
 */
export async function getCategoryStats(): Promise<CategoryStats | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    // Buscar todas as categorias para calcular estatísticas
    const response = await api.get('/categories', {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai as categorias da resposta
      const categories = Array.isArray(response.data) ? response.data : 
                        (response.data.categories || response.data.data || []);
      
      // Calcula as estatísticas básicas
      const totalCategories = categories.length;
      const activeCategories = categories.filter((c: Category) => c.isActive).length;
      const inactiveCategories = totalCategories - activeCategories;
      const categoriesWithProducts = categories.filter((c: Category) => 
        c._count && c._count.products > 0).length;
      
      // Categorias por quantidade de produtos
      const categoriesByProductCount = categories
        .filter((c: Category) => c._count && c._count.products > 0)
        .map((c: Category) => ({
          categoryName: c.name,
          productCount: c._count?.products || 0
        }))
        .sort((a: { categoryName: string; productCount: number }, b: { categoryName: string; productCount: number }) => b.productCount - a.productCount);
      
      // Top categorias (simplificado - seria melhor ter endpoint específico)
      const topCategories = categories
        .filter((c: Category) => c._count && c._count.products > 0)
        .map((c: Category) => ({
          id: c.id,
          name: c.name,
          productCount: c._count?.products || 0,
          totalValue: 0 // Seria calculado no backend
        }))
        .sort((a: { id: string; name: string; productCount: number; totalValue: number }, b: { id: string; name: string; productCount: number; totalValue: number }) => b.productCount - a.productCount)
        .slice(0, 5);
      
      return {
        totalCategories,
        activeCategories,
        inactiveCategories,
        categoriesWithProducts,
        categoriesByProductCount,
        topCategories
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas de categorias:', error);
    return null;
  }
}

/**
 * Busca categorias ativas (para uso em selects)
 */
export async function getActiveCategories(): Promise<Category[]> {
  try {
    const result = await getCategories({ isActive: true, limit: 100 });
    return result?.categories || [];
  } catch (error) {
    console.error('Erro ao buscar categorias ativas:', error);
    return [];
  }
}