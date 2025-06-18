
// Interface para a resposta da API
export interface ApiResponse<T = unknown> {
  success?: boolean;
  error?: string;
  data?: T;
  message?: string; 
}

// Interface para parâmetros de paginação
export interface PaginationParams {
  page?: number;
  limit?: number;
}

// Interface para objetos que podem ser paginados
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error handling interface for API responses
export interface ApiError {
  response?: {
    data?: {
      error?: string;
      message?: string;
    };
    status?: number;
  };
  message?: string;
}
