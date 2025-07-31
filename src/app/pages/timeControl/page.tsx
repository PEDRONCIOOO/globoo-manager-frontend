"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { Clock, BarChart3, Users, Search, Settings, Check } from "lucide-react";
import { toast } from "sonner";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";
import { getActiveWorkers } from "@/servers/worker/worker.actions";
import { 
  getTimeSheets, 
  handleCreateTimeSheet,
  handleUpdateTimeSheet
} from "@/servers/timeSheet/timeSheet.actions";

// Importar componentes existentes (SEM MODIFICAR)
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { WorkerRow } from "@/components/pages/timeSheet/WorkerRow";
import { AbsenceReasonModal } from "@/components/pages/timeSheet/AbsenceReasonModal";
import TimeSheetReportsTab from "@/components/pages/timeSheet/TimeSheetReportsTab";

// Importar funções utilitárias
import { 
  isSameDay, 
  formatDateForAPI,  
} from "@/utils/date/date";

// Constantes para o localStorage
const NIGHT_SHIFT_STORAGE_KEY = 'nightShiftWorkers';
const NIGHT_SHIFT_CONFIG_KEY = 'nightShiftConfig';

// Variantes para animação
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 20 }
  }
};

export default function TimeControlPage() {
  // Estados principais
  const [allWorkers, setAllWorkers] = useState<Worker[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [workerTimeSheets, setWorkerTimeSheets] = useState<Record<string, TimeSheet[]>>({});
  const [activeTab, setActiveTab] = useState<'control' | 'reports' | 'workers'>('control');
  
  // Estados de loading e submissão
  const [loading, setLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loadingWorkerId, setLoadingWorkerId] = useState<string | null>(null);
  
  // Estados para busca e modal de falta
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [workerSearchTerm, setWorkerSearchTerm] = useState<string>("");
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState<boolean>(false);
  const [selectedWorkerForAbsence, setSelectedWorkerForAbsence] = useState<{ 
    id: string; 
    name: string 
  } | null>(null);

  // Workers filtrados para o turno noturno
  const nightShiftWorkers = useMemo(() => {
    return allWorkers.filter(worker => selectedWorkerIds.includes(worker.id!));
  }, [allWorkers, selectedWorkerIds]);

  // Workers filtrados pela busca (aba de configuração)
  const filteredAllWorkers = useMemo(() => {
    if (!workerSearchTerm.trim()) return allWorkers;
    
    const lowerSearchTerm = workerSearchTerm.toLowerCase();
    return allWorkers.filter(worker => 
      worker.name.toLowerCase().includes(lowerSearchTerm) ||
      worker.department.toLowerCase().includes(lowerSearchTerm) ||
      worker.position?.toLowerCase().includes(lowerSearchTerm) ||
      worker.employeeCode?.toLowerCase().includes(lowerSearchTerm)
    );
  }, [allWorkers, workerSearchTerm]);

  // Workers filtrados pela busca (aba de controle)
  const filteredNightWorkers = useMemo(() => {
    if (!searchTerm.trim()) return nightShiftWorkers;
    
    const lowerSearchTerm = searchTerm.toLowerCase();
    return nightShiftWorkers.filter(worker => 
      worker.name.toLowerCase().includes(lowerSearchTerm) ||
      worker.department.toLowerCase().includes(lowerSearchTerm)
    );
  }, [nightShiftWorkers, searchTerm]);

  // Carregar configuração do localStorage
  const loadNightShiftConfig = useCallback(() => {
    try {
      const savedWorkers = localStorage.getItem(NIGHT_SHIFT_STORAGE_KEY);
      if (savedWorkers) {
        setSelectedWorkerIds(JSON.parse(savedWorkers));
      }
    } catch (error) {
      console.error('Erro ao carregar configuração do turno noturno:', error);
    }
  }, []);

  // Salvar configuração no localStorage
  const saveNightShiftConfig = useCallback((workerIds: string[]) => {
    try {
      localStorage.setItem(NIGHT_SHIFT_STORAGE_KEY, JSON.stringify(workerIds));
      localStorage.setItem(NIGHT_SHIFT_CONFIG_KEY, JSON.stringify({
        lastUpdated: new Date().toISOString(),
        workersCount: workerIds.length
      }));
      setSelectedWorkerIds(workerIds);
      toast.success(`Configuração salva: ${workerIds.length} funcionários selecionados`);
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      toast.error('Erro ao salvar configuração');
    }
  }, []);

  // Função para buscar dados dos workers
  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const workersData = await getActiveWorkers();
      setAllWorkers(workersData);
    } catch (error) {
      console.error('Erro ao buscar workers:', error);
      toast.error('Erro ao carregar funcionários');
    } finally {
      setLoading(false);
    }
  }, []);

  // Função para buscar timeSheets dos workers selecionados
  const fetchTimeSheets = useCallback(async () => {
    if (selectedWorkerIds.length === 0) return;

    try {
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      const startDate = formatDateForAPI(thirtyDaysAgo);
      const endDate = formatDateForAPI(today);
      
      const allTimeSheets = await getTimeSheets({
        startDate: startDate,
        endDate: endDate,
      });
      
      // Organizar timeSheets por trabalhador
      const timeSheetsByWorker: Record<string, TimeSheet[]> = {};
      
      // Inicializar array vazio para cada worker selecionado
      selectedWorkerIds.forEach(workerId => {
        timeSheetsByWorker[workerId] = [];
      });
      
      // Agrupar timeSheets por workerId (só dos workers selecionados)
      allTimeSheets.forEach(timeSheet => {
        if (timeSheet.workerId && selectedWorkerIds.includes(timeSheet.workerId)) {
          timeSheetsByWorker[timeSheet.workerId].push(timeSheet);
        }
      });
      
      // Ordenar timeSheets de cada worker
      Object.keys(timeSheetsByWorker).forEach(workerId => {
        timeSheetsByWorker[workerId].sort((a, b) => {
          const dateA = new Date(a.entryTime || a.date || a.createdAt);
          const dateB = new Date(b.entryTime || b.date || b.createdAt);
          return dateA.getTime() - dateB.getTime();
        });
      });
      
      setWorkerTimeSheets(timeSheetsByWorker);
      
    } catch (error) {
      console.error('Erro ao buscar timeSheets:', error);
      toast.error('Erro ao carregar registros de ponto');
    }
  }, [selectedWorkerIds]);

  // Função para atualizar a folha de ponto no estado
  const updateTimeSheetInState = useCallback((
    workerId: string, 
    timeSheet: TimeSheet, 
    action: 'create' | 'update'
  ) => {
    setWorkerTimeSheets(prev => {
      const workerSheets = [...(prev[workerId] || [])];
      
      if (action === 'create') {
        const newSheets = [...workerSheets, timeSheet];
        const sortedSheets = newSheets.sort((a, b) => {
          const dateA = new Date(a.entryTime || a.date || a.createdAt);
          const dateB = new Date(b.entryTime || b.date || b.createdAt);
          return dateA.getTime() - dateB.getTime();
        });
        
        return {
          ...prev,
          [workerId]: sortedSheets
        };
      } else {
        const updatedSheets = workerSheets.map(sheet => 
          sheet.id === timeSheet.id ? {...sheet, ...timeSheet} : sheet
        );
        
        if (!workerSheets.some(sheet => sheet.id === timeSheet.id)) {
          updatedSheets.push(timeSheet);
        }
        
        const sortedSheets = updatedSheets.sort((a, b) => {
          const dateA = new Date(a.entryTime || a.date || a.createdAt);
          const dateB = new Date(b.entryTime || b.date || b.createdAt);
          return dateA.getTime() - dateB.getTime();
        });
        
        return {
          ...prev,
          [workerId]: sortedSheets
        };
      }
    });
  }, []);

  // Função para registrar entrada
  const handleEntryTime = useCallback(async (workerId: string) => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setLoadingWorkerId(workerId);
    
    try {
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];
      
      const todayTimeSheet = workerSheets.find(sheet => 
        isSameDay(today, sheet.entryTime || sheet.date || sheet.createdAt)
      );
      
      if (todayTimeSheet) {
        if (todayTimeSheet.isAbsent === true && !todayTimeSheet.entryTime) {
          let formattedDate = formatDateForAPI(today);
          if (formattedDate.includes('T')) {
            formattedDate = formattedDate.split('T')[0];
          }
          
          const [year, month, day] = formattedDate.split('-').map(Number);
          const hours = today.getHours();
          const minutes = today.getMinutes();
          
          const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
          const entryDate = new Date(timestamp);
          const entryTimeISO = entryDate.toISOString();
          
          const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
            entryTime: entryTimeISO,
          });
          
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
            
            updateTimeSheetInState(workerId, completeTimeSheet, 'update');
          }
          
          toast.success("Entrada atrasada registrada com sucesso!");
          return;
        } else if (todayTimeSheet.entryTime) {
          toast.warning("Entrada já registrada para hoje");
          return;
        }
      }
      
      let formattedDate = formatDateForAPI(today);
      if (formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }
      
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

  // Função para registrar saída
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

  // Função para registrar falta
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

  // Função para abrir modal de falta
  const openAbsenceModal = useCallback((workerId: string, workerName: string) => {
    setSelectedWorkerForAbsence({ id: workerId, name: workerName });
    setIsAbsenceModalOpen(true);
  }, []);
  // Função para alternar seleção de worker
  const toggleWorkerSelection = useCallback((workerId: string) => {
    setSelectedWorkerIds(prev => {
      const newSelection = prev.includes(workerId)
        ? prev.filter(id => id !== workerId)
        : [...prev, workerId];
      
      return newSelection;
    });
  }, []);

  // Selecionar/deselecionar todos os workers filtrados
  const toggleSelectAllWorkers = useCallback(() => {
    const filteredWorkerIds = filteredAllWorkers.map(w => w.id!);
    const allSelected = filteredWorkerIds.every(id => selectedWorkerIds.includes(id));
    
    if (allSelected) {
      // Remover todos os workers filtrados da seleção
      const newSelection = selectedWorkerIds.filter(id => !filteredWorkerIds.includes(id));
      setSelectedWorkerIds(newSelection);
    } else {
      // Adicionar todos os workers filtrados à seleção
      const newSelection = [...new Set([...selectedWorkerIds, ...filteredWorkerIds])];
      setSelectedWorkerIds(newSelection);
    }
  }, [filteredAllWorkers, selectedWorkerIds]);

  // Função para salvar configuração de workers
  const handleSaveWorkerConfig = useCallback(() => {
    saveNightShiftConfig(selectedWorkerIds);
  }, [selectedWorkerIds, saveNightShiftConfig]);

  // Carregar dados iniciais
  useEffect(() => {
    loadNightShiftConfig();
    fetchWorkers();
  }, [loadNightShiftConfig, fetchWorkers]);

  // Buscar timeSheets quando workers selecionados mudarem
  useEffect(() => {
    if (selectedWorkerIds.length > 0) {
      fetchTimeSheets();
    }
  }, [selectedWorkerIds, fetchTimeSheets]);

  // Atualização automática a cada 5 minutos
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedWorkerIds.length > 0) {
        fetchTimeSheets();
      }
    }, 300000); // 5 minutos
    
    return () => clearInterval(interval);
  }, [selectedWorkerIds, fetchTimeSheets]);

  return (    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950"
    >{/* Título da página */}
      <motion.div variants={itemVariants} className="mb-6">
        <h1 className="text-3xl font-bold text-stone-800 dark:text-white">
          Controle de Ponto - Turno Noturno
        </h1>
        <p className="text-stone-500 dark:text-gray-400 mt-1">
          Gerencie as entradas, saídas e relatórios dos funcionários do turno da noite.
        </p>
          {/* Indicador de funcionários selecionados */}
        <div className="flex items-center space-x-2 text-sm mt-3">
          <div className="px-3 py-1 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 rounded-full">
            <Users className="inline h-4 w-4 mr-1" />
            {selectedWorkerIds.length} funcionários configurados
          </div>
          {selectedWorkerIds.length === 0 && (
            <div className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full">
              ⚠️ Configure os funcionários na aba &quot;Configurar Workers&quot;
            </div>
          )}
        </div>
      </motion.div>      {/* Container principal com abas */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900"
      >
        <Tabs 
          value={activeTab} 
          onValueChange={(value) => setActiveTab(value as 'control' | 'reports' | 'workers')} 
          className="w-full"
        >          {/* Lista de abas */}
          <TabsList className="grid w-full grid-cols-3 dark:bg-gray-800">
            <TabsTrigger 
              value="control" 
              className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer"
            >
              <Clock className="h-4 w-4" />
              <span>Controle de Ponto</span>
            </TabsTrigger>
            <TabsTrigger 
              value="reports" 
              className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Relatórios</span>
            </TabsTrigger>
            <TabsTrigger 
              value="workers" 
              className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer"
            >
              <Settings className="h-4 w-4" />
              <span>Configurar Workers</span>
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: CONTROLE DE PONTO */}
          <TabsContent value="control" className="mt-0">
            <div className="p-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 gap-3">
                  <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                    Registro de Ponto - Turno Noturno
                  </h2>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-grow sm:flex-grow-0">
                      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                      </div>
                      <input
                        type="text"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:focus:ring-cyan-600 focus:border-cyan-500 dark:focus:border-cyan-600 transition-colors"
                        placeholder="Buscar funcionário..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Tabela de Funcionários */}
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Nome
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Cargo
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Último Registro
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {loading ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                            <div className="flex justify-center items-center">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-600"></div>
                              <span className="ml-2">Carregando...</span>
                            </div>
                          </td>
                        </tr>
                      ) : selectedWorkerIds.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                            <div className="flex flex-col items-center">
                              <Settings className="h-12 w-12 text-gray-400 dark:text-gray-500 mb-2" />
                              <p className="text-lg font-medium">Nenhum funcionário configurado</p>
                              <p className="text-sm">Vá para a aba &quot;Configurar Workers&quot; para selecionar os funcionários do turno noturno</p>
                            </div>
                          </td>
                        </tr>
                      ) : filteredNightWorkers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                            {searchTerm ? 'Nenhum funcionário encontrado na busca' : 'Nenhum funcionário disponível'}
                          </td>
                        </tr>
                      ) : (
                        filteredNightWorkers.map((worker) => (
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
              </div>
            </div>
          </TabsContent>

          {/* ABA 2: RELATÓRIOS */}
          <TabsContent value="reports" className="mt-0">
            {selectedWorkerIds.length > 0 ? (
              <TimeSheetReportsTab initialWorkers={nightShiftWorkers} />
            ) : (
              <div className="p-6">
                <div className="text-center py-12">
                  <BarChart3 className="mx-auto h-16 w-16 text-gray-400 dark:text-gray-500 mb-4" />
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Configure os funcionários primeiro
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Vá para a aba &quot;Configurar Workers&quot; para selecionar os funcionários antes de visualizar os relatórios
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ABA 3: CONFIGURAR WORKERS */}
          <TabsContent value="workers" className="mt-0">
            <div className="p-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                        Configurar Funcionários do Turno Noturno
                      </h2>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Selecione os funcionários que trabalham no turno noturno ({selectedWorkerIds.length} selecionados)
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <Search className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                        </div>
                        <input
                          type="text"
                          className="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                          placeholder="Buscar funcionário..."
                          value={workerSearchTerm}
                          onChange={(e) => setWorkerSearchTerm(e.target.value)}
                        />
                      </div>
                        <Button
                        onClick={handleSaveWorkerConfig}
                        className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 text-white"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Salvar Configuração
                      </Button>
                    </div>
                  </div>
                </div>                <div className="p-4">
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto"></div>
                      <p className="mt-2 text-gray-500 dark:text-gray-400">Carregando funcionários...</p>
                    </div>
                  ) : filteredAllWorkers.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" />
                      <p className="text-gray-500 dark:text-gray-400">
                        {workerSearchTerm ? 'Nenhum funcionário encontrado na busca' : 'Nenhum funcionário disponível'}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-900">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  checked={filteredAllWorkers.length > 0 && filteredAllWorkers.every(w => selectedWorkerIds.includes(w.id!))}
                                  onChange={toggleSelectAllWorkers}
                                  className="h-4 w-4 text-cyan-600 border-gray-300 rounded focus:ring-cyan-500"
                                />
                                <span>Seleção</span>
                              </div>
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Nome
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Código
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Cargo
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Departamento
                            </th>
                          </tr>
                        </thead>                        
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredAllWorkers.map((worker) => {
                            const isSelected = selectedWorkerIds.includes(worker.id!);                            
                            return (
                              <tr 
                                key={worker.id}
                                className={`cursor-pointer transition-colors ${
                                  isSelected 
                                    ? 'bg-cyan-50 dark:bg-cyan-900/20' 
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                                }`}
                                onClick={() => toggleWorkerSelection(worker.id!)}
                              >
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}} // Controlled by row click
                                    className="h-4 w-4 text-cyan-600 border-gray-300 rounded focus:ring-cyan-500"
                                  />
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {worker.name}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {worker.employeeCode || 'N/A'}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {worker.position || 'Sem cargo'}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {worker.department || 'N/A'}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Rodapé com resumo da seleção */}
                {!loading && filteredAllWorkers.length > 0 && (
                  <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-3 bg-gray-50 dark:bg-gray-900/50">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {selectedWorkerIds.length > 0 ? (
                          <>
                            <span className="font-medium text-cyan-600 dark:text-cyan-400">
                              {selectedWorkerIds.length}
                            </span>
                            {' '}de{' '}
                            <span className="font-medium">
                              {allWorkers.length}
                            </span>
                            {' '}funcionários selecionados para o turno noturno
                          </>
                        ) : (
                          `${allWorkers.length} funcionários disponíveis`
                        )}
                      </div>

                      {selectedWorkerIds.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedWorkerIds([]);
                            localStorage.removeItem(NIGHT_SHIFT_STORAGE_KEY);
                            localStorage.removeItem(NIGHT_SHIFT_CONFIG_KEY);
                            toast.success('Seleção limpa');
                          }}
                          className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 border-red-300 dark:border-red-600 hover:border-red-400 dark:hover:border-red-500"
                        >
                          Limpar Seleção
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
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
