"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Clock, FileText, MessageSquare } from "lucide-react";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";
import { getTimeSheetsByWorker } from "@/servers/timeSheet/timeSheet.actions";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle  
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Funções utilitárias (mantidas como estão)
const formatDateTime = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return "Não registrada";

  try {
    // Se for uma string ISO (formato que vem do backend)
    if (typeof dateInput === 'string' && dateInput.includes('T')) {      
      const [datePart, timePart] = dateInput.split('T');
      const [year, month, day] = datePart.split('-');
      
      // Pegar apenas HH:MM do time part
      const time = timePart.substring(0, 5);
      
      // Formatar no padrão brasileiro
      return `${day}/${month}/${year} às ${time}`;
    }
    
    // Para outros formatos, usar o código original
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(date.getTime())) return "Data inválida";

    // Formata a data para o padrão brasileiro
    const formattedDate = date.toLocaleDateString("pt-BR");
    const formattedTime = date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });

    // Retorna a data e hora formatadas
    return `${formattedDate} às ${formattedTime}`;
  } catch (error) {

    // Captura erros de formatação e retorna uma mensagem de erro
    console.error("Erro formatando data:", error);
    return "Erro no formato";
  }
};

// Formata a data para o formato "dd/mm/yyyy"
const formatDate = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return "Não registrada";

  // Verifica se a data é válida
  try {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(date.getTime())) return "Data inválida";
    
    // Formata a data para "dd/mm/yyyy"
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    // Retorna a data formatada
    return `${day}/${month}/${year}`;
  } catch (error) {
    // Captura erros de formatação e retorna uma mensagem de erro
    console.error("Erro formatando data:", error);
    return "Erro no formato";
  }
};

// Interface para as propriedades do modal
interface LogHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  worker: Worker;
}

