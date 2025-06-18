
// Constantes para o Gerenciamento da Folha de Ponto
export const TIME_SHEET_CONSTANTS = {
  CACHE_TTL: 5 * 60 * 1000, // 5 minutos
  DAYS_TO_FETCH: 30,
  POLLING_INTERVAL: 30 * 1000, // 30 segundos para atualização automática
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000,
} as const;

// Cores dos status para entradas da folha de ponto
export const STATUS_COLORS = {
  Presente: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  Faltou: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  Atrasado: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  Ausente: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
} as const;

// Variantes de animação para a lista de entradas da folha de ponto
export const ANIMATION_VARIANTS = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  },

  // Animação para cada item da lista
  item: {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 260, damping: 20 }
    }
  }
} as const;