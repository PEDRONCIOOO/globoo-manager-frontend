"use server";

import { revalidatePath } from 'next/cache';
import { api } from '@/services/client/client.service';
import { getAuthToken, getAuthHeaders } from '@/lib/auth/auth';
import { handleApiError } from '@/lib/errorHandler/errorHandler';
import { ApiResponse } from '@/types/api/api.type';
import { 
  Product, 
  ProductFilters,
  CreateProductRequest,
  UpdateProductRequest,
  ProductApiResponse,
  ProductListResponse,
  ProductByCategoryResponse,
  ProductStats,  
} from '@/types/stock/product.type';
import { ProductStatus } from '@/types/api/enums.type';

/**
 * Busca produtos com filtros opcionais
 */
export async function getProducts(filters?: ProductFilters): Promise<ProductListResponse | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    
    if (filters) {
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.categoryId) queryParams.append('categoryId', filters.categoryId);
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.lowStock) queryParams.append('lowStock', String(filters.lowStock));
      if (filters.minPrice) queryParams.append('minPrice', String(filters.minPrice));
      if (filters.maxPrice) queryParams.append('maxPrice', String(filters.maxPrice));
      if (filters.supplier) queryParams.append('supplier', filters.supplier);
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
      if (filters.sort) queryParams.append('sort', filters.sort);
      if (filters.order) queryParams.append('order', filters.order);
    }
    
    const queryString = queryParams.toString();
    const url = `/products${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get(url, {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai os produtos da resposta
      const products = Array.isArray(response.data) ? response.data : 
                      (response.data.products || response.data.data || []);
      const pagination = response.data.pagination || {
        total: products.length,
        page: 1,
        limit: products.length,
        totalPages: 1
      };
      
      return {
        success: true,
        products,
        pagination
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar produtos:', error);
    return null;
  }
}

/**
 * Busca um produto pelo ID
 */
export async function getProductById(id: string): Promise<Product | null> {
  try {
    if (!id) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const response = await api.get(`/products/${id}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data.product || response.data;
    }
    
    console.error('Resposta da API não contém produto:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar produto ${id}:`, error);
    return null;
  }
}

/**
 * Busca um produto pelo código
 */
export async function getProductByCode(code: string): Promise<Product | null> {
  try {
    if (!code) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const response = await api.get(`/products/code/${code}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data.product || response.data;
    }
    
    console.error('Resposta da API não contém produto:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar produto por código ${code}:`, error);
    return null;
  }
}

/**
 * Busca produtos por categoria
 */
export async function getProductsByCategory(
  categoryId: string, 
  page: number = 1, 
  limit: number = 10
): Promise<ProductByCategoryResponse | null> {
  try {
    if (!categoryId) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    queryParams.append('page', String(page));
    queryParams.append('limit', String(limit));
    
    const response = await api.get(`/products/category/${categoryId}?${queryParams.toString()}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data;
    }
    
    console.error('Resposta da API não contém produtos da categoria:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar produtos da categoria ${categoryId}:`, error);
    return null;
  }
}

/**
 * Busca produtos com estoque baixo
 */
export async function getLowStockProducts(page: number = 1, limit: number = 10): Promise<ProductListResponse | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    queryParams.append('page', String(page));
    queryParams.append('limit', String(limit));
    
    const response = await api.get(`/products/low-stock?${queryParams.toString()}`, {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      const products = Array.isArray(response.data) ? response.data : 
                      (response.data.products || response.data.data || []);
      const pagination = response.data.pagination || {
        total: products.length,
        page: 1,
        limit: products.length,
        totalPages: 1
      };
      
      return {
        success: true,
        products,
        pagination
      };
    }
    
    console.error('Resposta da API não contém produtos com estoque baixo:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar produtos com estoque baixo:', error);
    return null;
  }
}

/**
 * Cria um novo produto
 */
export async function handleCreateProduct(data: CreateProductRequest): Promise<ProductApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.code || data.code.trim() === "") {
      return { success: false, message: "Código do produto é obrigatório" };
    }

    if (!data.name || data.name.trim() === "") {
      return { success: false, message: "Nome do produto é obrigatório" };
    }

    if (!data.categoryId) {
      return { success: false, message: "Categoria é obrigatória" };
    }
    
    const response = await api.post('/products', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/product');
    revalidatePath('/pages/category');
    revalidatePath('/pages/stock-movement');
    
    return { 
      success: true, 
      product: response.data.product || response.data,
      message: "Produto criado com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao criar produto:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao criar produto"
    };
  }
}

/**
 * Atualiza um produto existente
 */
