"use client";

import React, { useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, Filter, Download, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet, TimeSheetFilters } from "@/types/timeSheet/timeSheet.type";
import { getTimeSheets } from "@/servers/timeSheet/timeSheet.actions";

// Importar componentes UI
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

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

interface TimeSheetReportsTabProps {
  initialWorkers: Worker[];
}

export default function TimeSheetReportsTab({ initialWorkers }: TimeSheetReportsTabProps) {  // Estados
  const [timeSheets, setTimeSheets] = useState<TimeSheet[]>([]);
  const [loading, setLoading] = useState(false);  const [filters, setFilters] = useState<TimeSheetFilters>({
    workerId: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 50
  });  // Função para buscar dados dos relatórios
  const fetchReportsData = useCallback(async () => {
    if (!filters.startDate || !filters.endDate) {
      return;
    }

    // Validar se o período é de pelo menos 2 dias
    const startDate = new Date(filters.startDate);
    const endDate = new Date(filters.endDate);
    const diffTime = endDate.getTime() - startDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 1) {
      toast.error('A data final deve ser posterior à data inicial');
      return;
    }

    if (diffDays < 2) {
      toast.error('O período deve ser de pelo menos 3 dias. Selecione um intervalo maior.');
      return;
    }

    setLoading(true);
    try {
      // Verifica se as datas estão no formato correto
      const data = await getTimeSheets({
        ...filters,
        workerId: filters.workerId || undefined
      });
      
      // Ordena os dados do mais antigo para o mais recente
      const sortedData = (data || []).sort((a, b) => {
        const dateA = new Date(a.entryTime || a.date || a.createdAt);
        const dateB = new Date(b.entryTime || b.date || b.createdAt);
        return dateA.getTime() - dateB.getTime(); 
        // Mais antigo primeiro
      });
      
      setTimeSheets(sortedData);} catch (error: unknown) {
      console.error('Erro detalhado ao buscar relatórios:', error);
      
      // Verificar se é um erro com status HTTP
      let errorMessage = 'Erro ao carregar relatórios de ponto';
      
      if (error && typeof error === 'object' && 'status' in error) {
        const status = (error as { status: number }).status;
        
        switch (status) {
          case 409:
            errorMessage = 'Conflito de dados: Verifique se as datas estão corretas';
            break;
          case 401:
            errorMessage = 'Não autorizado: Faça login novamente';
            break;
          case 500:
            errorMessage = 'Erro interno do servidor: Tente novamente mais tarde';
            break;
          default:
            errorMessage = 'Erro ao carregar relatórios de ponto';
        }
      }
      
      toast.error(errorMessage);
      
      setTimeSheets([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);  // Função para atualizar filtros
  const updateFilter = useCallback((key: keyof TimeSheetFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset página quando filtro muda
    }));
  }, []);

  // Função para limpar filtros
  const clearFilters = useCallback(() => {
    setFilters({
      workerId: '',
      startDate: '',
      endDate: '',
      page: 1,
      limit: 50
    });
    setTimeSheets([]);
  }, []);

  // Função para exportar dados (placeholder)
  const exportData = useCallback(async () => {
    if (timeSheets.length === 0) {
      toast.warning('Nenhum dado para exportar. Execute uma busca primeiro.');
      return;
    }
    
    try {
      // Importar dinamicamente o serviço de exportação
      const { PDFExportService } = await import('@/utils/export/pdfExport.service');
        // Preparar filtros para o cabeçalho do PDF
      const exportFilters = {
        workerId: filters.workerId || undefined,
        workerName: filters.workerId ? 
          initialWorkers.find(w => w.id === filters.workerId)?.name : undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      };
      
      // Exportar para PDF
      await PDFExportService.exportTimeSheetsToPDF(
        timeSheets,
        exportFilters,
        initialWorkers
      );
      
      toast.success('PDF exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
      toast.error('Erro ao exportar arquivo PDF');
    }
  }, [timeSheets, filters, initialWorkers]);// Função para formatar tempo para display
  const formatTimeForDisplay = (time: string | Date | null) => {
    if (!time) return '-';
    
    try {
      let timeStr: string;
      
      if (typeof time === 'string') {
        if (time.includes('T')) {
          // Se for ISO string, extrair a parte do tempo
          timeStr = time.split('T')[1].substring(0, 5);
        } else if (time.includes(':')) {
          // Se já for no formato HH:MM
          timeStr = time.substring(0, 5);
        } else {
          return time;
        }
      } else {
        // Se for Date object
        timeStr = time.toTimeString().substring(0, 5);
      }
      
      return timeStr;
    } catch (error) {
      console.error('Erro ao formatar horário:', error);
      return '-';
    }
  };  // Função para formatar data para display
  const formatDateForDisplay = (date: string | Date) => {
    if (!date) return '-';
    
    try {
      if (typeof date === 'string') {
        // Se for string, verificar se é uma data ISO ou formato simples
        if (date.includes('T')) {
          // Se for ISO string (2024-01-15T00:00:00.000Z), extrair apenas a parte da data
          const dateOnly = date.split('T')[0];
          const [year, month, day] = dateOnly.split('-');
          
          // Retornar no formato brasileiro DD/MM/YYYY
          return `${day}/${month}/${year}`;
        } else if (date.includes('-')) {
          // Se for formato YYYY-MM-DD
          const [year, month, day] = date.split('-');
          return `${day}/${month}/${year}`;
        } else {
          return date;
        }
      } else {
        // Se for Date object
        return date.toLocaleDateString('pt-BR');
      }
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '-';
    }
  };

  // Função para formatar status do ponto
  const getAttendanceStatus = (timeSheet: TimeSheet) => {
    if (timeSheet.isAbsent) {
      return { label: 'Falta', variant: 'destructive' as const };
    }
    
    if (timeSheet.entryTime && timeSheet.leaveTime) {
      return { label: 'Completo', variant: 'default' as const };
    }
    
    if (timeSheet.entryTime && !timeSheet.leaveTime) {
      return { label: 'Entrada', variant: 'secondary' as const };
    }
    
    return { label: 'Incompleto', variant: 'outline' as const };
  };  // Função para calcular horas trabalhadas a partir dos horários
  const calculateHoursFromTimes = useCallback((entryTime: string | Date | null, leaveTime: string | Date | null): number => {
    if (!entryTime || !leaveTime) return 0;
    
    try {
      const entry = new Date(entryTime);
      const leave = new Date(leaveTime);
      
      if (isNaN(entry.getTime()) || isNaN(leave.getTime())) {
        return 0;
      }
      
      const diffInMs = leave.getTime() - entry.getTime();
      if (diffInMs <= 0) return 0;
      
      const diffInHours = diffInMs / (1000 * 60 * 60);
      return Math.round(diffInHours * 100) / 100; // Arredonda para 2 casas decimais
    } catch (error) {
      console.error('Erro ao calcular horas:', error);
      return 0;
    }
  }, []);

  // Calcular estatísticas
  const statistics = useMemo(() => {
    const total = timeSheets.length;
    const absences = timeSheets.filter(ts => ts.isAbsent).length;
    const complete = timeSheets.filter(ts => !ts.isAbsent && ts.entryTime && ts.leaveTime).length;
    const incomplete = total - absences - complete;
    
    const totalHours = timeSheets.reduce((acc, ts) => {
      // Se o registro for de ausência, não soma horas
      if (ts.isAbsent) return acc;
      
      // Primeira tentativa: usar o campo hoursWorked se disponível
      if (ts.hoursWorked && typeof ts.hoursWorked === 'number' && ts.hoursWorked > 0) {
        return acc + ts.hoursWorked;
      }
      
      // Segunda tentativa: calcular a partir dos horários de entrada e saída
      if (ts.entryTime && ts.leaveTime) {
        const calculatedHours = calculateHoursFromTimes(ts.entryTime, ts.leaveTime);
        return acc + calculatedHours;
      }
      
      return acc;
    }, 0);    

    return { total, absences, complete, incomplete, totalHours };
  }, [timeSheets, calculateHoursFromTimes]);

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-6 space-y-6"
    >
      {/* Filtros */}
      <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 dark:text-white">
              <Filter className="h-5 w-5" />
              <span>Filtros de Relatório</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Seleção do funcionário */}
              <div className="space-y-2">                
                <label className="text-sm font-medium dark:text-gray-200">
                  Funcionário
                </label>
                <Select 
                  value={filters.workerId} 
                  onValueChange={(value) => updateFilter('workerId', value)}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                    <SelectValue placeholder="Todos os funcionários" />
                  </SelectTrigger>                  <SelectContent className="dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300 bg-white border-gray-200">
                    {initialWorkers.map((worker) => (
                      <SelectItem key={worker.id} value={worker.id || 'unknown'}>
                        {worker.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Data de início */}
              <div className="space-y-2">
                <label className="text-sm font-medium dark:text-gray-200">
                  Data de Início
                </label>
                <Input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => updateFilter('startDate', e.target.value)}
                  className="dark:bg-gray-700 dark:border-gray-600"
                />
              </div>

              {/* Data final */}
              <div className="space-y-2">
                <label className="text-sm font-medium dark:text-gray-200">
                  Data Final
                </label>
                <Input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => updateFilter('endDate', e.target.value)}
                  className="dark:bg-gray-700 dark:border-gray-600"
                />
              </div>

              {/* Ações */}
              <div className="space-y-2">
                <label className="text-sm font-medium dark:text-gray-200">
                  Ações
                </label>                
                <div className="flex space-x-2">
                  <Button 
                    onClick={fetchReportsData}
                    disabled={loading || !filters.startDate || !filters.endDate}
                    className="flex-1 bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
                  >
                    <Search className="h-4 w-4 mr-2" />
                    {loading ? 'Buscando...' : 'Buscar'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={clearFilters}
                    className="px-3 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    Limpar
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Aviso sobre período mínimo */}
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                📅 <strong>Período mínimo:</strong> Selecione pelo menos 3 dias para gerar o relatório.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Estatísticas */}
      {timeSheets.length > 0 && (
        <motion.div variants={itemVariants}>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="text-2xl font-bold dark:text-white">{statistics.total}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total de Registros</div>
              </CardContent>
            </Card>
            
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-green-600">{statistics.complete}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Pontos Completos</div>
              </CardContent>
            </Card>
            
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-orange-600">{statistics.incomplete}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Pontos Incompletos</div>
              </CardContent>
            </Card>
              <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-red-600">{statistics.absences}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Faltas</div>
              </CardContent>
            </Card>
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-blue-600">
                  {(typeof statistics.totalHours === 'number' ? statistics.totalHours : 0).toFixed(1)}h
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total de Horas</div>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      )}

      {/* Tabela de resultados */}
      <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2 dark:text-white">
                <Calendar className="h-5 w-5" />
                <span>Registros de Ponto</span>
              </CardTitle>             
               {timeSheets.length > 0 && (
                <Button 
                  variant="outline" 
                  onClick={exportData} 
                  className="flex items-center space-x-2 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <Download className="h-4 w-4" />
                  <span>Exportar</span>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500 dark:text-gray-400">Carregando relatórios...</p>
              </div>
            ) : timeSheets.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {filters.startDate && filters.endDate 
                    ? 'Nenhum registro encontrado para o período selecionado' 
                    : 'Selecione um período para ver os relatórios'
                  }
                </p>
              </div>            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="dark:text-gray-200">Funcionário</TableHead>
                      <TableHead className="dark:text-gray-200">Data</TableHead>
                      <TableHead className="dark:text-gray-200">Entrada</TableHead>
                      <TableHead className="dark:text-gray-200">Saída</TableHead>
                      <TableHead className="dark:text-gray-200">Horas</TableHead>
                      <TableHead className="dark:text-gray-200">Status</TableHead>
                      <TableHead className="dark:text-gray-200">Observações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timeSheets.map((timeSheet) => {
                      const worker = initialWorkers.find(w => w.id === timeSheet.workerId);
                      const status = getAttendanceStatus(timeSheet);
                      
                      return (
                        <TableRow key={timeSheet.id}>
                          <TableCell className="font-medium dark:text-gray-200">
                            {worker?.name || 'Funcionário não encontrado'}
                          </TableCell>
                          <TableCell className="dark:text-gray-300">
                            {formatDateForDisplay(timeSheet.date)}
                          </TableCell>
                          <TableCell className="dark:text-gray-300">
                            {timeSheet.entryTime ? formatTimeForDisplay(timeSheet.entryTime) : '-'}
                          </TableCell>
                          <TableCell className="dark:text-gray-300">
                            {timeSheet.leaveTime ? formatTimeForDisplay(timeSheet.leaveTime) : '-'}
                          </TableCell>
                          <TableCell className="dark:text-gray-300">
                            {(() => {
                              // Se o registro for de ausência, não mostra horas
                              if (timeSheet.isAbsent) return '-';
                              
                              // Primeira tentativa: usar hoursWorked se disponível
                              if (timeSheet.hoursWorked && typeof timeSheet.hoursWorked === 'number' && timeSheet.hoursWorked > 0) {
                                return `${timeSheet.hoursWorked.toFixed(1)}h`;
                              }
                              
                              // Segunda tentativa: calcular a partir dos horários
                              if (timeSheet.entryTime && timeSheet.leaveTime) {
                                const calculatedHours = calculateHoursFromTimes(timeSheet.entryTime, timeSheet.leaveTime);
                                return calculatedHours > 0 ? `${calculatedHours.toFixed(1)}h` : '-';
                              }
                              
                              return '-';
                            })()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={status.variant}>{status.label}</Badge>
                          </TableCell>
                          <TableCell className="dark:text-gray-300">
                            {timeSheet.isAbsent && timeSheet.absenceType ? timeSheet.absenceType : 
                             timeSheet.notes || '-'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
