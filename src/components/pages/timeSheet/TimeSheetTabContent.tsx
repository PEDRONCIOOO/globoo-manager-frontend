"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";
import { getActiveWorkers } from "@/servers/worker/worker.actions";
import { 
  getTimeSheets, 
  handleCreateTimeSheet,
  handleUpdateTimeSheet
} from "@/servers/timeSheet/timeSheet.actions";

// Importar componentes separados
import { WorkerRow } from "@/components/pages/timeSheet/WorkerRow";
import { AbsenceReasonModal } from "@/components/pages/timeSheet/AbsenceReasonModal";

// Importar todas as funções utilitárias de data
import { 
  isSameDay, 
  formatDateForAPI,  
} from "@/utils/date/date";

// Variantes para animação
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

// Variantes para animação de itens
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 20 }
  }
};

// Props para o componente TimeSheetTabContent (versão para usar dentro de abas)
interface TimeSheetTabContentProps {
  initialWorkers: Worker[];
  initialWorkerTimeSheets: Record<string, TimeSheet[]>;
  isActive?: boolean;
}

// Componente do conteúdo do controle de ponto para usar em abas
export default function TimeSheetTabContent({ 
  initialWorkers, 
  initialWorkerTimeSheets,
  isActive = true
}: TimeSheetTabContentProps) {
  // Estados principais
  const [workers, setWorkers] = useState<Worker[]>(initialWorkers);
  const [workerTimeSheets, setWorkerTimeSheets] = useState<Record<string, TimeSheet[]>>(
    initialWorkerTimeSheets
  );  
  
  // Estados de loading e submissão
  const [loading, setLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loadingWorkerId, setLoadingWorkerId] = useState<string | null>(null);
    // Estados para busca e modal de falta
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState<boolean>(false);
  const [selectedWorkerForAbsence, setSelectedWorkerForAbsence] = useState<{ 
    id: string; 
    name: string 
  } | null>(null);
  // Função para atualizar a folha de ponto no estado
  const updateTimeSheetInState = useCallback((
    workerId: string, 
    timeSheet: TimeSheet, 
    action: 'create' | 'update'
  ) => {  
    // Verifica se o ID do trabalhador é válido
    setWorkerTimeSheets(prev => {
      const workerSheets = [...(prev[workerId] || [])];
        // Se for criação, adiciona ao array
      if (action === 'create') {
        const newSheets = [...workerSheets, timeSheet];        // Ordena do mais antigo para o mais recente (ordem crescente)
        const sortedSheets = newSheets.sort((a, b) => {
          const dateA = new Date(a.entryTime || a.date || a.createdAt);
          const dateB = new Date(b.entryTime || b.date || b.createdAt);
          return dateA.getTime() - dateB.getTime(); // Mais antigo primeiro
        });
        
        return {
          ...prev,
          [workerId]: sortedSheets
        };
      } else {
        // Se for atualização, substitui o item existente
        const updatedSheets = workerSheets.map(sheet => 
          sheet.id === timeSheet.id ? {...sheet, ...timeSheet} : sheet
        );
        
        // Se não encontrou o item para atualizar, adiciona-o
        if (!workerSheets.some(sheet => sheet.id === timeSheet.id)) {
          updatedSheets.push(timeSheet);
        }
          // Ordena as folhas de ponto por data, mais antigo primeiro (ordem crescente)
        const sortedSheets = updatedSheets.sort((a, b) => {
          const dateA = new Date(a.entryTime || a.date || a.createdAt);
          const dateB = new Date(b.entryTime || b.date || b.createdAt);
          return dateA.getTime() - dateB.getTime(); // Mais antigo primeiro
        });
        
        return {
          ...prev,
          [workerId]: sortedSheets
        };
      }
    });  }, []);

  // Função para refresh dos dados
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const workersData = await getActiveWorkers();
      
      // Verifica se os dados dos trabalhadores estão vazios
      if (!workersData || workersData.length === 0) {
        setWorkers([]);
        setWorkerTimeSheets({});
        return;
      }
      
      // Verifica se os dados dos trabalhadores são válidos
      setWorkers(workersData);
      
      // OTIMIZAÇÃO: Buscar TODOS os timeSheets em uma única requisição
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      // Usar formatDateForAPI para garantir formato correto
      const startDate = formatDateForAPI(thirtyDaysAgo);
      const endDate = formatDateForAPI(today);
      
      try {
        // UMA ÚNICA REQUISIÇÃO para todos os timeSheets do período
        const allTimeSheets = await getTimeSheets({
          startDate: startDate,
          endDate: endDate,
        });
        
        // Organizar timeSheets por trabalhador de forma eficiente
        const timeSheetsByWorker: Record<string, TimeSheet[]> = {};
        
        // Inicializar array vazio para cada worker
        workersData.forEach(worker => {
          if (worker.id) {
            timeSheetsByWorker[worker.id] = [];
          }
        });
        
        // Agrupar timeSheets por workerId
        allTimeSheets.forEach(timeSheet => {
          if (timeSheet.workerId && timeSheetsByWorker[timeSheet.workerId]) {
            timeSheetsByWorker[timeSheet.workerId].push(timeSheet);
          }
        });
        
        // Ordenar timeSheets de cada worker
        Object.keys(timeSheetsByWorker).forEach(workerId => {
          timeSheetsByWorker[workerId].sort((a, b) => {
            const dateA = new Date(a.entryTime || a.date || a.createdAt);
            const dateB = new Date(b.entryTime || b.date || b.createdAt);
            return dateA.getTime() - dateB.getTime(); // Mais antigo primeiro
          });
        });
        
        // Atualiza o estado com todos os dados coletados
        setWorkerTimeSheets(timeSheetsByWorker);
        
      } catch (error) {
        console.error('Erro ao buscar timeSheets:', error);
        // Em caso de erro, inicializar arrays vazios
        const emptyTimeSheets: Record<string, TimeSheet[]> = {};
        workersData.forEach(worker => {
          if (worker.id) {
            emptyTimeSheets[worker.id] = [];
          }
        });
        setWorkerTimeSheets(emptyTimeSheets);
      }
      
    } catch (error) {
      console.error('Erro ao buscar dados dos trabalhadores:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  }, []);

  // Funções para manipulação de entrada e saída (copiadas do componente original)
  const handleEntryTime = useCallback(async (workerId: string) => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setLoadingWorkerId(workerId);
    
    try {
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];
      
      // Verifica se o trabalhador tem folhas de ponto registradas
      const todayTimeSheet = workerSheets.find(sheet => 
        isSameDay(today, sheet.entryTime || sheet.date || sheet.createdAt)
      );
      
      // Se já existe registro de entrada para hoje, exibe mensagem de erro
      if (todayTimeSheet) {
        if (todayTimeSheet.isAbsent === true && !todayTimeSheet.entryTime) {
          // Extrair a data e transformar em componentes
          let formattedDate = formatDateForAPI(today);
          if (formattedDate.includes('T')) {
            formattedDate = formattedDate.split('T')[0];
          }
          
          // Criar horário de entrada usando a mesma técnica que em timeSheet.tsx
          const [year, month, day] = formattedDate.split('-').map(Number);
          const hours = today.getHours();
          const minutes = today.getMinutes();
          
          // Criar uma data usando UTC para evitar ajustes de fuso horário
          const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
          const entryDate = new Date(timestamp);
          const entryTimeISO = entryDate.toISOString();
          
          // Se já registrou falta, atualiza o registro de entrada
          const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
            entryTime: entryTimeISO,
          });
          
          // Verifica se houve erro na resposta
          if (response.error) {
            throw new Error(response.error);
          }
          
          // Atualiza a folha de ponto no estado
          if (response.timeSheet) {
            // Garantir que todos os campos necessários estejam presentes
            const completeTimeSheet: TimeSheet = {
              ...response.timeSheet,
              workerId,
              date: formattedDate,
              entryTime: entryTimeISO,
              isAbsent: false
            };
            
            // Atualizar o estado
            updateTimeSheetInState(workerId, completeTimeSheet, todayTimeSheet ? 'update' : 'create');
          }
          
          // Exibe mensagem de sucesso
          toast.success("Entrada atrasada registrada com sucesso!");
          return;
        } else if (todayTimeSheet.entryTime) {
          toast.warning("Entrada já registrada para hoje");
          return;
        }
      }
      
      // Criar novo registro de entrada
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }
      
      // Criar horário de entrada usando UTC
      const [year, month, day] = formattedDate.split('-').map(Number);
      const hours = today.getHours();
      const minutes = today.getMinutes();
      const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
      const entryDate = new Date(timestamp);
      const entryTimeISO = entryDate.toISOString();
      
      const timeSheetData = {
        workerId,
        date: formattedDate,
        entryTime: entryTimeISO,
        isAbsent: false
      };
      
      const response = await handleCreateTimeSheet(timeSheetData);
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      if (response.timeSheet) {
        const completeTimeSheet: TimeSheet = {
          ...response.timeSheet,
          workerId,
          date: formattedDate,
          entryTime: entryTimeISO,
          isAbsent: false
        };
        
        updateTimeSheetInState(workerId, completeTimeSheet, 'create');
      }
      
      toast.success("Entrada registrada com sucesso!");
    } catch (error) {
      console.error('Erro ao registrar entrada:', error);
      toast.error(error instanceof Error ? error.message : "Erro ao registrar entrada");
    } finally {
      setIsSubmitting(false);
      setLoadingWorkerId(null);
    }
  }, [isSubmitting, workerTimeSheets, updateTimeSheetInState]);

  const handleLeaveTime = useCallback(async (workerId: string) => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setLoadingWorkerId(workerId);
    
    try {
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];
      
      const todayTimeSheet = workerSheets.find(sheet => 
        isSameDay(today, sheet.entryTime || sheet.date || sheet.createdAt)
      );
      
      if (!todayTimeSheet || !todayTimeSheet.entryTime) {
        toast.warning("É necessário registrar a entrada primeiro");
        return;
      }
      
      if (todayTimeSheet.leaveTime) {
        toast.warning("Saída já registrada para hoje");
        return;
      }
      
      // Criar horário de saída
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }
      
      const [year, month, day] = formattedDate.split('-').map(Number);
      const hours = today.getHours();
      const minutes = today.getMinutes();
      const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
      const leaveDate = new Date(timestamp);
      const leaveTimeISO = leaveDate.toISOString();
      
      const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
        leaveTime: leaveTimeISO,
      });
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      if (response.timeSheet) {
        const completeTimeSheet: TimeSheet = {
          ...response.timeSheet,
          workerId,
          date: formattedDate,
          leaveTime: leaveTimeISO
        };
        
        updateTimeSheetInState(workerId, completeTimeSheet, 'update');
      }
      
      toast.success("Saída registrada com sucesso!");
    } catch (error) {
      console.error('Erro ao registrar saída:', error);
      toast.error(error instanceof Error ? error.message : "Erro ao registrar saída");
    } finally {
      setIsSubmitting(false);
      setLoadingWorkerId(null);
    }
  }, [isSubmitting, workerTimeSheets, updateTimeSheetInState]);

  const handleRegisterAbsence = useCallback(async (workerId: string, absenceType: string, motivo?: string) => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setLoadingWorkerId(workerId);
    
    try {
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];
      
      const todayTimeSheet = workerSheets.find(sheet => 
        isSameDay(today, sheet.entryTime || sheet.date || sheet.createdAt)
      );
      
      if (todayTimeSheet && todayTimeSheet.entryTime) {
        toast.warning("Não é possível registrar falta após registrar entrada");
        return;
      }
      
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }
      
      if (todayTimeSheet) {
        // Atualizar registro existente
        const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
          isAbsent: true,
          absenceType,
          motivo
        });
        
        if (response.error) {
          throw new Error(response.error);
        }
        
        if (response.timeSheet) {
          const completeTimeSheet: TimeSheet = {
            ...response.timeSheet,
            workerId,
            date: formattedDate,
            isAbsent: true,
            absenceType,
            motivo
          };
          
          updateTimeSheetInState(workerId, completeTimeSheet, 'update');
        }
      } else {
        // Criar novo registro de falta
        const timeSheetData = {
          workerId,
          date: formattedDate,
          isAbsent: true,
          absenceType,
          motivo
        };
        
        const response = await handleCreateTimeSheet(timeSheetData);
        
        if (response.error) {
          throw new Error(response.error);
        }
        
        if (response.timeSheet) {
          const completeTimeSheet: TimeSheet = {
            ...response.timeSheet,
            workerId,
            date: formattedDate,
            isAbsent: true,
            absenceType,
            motivo
          };
          
          updateTimeSheetInState(workerId, completeTimeSheet, 'create');
        }
      }
      
      toast.success("Falta registrada com sucesso!");
    } catch (error) {
      console.error('Erro ao registrar falta:', error);
      toast.error(error instanceof Error ? error.message : "Erro ao registrar falta");
    } finally {
      setIsSubmitting(false);
      setLoadingWorkerId(null);
      setIsAbsenceModalOpen(false);
      setSelectedWorkerForAbsence(null);
    }
  }, [isSubmitting, workerTimeSheets, updateTimeSheetInState]);

  // Filtrar trabalhadores com base no termo de busca
  const filteredWorkers = useMemo(() => {
    if (!searchTerm.trim()) return workers;
    
    const lowerSearchTerm = searchTerm.toLowerCase();
    return workers.filter(worker => 
      worker.name.toLowerCase().includes(lowerSearchTerm) ||
      worker.department.toLowerCase().includes(lowerSearchTerm)
    );
  }, [workers, searchTerm]);

  // Atualização automática a cada 5 minutos do componente
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 300000); // 5 minutos em milissegundos
    
    return () => clearInterval(interval);
  }, [fetchData]);

  // Buscar dados iniciais quando o componente é montado
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Buscar dados atualizados quando a aba se torna ativa
  useEffect(() => {
    if (isActive) {
      fetchData();
    }
  }, [isActive, fetchData]);
  
  // Função para abrir modal de falta
  const openAbsenceModal = useCallback((workerId: string, workerName: string) => {
    setSelectedWorkerForAbsence({ id: workerId, name: workerName });
    setIsAbsenceModalOpen(true);
  }, []);

  return (
    <motion.div
      className="p-6"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >      
      {/* Modal de registro de ponto */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-b dark:border-gray-700 gap-3">
          <h2 className="text-xl font-semibold text-stone-800 dark:text-gray-100">Registro de Ponto</h2>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-grow sm:flex-grow-0">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-stone-400 dark:text-gray-500" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-stone-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm text-stone-900 dark:text-gray-100 placeholder-stone-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:focus:ring-cyan-600 focus:border-cyan-500 dark:focus:border-cyan-600 transition-colors"
                placeholder="Buscar funcionário..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Tabela de Funcionários */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 dark:divide-gray-700">
            <thead className="bg-stone-50 dark:bg-gray-900">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-stone-500 dark:text-gray-400 uppercase tracking-wider">
                  Nome
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-stone-500 dark:text-gray-400 uppercase tracking-wider">
                  Cargo
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-stone-500 dark:text-gray-400 uppercase tracking-wider">
                  Último Registro
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-stone-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-stone-500 dark:text-gray-400 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-stone-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-stone-500 dark:text-gray-400">
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600"></div>
                      <span className="ml-2">Carregando...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-stone-500 dark:text-gray-400">
                    {searchTerm ? 'Nenhum funcionário encontrado' : 'Nenhum funcionário disponível'}
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((worker) => (
                  <WorkerRow
                    key={worker.id}
                    worker={worker}
                    timeSheets={workerTimeSheets[worker.id!] || []}
                    onCheckIn={() => handleEntryTime(worker.id!)}
                    onCheckOut={() => handleLeaveTime(worker.id!)}
                    onFaltou={() => openAbsenceModal(worker.id!, worker.name)}
                    isSubmitting={isSubmitting}
                    loadingWorkerId={loadingWorkerId}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
      
      {/* Modal de Falta */}
      {isAbsenceModalOpen && selectedWorkerForAbsence && (
        <AbsenceReasonModal
          workerName={selectedWorkerForAbsence.name}
          isOpen={isAbsenceModalOpen}
          onClose={() => {
            setIsAbsenceModalOpen(false);
            setSelectedWorkerForAbsence(null);
          }}
          onConfirm={(absenceType: string) => {
            handleRegisterAbsence(selectedWorkerForAbsence.id, absenceType);
          }}
          isSubmitting={isSubmitting}
        />
      )}
    </motion.div>
  );
}