export async function handleUpdateProduct(id: string, data: UpdateProductRequest): Promise<ProductApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }
    
    if (!id) {
      return { success: false, message: "ID do produto é obrigatório" };
    }
    
    const response = await api.put(`/products/${id}`, data, {
      headers: getAuthHeaders(token)
    });
    
    revalidatePath('/pages/product');
    revalidatePath('/pages/category');
    revalidatePath('/pages/stock-movement');
    return { 
      success: true, 
      product: response.data.product || response.data,
      message: "Produto atualizado com sucesso!"
    };
  } catch (error) {
    return { 
      success: false,
      message: handleApiError(error)
    };
  }
}

/**
 * Exclui um produto
 */
export async function handleDeleteProduct(id: string): Promise<ApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { error: "Não autorizado" };
    }
    
    if (!id) {
      return { error: "ID do produto é obrigatório" };
    }
    
    await api.delete(`/products/${id}`, {
      headers: getAuthHeaders(token)
    });
    
    revalidatePath('/pages/product');
    revalidatePath('/pages/category');
    revalidatePath('/pages/stock-movement');
    return { 
      success: true,
      message: "Produto excluído com sucesso!" 
    };
  } catch (error) {
    return { error: handleApiError(error) };
  }
}

/**
 * Busca estatísticas de produtos
 */
export async function getProductStats(): Promise<ProductStats | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    // Buscar todos os produtos para calcular estatísticas
    const response = await api.get('/products', {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai os produtos da resposta
      const products = Array.isArray(response.data) ? response.data : 
                      (response.data.products || response.data.data || []);
      
      // Calcula as estatísticas básicas
      const totalProducts = products.length;
      const activeProducts = products.filter((p: Product) => p.status === ProductStatus.ACTIVE).length;
      const inactiveProducts = products.filter((p: Product) => p.status === ProductStatus.INACTIVE).length;
      const lowStockProducts = products.filter((p: Product) => 
        p.currentStock <= p.minStock).length;
      
      // Calcula valores totais
      const totalStockValue = products.reduce((sum: number, p: Product) => 
        sum + Number(p.totalValue || 0), 0);
      const averageUnitPrice = totalProducts > 0 ? 
        products.reduce((sum: number, p: Product) => sum + Number(p.unitPrice || 0), 0) / totalProducts : 0;
      
      // Produtos por categoria
      const categoryGroups: { [key: string]: { count: number; totalValue: number } } = {};
      products.forEach((p: Product) => {
        const categoryName = p.category?.name || 'Sem categoria';
        if (!categoryGroups[categoryName]) {
          categoryGroups[categoryName] = { count: 0, totalValue: 0 };
        }
        categoryGroups[categoryName].count++;
        categoryGroups[categoryName].totalValue += Number(p.totalValue || 0);
      });
      
      const productsByCategory = Object.entries(categoryGroups).map(([categoryName, data]) => ({
        categoryName,
        count: data.count,
        totalValue: data.totalValue
      }));
      
      // Produtos por status
      const productsByStatus: Record<ProductStatus, number> = {
        [ProductStatus.ACTIVE]: activeProducts,
        [ProductStatus.INACTIVE]: inactiveProducts,
        [ProductStatus.DISCONTINUED]: products.filter((p: Product) => 
          p.status === ProductStatus.DISCONTINUED).length
      };
      
      // Top produtos por valor
      const topValueProducts = products
        .sort((a: Product, b: Product) => Number(b.totalValue || 0) - Number(a.totalValue || 0))
        .slice(0, 10)
        .map((p: Product) => ({
          id: p.id,
          name: p.name,
          code: p.code,
          totalValue: Number(p.totalValue || 0),
          currentStock: p.currentStock
        }));
      
      // Alertas de estoque baixo
      const lowStockAlert = products
        .filter((p: Product) => p.currentStock <= p.minStock)
        .map((p: Product) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          currentStock: p.currentStock,
          minStock: p.minStock
        }));
      
      return {
        totalProducts,
        activeProducts,
        inactiveProducts,
        lowStockProducts,
        totalStockValue,
        averageUnitPrice,
        productsByCategory,
        productsByStatus,
        topValueProducts,
        lowStockAlert
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas de produtos:', error);
    return null;
  }
}

/**
 * Busca produtos ativos (para uso em selects)
 */
export async function getActiveProducts(): Promise<Product[]> {
  try {
    const result = await getProducts({ status: ProductStatus.ACTIVE, limit: 100 });
    return result?.products || [];
  } catch (error) {
    console.error('Erro ao buscar produtos ativos:', error);
    return [];
  }
}