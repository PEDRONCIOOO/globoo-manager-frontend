"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye
} from 'lucide-react';

// Importações dos componentes UI
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from "sonner";

// Types e interfaces
interface AgendaEvent {
  id: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  type: 'meeting' | 'appointment' | 'task' | 'reminder';
  priority: 'low' | 'medium' | 'high';
  participants?: string[];
  location?: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: AgendaEvent[];
}

// Tipos para formulário
interface EventFormData {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  type: AgendaEvent['type'];
  priority: AgendaEvent['priority'];
  location: string;
  participants: string[];
}

// Componente de Alert personalizado
type AlertProps = {
  variant: "success" | "error" | "warning" | "info";
  message: string;
  onClose: () => void;
};

const Alert = ({ variant, message, onClose }: AlertProps) => {
  const bgColor = {
    success: "bg-green-100 border-green-500 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-600",
    error: "bg-red-100 border-red-500 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-600",
    warning: "bg-yellow-100 border-yellow-500 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-600",
    info: "bg-blue-100 border-blue-500 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-600"
  };

  return (
    <div className={`border-l-4 p-4 rounded-lg ${bgColor[variant]}`}>
      <div className="flex items-center justify-between">
        <span className="font-medium">{message}</span>
        <button
          onClick={onClose}
          className="text-current hover:opacity-70 transition-opacity"
        >
          ×
        </button>
      </div>
    </div>
  );
};

// Variantes de animação
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      when: "beforeChildren",
      staggerChildren: 0.1
    }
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

// Dados mock para demonstração - removido pois não será mais usado

