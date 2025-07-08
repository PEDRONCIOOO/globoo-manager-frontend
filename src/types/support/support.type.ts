// Interface para ticket de suporte
export interface Ticket {
  id: string;
  assunto: string;
  corpo: string;
  idioma: string;
  status: 'recebido' | 'em_andamento' | 'respondido' | 'resolvido' | 'fechado' | 'respondido';
  emailRemetente: string;
  nomeRemetente: string;
  recebidoEm: Date;
  respondidoEm: Date | null;
  atendente: string | null;
  messageId: string;
  temAnexos: boolean;
  createdAt: Date;
 
}
 
 
// Interface para ticket completo com logs e respostas
export interface TicketCompleto extends Ticket {
  logs: Array<{
    id: string;
    mensagem: string;
    tipo: string;
    createdAt: Date;
  }>;
  respostas: Array<{
    id: string;
    conteudo: string;
    enviadoEm: Date;
  }>;
}
 
// Interface para resposta de ticket
export interface RespostaTicket {
  id: string;
  ticketId: string;
  conteudo: string;
  remetente: string;
  enviadoEm: Date;
  messageId?: string;
  status: 'enviado' | 'falhado' | 'aguardando';
}
 
// ==================== INTERFACES DE EMAIL ====================
 
// Interface para dados de email recebido
export interface EmailRecebido {
  emailId: string;
  messageId: string;
  subject: string;
  from: string;
  fromName?: string;
  receivedDateTime: string;
  bodyPreview: string;
  bodyContent?: string;
  hasAttachments: boolean;
  priority?: 'high' | 'normal' | 'low';
}
 
// Interface para dados de envio de resposta
export interface DadosResposta {
  ticketId: string;
  conteudo: string;
  remetente: string;
  assuntoResposta?: string;
  anexos?: Array<{
    nome: string;
    conteudoBase64: string;
    tipoConteudo: string;
  }>;
}
 
// Interface para anexo processado
export interface AnexoProcessado {
  id: string;
  nome: string;
  tipoConteudo: string;
  tamanho: number;
  isInline: boolean;
  ehImagem: boolean;
  ehDocumento: boolean;
  dataModificacao: Date;
  conteudoBase64?: string;
}
 
// ==================== INTERFACES DE ESTATÍSTICAS ====================
 
// Interface para estatísticas do sistema
export interface EstatisticasSistema {
  tickets: {
    total: number;
    abertos: number;
    em_andamento: number;
    resolvidos: number;
    fechados: number;    
    porStatus: {
      aberto: number;
      em_andamento: number;
      aguardando_usuario: number;
      pendente: number;
      resolvido: number;
      fechado: number;
      respondido: number;
    };
  };
  respostas: {
    total: number;
    enviadas: number;
    falhadas: number;
    pendentes: number;
  };
  filas: {
    emailProcessing: QueueStats;
    responseSending: QueueStats;
    emailSync: QueueStats;
  };
 
  periodo: string;
  consultadoEm: string;
}
 
// Interface para estatísticas diárias do suporte
export interface EstatisticasDiarias {
  data: string;
  recebidos: number;           // Tickets recebidos no dia
  abertos: number;             // Tickets que foram abertos/criados no dia
  emAndamento: number;         // Tickets que estão em andamento no dia
  respondidos: number;         // Tickets que foram respondidos no dia
  resolvidos: number;          // Tickets que foram resolvidos no dia
  fechados: number;            // Tickets que foram fechados no dia
  tempoMedioResposta: number | null; // Tempo médio de resposta em horas (para tickets respondidos no dia)
  ticketsComAnexos: number;    // Tickets recebidos no dia que têm anexos
  respostasEnviadas: number;   // Total de respostas enviadas no dia
  porIdioma: Record<string, number>; // Distribuição por idioma dos tickets recebidos no dia
  porAtendente: Record<string, number>; // Distribuição por atendente dos tickets atendidos no dia
}
 
// Interface para resposta de estatísticas históricas
export interface EstatisticasHistoricas {
  periodo: {
    dias: number;
    dataInicio: string;
    dataFim: string;
  };
  totais: {
    recebidos: number;
    respondidos: number;
    resolvidos: number;
    fechados: number;
    respostasEnviadas: number;
  };
  estatisticasPorDia: EstatisticasDiarias[];
  consultadoEm: string;
}
 
