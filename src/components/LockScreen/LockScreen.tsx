"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { logoutClient } from '@/lib/cookieClient/cookieClient';

// Criar instância da API específica para LockScreen (sem interceptors de redirecionamento)
const lockScreenApi = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

interface LockScreenProps {
  isOpen: boolean;
  userEmail: string;
  onUnlock: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  isOpen,
  userEmail,
  onUnlock
}) => {  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const failedAttemptsRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowPassword(false);
      setIsValidating(false);
      failedAttemptsRef.current = 0;
    }
  }, [isOpen]);

  // Função para validar senha
  const validatePassword = useCallback(async () => {
    if (!password.trim()) {
      toast.error('Digite sua senha');
      return;
    }

    setIsValidating(true);

    try {
      const response = await lockScreenApi.post('/auth', {
        email: userEmail,
        password: password
      });      if (response.data && response.data.success && response.data.token) {
        toast.success('Tela desbloqueada com sucesso!');
        setPassword('');
        failedAttemptsRef.current = 0;
        onUnlock();
        return;
      } else {
        throw new Error('Resposta inválida da API');
      }
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { status?: number } };        if (axiosError.response?.status === 401) {
          // Incrementar tentativas usando useRef
          const newAttempts = failedAttemptsRef.current + 1;
          failedAttemptsRef.current = newAttempts;
            if (newAttempts >= 3) {
            // Após 3 tentativas, fazer logout automático
            toast.error('Muitas tentativas falhadas. Redirecionando para login...');
            
            // Limpar estado persistido do bloqueio antes do logout
            if (typeof window !== 'undefined') {
              try {
                localStorage.removeItem('globoo_lock_state');
                localStorage.removeItem('globoo_last_activity');
              } catch {
                // Ignorar erro de localStorage
              }
            }
            
            setTimeout(() => {
              logoutClient();
            }, 1500); // Aguardar 1.5s para mostrar o toast
          } else {
            toast.error(`Senha incorreta. Tentativas restantes: ${3 - newAttempts}`);
          }
        } else {
          toast.error('Erro de conexão. Tente novamente.');
        }
      } else {
        toast.error('Erro inesperado. Tente novamente.');
      }
      
      setPassword('');    } finally {
      setIsValidating(false);
    }
  }, [password, userEmail, onUnlock]);

  // Função para submit do form
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidating) {
      validatePassword();
    }
  }, [validatePassword, isValidating]);

  // Função para teclas
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isValidating) {
      validatePassword();
    }
  }, [validatePassword, isValidating]);

  // Função para mudança de senha
  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
  }, []);

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={() => {}}>
          <DialogContent 
            className="max-w-md p-0 bg-transparent border-0 shadow-none"
            showCloseButton={false}
          >
            <DialogTitle className="absolute left-[-10000px] top-auto w-px h-px overflow-hidden">
              Tela Bloqueada
            </DialogTitle>
            <DialogDescription className="absolute left-[-10000px] top-auto w-px h-px overflow-hidden">
              Sistema bloqueado por inatividade. Digite sua senha para continuar.
            </DialogDescription>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4"
              >
                {/* Logo/Header */}
                <div className="text-center mb-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring", damping: 15 }}
                    className="inline-flex items-center justify-center w-16 h-16 bg-cyan-100 dark:bg-cyan-900/30 rounded-full mb-4"
                  >
                    <Lock className="w-8 h-8 text-cyan-600 dark:text-cyan-400" />
                  </motion.div>
                  
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Tela Bloqueada
                  </h2>
                  
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Sistema bloqueado por inatividade
                  </p>
                </div>

                {/* User Info */}
                <div className="mb-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Usuário logado:
                  </p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {userEmail}
                  </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium mb-3 text-gray-700 dark:text-gray-300">
                      Digite sua senha para desbloquear:
                    </label>
                    
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={handlePasswordChange}
                        onKeyDown={handleKeyDown}
                        placeholder="Sua senha"
                        disabled={isValidating}
                        className="pr-12 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        autoFocus
                      />
                      
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isValidating}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>                  {/* Buttons */}
                  <div className="flex flex-col space-y-3 pt-4">
                    <Button
                      type="submit"
                      disabled={isValidating || !password.trim()}
                      className="w-full bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-600 dark:hover:bg-cyan-700"
                    >
                      {isValidating ? (
                        <div className="flex items-center">
                          <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                          Validando...
                        </div>
                      ) : (
                        'Desbloquear'
                      )}
                    </Button>                  
                    </div>
                </form>
              </motion.div>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
};
