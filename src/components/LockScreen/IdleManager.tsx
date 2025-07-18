"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LockScreen } from './LockScreen';
import { getCookieClient } from '@/lib/cookieClient/cookieClient';
import { getCookie } from 'cookies-next';

interface IdleManagerProps {
  children: React.ReactNode;
  timeout?: number; 
  enabled?: boolean;
  onLockStateChange?: (isLocked: boolean) => void;
}

// Eventos que detectam atividade do usuário
const ACTIVITY_EVENTS = [
  'mousedown',
  'mousemove', 
  'keypress',
  'scroll',
  'touchstart',
  'click'
] as const;

// Chaves para localStorage
const LOCK_STATE_KEY = 'globoo_lock_state';
const LAST_ACTIVITY_KEY = 'globoo_last_activity';

interface LockState {
  isLocked: boolean;
  userEmail: string;
  timestamp: number;
}

// Utilitários para localStorage
const getLockState = (): LockState | null => {
  if (typeof window === 'undefined') return null;
  
  try {
    const state = localStorage.getItem(LOCK_STATE_KEY);
    return state ? JSON.parse(state) : null;
  } catch {
    return null;
  }
};

const setLockState = (state: LockState) => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(LOCK_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar erro de localStorage
  }
};

const clearLockState = () => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(LOCK_STATE_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // Ignorar erro de localStorage
  }
};

const getLastActivity = (): number => {
  if (typeof window === 'undefined') return Date.now();
  
  try {
    const activity = localStorage.getItem(LAST_ACTIVITY_KEY);
    return activity ? parseInt(activity, 10) : Date.now();
  } catch {
    return Date.now();
  }
};

const setLastActivity = (timestamp: number) => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, timestamp.toString());
  } catch {
    // Ignorar erro de localStorage
  }
};

export const IdleManager: React.FC<IdleManagerProps> = ({
  children,
  timeout = 5 * 60 * 1000, 
  enabled = true,
  onLockStateChange
}) => {
  const [isLocked, setIsLocked] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Função para obter email do usuário do cookie
  const getUserEmail = useCallback(() => {
    try {
      const userCookie = getCookie('user');
      if (!userCookie || typeof userCookie !== 'string') return '';
      
      const user = JSON.parse(userCookie);
      return user.email || '';
    } catch {
      return '';
    }
  }, []);

  // Atualizar estado de bloqueio com persistência
  const updateLockState = useCallback((locked: boolean, email: string = '') => {
    setIsLocked(locked);
    if (email) {
      setUserEmail(email);
    }
    
    if (locked && email) {
      // Salvar estado bloqueado no localStorage
      setLockState({
        isLocked: true,
        userEmail: email,
        timestamp: Date.now()
      });
    } else {
      // Limpar estado do localStorage quando desbloqueado
      clearLockState();
    }
  }, []);

  // Reset do timer de inatividade
  const resetTimeout = useCallback(() => {
    if (!enabled) return;
    
    const now = Date.now();
    lastActivityRef.current = now;
    setLastActivity(now);
    
    // Limpar timeout anterior
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Definir novo timeout
    timeoutRef.current = setTimeout(() => {
      const email = getUserEmail();
      if (email) {
        updateLockState(true, email);
      }
    }, timeout);
  }, [enabled, timeout, getUserEmail, updateLockState]);

  // Handler de atividade
  const handleActivity = useCallback(() => {
    if (!isLocked && enabled) {
      resetTimeout();
    }
  }, [isLocked, enabled, resetTimeout]);

  // Função para desbloquear
  const handleUnlock = useCallback(() => {
    updateLockState(false);
    onLockStateChange?.(false);
    resetTimeout();
  }, [resetTimeout, onLockStateChange, updateLockState]);

  // Verificar estado persistido na inicialização
  useEffect(() => {
    if (!enabled) return;

    const token = getCookieClient();
    if (!token) {
      // Se não há token, limpar qualquer estado de bloqueio
      clearLockState();
      return;
    }

    const persistedState = getLockState();
    const currentUserEmail = getUserEmail();
    
    if (persistedState && persistedState.isLocked && persistedState.userEmail && currentUserEmail) {
      // Verificar se o estado persistido é do mesmo usuário
      if (persistedState.userEmail === currentUserEmail) {
        // Verificar se o bloqueio ainda é válido (não passou muito tempo)
        const now = Date.now();
        const timeSinceLock = now - persistedState.timestamp;
        
        // Se passou menos de 1 hora desde o bloqueio, manter bloqueado
        if (timeSinceLock < 60 * 60 * 1000) {
          setIsLocked(true);
          setUserEmail(persistedState.userEmail);
          return;
        }
      }
      
      // Estado inválido ou expirado, limpar
      clearLockState();
    }

    // Verificar se deveria estar bloqueado baseado na última atividade
    const lastActivity = getLastActivity();
    const timeSinceActivity = Date.now() - lastActivity;
    
    if (timeSinceActivity >= timeout && currentUserEmail) {
      // Deveria estar bloqueado
      updateLockState(true, currentUserEmail);
    } else {
      // Iniciar timer normalmente
      resetTimeout();
    }
  }, [enabled, timeout, getUserEmail, updateLockState, resetTimeout]);

  // Efeito para notificar mudanças no estado de bloqueio
  useEffect(() => {
    onLockStateChange?.(isLocked);
  }, [isLocked, onLockStateChange]);

  // Inicializar listeners de eventos
  useEffect(() => {
    if (!enabled) return;

    // Adicionar listeners
    ACTIVITY_EVENTS.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Cleanup
    return () => {
      ACTIVITY_EVENTS.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
    };
  }, [enabled, handleActivity]);

  // Cleanup quando componente desmonta
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <>
      {children}
      {enabled && (
        <LockScreen
          isOpen={isLocked}
          userEmail={userEmail}
          onUnlock={handleUnlock}
        />
      )}
    </>
  );
};