// Interface para estatísticas de fila
export interface QueueStats {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: number;
}
 
// Interface para métricas de performance
export interface MetricasPerformance {
  filas: Array<{
    nome: string;
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    throughput: number;
    tempoMedioProcessamento: number;
  }>;
  alertas: string[];
  recomendacoes: string[];
  consultadoEm: string;
}
 
// ==================== INTERFACES DE CONFIGURAÇÃO ====================
 
// Interface para configuração Microsoft
export interface ConfiguracaoMicrosoft {
  configurationComplete: boolean;
  tenantId: boolean;
  clientId: boolean;
  clientSecret: boolean;
  consultadoEm: string;
}
 
// Interface para diagnóstico de conexão
export interface DiagnosticoConexao {
  saudeGeral: 'ok' | 'aviso' | 'erro';
  conexaoMicrosoft: boolean;
  conexaoRedis: boolean;
  conexaoBanco: boolean;
  testeEnvioEmail: boolean;
  problemas: string[];
  recomendacoes: string[];
  tempoResposta: number;
  consultadoEm: string;
}
 
// ==================== INTERFACES DE AUTENTICAÇÃO ====================
 
// Interface para dados do usuário autenticado
export interface UsuarioAutenticado {
  userId?: string;
  email?: string;
  role?: string;
  permissions?: string[];
}
 
// Interface para estatísticas de autenticação
export interface EstatisticasAuth {
  blockedIps: number;
  recentFailures: number;
}
 
// ==================== INTERFACES DE FORMATAÇÃO ====================
 
// Interface para opções de formatação de texto
export interface OpcoesFormatacao {
  removerHtml?: boolean;
  normalizarEspacos?: boolean;
  removerCaracteresEspeciais?: boolean;
  limitarLinhas?: number;
  limitarCaracteres?: number;
  preservarQuebrasLinha?: boolean;
  removerAssinaturas?: boolean;
  removerCitacoes?: boolean;
}
 
// ==================== INTERFACES DE RESPOSTA DA API ====================
 
// Interface base para respostas da API
export interface RespostaAPI<T = unknown> {
  message: string;
  data?: T;
  error?: string;
  timestamp: string;
}
 
// Interface para resposta de listagem paginada
export interface RespostaListagem<T> extends RespostaAPI<T[]> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
 
// Interface para resposta de criação
export interface RespostaCriacao extends RespostaAPI {
  id: string;
  status: string;
}
 
// Interface para resposta de saúde do sistema
export interface RespostaSaude {
  status: 'healthy' | 'degraded' | 'unhealthy';
  message: string;
  services: {
    database: boolean;
    redis: boolean;
    microsoft: boolean;
    queues: boolean;
  };
  uptime: number;
  timestamp: string;
}
 
// ==================== TYPES E ENUMS ====================
 
// Tipos para status de ticket
export type StatusTicket = 'aberto' | 'em_andamento' | 'aguardando_usuario' | 'resolvido' | 'fechado';
 
// Tipos para prioridade
export type Prioridade = 'high' | 'normal' | 'low';
 
// Tipos para método de autenticação
export type MetodoAuth = 'api_key' | 'bearer_token';
 
// Tipos para tipo de conteúdo de email
export type TipoConteudo = 'text' | 'html';
 
// Tipos para status de resposta
export type StatusResposta = 'enviado' | 'falhado' | 'aguardando';
 
// Tipos para saúde do sistema
export type SaudeSistema = 'ok' | 'aviso' | 'erro';
 
// ==================== INTERFACES DE JOBS/FILAS ====================
 
// Interface para dados do job de processamento de email
export interface EmailJobData {
  emailId: string;
  messageId: string;
  subject: string;
  from: string;
  receivedDateTime: string;
  bodyPreview: string;
  hasAttachments: boolean;
  priority?: Prioridade;
}
 
// Interface para dados do job de resposta
export interface ResponseJobData {
  ticketId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  originalMessageId?: string;
  attachments?: Array<{
    name: string;
    contentType: string;
    size: number;
    contentBytes: string;
  }>;
}