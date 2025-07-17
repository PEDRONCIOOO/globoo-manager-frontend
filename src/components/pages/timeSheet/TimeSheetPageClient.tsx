"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search } from "lucide-react";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";
import { getActiveWorkers } from "@/servers/worker/worker.actions";
import { 
  getTimeSheets, 
  handleCreateTimeSheet,
  handleUpdateTimeSheet
} from "@/servers/timeSheet/timeSheet.actions";

// Importar componentes separados
import { Alert } from "@/components/ui/alert";
import { WorkerRow } from "@/components/pages/timeSheet/WorkerRow";
import { LogHistoryModal } from "@/components/pages/timeSheet/LogHistoryModal";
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

// Props para o componente TimeSheetPageClient
interface TimeSheetPageClientProps {
  initialWorkers: Worker[];
  initialWorkerTimeSheets: Record<string, TimeSheet[]>;
}

// Componente principal da página de controle de ponto
export default function TimeSheetPageClient({ 
  initialWorkers, 
  initialWorkerTimeSheets 
}: TimeSheetPageClientProps) {
  // Estados principais
  const [workers, setWorkers] = useState<Worker[]>(initialWorkers);
  const [workerTimeSheets, setWorkerTimeSheets] = useState<Record<string, TimeSheet[]>>(
    initialWorkerTimeSheets
  );

  // Estados de loading e submissão
  const [loading, setLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Estados para mensagens
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Estados para busca e modais
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState<boolean>(false);
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState<boolean>(false);
  const [selectedWorkerForAbsence, setSelectedWorkerForAbsence] = useState<{ 
    id: string; 
    name: string 
  } | null>(null);
   

  // Funções utilitárias gerais
  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  // Função para atualizar a folha de ponto no estado
  const updateTimeSheetInState = useCallback((
    workerId: string, 
    timeSheet: TimeSheet, 
    action: 'create' | 'update'
  ) => {  
    // Verifica se o ID do trabalhador é válido
    setWorkerTimeSheets(prev => {
      const workerSheets = [...(prev[workerId] || [])];
      
      // Se for criação, adiciona no início do array
      if (action === 'create') {
        const newSheets = [timeSheet, ...workerSheets];        
        return {
          ...prev,
          [workerId]: newSheets
        };
      } else {
        // Se for atualização, substitui o item existente
        const updatedSheets = workerSheets.map(sheet => 
          sheet.id === timeSheet.id ? {...sheet, ...timeSheet} : sheet
        );
        
        // Se não encontrou o item para atualizar, adiciona-o
        if (!workerSheets.some(sheet => sheet.id === timeSheet.id)) {
          updatedSheets.unshift(timeSheet);
        }
        
        // Ordena as folhas de ponto por data, mais recente primeiro
        return {
          ...prev,
          [workerId]: updatedSheets
        };
      }
    });
  }, []);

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
      
      // Objeto para armazenar as folhas de ponto por trabalhador
      const timeSheetsByWorker: Record<string, TimeSheet[]> = {};
      
      // Buscar folhas de ponto para cada trabalhador
      for (const worker of workersData) {
        if (!worker.id) continue;
        
        // Verifica se o trabalhador tem ID válido
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);
        
        // Usar formatDateForAPI para garantir formato correto
        const startDate = formatDateForAPI(thirtyDaysAgo);
        const endDate = formatDateForAPI(today);
        
        // Tenta buscar as folhas de ponto do trabalhador
        try {
          const workerTimeSheets = await getTimeSheets({
            workerId: worker.id,
            startDate: startDate,
            endDate: endDate,
          });
          
          // Verifica se as folhas de ponto são um array e ordena por data
          if (workerTimeSheets && workerTimeSheets.length > 0) {
            // Usar função de comparação que não depende de conversão para objeto Date
            workerTimeSheets.sort((a, b) => {
              // Extrair a data diretamente da string ISO para evitar problemas de fuso horário
              const dateStrA = String(a.date || a.createdAt || '');
              const dateStrB = String(b.date || b.createdAt || '');
              
              // Garantir que estamos comparando strings
              return dateStrB.localeCompare(dateStrA);
            });
            
            // Armazena as folhas de ponto do trabalhador
            timeSheetsByWorker[worker.id] = workerTimeSheets;
          } else {
            timeSheetsByWorker[worker.id] = [];
          }          
        } catch (workerError) {
          // Loga o erro e continua com o próximo trabalhador
          console.error(`Erro ao buscar dados para o funcionário ${worker.id}:`, workerError);
          timeSheetsByWorker[worker.id] = [];
        }
      }
      
      // Atualiza o estado com os dados obtidos
      setWorkerTimeSheets(timeSheetsByWorker);
      setError(null);
    } catch (err) {
      // Loga o erro e atualiza o estado de erro
      console.error('Erro ao buscar dados:', err);
      setError('Erro ao carregar dados. Por favor, tente novamente.');
      setWorkers([]);
      setWorkerTimeSheets({});
    } finally {
      setLoading(false);
    }
  }, []);

  // Handlers das ações
  const handleCheckIn = useCallback(async (workerId: string): Promise<void> => {
    if (isSubmitting) return;

    // Verifica se o ID do trabalhador é válido
    try {
      setIsSubmitting(true);
      clearMessages();
      
      // Verifica se o trabalhador existe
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
          setSuccessMessage("Entrada atrasada registrada com sucesso!");
          return;
        } else if (todayTimeSheet.entryTime) {
          setError("Este funcionário já registrou entrada hoje.");
          return;
        }
      }      
      
      // Usar formatDateForAPI para a data e formatação UTC para a hora
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }
      
      // Criar horário de entrada usando UTC
      const [year, month, day] = formattedDate.split('-').map(Number);
      const hours = today.getHours();
      const minutes = today.getMinutes();
      
      // Criar uma data usando UTC para evitar ajustes de fuso horário
      const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
      const entryDate = new Date(timestamp);
      const entryTimeISO = entryDate.toISOString();
      
      // Se não registrou falta, cria um novo registro de ponto
      const response = await handleCreateTimeSheet({
        workerId: workerId,
        date: formattedDate,
        entryTime: entryTimeISO,
        isAbsent: false
      });
      
      // Verifica se houve erro na resposta
      if (response.error) {
        throw new Error(response.error);
      }
        // Atualiza a folha de ponto no estado
      if (response.timeSheet) {
        updateTimeSheetInState(workerId, {
          ...response.timeSheet,
          entryTime: entryTimeISO,  
          isAbsent: false           
        }, 'create');
          // Invalidar cache para garantir dados atualizados
        // Forçar re-fetch apenas do worker específico para evitar race conditions
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);
        
        const updatedWorkerSheets = await getTimeSheets({
          workerId: workerId,
          startDate: formatDateForAPI(thirtyDaysAgo),
          endDate: formatDateForAPI(today),
        });
        
        if (updatedWorkerSheets) {
          setWorkerTimeSheets(prev => ({
            ...prev,
            [workerId]: updatedWorkerSheets
          }));
        }
      }
      
      // Exibe mensagem de sucesso
      setSuccessMessage("Entrada registrada com sucesso!");
      
      // Adicione esta linha para forçar a atualização imediata dos dados
    } catch (error) {
      console.error("Erro ao registrar entrada:", error);
      setError("Não foi possível registrar a entrada.");
    } finally {
      setIsSubmitting(false);
    }
  }, [workerTimeSheets, clearMessages, isSubmitting, updateTimeSheetInState]);

  // Função para registrar saída
  const handleCheckOut = useCallback(async (workerId: string): Promise<void> => {
    if (isSubmitting) return;

    // Verifica se o ID do trabalhador é válido
    try {
      setIsSubmitting(true);
      clearMessages();
      
      // Verifica se o trabalhador existe
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];      
      
      // Usar isSameDay do utilitário de datas
      const todayTimeSheet = workerSheets.find(sheet => 
        isSameDay(today, sheet.entryTime || sheet.date || sheet.createdAt)
      );
      
      // Se não existe registro de entrada para hoje, exibe mensagem de erro
      if (!todayTimeSheet) {
        setError("Este funcionário não possui registro de entrada para hoje.");
        return;
      }
      
      // Se não existe registro de entrada ou já registrou saída, exibe mensagem de erro
      if (!todayTimeSheet.entryTime) {
        setError("Este funcionário precisa registrar entrada antes de registrar saída.");
        return;
      }
      
      // Se já existe registro de saída para hoje, exibe mensagem de erro
      if (todayTimeSheet.leaveTime) {
        setError("Este funcionário já registrou saída hoje.");
        return;
      }
      
      // Usar formatDateForAPI para a data e formatação UTC para a hora
      let formattedDate = '';
      if (typeof todayTimeSheet.date === 'string' && todayTimeSheet.date.includes('T')) {
        formattedDate = todayTimeSheet.date.split('T')[0];
      } else {
        // Se a data não estiver no formato ISO, use a data atual
        formattedDate = formatDateForAPI(today);
        if (formattedDate.includes('T')) {
          formattedDate = formattedDate.split('T')[0];
        }
      }
      
      // Criar horário de saída usando UTC
      const [year, month, day] = formattedDate.split('-').map(Number);
      const hours = today.getHours();
      const minutes = today.getMinutes();
      
      // Criar uma data usando UTC para evitar ajustes de fuso horário
      const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
      const leaveDate = new Date(timestamp);
      const leaveTimeISO = leaveDate.toISOString();
      
      // Se já registrou falta, atualiza o registro de saída
      const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
        leaveTime: leaveTimeISO,
      });
      
      // Verifica se houve erro na resposta
      if (response.error) {
        throw new Error(response.error);
      }
      
      // Atualiza a folha de ponto no estado
      if (response.timeSheet) {
        // Crie um objeto completo combinando a resposta com os dados que sabemos
        const completeTimeSheet: TimeSheet = {
          ...response.timeSheet,
          workerId: workerId,
          leaveTime: leaveTimeISO,  // Garantir que leaveTime está definido
          date: formattedDate       // Garantir que a data está definida
        };
        
       // Loga o registro de saída completo
        updateTimeSheetInState(workerId, completeTimeSheet, 'update');
      }
      
      // Exibe mensagem de sucesso
      setSuccessMessage("Saída registrada com sucesso!");
      
    } catch (error) {
      // Loga o erro e atualiza o estado de erro
      console.error("Erro ao registrar saída:", error);
      setError("Não foi possível registrar a saída.");
    } finally {
      setIsSubmitting(false);
    }
  }, [workerTimeSheets, clearMessages, isSubmitting, updateTimeSheetInState]);

  // Função para registrar falta
  const handleFaltou = useCallback((workerId: string, workerName: string): void => {
    if (isSubmitting) return;

    // Verifica se o ID do trabalhador é válido
    const today = new Date();
    const workerSheets = workerTimeSheets[workerId] || [];
    
    // Verifica se o trabalhador tem folhas de ponto registradas para hoje
    // Usar isSameDay do utilitário de datas
    const hasAnyTodayRecord = workerSheets.some(sheet => 
      isSameDay(today, sheet.date || sheet.entryTime || sheet.createdAt)
    );
    
    // Verifica se já existe registro de ponto para hoje
    if (hasAnyTodayRecord) {
      setError("Já existe um registro de ponto para este funcionário hoje.");
      return;
    }

    // Se não existe registro de ponto para hoje, abre o modal de ausência
    setSelectedWorkerForAbsence({ id: workerId, name: workerName });
    setIsAbsenceModalOpen(true);
  }, [workerTimeSheets, isSubmitting]);

  // Função para confirmar a ausência
  const handleConfirmAbsence = useCallback(async (reason: string): Promise<void> => {
    if (!selectedWorkerForAbsence || isSubmitting) return;

    // Verifica se o motivo da falta é válido
    try {
      setIsSubmitting(true);
      clearMessages();      
      
      // Verifica se o motivo da falta foi fornecido
      const today = new Date();
      
      // Usar formatDateForAPI para a data
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }

      // Verifica se o motivo da falta foi fornecido
      const response = await handleCreateTimeSheet({
        workerId: selectedWorkerForAbsence.id,
        date: formattedDate,
        isAbsent: true,
        notes: reason
      });
      
      // Verifica se houve erro na resposta
      if (response.error) {
        throw new Error(response.error);
      }
      
      // Atualiza a folha de ponto no estado
      if (response.timeSheet) {
        // Crie um objeto completo combinando a resposta com os dados que sabemos
        const completeTimeSheet: TimeSheet = {
          ...response.timeSheet,
          workerId: selectedWorkerForAbsence.id,
          isAbsent: true,          
          date: formattedDate       
        };
        
        // Loga o registro de ausência completo
        updateTimeSheetInState(selectedWorkerForAbsence.id, completeTimeSheet, 'create');
      }
      
      // Exibe mensagem de sucesso
      setSuccessMessage(`Falta registrada com sucesso para ${selectedWorkerForAbsence.name}!`);
      setIsAbsenceModalOpen(false);
      setSelectedWorkerForAbsence(null);
      
    } catch (error) {
      // Loga o erro e atualiza o estado de erro
      console.error("Erro ao registrar falta:", error);
      setError("Não foi possível registrar a falta.");
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, clearMessages, updateTimeSheetInState, selectedWorkerForAbsence]);

  // Função para abrir o modal de logs ao clicar no nome do trabalhador
  const handleNameClick = useCallback((worker: Worker): void => {
    if (worker.id) {
      setSelectedWorkerId(worker.id);
      setIsLogModalOpen(true);
    }
  }, []);

  // Ordena os trabalhadores por nome
  const sortedWorkers = useMemo(() => {
    return [...workers].sort((a, b) => 
      a.name.localeCompare(b.name, 'pt-BR')
    );
  }, [workers]);

  // Obtém o trabalhador selecionado com base no ID
  const selectedWorker = useMemo(() => 
    selectedWorkerId ? sortedWorkers.find((w) => w.id === selectedWorkerId) : null
  , [selectedWorkerId, sortedWorkers]);

  // Filtra os trabalhadores com base no termo de busca
  const filteredWorkers = useMemo(() => {
    return sortedWorkers.filter(
      (worker) =>
      worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      worker.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (worker.department?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    );
  }, [sortedWorkers, searchTerm]);

  

  // Effects
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Efeito para aplicar o tema inicial e lidar com mudanças de tema
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' ||
      (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    // Aplica o tema inicial
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Função para lidar com mudanças de tema
    const handleThemeChange = (e: CustomEvent) => {      
      const newTheme = e.detail?.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    // Adiciona o listener para mudanças de tema
    window.addEventListener('themeToggled', handleThemeChange as EventListener);
    return () => window.removeEventListener('themeToggled', handleThemeChange as EventListener);
  }, []);

  // Renderiza o componente
  return (
    <motion.div
      className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Page header */}
      <motion.div variants={itemVariants} className="mb-6">
        <h1 className="text-3xl font-bold text-stone-800 dark:text-white">Controle de Ponto</h1>
        <p className="text-stone-500 dark:text-gray-400 mt-1">
          Gerencie as entradas, saídas e faltas dos funcionários.
        </p>
      </motion.div>

      {/* Mensagens de sucesso/erro */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-4"
          >
            <Alert
              variant="success"
              message={successMessage}
              onClose={() => setSuccessMessage(null)}
            />
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-4"
          >
            <Alert
              variant="error"
              message={error}
              onClose={() => setError(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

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
                  <td colSpan={5} className="px-6 py-8 text-center">
                    <div className="flex flex-col items-center">                      
                      <motion.div
                        className="w-8 h-8 border-4 border-gray-200 rounded-full"
                        style={{ borderTopColor: "#22d3ee" }}
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      />
                      <motion.span
                        className="text-cyan-500 dark:text-cyan-400 font-medium"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                      >
                        Carregando dados...
                      </motion.span>
                    </div>
                  </td>
                </tr>
              ) : filteredWorkers.length === 0 ? (

                // Se não houver trabalhadores filtrados, exibe mensagem
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-stone-500 dark:text-gray-400">
                    {searchTerm
                      ? "Nenhum funcionário encontrado com esse termo de busca."
                      : "Nenhum funcionário encontrado."}
                  </td>
                </tr>
              ) : (

                // Mapeia os trabalhadores filtrados e renderiza as linhas
                filteredWorkers.map((worker) => (
                  <WorkerRow
                    key={worker.id}
                    worker={worker}
                    timeSheets={workerTimeSheets[worker.id] || []}
                    onCheckIn={handleCheckIn}
                    onCheckOut={handleCheckOut}
                    onFaltou={handleFaltou}
                    onNameClick={handleNameClick}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Modal de histórico de logs */}
      {selectedWorker && (
        <LogHistoryModal
          isOpen={isLogModalOpen}
          onClose={() => setIsLogModalOpen(false)}
          worker={selectedWorker}
        />
      )}

      {/* Modal para registrar falta */}
      <AbsenceReasonModal
        isOpen={isAbsenceModalOpen}
        onClose={() => {
          // Fecha o modal e limpa o trabalhador selecionado
          if (!isSubmitting) {
            setIsAbsenceModalOpen(false);
            setSelectedWorkerForAbsence(null);
          }
        }}
        // Passa o motivo da falta e a função de confirmação
        onConfirm={handleConfirmAbsence}
        workerName={selectedWorkerForAbsence?.name || ""}
        isSubmitting={isSubmitting}
      />
    </motion.div>
  );
}