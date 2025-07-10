'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { getTickets } from '@/servers/support/support.action';
import { Ticket } from '@/types/support/support.type';

interface NotificationHookProps {
  initialTickets: Ticket[];
  pollingInterval?: number;
  enabled?: boolean;
  maxRetries?: number;
  backoffMultiplier?: number;
}

interface NotificationState {
  isPolling: boolean;
  lastCheck: Date | null;
  errorCount: number;
  consecutiveErrors: number;
  isDisabledDueToErrors: boolean;
  nextRetryAt: Date | null;
}

export function useSupportNotifications({
  initialTickets,
  pollingInterval = 60000, // Aumentado para 60 segundos
  enabled = true,
  maxRetries = 10, // Aumentado para ser mais tolerante
  backoffMultiplier = 1.5 // Reduzido para crescimento mais suave
}: NotificationHookProps) {
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [notificationState, setNotificationState] = useState<NotificationState>({
    isPolling: false,
    lastCheck: null,
    errorCount: 0,
    consecutiveErrors: 0,
    isDisabledDueToErrors: false,
    nextRetryAt: null
  });

  const knownTicketIdsRef = useRef(new Set(initialTickets.map(t => t.id)));
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Função para calcular delay de backoff exponencial
  const getBackoffDelay = useCallback((errorCount: number) => {
    const baseDelay = pollingInterval;
    const maxDelay = 5 * 60 * 1000; // Máximo de 5 minutos
    const delay = Math.min(baseDelay * Math.pow(backoffMultiplier, errorCount), maxDelay);
    return delay;
  }, [pollingInterval, backoffMultiplier]);

  // Função para detectar novos tickets
  const detectNewTickets = useCallback((newTickets: Ticket[]) => {
    // Só detectar novos tickets se tivermos dados anteriores válidos
    if (knownTicketIdsRef.current.size === 0) {
      // Primeira execução - apenas inicializar IDs conhecidos
      newTickets.forEach(ticket => {
        knownTicketIdsRef.current.add(ticket.id);
      });
      return 0;
    }

    const newTicketsList = newTickets.filter(
      ticket => !knownTicketIdsRef.current.has(ticket.id)
    );

    if (newTicketsList.length > 0) {
      // Atualizar conjunto de IDs conhecidos
      newTicketsList.forEach(ticket => {
        knownTicketIdsRef.current.add(ticket.id);
      });

      // Mostrar notificação para cada novo ticket (máximo 3 por vez)
      const ticketsToNotify = newTicketsList.slice(0, 3);
      
      ticketsToNotify.forEach(ticket => {
        toast.success('Novo ticket recebido!', {
          description: `${ticket.nomeRemetente}: ${ticket.assunto.substring(0, 50)}${ticket.assunto.length > 50 ? '...' : ''}`,
          duration: 8000,        
        });
      });

      // Se houver mais de 3 tickets novos, mostrar uma notificação resumida
      if (newTicketsList.length > 3) {
        const remaining = newTicketsList.length - 3;
        toast.info(`${remaining} ticket${remaining > 1 ? 's' : ''} adiciona${remaining > 1 ? 'is' : 'l'} recebido${remaining > 1 ? 's' : ''}`, {
          duration: 5000
        });
      }

      return newTicketsList.length;
    }

    return 0;
  }, []);

  // Função para buscar novos tickets com tratamento robusto de erros
  const checkForNewTickets = useCallback(async () => {
    if (!enabled || notificationState.isDisabledDueToErrors) return;

    // Cancelar requisição anterior se ainda estiver pendente
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Criar novo controller para esta requisição
    abortControllerRef.current = new AbortController();

    try {
      setNotificationState(prev => ({ 
        ...prev, 
        isPolling: true,
        nextRetryAt: null
      }));      const response = await getTickets({
        limit: 50, // Aumentado de volta para 50
        page: 1
      });

      if (response?.tickets) {
        detectNewTickets(response.tickets);
        
        setTickets(response.tickets);
        setNotificationState(prev => ({
          ...prev,
          lastCheck: new Date(),
          isPolling: false,
          consecutiveErrors: 0, // Reset contador de erros consecutivos
          errorCount: prev.errorCount
        }));
      } else {
        throw new Error('Resposta vazia ou inválida');
      }
    } catch (error) {
      // Ignorar erros de abort (quando component desmonta)
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }

      const newConsecutiveErrors = notificationState.consecutiveErrors + 1;
      const shouldDisable = newConsecutiveErrors >= maxRetries;
      
      setNotificationState(prev => ({
        ...prev,
        isPolling: false,
        errorCount: prev.errorCount + 1,
        consecutiveErrors: newConsecutiveErrors,
        isDisabledDueToErrors: shouldDisable,
        nextRetryAt: shouldDisable ? null : new Date(Date.now() + getBackoffDelay(newConsecutiveErrors))
      }));

      if (shouldDisable) {
        // Parar polling se muitos erros consecutivos
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        toast.error('🚫 Notificações de tickets temporariamente desabilitadas', {
          description: 'Muitos erros consecutivos. Clique para reativar manualmente.',
          duration: 10000,
          action: {
            label: 'Reativar',
            onClick: () => {
              setNotificationState(prev => ({
                ...prev,
                isDisabledDueToErrors: false,
                consecutiveErrors: 0
              }));
              // Reiniciar polling
              if (!intervalRef.current) {
                intervalRef.current = setInterval(checkForNewTickets, pollingInterval);
                checkForNewTickets();
              }
            }
          }
        });      } else if (newConsecutiveErrors === 5) {
        // Aviso após 5 erros consecutivos (aumentado de 3)
        toast.warning('⚠️ Problemas de conectividade detectados', {
          description: 'Tentando novamente com intervalo maior...',
          duration: 5000
        });
      }
    }
  }, [enabled, notificationState.isDisabledDueToErrors, notificationState.consecutiveErrors, detectNewTickets, maxRetries, getBackoffDelay, pollingInterval]);

  // Configurar polling inteligente
  useEffect(() => {
    if (!enabled || notificationState.isDisabledDueToErrors) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Calcular delay baseado no número de erros consecutivos
    const currentDelay = notificationState.consecutiveErrors > 0 
      ? getBackoffDelay(notificationState.consecutiveErrors)
      : pollingInterval;

    // Primeira verificação após delay inicial
    const initialDelay = Math.min(10000, currentDelay); // Máximo 10s para primeira verificação
    const initialTimeout = setTimeout(() => {
      checkForNewTickets();
    }, initialDelay);

    // Configurar polling regular
    intervalRef.current = setInterval(checkForNewTickets, currentDelay);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, pollingInterval, checkForNewTickets, notificationState.isDisabledDueToErrors, notificationState.consecutiveErrors, getBackoffDelay]);
  // Limpar recursos ao desmontar
  useEffect(() => {
    const currentInterval = intervalRef.current;
    const currentRetryTimeout = retryTimeoutRef.current;
    const currentAbortController = abortControllerRef.current;
    
    return () => {
      if (currentInterval) {
        clearInterval(currentInterval);
      }
      if (currentRetryTimeout) {
        clearTimeout(currentRetryTimeout);
      }
      if (currentAbortController) {
        currentAbortController.abort();
      }
    };
  }, []);

  // Função para toggle manual com reset de erros
  const togglePolling = useCallback(() => {
    if (intervalRef.current || notificationState.isPolling) {
      // Parar polling
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setNotificationState(prev => ({ 
        ...prev, 
        isPolling: false,
        isDisabledDueToErrors: false,
        consecutiveErrors: 0
      }));
    } else {
      // Iniciar polling
      setNotificationState(prev => ({
        ...prev,
        isDisabledDueToErrors: false,
        consecutiveErrors: 0
      }));
      intervalRef.current = setInterval(checkForNewTickets, pollingInterval);
      checkForNewTickets();
    }
  }, [checkForNewTickets, pollingInterval, notificationState.isPolling]);

  // Função para verificar manualmente (com throttling)
  const checkNow = useCallback(() => {
    if (notificationState.isPolling) return; // Evitar verificações simultâneas
    
    setNotificationState(prev => ({
      ...prev,
      isDisabledDueToErrors: false,
      consecutiveErrors: Math.max(0, prev.consecutiveErrors - 1) // Reduzir contador como "recompensa"
    }));
    
    checkForNewTickets();
  }, [checkForNewTickets, notificationState.isPolling]);

  return {
    tickets,
    notificationState,
    togglePolling,
    checkNow,
    isEnabled: enabled && !!intervalRef.current && !notificationState.isDisabledDueToErrors
  };
}
