"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Edit, Trash2, Plus, Clock, ArrowLeft, Search, Filter } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { 
    TimeSheet, 
    CreateTimeSheetDTO,         
} from '@/types/timeSheet/timeSheet.type';
import { Worker } from '@/types/worker/worker.type';
import {   
    handleCreateTimeSheet,
    handleUpdateTimeSheet,
    handleDeleteTimeSheet,
    getTimeSheetsByWorkerAndDate
} from '@/servers/timeSheet/timeSheet.actions';
import { getWorkers } from '@/servers/worker/worker.actions';
import { 
    formatDate, 
    formatDateTime, 
    formatDateForAPI,        
} from '@/utils/date/date';

interface TimesheetManagerProps {
    onBack?: () => void;
}

// Componente principal para gerenciar registros de ponto
export default function TimesheetManager({ onBack }: TimesheetManagerProps) {
    const router = useRouter();
    const [timeSheets, setTimeSheets] = useState<TimeSheet[]>([]);
    const [workers, setWorkers] = useState<Worker[]>([]);
    const [loading, setLoading] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingTimeSheet, setEditingTimeSheet] = useState<TimeSheet | null>(null);

    // Filtros
    const [filterWorkerId, setFilterWorkerId] = useState<string>('');
    const [filterDate, setFilterDate] = useState<string>(formatDateForAPI(new Date()));
    const [isFiltered, setIsFiltered] = useState(false);

    // Formulário de criação/edição de registro
    const [timeSheetForm, setTimeSheetForm] = useState<CreateTimeSheetDTO>({
        workerId: '',
        date: formatDateForAPI(new Date()),
        entryTime: '',
        leaveTime: '',
        isAbsent: false,
        absenceType: null,
        motivo: null,
        notes: null
    });

    // Animation variants
    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { type: "spring", stiffness: 260, damping: 20 }
        }
    };

    // Funções utilitárias que não estão no date.ts
    // Extrai apenas a hora de um timestamp
    const extractTimeFromDateTime = useCallback((dateTime: string | Date | null): string => {
        if (!dateTime) return '-';
        
        try {
            if (typeof dateTime === 'string') {
                if (dateTime.includes('T')) {
                    // Extrair diretamente da string ISO
                    const timePart = dateTime.split('T')[1];
                    return timePart.slice(0, 5); // HH:MM
                }
                if (dateTime.match(/^\d{2}:\d{2}/)) {
                    return dateTime.slice(0, 5);
                }
            }
            
            // Usar formatDateTime e extrair apenas a parte do horário
            const formatted = formatDateTime(dateTime);
            if (formatted.includes(' às ')) {
                return formatted.split(' às ')[1];
            }
            
            return '-';
        } catch (error) {
            console.error('Erro ao extrair horário:', error);
            return '-';
        }
    }, []);

    // Formata hora para input type="time"
    const formatTimeForInput = useCallback((time: string | Date | null): string => {
        if (!time) return '';
        
        try {
            if (typeof time === 'string') {
                if (time.includes('T')) {
                    // Extrair diretamente da string ISO
                    const timePart = time.split('T')[1];
                    return timePart.slice(0, 5); // HH:MM
                }
                if (time.match(/^\d{2}:\d{2}/)) {
                    return time.slice(0, 5);
                }
            }
            
            // Usar formatDateTime e extrair apenas a parte do horário
            const formatted = formatDateTime(time);
            if (formatted.includes(' às ')) {
                return formatted.split(' às ')[1];
            }
            
            return '';
        } catch (error) {
            console.error('Erro ao formatar horário para input:', error);
            return '';
        }
    }, []);

    // Cálculo de horas trabalhadas
    const calculateHours = (entryTime: string | Date | null, leaveTime: string | Date | null): string => {
        if (!entryTime || !leaveTime) return '-';
        
        try {
            // Converter para objetos Date
            const entry = typeof entryTime === 'string' ? new Date(entryTime) : entryTime;
            const leave = typeof leaveTime === 'string' ? new Date(leaveTime) : leaveTime;
            
            if (isNaN(entry.getTime()) || isNaN(leave.getTime())) {
                return '-';
            }
            
            // Calcular a diferença em minutos
            const diffMinutes = Math.floor((leave.getTime() - entry.getTime()) / 60000);
            
            if (diffMinutes < 0) return '-';
            
            const hours = Math.floor(diffMinutes / 60);
            const minutes = diffMinutes % 60;
            
            return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
        } catch (error) {
            console.error('Erro ao calcular horas:', error);
            return '-';
        }
    };

    // Carregar funcionários
    const loadWorkers = useCallback(async () => {
        try {
            const data = await getWorkers();
            setWorkers(data);
        } catch (error) {
            console.error('Erro ao carregar funcionários:', error);
            toast.error('Erro ao carregar funcionários');
        }
    }, []);

    // Carregar registros filtrados com correção de fuso horário
    const loadFilteredTimeSheets = useCallback(async () => {
        if (!filterWorkerId || !filterDate) {
            toast.error('Selecione um funcionário e uma data para filtrar');
            return;
        }

        // Verifica se a data está no formato correto
        try {
            setLoading(true);

            const localDate = new Date(`${filterDate}T12:00:00`);
            const formattedDate = formatDateForAPI(localDate);           
              // Chama a função para obter os registros filtrados
            const data = await getTimeSheetsByWorkerAndDate(filterWorkerId, formattedDate);       
            
            // Ordena os registros do mais antigo para o mais recente
            const sortedData = data.sort((a, b) => {
                const dateA = new Date(a.entryTime || a.date || a.createdAt);
                const dateB = new Date(b.entryTime || b.date || b.createdAt);
                return dateA.getTime() - dateB.getTime(); // Mais antigo primeiro
            });
                        
            // Verifica se a data está no formato correto
            setTimeSheets(sortedData);
            setIsFiltered(true);
            
            if (data.length === 0) {
                toast.info(`Nenhum registro encontrado para o funcionário na data ${formatDate(filterDate)}`);
            } else {
                toast.success(`${data.length} registro(s) encontrado(s)`);
            }
        } catch (error) {
            console.error('Erro ao filtrar registros:', error);
            toast.error('Erro ao filtrar registros');
        } finally {
            setLoading(false);
        }
    }, [filterWorkerId, filterDate]);

    // Inicializa com a lista de funcionários
    useEffect(() => {
        loadWorkers();
    }, [loadWorkers]);

    // Resetar formulário
    const resetForm = () => {
        setTimeSheetForm({
            workerId: filterWorkerId || '', 
            date: filterDate || formatDateForAPI(new Date()),
            entryTime: '',
            leaveTime: '',
            isAbsent: false,
            absenceType: null,
            motivo: null,
            notes: null
        });
    };

    // Criar novo registro
    const handleCreateRecord = async () => {
        if (!timeSheetForm.workerId || !timeSheetForm.date) {
            toast.error('Preencha os campos obrigatórios: Funcionário e Data');
            return;
        }

        // Verifica se o horário de entrada ou ausência estão preenchidos
        if (!timeSheetForm.isAbsent && !timeSheetForm.entryTime) {
            toast.error('Informe o horário de entrada ou marque como ausência');
            return;
        }

        // Verifica se a data está no formato correto
        try {
            setLoading(true);
            
            // Garantir que a data esteja no formato YYYY-MM-DD
            let formattedDate = timeSheetForm.date;
            if (formattedDate.includes('T')) {
                formattedDate = formattedDate.split('T')[0];
            }
            
            // Converter horários para formato ISO String usando UTC para preservar a data
            let entryTimeISO = null;
            if (!timeSheetForm.isAbsent && timeSheetForm.entryTime) {
                // Extrair a data e transformar em componentes
                const [year, month, day] = formattedDate.split('-').map(Number);
                
                // Extrair horas e minutos do input
                const [hours, minutes] = timeSheetForm.entryTime.split(':').map(Number);
                
                // Criar uma data usando UTC para evitar ajustes de fuso horário
                const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
                const entryDate = new Date(timestamp);
                entryTimeISO = entryDate.toISOString();
            }

            let leaveTimeISO = null;
            if (!timeSheetForm.isAbsent && timeSheetForm.leaveTime) {
                // Extrair a data e transformar em componentes
                const [year, month, day] = formattedDate.split('-').map(Number);
                
                // Extrair horas e minutos do input
                const [hours, minutes] = timeSheetForm.leaveTime.split(':').map(Number);
                
                // Criar uma data usando UTC para evitar ajustes de fuso horário
                const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
                const leaveDate = new Date(timestamp);
                leaveTimeISO = leaveDate.toISOString();
            }
            
            // Criar objeto com dados formatados para o backend
            const createData = {
                workerId: timeSheetForm.workerId,
                date: formattedDate,
                entryTime: entryTimeISO,
                leaveTime: leaveTimeISO,
                isAbsent: timeSheetForm.isAbsent,
                absenceType: timeSheetForm.isAbsent ? timeSheetForm.absenceType : null,
                motivo: timeSheetForm.isAbsent ? timeSheetForm.motivo : null,
                notes: timeSheetForm.notes
            };            
              // Chamar a função para criar o registro
            const result = await handleCreateTimeSheet(createData);
            
            // Verifica se o resultado é um objeto com sucesso
            if (result.success) {
                toast.success('Registro criado com sucesso!');
                resetForm();
                setIsDialogOpen(false);
                
                // Recarregar os registros filtrados se houver filtro ativo para buscar o novo registro
                if (isFiltered) {
                    await loadFilteredTimeSheets();
                }
            } else {
                toast.error(result.error || 'Erro ao criar registro');
            }
        } catch (error) {
            console.error('Erro ao criar registro:', error);
            toast.error('Erro ao criar registro');
        } finally {
            setLoading(false);
        }
    };

    // Atualizar registro
    const handleUpdateRecord = async () => {
        if (!editingTimeSheet) return;

        // Verifica se os campos obrigatórios estão preenchidos
        if (!timeSheetForm.workerId || !timeSheetForm.date) {
            toast.error('Preencha os campos obrigatórios: Funcionário e Data');
            return;
        }

        // Verifica se o horário de entrada ou ausência estão preenchidos
        if (!timeSheetForm.isAbsent && !timeSheetForm.entryTime) {
            toast.error('Informe o horário de entrada ou marque como ausência');
            return;
        }

        // Verifica se a data está no formato correto
        try {
            setLoading(true);
            
            // Garantir que a data esteja no formato YYYY-MM-DD
            let formattedDate = timeSheetForm.date;
            if (formattedDate.includes('T')) {
                formattedDate = formattedDate.split('T')[0];
            }
            
            // Converter horários para formato ISO String usando UTC para preservar a data
            let entryTimeISO = null;
            if (!timeSheetForm.isAbsent && timeSheetForm.entryTime) {
                // Extrair a data e transformar em componentes
                const [year, month, day] = formattedDate.split('-').map(Number);
                
                // Extrair horas e minutos do input
                const [hours, minutes] = timeSheetForm.entryTime.split(':').map(Number);
                
                // Criar uma data usando UTC para evitar ajustes de fuso horário
                const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
                const entryDate = new Date(timestamp);
                entryTimeISO = entryDate.toISOString();
            }

            let leaveTimeISO = null;
            if (!timeSheetForm.isAbsent && timeSheetForm.leaveTime) {
                // Extrair a data e transformar em componentes
                const [year, month, day] = formattedDate.split('-').map(Number);
                
                // Extrair horas e minutos do input
                const [hours, minutes] = timeSheetForm.leaveTime.split(':').map(Number);
                
                // Criar uma data usando UTC para evitar ajustes de fuso horário
                const timestamp = Date.UTC(year, month - 1, day, hours, minutes, 0);
                const leaveDate = new Date(timestamp);
                leaveTimeISO = leaveDate.toISOString();
            }
            
            // Criar objeto com dados formatados para o backend
            const updateData = {
                workerId: timeSheetForm.workerId,
                date: formattedDate,
                entryTime: entryTimeISO,
                leaveTime: leaveTimeISO,
                isAbsent: timeSheetForm.isAbsent,
                absenceType: timeSheetForm.isAbsent ? timeSheetForm.absenceType : null,
                motivo: timeSheetForm.isAbsent ? timeSheetForm.motivo : null,
                notes: timeSheetForm.notes
            };
              // Chamar a função para atualizar o registro
            const result = await handleUpdateTimeSheet(editingTimeSheet.id, updateData);
            
            // Verifica se o resultado é um objeto com sucesso
            if (result.success) {
                toast.success('Registro atualizado com sucesso!');
                resetForm();
                setEditingTimeSheet(null);
                setIsDialogOpen(false);
                
                // Recarregar os registros filtrados se houver filtro ativo para obter os dados atualizados
                if (isFiltered) {
                    await loadFilteredTimeSheets();
                }
            } else {
                toast.error(result.error || 'Erro ao atualizar registro');
            }
        } catch (error) {
            console.error('Erro ao atualizar registro:', error);
            toast.error('Erro ao atualizar registro');
        } finally {
            setLoading(false);
        }
    };

    // Editar registro
    const handleEditRecord = (timeSheet: TimeSheet) => {
        setEditingTimeSheet(timeSheet);
        
        // Formatar a data para o input
        let dateForInput: string;
        
        // Verifica se a data é uma string e formata corretamente
        if (typeof timeSheet.date === 'string') {
            if (timeSheet.date.includes('T')) {
                dateForInput = timeSheet.date.split('T')[0];
            } else if (timeSheet.date.includes('-') && timeSheet.date.length >= 10) {
                dateForInput = timeSheet.date.substring(0, 10);
            } else {
                dateForInput = formatDateForAPI(new Date(timeSheet.date));
            }
        } else {
            dateForInput = formatDateForAPI(new Date(timeSheet.date));
        }

        // Preencher o formulário com os dados do registro
        setTimeSheetForm({
            workerId: timeSheet.workerId,
            date: dateForInput,
            entryTime: timeSheet.entryTime ? formatTimeForInput(timeSheet.entryTime) : '',
            leaveTime: timeSheet.leaveTime ? formatTimeForInput(timeSheet.leaveTime) : '',
            isAbsent: timeSheet.isAbsent,
            absenceType: timeSheet.absenceType,
            motivo: timeSheet.motivo,
            notes: timeSheet.notes
        });
        setIsDialogOpen(true);
    };    // Excluir registro
    const handleDeleteRecord = async (timeSheetId: string) => {
        if (!confirm('Tem certeza que deseja excluir este registro?')) return;

        // Verifica se o ID do registro é válido
        try {
            setLoading(true);
            const result = await handleDeleteTimeSheet(timeSheetId);
            
            // Verifica se o resultado é um objeto com sucesso
            if (result.success) {
                toast.success('Registro excluído com sucesso!');
                
                // Remove o item da lista local imediatamente para atualização instantânea
                setTimeSheets(prevTimeSheets => 
                    prevTimeSheets.filter(timeSheet => timeSheet.id !== timeSheetId)
                );
                
                // Recarregar os registros filtrados se houver filtro ativo para garantir sincronização
                if (isFiltered) {
                    await loadFilteredTimeSheets();
                }
            } else {
                toast.error(result.error || 'Erro ao excluir registro');
            }
        } catch (error) {
            console.error('Erro ao excluir registro:', error);
            toast.error('Erro ao excluir registro');
        } finally {
            setLoading(false);
        }
    };

    // Obter nome do funcionário
    const getWorkerName = (workerId: string): string => {
        const worker = workers.find(w => w.id === workerId);
        return worker ? worker.name : 'Funcionário não encontrado';
    };

    // Manipular envio do formulário
    const handleFormSubmit = () => {
        if (editingTimeSheet) {
            handleUpdateRecord();
        } else {
            handleCreateRecord();
        }
    };

    // Voltar para o dashboard do backoffice
    const handleBackToBackoffice = () => {
        if (onBack) {
            // Se onBack foi fornecido, use-o para voltar ao dashboard do backoffice
            onBack();
        } else {
            // Caso contrário, use a navegação padrão (fallback)
            router.push('/pages/dashboard');
        }
    };

    // Renderiza o componente
    return (
        <div className="space-y-6">
            {/* Header */}
            <motion.div
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                className="flex justify-between items-center"
            >
                <div className="flex items-center gap-3">
                   
                    <div className="p-3 rounded-lg bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                        <Clock className="h-6 w-6" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-stone-800 dark:text-white">Registros de Ponto</h2>
                        <p className="text-stone-600 dark:text-gray-400">Controle de entrada e saída dos funcionários</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleBackToBackoffice}
                        className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Voltar
                    </Button>
                    <Button
                        onClick={() => {
                            setEditingTimeSheet(null);
                            resetForm();
                            setIsDialogOpen(true);
                        }}
                        className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Novo Registro
                    </Button>
                </div>
            </motion.div>

            {/* Filtros */}
            <motion.div
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                transition={{ delay: 0.1 }}
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md border border-stone-100 dark:border-gray-700"
            >
                <h3 className="text-lg font-medium mb-4 flex items-center text-gray-800 dark:text-gray-200">
                    <Filter className="mr-2 text-cyan-500 dark:text-cyan-400" size={18} />
                    Filtrar Registros
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                            Funcionário
                        </label>
                        <select
                            className="w-full p-2 border rounded border-stone-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                            value={filterWorkerId}
                            onChange={(e) => setFilterWorkerId(e.target.value)}
                        >
                            <option value="">Selecione um funcionário</option>
                            {workers.map(worker => (
                                <option key={worker.id} value={worker.id}>
                                    {worker.name} - {worker.employeeCode}
                                </option>
                            ))}
                        </select>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                            Data
                        </label>
                        <Input
                            type="date"
                            className="w-full p-2 border rounded border-stone-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                        />
                    </div>
                    
                    <div className="flex items-end">
                        <Button
                            onClick={loadFilteredTimeSheets}
                            className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 w-full cursor-pointer"
                            disabled={loading || !filterWorkerId || !filterDate}
                        >
                            <Search className="h-4 w-4 mr-2" />
                            {loading ? 'Carregando...' : 'Buscar Registros'}
                        </Button>
                    </div>
                </div>
            </motion.div>

            {/* Tabela de registros */}
            <motion.div
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                transition={{ delay: 0.2 }}
            >
                <Card className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900">
                    <CardHeader className="border-b border-stone-200 dark:border-gray-700">
                        <CardTitle className="text-xl font-semibold text-stone-800 dark:text-white">
                            {isFiltered ? 
                                `Registros de ${getWorkerName(filterWorkerId)} em ${(() => {
                                    if (filterDate.includes('-')) {
                                        const [year, month, day] = filterDate.split('-');
                                        return `${day}/${month}/${year}`;
                                    }
                                    return formatDate(filterDate);
                                })()}` : 
                                'Registros de Ponto'
                            }
                        </CardTitle>
                        <CardDescription className="text-stone-500 dark:text-gray-400">
                            {isFiltered ? 
                                `${timeSheets.length} registro(s) encontrado(s)` : 
                                'Utilize os filtros acima para visualizar os registros'
                            }
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="text-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 dark:border-cyan-400 mx-auto"></div>
                                <p className="mt-2 text-stone-600 dark:text-gray-400">Carregando registros...</p>
                            </div>
                        ) : !isFiltered ? (
                            <div className="text-center py-8">
                                <Filter className="mx-auto h-12 w-12 text-stone-400 dark:text-gray-500" />
                                <h3 className="mt-2 text-lg font-medium text-stone-700 dark:text-gray-300">
                                    Selecione os filtros
                                </h3>
                                <p className="text-sm text-stone-500 dark:text-gray-400">
                                    Escolha um funcionário e uma data para visualizar os registros
                                </p>
                            </div>
                        ) : timeSheets.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="border-b border-stone-200 dark:border-gray-700 bg-stone-50 dark:bg-gray-900">
                                        <tr>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Funcionário</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Data</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Entrada</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Saída</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Horas</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Status</th>
                                            <th className="text-left p-4 text-stone-500 dark:text-gray-400 font-medium">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-200 dark:divide-gray-700">
                                        {timeSheets.map(timeSheet => (
                                            <tr key={timeSheet.id} className="hover:bg-stone-50 dark:hover:bg-gray-700/50 transition-colors">
                                                <td className="p-4 text-stone-900 dark:text-gray-100">
                                                    {timeSheet.worker ? timeSheet.worker.name : getWorkerName(timeSheet.workerId)}
                                                </td>
                                                <td className="p-4 text-stone-900 dark:text-gray-100">
                                                    {(() => {
                                                        // Extrair a data diretamente da string ISO sem converter para objeto Date
                                                        if (typeof timeSheet.date === 'string' && timeSheet.date.includes('T')) {
                                                            const [year, month, day] = timeSheet.date.split('T')[0].split('-');
                                                            return `${day}/${month}/${year}`;
                                                        }
                                                        return formatDate(timeSheet.date);
                                                    })()}
                                                </td>
                                                <td className="p-4 text-stone-900 dark:text-gray-100">
                                                    {extractTimeFromDateTime(timeSheet.entryTime)}
                                                </td>
                                                <td className="p-4 text-stone-900 dark:text-gray-100">
                                                    {extractTimeFromDateTime(timeSheet.leaveTime)}
                                                </td>
                                                <td className="p-4 text-stone-900 dark:text-gray-100">
                                                    {timeSheet.hoursWorked ? `${timeSheet.hoursWorked}h` : calculateHours(timeSheet.entryTime, timeSheet.leaveTime)}
                                                </td>
                                                <td className="p-4">
                                                    {timeSheet.isAbsent ? (
                                                        <span className="px-2 py-1 rounded text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                                            Ausente
                                                        </span>
                                                    ) : timeSheet.entryTime && !timeSheet.leaveTime ? (
                                                        <span className="px-2 py-1 rounded text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                                            Ativo
                                                        </span>
                                                    ) : timeSheet.entryTime && timeSheet.leaveTime ? (
                                                        <span className="px-2 py-1 rounded text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                                                            Finalizado
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-1 rounded text-sm bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300">
                                                            Pendente
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex gap-2">
                                                        <Edit
                                                            size={16}
                                                            className="text-green-500 dark:text-green-400 cursor-pointer hover:text-green-600"
                                                            onClick={() => handleEditRecord(timeSheet)}
                                                        />
                                                        <Trash2
                                                            size={16}
                                                            className="text-red-500 dark:text-red-400 cursor-pointer hover:text-red-600"
                                                            onClick={() => handleDeleteRecord(timeSheet.id)}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <Clock className="mx-auto h-12 w-12 text-stone-400 dark:text-gray-500" />
                                <h3 className="mt-2 text-lg font-medium text-stone-700 dark:text-gray-300">
                                    Nenhum registro encontrado
                                </h3>
                                <p className="text-sm text-stone-500 dark:text-gray-400">
                                    Não há registros para este funcionário nesta data
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>

            {/* Dialog para criar/editar registro */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="bg-white dark:bg-gray-800 dark:text-gray-100 max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-stone-900 dark:text-white">
                            {editingTimeSheet ? 'Editar Registro' : 'Novo Registro'}
                        </DialogTitle>
                        <DialogDescription className="text-stone-600 dark:text-gray-400">
                            {editingTimeSheet ? 'Atualize as informações do registro' : 'Preencha os dados do novo registro'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                Funcionário *
                            </label>
                            <select
                                className="w-full p-2 border rounded border-stone-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                                value={timeSheetForm.workerId}
                                onChange={(e) => setTimeSheetForm({ ...timeSheetForm, workerId: e.target.value })}
                                disabled={editingTimeSheet !== null}
                            >
                                <option value="">Selecione um funcionário</option>
                                {workers.map(worker => (
                                    <option key={worker.id} value={worker.id}>
                                        {worker.name} - {worker.employeeCode}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                Data *
                            </label>
                            <Input
                                type="date"
                                className="w-full dark:border-gray-600 dark:bg-gray-700 dark:text-white cursor-pointer"
                                value={timeSheetForm.date}
                                onChange={(e) => setTimeSheetForm({ ...timeSheetForm, date: e.target.value })}
                                disabled={editingTimeSheet !== null}
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <input
                                type="checkbox"
                                id="isAbsent"
                                checked={timeSheetForm.isAbsent}
                                onChange={(e) => setTimeSheetForm({ ...timeSheetForm, isAbsent: e.target.checked })}
                                className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                            />
                            <label htmlFor="isAbsent" className="text-sm font-medium text-stone-700 dark:text-gray-300">
                                Marcar como ausência
                            </label>
                        </div>

                        {timeSheetForm.isAbsent && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                        Tipo de Ausência
                                    </label>
                                    <Input
                                        type="text"
                                        className="w-full dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                        placeholder="Ex: Falta, Atestado médico, Férias"
                                        value={timeSheetForm.absenceType || ''}
                                        onChange={(e) => setTimeSheetForm({ ...timeSheetForm, absenceType: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                        Motivo
                                    </label>
                                    <Input
                                        type="text"
                                        className="w-full dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                        placeholder="Descreva o motivo da ausência"
                                        value={timeSheetForm.motivo || ''}
                                        onChange={(e) => setTimeSheetForm({ ...timeSheetForm, motivo: e.target.value })}
                                    />
                                </div>
                            </>
                        )}

                        {!timeSheetForm.isAbsent && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                        Entrada *
                                    </label>
                                    <Input
                                        type="time"
                                        className="w-full dark:border-gray-600 dark:bg-gray-700 dark:text-white cursor-pointer"
                                        value={timeSheetForm.entryTime || ''}
                                        onChange={(e) => setTimeSheetForm({ ...timeSheetForm, entryTime: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-stone-700 dark:text-gray-300 mb-2">
                                        Saída
                                    </label>
                                    <Input
                                        type="time"
                                        className="w-full dark:border-gray-600 dark:bg-gray-700 dark:text-white cursor-pointer"
                                        value={timeSheetForm.leaveTime || ''}
                                        onChange={(e) => setTimeSheetForm({ ...timeSheetForm, leaveTime: e.target.value })}
                                    />
                                </div>
                            </>
                        )}                       

                        <div className="flex gap-2 pt-4">
                            <Button
                                variant="outline"
                                className="flex-1 border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
                                onClick={() => {
                                    setIsDialogOpen(false);
                                    setEditingTimeSheet(null);
                                    resetForm();
                                }}
                                disabled={loading}
                            >
                                Cancelar
                            </Button>
                            <Button
                                className="flex-1 bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer"
                                onClick={handleFormSubmit}
                                disabled={loading}
                            >
                                {loading ? 'Processando...' : (editingTimeSheet ? 'Atualizar' : 'Criar')}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}