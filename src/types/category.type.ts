import { Product } from './product.type';

// Interface principal da categoria
export interface Category {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  products?: Product[];
  _count?: {
    products: number;
  };
}

// Interface para criação de categoria
export interface CreateCategoryRequest {
  name: string;
  description?: string | null;
  isActive?: boolean;
}

// Interface para atualização de categoria
export interface UpdateCategoryRequest {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

// Interface para filtros da listagem de categorias
export interface CategoryFilters {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Interface para resposta de listagem de categorias
export interface CategoryListResponse {
  success: boolean;
  categories: Category[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Interface para resposta de uma única categoria
export interface CategoryResponse {
  success: boolean;
  category: Category;
  message?: string;
}

// Tipos para as respostas da API
export interface CategoryApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  category?: Category;
}

// Interface para estatísticas de categorias
export interface CategoryStats {
  totalCategories: number;
  activeCategories: number;
  inactiveCategories: number;
  categoriesWithProducts: number;
  categoriesByProductCount: Array<{
    categoryName: string;
    productCount: number;
  }>;
  topCategories: Array<{
    id: string;
    name: string;
    productCount: number;
    totalValue: number;
  }>;
}