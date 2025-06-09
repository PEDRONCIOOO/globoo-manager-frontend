import { MovementType } from './enums.type';
import { Product } from './product.type';

// Interface principal da movimentação de estoque
export interface StockMovement {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  unitPrice?: number | null;
  totalValue?: number | null;
  reason?: string | null;
  description?: string | null;
  userId?: string | null;
  createdAt: string | Date;
  product?: {
    id: string;
    code: string;
    name: string;
    unit: string;
    currentStock?: number;
    category?: {
      id: string;
      name: string;
    };
  };
}

// Interface para criação de movimentação de estoque
export interface CreateStockMovementRequest {
  productId: string;
  type: MovementType;
  quantity: number;
  unitPrice?: number | null;
  reason?: string | null;
  description?: string | null;
  userId?: string | null;
}

// Interface para entrada de estoque
export interface CreateStockEntryRequest {
  productId: string;
  quantity: number;
  unitPrice?: number | null;
  reason?: string | null;
  description?: string | null;
  userId?: string | null;
}

// Interface para saída de estoque
export interface CreateStockExitRequest {
  productId: string;
  quantity: number;
  unitPrice?: number | null;
  reason?: string | null;
  description?: string | null;
  userId?: string | null;
}

// Interface para ajuste de estoque
export interface CreateStockAdjustmentRequest {
  productId: string;
  newQuantity: number;
  unitPrice?: number | null;
  reason?: string | null;
  description?: string | null;
  userId?: string | null;
}

// Interface para filtros da listagem de movimentações
export interface StockMovementFilters {
  productId?: string;
  type?: MovementType | '';
  startDate?: string | Date;
  endDate?: string | Date;
  userId?: string;
  reason?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Interface para resposta de listagem de movimentações
export interface StockMovementListResponse {
  success: boolean;
  movements: StockMovement[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Interface para resposta de uma única movimentação
export interface StockMovementResponse {
  success: boolean;
  movement: StockMovement;
  updatedProduct?: Product;
  message?: string;
}

// Interface para resposta de movimentações por produto
export interface StockMovementByProductResponse {
  success: boolean;
  product: {
    id: string;
    code: string;
    name: string;
    currentStock: number;
    category: {
      name: string;
    };
  };
  movements: StockMovement[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Interface para resposta de movimentações por tipo
export interface StockMovementByTypeResponse {
  success: boolean;
  type: MovementType;
  movements: StockMovement[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Tipos para as respostas da API
export interface StockMovementApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  movement?: StockMovement;
  updatedProduct?: Product;
}

// Interface para resultado de operação de estoque
export interface StockOperationResult {
  movement: StockMovement;
  updatedProduct: Product;
}

// Interface para estatísticas de movimentações
export interface StockMovementStats {
  totalMovements: number;
  movementsByType: Record<MovementType, number>;
  totalEntries: number;
  totalExits: number;
  totalAdjustments: number;
  totalValueIn: number;
  totalValueOut: number;
  movementsByMonth: Array<{
    month: string;
    entries: number;
    exits: number;
    adjustments: number;
  }>;
  topProductsMovements: Array<{
    productId: string;
    productName: string;
    productCode: string;
    movementCount: number;
  }>;
  recentMovements: StockMovement[];
}

// Interface para relatório de movimentações
export interface StockMovementReport {
  period: {
    startDate: string | Date;
    endDate: string | Date;
  };
  summary: {
    totalMovements: number;
    totalEntries: number;
    totalExits: number;
    totalAdjustments: number;
    totalValueMovements: number;
  };
  movements: StockMovement[];
  productsSummary: Array<{
    productId: string;
    productName: string;
    productCode: string;
    initialStock: number;
    finalStock: number;
    totalEntries: number;
    totalExits: number;
    totalAdjustments: number;
  }>;
}