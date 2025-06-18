"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, MessageSquare, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle  
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Interface Para as Props do Modal
interface AbsenceReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  workerName: string;
  isSubmitting: boolean;
}

// Componente Modal para Registrar Motivo de Falta
export const AbsenceReasonModal: React.FC<AbsenceReasonModalProps> = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  workerName, 
  isSubmitting 
}) => {
  const [reason, setReason] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Reseta o motivo quando o modal é aberto
  useEffect(() => {
    if (isOpen) {
      setReason("");
      setError("");
    }
  }, [isOpen]);

  // Função para lidar com a confirmação do motivo
  const handleConfirm = () => {
    const trimmedReason = reason.trim();
    
    if (!trimmedReason) {
      setError("Por favor, informe o motivo da falta");
      return;
    }
    
    // Chama a função de confirmação passando o motivo
    onConfirm(trimmedReason);
  };

  // Verifica se o motivo é válido para habilitar o botão de confirmação
  const canConfirm = reason.trim().length > 0;

  // Renderiza o modal
  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && !isSubmitting) {
        onClose();
      }
    }}>
      {/* Conteúdo do Modal */}
      <DialogContent className="sm:max-w-md bg-white dark:bg-gray-800 dark:border-gray-700 border-stone-200 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-stone-800 dark:text-white">
            Registrar Falta
          </DialogTitle>
          <DialogDescription className="text-sm text-stone-600 dark:text-gray-300 mt-2">
            Registrando falta para: <span className="font-medium text-stone-800 dark:text-cyan-300">{workerName}</span>              
          </DialogDescription>
          <p className="text-sm text-stone-500 dark:text-gray-400 mt-1">
            Data: {new Date().toLocaleDateString("pt-BR")}
          </p>
        </DialogHeader>

        {/* Campo de Texto para Motivo da Falta */}
        <div className="py-3">
          <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-3">
            <MessageSquare className="inline w-4 h-4 mr-1.5 text-cyan-600 dark:text-cyan-400" />
            Motivo da falta:
          </label>
          
          {/* Área de texto para o motivo */}
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Área de texto com validação e feedback visual */}
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setError("");
              }}
              placeholder="Descreva o motivo da falta..."
              className="w-full p-3 border border-stone-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-700 text-stone-900 dark:text-gray-100 
                         placeholder-stone-500 dark:placeholder-gray-400 
                         focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 
                         dark:focus:ring-cyan-400 dark:focus:border-cyan-400 
                         resize-none transition-colors duration-200"
              rows={4}
              maxLength={100}
              disabled={isSubmitting}
            />
          </motion.div>
          
          {/* Contador de caracteres e mensagem de erro */}
          <div className="flex justify-between items-center mt-1.5">
            <div className="text-xs text-stone-500 dark:text-gray-400">
              {reason.length}/100 caracteres
            </div>
            
            {/* Exibe mensagem de erro se houver */}
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-xs text-red-500 dark:text-red-400 flex items-center"
                >
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Rodapé do Modal com Botões */}
        <DialogFooter className="mt-2 border-t border-stone-200 dark:border-gray-700 pt-4">
          <div className="flex items-center justify-end space-x-4 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 border-stone-300 dark:border-gray-600 dark:text-gray-300 
                         hover:bg-stone-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={handleConfirm}
              disabled={!canConfirm || isSubmitting}
              className="h-10 bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 
                         text-white transition-colors shadow-sm hover:shadow-md"
            >
              {isSubmitting ? (
                <span className="flex items-center">
                  <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                  Registrando...
                </span>
              ) : (
                <span className="flex items-center cursor-pointer">
                  <FileText className="w-4 h-4 mr-2" />
                  Registrar Falta
                </span>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};