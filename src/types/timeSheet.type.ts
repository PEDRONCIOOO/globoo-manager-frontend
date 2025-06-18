
// Tipos e interfaces para o gerenciamento de registros de ponto (TimeSheet)
export interface TimeSheet {
  id: string;
  workerId: string;
  date: string | Date;
  entryTime: string | Date | null;
  leaveTime: string | Date | null;
  hoursWorked: number | null;
  isAbsent: boolean;
  absenceType: string | null;
  motivo?: string | null;
  notes: string | null;
  createdAt: string | Date;
  worker?: {
    id: string;
    name: string;
    employeeCode: string;
    department: string;
  };
}

// DTO para criação de um novo registro de ponto
export interface CreateTimeSheetDTO {
  workerId: string;
  date: string;
  entryTime?: string | null;
  leaveTime?: string | null;
  hoursWorked?: number | null;
  isAbsent: boolean;
  absenceType?: string | null;
  motivo?: string | null; 
  notes?: string | null;
}

// DTO para atualização de registros de ponto
export interface UpdateTimeSheetDTO {
  workerId?: string;
  date?: string;
  entryTime?: string | null;
  leaveTime?: string | null;
  hoursWorked?: number | null;
  isAbsent?: boolean;
  absenceType?: string | null;
  motivo?: string | null; 
  notes?: string | null;
}

// Filtros para listagem de registros de ponto
export interface TimeSheetFilters {
  workerId?: string;
  startDate?: string;
  endDate?: string;
  isAbsent?: boolean;
  limit?: number;
  page?: number;
}

// Resposta da API para operações de TimeSheet
export interface TimeSheetResponse {
  success: boolean;
  message?: string;
  error?: string;
  timeSheet?: TimeSheet;
  timeSheets?: TimeSheet[];
  log?: TimeSheet;
  logs?: TimeSheet[];
  TimeSheet?: TimeSheet | TimeSheet[];
}