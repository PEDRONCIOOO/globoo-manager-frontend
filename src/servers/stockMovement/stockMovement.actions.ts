"use server";

import { revalidatePath } from 'next/cache';
import { api } from '@/services/api.service';
import { getAuthToken, getAuthHeaders } from '@/lib/auth/auth';
import { 
  StockMovement, 
  StockMovementFilters,
  CreateStockMovementRequest,
  CreateStockEntryRequest,
  CreateStockExitRequest,
  CreateStockAdjustmentRequest,
  StockMovementApiResponse,
  StockMovementListResponse,
  StockMovementByProductResponse,
  StockMovementByTypeResponse,
  StockMovementStats, 
} from '@/types/StockMovement.type';
import { MovementType } from '@/types/enums.type';

/**
 * Busca movimentações de estoque com filtros opcionais
 */
export async function getStockMovements(filters?: StockMovementFilters): Promise<StockMovementListResponse | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    
    if (filters) {
      if (filters.productId) queryParams.append('productId', filters.productId);
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.startDate) queryParams.append('startDate', 
        filters.startDate instanceof Date ? filters.startDate.toISOString() : filters.startDate);
      if (filters.endDate) queryParams.append('endDate', 
        filters.endDate instanceof Date ? filters.endDate.toISOString() : filters.endDate);
      if (filters.userId) queryParams.append('userId', filters.userId);
      if (filters.reason) queryParams.append('reason', filters.reason);
      if (filters.page) queryParams.append('page', String(filters.page));
      if (filters.limit) queryParams.append('limit', String(filters.limit));
      if (filters.sort) queryParams.append('sort', filters.sort);
      if (filters.order) queryParams.append('order', filters.order);
    }
    
    const queryString = queryParams.toString();
    const url = `/stock-movements${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get(url, {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai as movimentações da resposta
      const movements = Array.isArray(response.data) ? response.data : 
                       (response.data.movements || response.data.data || []);
      const pagination = response.data.pagination || {
        total: movements.length,
        page: 1,
        limit: movements.length,
        totalPages: 1
      };
      
      return {
        success: true,
        movements,
        pagination
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar movimentações de estoque:', error);
    return null;
  }
}

/**
 * Busca uma movimentação pelo ID
 */
export async function getStockMovementById(id: string): Promise<StockMovement | null> {
  try {
    if (!id) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const response = await api.get(`/stock-movements/${id}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data.movement || response.data;
    }
    
    console.error('Resposta da API não contém movimentação:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar movimentação ${id}:`, error);
    return null;
  }
}

/**
 * Busca movimentações por produto
 */
export async function getStockMovementsByProduct(
  productId: string, 
  page: number = 1, 
  limit: number = 10,
  type?: string
): Promise<StockMovementByProductResponse | null> {
  try {
    if (!productId) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    queryParams.append('page', String(page));
    queryParams.append('limit', String(limit));
    if (type) queryParams.append('type', type);
    
    const response = await api.get(`/stock-movements/product/${productId}?${queryParams.toString()}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data;
    }
    
    console.error('Resposta da API não contém movimentações do produto:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar movimentações do produto ${productId}:`, error);
    return null;
  }
}

/**
 * Busca movimentações por tipo
 */
export async function getStockMovementsByType(
  type: MovementType,
  page: number = 1,
  limit: number = 10,
  startDate?: Date,
  endDate?: Date
): Promise<StockMovementByTypeResponse | null> {
  try {
    if (!type) return null;
    
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    const queryParams = new URLSearchParams();
    queryParams.append('page', String(page));
    queryParams.append('limit', String(limit));
    if (startDate) queryParams.append('startDate', startDate.toISOString());
    if (endDate) queryParams.append('endDate', endDate.toISOString());
    
    const response = await api.get(`/stock-movements/type/${type}?${queryParams.toString()}`, {
      headers: getAuthHeaders(token)
    });

    if (response.data && response.data.success) {
      return response.data;
    }
    
    console.error('Resposta da API não contém movimentações do tipo:', response.data);
    return null;
  } catch (error) {
    console.error(`Erro ao buscar movimentações do tipo ${type}:`, error);
    return null;
  }
}

/**
 * Cria uma nova movimentação de estoque
 */
export async function handleCreateStockMovement(data: CreateStockMovementRequest): Promise<StockMovementApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.productId) {
      return { success: false, message: "Produto é obrigatório" };
    }

    if (!data.type) {
      return { success: false, message: "Tipo de movimentação é obrigatório" };
    }

    if (!data.quantity || data.quantity <= 0) {
      return { success: false, message: "Quantidade deve ser maior que zero" };
    }
    
    const response = await api.post('/stock-movements', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/stock-movement');
    revalidatePath('/pages/product');
    
    return { 
      success: true, 
      movement: response.data.movement,
      updatedProduct: response.data.updatedProduct,
      message: "Movimentação criada com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao criar movimentação:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao criar movimentação"
    };
  }
}

/**
 * Cria uma entrada de estoque
 */
export async function handleCreateStockEntry(data: CreateStockEntryRequest): Promise<StockMovementApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.productId) {
      return { success: false, message: "Produto é obrigatório" };
    }

    if (!data.quantity || data.quantity <= 0) {
      return { success: false, message: "Quantidade deve ser maior que zero" };
    }
    
    const response = await api.post('/stock-movements/entry', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/stock-movement');
    revalidatePath('/pages/product');
    
    return { 
      success: true, 
      movement: response.data.movement,
      updatedProduct: response.data.updatedProduct,
      message: "Entrada de estoque registrada com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao registrar entrada:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao registrar entrada"
    };
  }
}

