import { ProductStatus } from './enums.type';
import { StockMovement } from './StockMovement.type';

// Interface principal do produto
export interface Product {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  categoryId: string;
  unit: string;
  minStock: number;
  maxStock?: number | null;
  currentStock: number;
  unitPrice: number;
  totalValue: number;
  supplier?: string | null;
  status: ProductStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
  category?: {
    id: string;
    name: string;
    description?: string | null;
  };
  movements?: StockMovement[];
  _count?: {
    movements: number;
  };
}

// Interface para criação de produto
export interface CreateProductRequest {
  code: string;
  name: string;
  description?: string | null;
  categoryId: string;
  unit?: string;
  minStock?: number;
  maxStock?: number | null;
  currentStock?: number;
  unitPrice?: number;
  supplier?: string | null;
  status?: ProductStatus;
}

// Interface para atualização de produto
export interface UpdateProductRequest {
  code?: string;
  name?: string;
  description?: string | null;
  categoryId?: string;
  unit?: string;
  minStock?: number;
  maxStock?: number | null;
  unitPrice?: number;
  supplier?: string | null;
  status?: ProductStatus;
}

// Interface para filtros da listagem de produtos
export interface ProductFilters {
  search?: string;
  categoryId?: string;
  status?: ProductStatus | '';
  lowStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  supplier?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Interface para resposta de listagem de produtos
export interface ProductListResponse {
  success: boolean;
  products: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Interface para resposta de um único produto
export interface ProductResponse {
  success: boolean;
  product: Product;
  message?: string;
}

// Interface para resposta de produtos por categoria
export interface ProductByCategoryResponse {
  success: boolean;
  category: {
    id: string;
    name: string;
    description?: string | null;
  };
  products: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Tipos para as respostas da API
export interface ProductApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  product?: Product;
}

// Interface para estatísticas de produtos
export interface ProductStats {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  totalStockValue: number;
  averageUnitPrice: number;
  productsByCategory: Array<{
    categoryName: string;
    count: number;
    totalValue: number;
  }>;
  productsByStatus: Record<ProductStatus, number>;
  topValueProducts: Array<{
    id: string;
    name: string;
    code: string;
    totalValue: number;
    currentStock: number;
  }>;
  lowStockAlert: Array<{
    id: string;
    name: string;
    code: string;
    currentStock: number;
    minStock: number;
  }>;
}

// Interface para alerta de estoque baixo
export interface LowStockAlert {
  id: string;
  code: string;
  name: string;
  currentStock: number;
  minStock: number;
  category: {
    name: string;
  };
  urgencyLevel: 'low' | 'medium' | 'high' | 'critical';
}