export default function AgendaPage() {
  // Estados principais
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');const [searchTerm, setSearchTerm] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week' | 'day' | 'list'>('month');
  
  // Estados do modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedEvent, setSelectedEvent] = useState<AgendaEvent | null>(null);
  
  // Estados do formulário
  const [formData, setFormData] = useState<EventFormData>({
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:00',
    type: 'meeting',
    priority: 'medium',
    location: '',
    participants: []
  });
  const [formErrors, setFormErrors] = useState<Partial<EventFormData>>({});  // Filtros
  const [filters, setFilters] = useState({
    type: 'all',
    priority: 'all',
    status: 'all'
  });

  // Funções para localStorage
  const saveEventsToStorage = useCallback((eventsToSave: AgendaEvent[]) => {
    try {
      localStorage.setItem('agenda-events', JSON.stringify(eventsToSave));
    } catch (error) {
      console.error('Erro ao salvar eventos no localStorage:', error);
    }
  }, []);

  const loadEventsFromStorage = useCallback((): AgendaEvent[] => {
    try {
      const stored = localStorage.getItem('agenda-events');
      if (stored) {
        return JSON.parse(stored);
      }
      // Retorna dados mock se não houver dados salvos
      return [
        {
          id: '1',
          title: 'Reunião de Equipe',
          description: 'Reunião semanal da equipe de desenvolvimento',
          date: '2025-07-20',
          startTime: '09:00',
          endTime: '10:00',
          type: 'meeting',
          priority: 'high',
          participants: ['João Silva', 'Maria Santos'],
          location: 'Sala de Reuniões 1',
          status: 'scheduled',
          createdBy: 'Admin',
          createdAt: '2025-07-18T10:00:00Z',
          updatedAt: '2025-07-18T10:00:00Z'
        },
        {
          id: '2',
          title: 'Entrevista de Emprego',
          description: 'Entrevista com candidato para vaga de desenvolvedor',
          date: '2025-07-21',
          startTime: '14:00',
          endTime: '15:30',
          type: 'appointment',
          priority: 'medium',
          participants: ['HR Team'],
          location: 'Sala de Entrevistas',
          status: 'scheduled',
          createdBy: 'RH',
          createdAt: '2025-07-19T08:00:00Z',
          updatedAt: '2025-07-19T08:00:00Z'
        }
      ];
    } catch (error) {
      console.error('Erro ao carregar eventos do localStorage:', error);
      return [];
    }
  }, []);

  // Efeito para carregar eventos do localStorage na inicialização
  useEffect(() => {
    const loadedEvents = loadEventsFromStorage();
    setEvents(loadedEvents);
  }, [loadEventsFromStorage]);

  // Efeito para salvar eventos no localStorage sempre que mudarem
  useEffect(() => {
    if (events.length > 0) {
      saveEventsToStorage(events);
    }
  }, [events, saveEventsToStorage]);

  // Efeito para verificar o tema e aplicar o modo escuro
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' ||
      (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Listener para mudanças de tema
    const handleThemeChange = (e: CustomEvent) => {
      const newTheme = e.detail?.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    window.addEventListener('themeToggled', handleThemeChange as EventListener);
    return () => window.removeEventListener('themeToggled', handleThemeChange as EventListener);
  }, []);

  // Função para limpar erros
  const clearError = useCallback(() => {
    setError('');
  }, []);
  // Função para filtrar eventos
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      const matchesSearch = !searchTerm || 
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = filters.type === 'all' || event.type === filters.type;
      const matchesPriority = filters.priority === 'all' || event.priority === filters.priority;
      const matchesStatus = filters.status === 'all' || event.status === filters.status;
      
      return matchesSearch && matchesType && matchesPriority && matchesStatus;
    });
  }, [events, searchTerm, filters]);
  // Função para gerar calendário do mês
  const generateCalendar = useCallback((date: Date): CalendarDay[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const calendar: CalendarDay[] = [];
    const today = new Date();
    
    for (let i = 0; i < 42; i++) {
      const currentDay = new Date(startDate);
      currentDay.setDate(startDate.getDate() + i);
      
      const dayEvents = filteredEvents.filter(event => 
        event.date === currentDay.toISOString().split('T')[0]
      );
      
      calendar.push({
        date: currentDay,
        isCurrentMonth: currentDay.getMonth() === month,
        isToday: currentDay.toDateString() === today.toDateString(),
        events: dayEvents
      });
    }
    
    return calendar;
  }, [filteredEvents]);

  // Função para validar formulário
  const validateForm = (): boolean => {
    const errors: Partial<EventFormData> = {};
    
    if (!formData.title.trim()) {
      errors.title = 'Título é obrigatório';
    }
    
    if (!formData.date) {
      errors.date = 'Data é obrigatória';
    }
    
    if (!formData.startTime) {
      errors.startTime = 'Hora de início é obrigatória';
    }
    
    if (!formData.endTime) {
      errors.endTime = 'Hora de fim é obrigatória';
    }
    
    if (formData.startTime && formData.endTime && formData.startTime >= formData.endTime) {
      errors.endTime = 'Hora de fim deve ser posterior à hora de início';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Função para salvar evento
  const handleSaveEvent = async () => {
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      const eventData: AgendaEvent = {
        id: modalMode === 'create' ? Date.now().toString() : selectedEvent!.id,
        ...formData,
        participants: formData.participants,
        status: modalMode === 'create' ? 'scheduled' : selectedEvent!.status,
        createdBy: 'Admin', // Aqui você pode pegar do contexto do usuário
        createdAt: modalMode === 'create' ? new Date().toISOString() : selectedEvent!.createdAt,
        updatedAt: new Date().toISOString()
      };
      
      if (modalMode === 'create') {
        setEvents(prev => [...prev, eventData]);
        toast.success('Evento criado com sucesso!');
      } else {
        setEvents(prev => prev.map(event => 
          event.id === eventData.id ? eventData : event
        ));
        toast.success('Evento atualizado com sucesso!');
      }
      
      setIsModalOpen(false);
      resetForm();    } catch {
      setError(`Erro ao ${modalMode === 'create' ? 'criar' : 'atualizar'} evento`);
      toast.error(`Erro ao ${modalMode === 'create' ? 'criar' : 'atualizar'} evento`);
    } finally {
      setLoading(false);
    }
  };

  // Função para excluir evento
  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;
    
    setLoading(true);
    
    try {
      setEvents(prev => prev.filter(event => event.id !== selectedEvent.id));
      toast.success('Evento excluído com sucesso!');
      setIsDeleteModalOpen(false);
      setSelectedEvent(null);    } catch {
      setError('Erro ao excluir evento');
      toast.error('Erro ao excluir evento');
    } finally {
      setLoading(false);
    }
  };

  // Função para resetar formulário
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
      type: 'meeting',
      priority: 'medium',
      location: '',
      participants: []
    });
    setFormErrors({});
  };

  // Função para abrir modal de criação
  const openCreateModal = () => {
    resetForm();
    setModalMode('create');
    setIsModalOpen(true);
  };

  // Função para abrir modal de edição
  const openEditModal = (event: AgendaEvent) => {
    setFormData({
      title: event.title,
      description: event.description || '',
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      type: event.type,
      priority: event.priority,
      location: event.location || '',
      participants: event.participants || []
    });
    setSelectedEvent(event);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  // Função para abrir modal de visualização
  const openViewModal = (event: AgendaEvent) => {
    setSelectedEvent(event);
    setModalMode('view');
    setIsModalOpen(true);
  };

  // Função para abrir modal de exclusão
  const openDeleteModal = (event: AgendaEvent) => {
    setSelectedEvent(event);
    setIsDeleteModalOpen(true);
  };

  // Função para navegar entre meses
  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };
  // Função para obter cor do tipo de evento
  const getEventTypeColor = (type: AgendaEvent['type']) => {
    const colors = {
      meeting: 'bg-gradient-to-r from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700',
      appointment: 'bg-gradient-to-r from-emerald-500 to-emerald-600 dark:from-emerald-600 dark:to-emerald-700',
      task: 'bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-600 dark:to-orange-600',
      reminder: 'bg-gradient-to-r from-purple-500 to-purple-600 dark:from-purple-600 dark:to-purple-700'
    };
    return colors[type];
  };

  // Função para obter cor da prioridade
  const getPriorityColor = (priority: AgendaEvent['priority']) => {
    const colors = {
      low: 'bg-gradient-to-r from-slate-500 to-slate-600 dark:from-slate-600 dark:to-slate-700',
      medium: 'bg-gradient-to-r from-yellow-500 to-yellow-600 dark:from-yellow-600 dark:to-yellow-700',
      high: 'bg-gradient-to-r from-red-500 to-red-600 dark:from-red-600 dark:to-red-700'
    };
    return colors[priority];
  };

  // Função para formatar data
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  // Função para formatar hora
  const formatTime = (time: string) => {
    return time;
  };  

  // Função para obter nome do mês
  const getMonthName = (date: Date) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return months[date.getMonth()];
  };
  

  // Função para obter label do tipo de evento
  const getEventTypeLabel = (type: AgendaEvent['type']) => {
    const labels = {
      meeting: 'Reunião',
      appointment: 'Compromisso',
      task: 'Tarefa',
      reminder: 'Lembrete'
    };
    return labels[type];
  };

  // Função para obter label da prioridade
  const getPriorityLabel = (priority: AgendaEvent['priority']) => {
    const labels = {
      low: 'Baixa',
      medium: 'Média',
      high: 'Alta'
    };
    return labels[priority];
  };

  // Função para obter label do status
  const getStatusLabel = (status: AgendaEvent['status']) => {
    const labels = {
      scheduled: 'Agendado',
      'in-progress': 'Em Andamento',
      completed: 'Concluído',
      cancelled: 'Cancelado'
    };
    return labels[status];
  };

  const calendar = generateCalendar(currentDate);
  return (
    <motion.div
      className="p-4 min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >      {/* Cabeçalho da página */}
      <motion.div variants={itemVariants} className="mb-8">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-blue-100 dark:border-slate-700">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
            Agenda Administrativa
          </h1>
          <p className="text-slate-600 dark:text-slate-300 mt-3 text-lg">
            Gerencie eventos, reuniões e compromissos
          </p>
        </div>
      </motion.div>

      {/* Alertas de erro */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <Alert variant="error" message={error} onClose={clearError} />
          </motion.div>
        )}
      </AnimatePresence>      {/* Controles superiores */}
      <motion.div variants={itemVariants} className="mb-8">
        <Card className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl border-0 dark:border dark:border-slate-700">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
              {/* Busca */}
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
                  <Input
                    placeholder="Buscar eventos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white shadow-sm"
                  />
                </div>
              </div>

              {/* Filtros */}
              <div className="flex gap-3">
                <Select value={filters.type} onValueChange={(value) => setFilters(prev => ({ ...prev, type: value === 'all' ? '' : value }))}>
                  <SelectTrigger className="w-40 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 shadow-sm">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200 dark:border-slate-600">
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="meeting">Reunião</SelectItem>
                    <SelectItem value="appointment">Compromisso</SelectItem>
                    <SelectItem value="task">Tarefa</SelectItem>
                    <SelectItem value="reminder">Lembrete</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filters.priority} onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value === 'all' ? '' : value }))}>
                  <SelectTrigger className="w-40 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 shadow-sm">
                    <SelectValue placeholder="Prioridade" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200 dark:border-slate-600">
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="low">Baixa</SelectItem>
                    <SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Botões de ação */}
              <div className="flex gap-3">
                <Button
                  onClick={openCreateModal}
                  className="h-12 px-6 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transition-all duration-200 hover:shadow-xl"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Novo Evento
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>      {/* Tabs de visualização */}
      <motion.div variants={itemVariants}>
        <Tabs value={view} onValueChange={(value) => setView(value as typeof view)}>
          <TabsList className="mb-8 bg-white dark:bg-slate-800 p-1 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
            <TabsTrigger value="month" className="rounded-lg px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-500 data-[state=active]:text-white">Mês</TabsTrigger>
            <TabsTrigger value="week" className="rounded-lg px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-500 data-[state=active]:text-white">Semana</TabsTrigger>
            <TabsTrigger value="day" className="rounded-lg px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-500 data-[state=active]:text-white">Dia</TabsTrigger>
            <TabsTrigger value="list" className="rounded-lg px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-500 data-[state=active]:text-white">Lista</TabsTrigger>
          </TabsList>          {/* Visualização do calendário mensal */}
          <TabsContent value="month">
            <Card className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm shadow-2xl border-0 dark:border dark:border-slate-700 rounded-2xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-slate-700 dark:to-slate-600 border-b border-slate-200 dark:border-slate-600">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-slate-800 dark:text-white">
                    {getMonthName(currentDate)} {currentDate.getFullYear()}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('prev')}
                      className="h-10 w-10 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('next')}
                      className="h-10 w-10 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {/* Cabeçalho dos dias da semana */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                    <div key={day} className="p-3 text-center text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 rounded-lg">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendário */}
                <div className="grid grid-cols-7 gap-2">
                  {calendar.map((day, index) => (
                    <div
                      key={index}
                      className={`
                        p-2 h-20 border rounded-xl cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg
                        ${day.isCurrentMonth 
                          ? 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 shadow-sm' 
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 opacity-50'
                        }
                        ${day.isToday ? 'ring-2 ring-blue-500 dark:ring-cyan-400 bg-blue-50 dark:bg-blue-900/20' : ''}
                        hover:bg-slate-50 dark:hover:bg-slate-600
                      `}
                      onClick={() => {
                        const dateStr = day.date.toISOString().split('T')[0];
                        setFormData(prev => ({ ...prev, date: dateStr }));
                        openCreateModal();
                      }}
                    >
                      <div className={`text-sm font-medium mb-1 ${
                        day.isCurrentMonth 
                          ? 'text-slate-800 dark:text-white' 
                          : 'text-slate-400 dark:text-slate-500'
                      } ${day.isToday ? 'text-blue-600 dark:text-cyan-400 font-bold' : ''}`}>
                        {day.date.getDate()}
                      </div>
                      
                      {/* Eventos do dia */}
                      <div className="space-y-1">
                        {day.events.slice(0, 1).map((event) => (
                          <div
                            key={event.id}
                            className={`text-xs p-1 rounded-md truncate ${getEventTypeColor(event.type)} text-white shadow-sm hover:shadow-md transition-shadow`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openViewModal(event);
                            }}
                            title={event.title}
                          >
                            {event.title}
                          </div>
                        ))}
                        {day.events.length > 1 && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            +{day.events.length - 1} mais
                          </div>
                        )}
                        {day.events.length > 0 && (
                          <div className="flex justify-center mt-1">
                            <div className="w-1 h-1 bg-blue-500 dark:bg-cyan-400 rounded-full"></div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>          {/* Visualização em lista */}
          <TabsContent value="list">
            <Card className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm shadow-2xl border-0 dark:border dark:border-slate-700 rounded-2xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-slate-700 dark:to-slate-600 border-b border-slate-200 dark:border-slate-600">
                <CardTitle className="text-2xl font-bold text-slate-800 dark:text-white">Lista de Eventos</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {filteredEvents.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center">
                      <CalendarIcon className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-lg">
                      Nenhum evento encontrado
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredEvents.map((event) => (
                      <motion.div
                        key={event.id}
                        variants={itemVariants}
                        className="border border-slate-200 dark:border-slate-600 rounded-xl p-6 hover:shadow-xl transition-all duration-200 bg-white dark:bg-slate-700 hover:scale-[1.02]"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <h3 className="font-bold text-lg text-slate-800 dark:text-white">{event.title}</h3>
                              <Badge className={`${getEventTypeColor(event.type)} text-white border-0 shadow-lg`}>
                                {getEventTypeLabel(event.type)}
                              </Badge>
                              <Badge className={`${getPriorityColor(event.priority)} text-white border-0 shadow-lg`}>
                                {getPriorityLabel(event.priority)}
                              </Badge>
                            </div>
                            
                            {event.description && (
                              <p className="text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                                {event.description}
                              </p>
                            )}
                            
                            <div className="flex items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-2">
                                <CalendarIcon className="h-4 w-4 text-blue-500" />
                                <span className="font-medium">{formatDate(event.date)}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-emerald-500" />
                                <span className="font-medium">{formatTime(event.startTime)} - {formatTime(event.endTime)}</span>
                              </div>
                              {event.location && (
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-4 w-4 text-purple-500" />
                                  <span className="font-medium">{event.location}</span>
                                </div>
                              )}
                            </div>
                            
                            {event.participants && event.participants.length > 0 && (
                              <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-600 rounded-lg">
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Participantes:</span>
                                <span className="text-sm text-slate-600 dark:text-slate-300 ml-2">{event.participants.join(', ')}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openViewModal(event)}
                              className="h-10 w-10 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(event)}
                              className="h-10 w-10 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300 dark:hover:border-emerald-600 transition-colors"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDeleteModal(event)}
                              className="h-10 w-10 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-300 dark:hover:border-red-600 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>          {/* Visualizações de semana e dia (placeholder por enquanto) */}
          <TabsContent value="week">
            <Card className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm shadow-2xl border-0 dark:border dark:border-slate-700 rounded-2xl overflow-hidden">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                  <CalendarIcon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                  Visualização Semanal
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Em desenvolvimento - Em breve você poderá visualizar seus eventos por semana
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="day">
            <Card className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm shadow-2xl border-0 dark:border dark:border-slate-700 rounded-2xl overflow-hidden">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  <Clock className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                  Visualização Diária
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Em desenvolvimento - Em breve você poderá visualizar seus eventos por dia
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>      {/* Modal de Criação/Edição/Visualização de Evento */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl bg-white dark:bg-slate-800 border-0 dark:border dark:border-slate-700 rounded-2xl shadow-2xl">
          <DialogHeader className="pb-6 border-b border-slate-200 dark:border-slate-700">
            <DialogTitle className="text-2xl font-bold text-slate-800 dark:text-white">
              {modalMode === 'create' && 'Criar Novo Evento'}
              {modalMode === 'edit' && 'Editar Evento'}
              {modalMode === 'view' && 'Detalhes do Evento'}
            </DialogTitle>
            <DialogDescription className="text-slate-600 dark:text-slate-300">
              {modalMode === 'create' && 'Preencha os dados para criar um novo evento na agenda.'}
              {modalMode === 'edit' && 'Modifique os dados do evento conforme necessário.'}
              {modalMode === 'view' && 'Visualize os detalhes completos do evento.'}
            </DialogDescription>
          </DialogHeader>

          {modalMode === 'view' ? (
            // Visualização do evento
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">{selectedEvent?.title}</h3>
                {selectedEvent?.description && (
                  <p className="text-gray-600 dark:text-gray-300">{selectedEvent.description}</p>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Data</Label>
                  <p className="text-gray-900 dark:text-white">{selectedEvent && formatDate(selectedEvent.date)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Horário</Label>
                  <p className="text-gray-900 dark:text-white">
                    {selectedEvent && `${formatTime(selectedEvent.startTime)} - ${formatTime(selectedEvent.endTime)}`}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Tipo</Label>
                  <p className="text-gray-900 dark:text-white">{selectedEvent && getEventTypeLabel(selectedEvent.type)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Prioridade</Label>
                  <p className="text-gray-900 dark:text-white">{selectedEvent && getPriorityLabel(selectedEvent.priority)}</p>
                </div>
                {selectedEvent?.location && (
                  <div>
                    <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Local</Label>
                    <p className="text-gray-900 dark:text-white">{selectedEvent.location}</p>
                  </div>
                )}
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</Label>
                  <p className="text-gray-900 dark:text-white">{selectedEvent && getStatusLabel(selectedEvent.status)}</p>
                </div>
              </div>
              
              {selectedEvent?.participants && selectedEvent.participants.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-500 dark:text-gray-400">Participantes</Label>
                  <p className="text-gray-900 dark:text-white">{selectedEvent.participants.join(', ')}</p>
                </div>
              )}
            </div>
          ) : (            // Formulário de criação/edição
            <div className="space-y-6 py-4">
              <div>
                <Label htmlFor="title" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Título do evento"
                  className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
                {formErrors.title && (
                  <p className="text-sm text-red-500 mt-2">{formErrors.title}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrição do evento"
                  className="mt-2 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="date" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Data *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                  {formErrors.date && (
                    <p className="text-sm text-red-500 mt-2">{formErrors.date}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="startTime" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Início *</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                    className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                  {formErrors.startTime && (
                    <p className="text-sm text-red-500 mt-2">{formErrors.startTime}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="endTime" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Fim *</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                    className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                  {formErrors.endTime && (
                    <p className="text-sm text-red-500 mt-2">{formErrors.endTime}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tipo</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value as AgendaEvent['type'] }))}>
                    <SelectTrigger className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200 dark:border-slate-600">
                      <SelectItem value="meeting">Reunião</SelectItem>
                      <SelectItem value="appointment">Compromisso</SelectItem>
                      <SelectItem value="task">Tarefa</SelectItem>
                      <SelectItem value="reminder">Lembrete</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="priority" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Prioridade</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as AgendaEvent['priority'] }))}>
                    <SelectTrigger className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200 dark:border-slate-600">
                      <SelectItem value="low">Baixa</SelectItem>
                      <SelectItem value="medium">Média</SelectItem>
                      <SelectItem value="high">Alta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="location" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Local</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="Local do evento"
                  className="mt-2 h-12 rounded-xl border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>
            </div>
          )}          {modalMode !== 'view' && (
            <DialogFooter className="pt-6 border-t border-slate-200 dark:border-slate-700">
              <Button
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="h-12 px-6 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveEvent}
                disabled={loading}
                className="h-12 px-6 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl shadow-lg transition-all duration-200"
              >
                {loading ? 'Salvando...' : modalMode === 'create' ? 'Criar Evento' : 'Salvar Alterações'}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="bg-white dark:bg-slate-800 border-0 dark:border dark:border-slate-700 rounded-2xl shadow-2xl">
          <DialogHeader className="pb-6 border-b border-slate-200 dark:border-slate-700">
            <DialogTitle className="text-xl font-bold text-slate-800 dark:text-white">Confirmar Exclusão</DialogTitle>
            <DialogDescription className="text-slate-600 dark:text-slate-300">
              Tem certeza que deseja excluir o evento &quot;{selectedEvent?.title}&quot;? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-6 border-t border-slate-200 dark:border-slate-700">
            <Button
              variant="outline"
              onClick={() => setIsDeleteModalOpen(false)}
              className="h-12 px-6 rounded-xl border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleDeleteEvent}
              disabled={loading}
              className="h-12 px-6 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl shadow-lg transition-all duration-200"
            >
              {loading ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
                