/**
 * Cria uma saída de estoque
 */
export async function handleCreateStockExit(data: CreateStockExitRequest): Promise<StockMovementApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.productId) {
      return { success: false, message: "Produto é obrigatório" };
    }

    if (!data.quantity || data.quantity <= 0) {
      return { success: false, message: "Quantidade deve ser maior que zero" };
    }
    
    const response = await api.post('/stock-movements/exit', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/stock-movement');
    revalidatePath('/pages/product');
    
    return { 
      success: true, 
      movement: response.data.movement,
      updatedProduct: response.data.updatedProduct,
      message: "Saída de estoque registrada com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao registrar saída:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao registrar saída"
    };
  }
}

/**
 * Cria um ajuste de estoque
 */
export async function handleCreateStockAdjustment(data: CreateStockAdjustmentRequest): Promise<StockMovementApiResponse> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return { success: false, message: "Não autorizado" };
    }

    // Validações básicas
    if (!data.productId) {
      return { success: false, message: "Produto é obrigatório" };
    }

    if (data.newQuantity < 0) {
      return { success: false, message: "Quantidade não pode ser negativa" };
    }
    
    const response = await api.post('/stock-movements/adjustment', data, {
      headers: getAuthHeaders(token)
    });
    
    // Atualizar cache
    revalidatePath('/pages/stock-movement');
    revalidatePath('/pages/product');
    
    return { 
      success: true, 
      movement: response.data.movement,
      updatedProduct: response.data.updatedProduct,
      message: "Ajuste de estoque realizado com sucesso!"
    };
  } catch (error) {
    console.error('Erro ao realizar ajuste:', error);
    return { 
      success: false,
      message: error instanceof Error ? error.message : "Erro inesperado ao realizar ajuste"
    };
  }
}

/**
 * Busca estatísticas de movimentações
 */
export async function getStockMovementStats(): Promise<StockMovementStats | null> {
  try {
    const token = await getAuthToken();
    
    if (!token) {
      return null;
    }
    
    // Buscar todas as movimentações para calcular estatísticas
    const response = await api.get('/stock-movements', {
      headers: getAuthHeaders(token)
    });
    
    if (response.data) {
      // Extrai as movimentações da resposta
      const movements = Array.isArray(response.data) ? response.data : 
                       (response.data.movements || response.data.data || []);
      
      // Calcula as estatísticas básicas
      const totalMovements = movements.length;
      const totalEntries = movements.filter((m: StockMovement) => m.type === MovementType.ENTRY).length;
      const totalExits = movements.filter((m: StockMovement) => m.type === MovementType.EXIT).length;
      const totalAdjustments = movements.filter((m: StockMovement) => m.type === MovementType.ADJUSTMENT).length;
      
      // Movimentações por tipo
      const movementsByType: Record<MovementType, number> = {
        [MovementType.ENTRY]: totalEntries,
        [MovementType.EXIT]: totalExits,
        [MovementType.ADJUSTMENT]: totalAdjustments,
        [MovementType.TRANSFER]: movements.filter((m: StockMovement) => m.type === MovementType.TRANSFER).length
      };
      
      // Valores totais
      const totalValueIn = movements
        .filter((m: StockMovement) => m.type === MovementType.ENTRY)
        .reduce((sum: number, m: StockMovement) => sum + Number(m.totalValue || 0), 0);
      
      const totalValueOut = movements
        .filter((m: StockMovement) => m.type === MovementType.EXIT)
        .reduce((sum: number, m: StockMovement) => sum + Number(m.totalValue || 0), 0);
      
      // Produtos mais movimentados
      const productMovements: { [key: string]: { count: number; productName: string; productCode: string } } = {};
      movements.forEach((m: StockMovement) => {
        const productId = m.productId;
        if (!productMovements[productId]) {
          productMovements[productId] = {
            count: 0,
            productName: m.product?.name || 'N/A',
            productCode: m.product?.code || 'N/A'
          };
        }
        productMovements[productId].count++;
      });
      
      const topProductsMovements = Object.entries(productMovements)
        .sort(([, a], [, b]) => b.count - a.count)
        .slice(0, 10)
        .map(([productId, data]) => ({
          productId,
          productName: data.productName,
          productCode: data.productCode,
          movementCount: data.count
        }));
      
      // Movimentações recentes
      const recentMovements = movements
        .sort((a: StockMovement, b: StockMovement) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);
      
      // Movimentações por mês (simplificado)
      const movementsByMonth: Array<{
        month: string;
        entries: number;
        exits: number;
        adjustments: number;
      }> = [];
      
      return {
        totalMovements,
        movementsByType,
        totalEntries,
        totalExits,
        totalAdjustments,
        totalValueIn,
        totalValueOut,
        movementsByMonth,
        topProductsMovements,
        recentMovements
      };
    }
    
    console.error('Resposta da API não contém dados válidos:', response.data);
    return null;
  } catch (error) {
    console.error('Erro ao buscar estatísticas de movimentações:', error);
    return null;
  }
}

/**
 * Busca movimentações recentes
 */
export async function getRecentStockMovements(limit: number = 10): Promise<StockMovement[]> {
  try {
    const result = await getStockMovements({ limit, sort: 'createdAt', order: 'desc' });
    return result?.movements || [];
  } catch (error) {
    console.error('Erro ao buscar movimentações recentes:', error);
    return [];
  }
}