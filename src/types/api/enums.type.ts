export enum ContractType {
  CLT = "CLT",
  PJ = "PJ"
}

export enum WorkerStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  TERMINATED = "TERMINATED",
  ON_VACATION = "ON_VACATION"
}

export enum DocumentType {  
  RG = "RG",
  CPF = "CPF",
  CNH = "CNH", 
  PASSPORT = "PASSPORT",
  WORK_CONTRACT = "WORK_CONTRACT",
  WORKER_CONTRACT = "WORKER_CONTRACT", 
  SERVICE_CONTRACT = "SERVICE_CONTRACT", 
  NDA = "NDA", 
  INVOICE = "INVOICE", 
  RECEIPT = "RECEIPT", 
  REPORT = "REPORT", 
  MEDICAL_CERTIFICATE = "MEDICAL_CERTIFICATE",
  ADMISSION_DOCUMENT = "ADMISSION_DOCUMENT",
  DISMISSAL_DOCUMENT = "DISMISSAL_DOCUMENT",
  CERTIFICATE = "CERTIFICATE",
  PROPOSAL = "PROPOSAL", 
  MEMO = "MEMO", 
  LETTER = "LETTER", 
  FORM = "FORM", 
  POLICY = "POLICY", 
  PRESENTATION = "PRESENTATION", 
  OTHER = "OTHER"
}

export enum InvoiceStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  CANCELLED = "CANCELLED",
  OVERDUE = "OVERDUE"
}

export enum PayrollStatus {
  DRAFT = "DRAFT",
  PROCESSING = "PROCESSING", 
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED"
}

export enum PayslipStatus {
  DRAFT = "DRAFT",
  PROCESSED = "PROCESSED",
  PAID = "PAID",
  CANCELLED = "CANCELLED"
}

export enum VisitorStatus {
  EXPECTED = 'EXPECTED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  CANCELLED = 'CANCELLED'
}

export enum ProviderStatus {
  EXPECTED = 'EXPECTED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  CANCELLED = 'CANCELLED'
}

export enum MovementType {
  ENTRY = "ENTRY",
  EXIT = "EXIT", 
  ADJUSTMENT = "ADJUSTMENT",
  TRANSFER = "TRANSFER"
}

export enum ProductStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE", 
  DISCONTINUED = "DISCONTINUED"
}

// Descrições dos tipos de movimentação
export const MovementTypeDescriptions: Record<MovementType, string> = {
  [MovementType.ENTRY]: 'Entrada',
  [MovementType.EXIT]: 'Saída',
  [MovementType.ADJUSTMENT]: 'Ajuste',
  [MovementType.TRANSFER]: 'Transferência'
};

// Descrições dos status dos produtos
export const ProductStatusDescriptions: Record<ProductStatus, string> = {
  [ProductStatus.ACTIVE]: 'Ativo',
  [ProductStatus.INACTIVE]: 'Inativo',
  [ProductStatus.DISCONTINUED]: 'Descontinuado'
};