// Componente Modal para Exibir Histórico de Registros de Ponto
export const LogHistoryModal: React.FC<LogHistoryModalProps> = ({ isOpen, onClose, worker }) => {
  const [timeSheets, setTimeSheets] = useState<TimeSheet[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  
  // Função para buscar os registros de ponto do trabalhador
  const fetchWorkerTimeSheets = useCallback(async (workerId: string) => {
    setLoading(true);
    try {

      // Chama a função para buscar os registros de ponto do trabalhador
      const data = await getTimeSheetsByWorker(workerId);
      setTimeSheets(data);
    } catch (error) {

      // Captura erros ao buscar os registros de ponto e exibe uma mensagem de erro
      console.error('Erro ao buscar registros de ponto:', error);
      setTimeSheets([]);
    } finally {
      setLoading(false);
    }
  }, []);
  
  // Efeito para buscar os registros de ponto quando o modal é aberto
  useEffect(() => {
    if (isOpen && worker.id) {
      fetchWorkerTimeSheets(worker.id);
    }
  }, [isOpen, worker.id, fetchWorkerTimeSheets]);

  // Agrupa os registros de ponto por data
  const groupTimeSheetsByDate = useCallback((): Record<string, TimeSheet[]> => {
    const grouped: Record<string, TimeSheet[]> = {};

    // Verifica se timeSheets é um array e não está vazio
    if (timeSheets && timeSheets.length > 0) {
      timeSheets.forEach((timeSheet) => {
        let dateToUse: string | Date;

        // Determina a data a ser usada com base nas propriedades do timeSheet
        if (timeSheet.isAbsent) {
          dateToUse = timeSheet.createdAt || timeSheet.date || new Date().toISOString();
        } else if (timeSheet.entryTime) {
          dateToUse = timeSheet.entryTime;
        } else if (timeSheet.date) {
          dateToUse = timeSheet.date;
        } else {
          dateToUse = new Date().toISOString();
        }
        
        // Normaliza a data para o meio do dia (12:00)
        const date = new Date(dateToUse);
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();
        
        // Cria uma nova data normalizada para o meio do dia
        const normalizedDate = new Date(year, month, day, 12, 0, 0);
        const dateKey = normalizedDate.toISOString().split("T")[0];

        // Agrupa os registros de ponto pela data normalizada
        if (!grouped[dateKey]) {
          grouped[dateKey] = [];
        }
        
        // Adiciona o registro de ponto ao grupo correspondente
        grouped[dateKey].push(timeSheet);
      });
    }

    // Ordena os grupos por data (do mais recente para o mais antigo)
    return grouped;
  }, [timeSheets]);

  // Agrupa os registros de ponto por data e memoiza o resultado
  const groupedTimeSheets = useMemo(() => groupTimeSheetsByDate(), [groupTimeSheetsByDate]);
  
  // Ordena as datas dos registros de ponto do mais recente para o mais antigo
  const sortedDates = useMemo(() => 
    Object.keys(groupedTimeSheets).sort(
      (a, b) => new Date(b).getTime() - new Date(a).getTime()
    ), 
    [groupedTimeSheets]
  );

  // Renderiza o modal com o histórico de registros de ponto
  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) onClose();
    }}>

      {/* Conteúdo do Histórico de Ponto */}
      <DialogContent className="sm:max-w-3xl max-h-[90vh] bg-white dark:bg-gray-900 border dark:border-gray-700 shadow-lg">
        <DialogHeader className="pb-4 border-b dark:border-gray-700">
          <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-white">
            {`Histórico de Ponto - ${worker.name}`}
          </DialogTitle>
          <div className="flex items-center mt-4 px-5 py-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 shadow-sm">
            <div className="text-sm text-gray-700 dark:text-gray-300 mr-6 flex items-center">
              <span className="font-medium mr-1">Cargo:</span> 
              <span className="bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 px-2 py-0.5 rounded">
                {worker.position}
              </span>
            </div>
            <div className="text-sm text-gray-700 dark:text-gray-300 flex items-center">
              <span className="font-medium mr-1">E-mail:</span> 
              <span className="italic">{worker.email}</span>
            </div>
          </div>
        </DialogHeader>

        {/* Área para exibir o histórico de registros de ponto */}
        <div className="flex-1 max-h-[60vh] overflow-y-auto pr-1 mt-4 custom-scrollbar">
          <h3 className="text-lg font-medium mb-5 flex items-center text-gray-800 dark:text-gray-200">
            <Calendar className="mr-2 text-cyan-500 dark:text-cyan-400" size={18} />
            Histórico de Registros de Ponto
          </h3>

          {/* Exibe um carregamento ou uma mensagem se não houver registros */}
          {loading ? (
            <div className="flex justify-center py-8">
              <motion.div
                className="w-10 h-10 border-4 border-gray-200 dark:border-gray-700 rounded-full"
                style={{ borderTopColor: "var(--cyan-500)" }}
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </div>
            // Exibe uma mensagem se não houver registros de ponto
          ) : sortedDates.length === 0 ? (
            <div className="text-center py-10 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-700 ">
              <FileText className="mx-auto mb-3 text-gray-400 dark:text-gray-500" size={32} />
              Nenhum registro de ponto encontrado
            </div>
          ) : (
            // Mapeia os registros de ponto agrupados por data
            <AnimatePresence>
              <div className="space-y-5">
                {sortedDates.map((dateKey, dateIndex) => (
                  <motion.div 
                    key={dateKey} 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: dateIndex * 0.05 }}
                    className="border dark:border-gray-700 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200"
                  >
                    {/* Cabeçalho do registro de ponto */}
                    <div className="bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 px-5 py-3 font-medium text-gray-800 dark:text-gray-200 border-b dark:border-gray-700">
                      {(() => {
                        const firstTimeSheet = groupedTimeSheets[dateKey][0];
                        let dateObj: Date;
                        
                        // Determina a data a ser usada com base nas propriedades do primeiro registro
                        if (firstTimeSheet.isAbsent && firstTimeSheet.createdAt) {
                          dateObj = new Date(firstTimeSheet.createdAt);
                        } else if (firstTimeSheet.entryTime) {
                          dateObj = new Date(firstTimeSheet.entryTime);
                        } else if (firstTimeSheet.date) {
                          // Se a data for uma string, converte para Date
                          if (typeof firstTimeSheet.date === 'string') {
                            const datePart = firstTimeSheet.date.split('T')[0];
                            const [year, month, day] = datePart.split('-').map(Number);
                            dateObj = new Date(year, month - 1, day, 12, 0, 0);
                          } else {
                            dateObj = new Date(firstTimeSheet.date);
                          }
                        } else {
                          dateObj = new Date(dateKey);
                        }
                        
                        // Formata a data para exibição
                        const weekdays = [
                          'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 
                          'quinta-feira', 'sexta-feira', 'sábado'
                        ];

                        // Lista de meses em português
                        const months = [
                          'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
                          'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
                        ];
                        
                        // Obtém o dia da semana, dia, mês e ano
                        const weekday = weekdays[dateObj.getDay()];
                        const day = dateObj.getDate();
                        const month = months[dateObj.getMonth()];
                        const year = dateObj.getFullYear();
                        
                        // Retorna a data formatada
                        return `${weekday}, ${day} de ${month} de ${year}`;
                      })()}
                    </div>

                    {/* Mapeia os registros de ponto para exibição */}
                    <div className="divide-y dark:divide-gray-700 bg-white dark:bg-gray-900">
                      {groupedTimeSheets[dateKey].map((timeSheet, idx) => (
                        <motion.div 
                          key={idx} 
                          className="px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-150"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.1 + idx * 0.05 }}
                        >
                          {timeSheet.isAbsent ? (
                            <div className="flex flex-col">
                              <div className="flex items-center text-amber-600 dark:text-amber-500">
                                <FileText size={18} className="mr-2 flex-shrink-0" />
                                <span className="font-medium">Dia não trabalhado</span>
                                <span className="text-gray-500 dark:text-gray-400 ml-2 text-sm bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                                  {formatDate(timeSheet.createdAt || timeSheet.date)}
                                </span>
                              </div>
                              
                              {/* Exibe o motivo da ausência, se houver */}
                              {timeSheet.notes && (
                                <div className="flex items-start text-gray-700 dark:text-gray-300 mt-3 ml-6 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800/30">
                                  <MessageSquare size={16} className="mr-2 mt-0.5 flex-shrink-0 text-amber-500 dark:text-amber-400" />
                                  <span className="text-sm break-words whitespace-normal overflow-wrap-anywhere">
                                    <strong>Motivo:</strong> {timeSheet.notes}
                                  </span>
                                </div>
                              )}
                              
                              {/* Exibe a entrada atrasada, se houver */}
                              {timeSheet.entryTime && (
                                <div className="flex items-center text-green-600 dark:text-green-500 mt-3 ml-6 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                  <Clock size={16} className="mr-2 flex-shrink-0" />
                                  <span>Entrada atrasada: {formatDateTime(timeSheet.entryTime)}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            // Exibe os registros de ponto normais
                            <div className="space-y-3">
                              <div className="flex items-center text-green-600 dark:text-green-500 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                <Clock size={18} className="mr-2 flex-shrink-0" />
                                <span className="font-medium">Entrada:</span> 
                                <span className="ml-1">{formatDateTime(timeSheet.entryTime)}</span>
                              </div>

                              {/* Exibe a saída, se houver */}
                              {timeSheet.leaveTime && (
                                <div className="flex items-center text-red-600 dark:text-red-500 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                                  <Clock size={18} className="mr-2 flex-shrink-0" />
                                  <span className="font-medium">Saída:</span> 
                                  <span className="ml-1">{formatDateTime(timeSheet.leaveTime)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>
          )}
        </div>

        {/* Rodapé do modal com botão de fechar */}
        <DialogFooter className="mt-6 pt-4 border-t dark:border-gray-700">
          <Button 
            variant="secondary" 
            onClick={onClose}
            className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors cursor-pointer"
          >
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
