"use client";

import React, { useMemo, useState, useEffect } from "react";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";
import { Worker } from "@/types/worker/worker.type";
import { LogIn, LogOut, XCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

// Importar funções utilitárias de data
import { 
  isSameDay, 
  formatDate
} from "@/utils/date/date";

// Definir as propriedades do componente WorkerRow
interface WorkerRowProps {
  worker: Worker;
  timeSheets: TimeSheet[];
  onCheckIn: (workerId: string) => Promise<void>;
  onCheckOut: (workerId: string) => Promise<void>;
  onFaltou: (workerId: string, workerName: string) => void;
  onNameClick: (worker: Worker) => void;
  isSubmitting?: boolean;
  loadingWorkerId?: string | null;
}

// Componente WorkerRow que exibe informações de um funcionário e suas folhas de ponto
export const WorkerRow: React.FC<WorkerRowProps> = ({
  worker,
  timeSheets,
  onCheckIn,
  onCheckOut,
  onFaltou,
  onNameClick,
  isSubmitting = false,
  loadingWorkerId = null,
}) => {
  const [isClient, setIsClient] = useState(false);
  const isThisWorkerLoading = loadingWorkerId === worker.id;

  useEffect(() => {
    setIsClient(true);
  }, []);
  // Encontra o registro mais recente para este funcionário
  const latestTimeSheet = useMemo(() => {
    if (!timeSheets.length) return null;
    
    return timeSheets[0]; // Já está ordenado por data decrescente
  }, [timeSheets]);
  // Extrai apenas a hora de um timestamp de forma consistente
  const extractTimeFromDateTime = (dateTime: string | Date | null): string => {
    if (!dateTime || !isClient) return '--:--';
    
    try {
      if (typeof dateTime === 'string') {
        if (dateTime.includes('T')) {
          // Extrair diretamente da string ISO
          const timePart = dateTime.split('T')[1];
          return timePart.slice(0, 5); // HH:MM
        }
        // Verifica se é uma string no formato HH:MM
        if (dateTime.match(/^\d{2}:\d{2}/)) {
          return dateTime.slice(0, 5);
        }
      }
      
      // Para objetos Date, converter de forma consistente
      const date = new Date(dateTime);
      if (isNaN(date.getTime())) return '--:--';
      
      // Usar toLocaleTimeString de forma consistente
      return date.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit',
        timeZone: 'America/Sao_Paulo'
      });
    } catch (error) {
      console.error('Erro ao extrair horário:', error);
      return '--:--';
    }
  };
  // Formata a data para exibição padronizada
  const formatDateDisplay = (dateString: string | Date | null): string => {
    if (!dateString || !isClient) return '--/--/----';
    
    try {
      // Extrair a data diretamente da string ISO sem converter para objeto Date
      if (typeof dateString === 'string' && dateString.includes('T')) {
        const [year, month, day] = dateString.split('T')[0].split('-');
        return `${day}/${month}/${year}`;
      }
      
      // Para strings no formato YYYY-MM-DD
      if (typeof dateString === 'string' && dateString.includes('-')) {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
      }
      
      // Para outros formatos, usar a função formatDate
      return formatDate(dateString);
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '--/--/----';
    }
  };

  // Calcula o status atual do funcionário com base nas folhas de ponto
  const currentStatus = useMemo(() => {
    if (!timeSheets.length) return "Sem registros";

    // Verifica se há uma folha de ponto para hoje
    const today = new Date();
    const todaySheet = timeSheets.find(sheet => 
      isSameDay(today, sheet.date || sheet.entryTime || sheet.createdAt)
    );

    // Se não houver folha de ponto para hoje, retorna "Ausente"
    if (!todaySheet) return "Ausente";
    if (todaySheet.isAbsent) return "Falta registrada";
    if (todaySheet.entryTime && !todaySheet.leaveTime) return "Trabalhando";
    if (todaySheet.entryTime && todaySheet.leaveTime) return "Término da Jornada";

    // Se não se encaixar em nenhum dos casos acima, retorna "Status desconhecido"
    return "Status desconhecido";
  }, [timeSheets]);

  // Verifica se o funcionário registrou entrada hoje
  const hasCheckedInToday = useMemo(() => {
    const today = new Date();
    return timeSheets.some(
      sheet => 
        isSameDay(today, sheet.date || sheet.entryTime || sheet.createdAt) && 
        sheet.entryTime
    );
  }, [timeSheets]);

  // Verifica se o funcionário registrou saída hoje
  const hasCheckedOutToday = useMemo(() => {
    const today = new Date();
    return timeSheets.some(
      sheet => 
        isSameDay(today, sheet.date || sheet.entryTime || sheet.createdAt) && 
        sheet.leaveTime
    );
  }, [timeSheets]); 

  // Verifica se há qualquer registro hoje (entrada, saída ou falta)
  const hasAnyRecordToday = useMemo(() => {
    const today = new Date();
    return timeSheets.some(sheet => 
      isSameDay(today, sheet.date || sheet.entryTime || sheet.createdAt)
    );
  }, [timeSheets]);

  // Renderiza o status com cores
  const renderStatus = () => {
    switch (currentStatus) {
      case "Trabalhando":
        return (
          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
            Trabalhando
          </span>
        );
      case "Término da Jornada":
        return (
          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
            Término da Jornada
          </span>
        );
      case "Falta registrada":
        return (
          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
            Falta
          </span>
        );
      case "Ausente":
        return (
          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
            Ausente
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300">
            {currentStatus}
          </span>
        );
    }
  };  // Renderiza a linha da tabela com as informações do funcionário
  return (
    <tr className="hover:bg-stone-50 dark:hover:bg-gray-800/50 transition-all duration-300 ease-in-out h-20">
      <td
        className="px-6 py-4 whitespace-nowrap cursor-pointer text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors duration-200"
        onClick={() => onNameClick(worker)}
      >
        <div className="flex items-center h-full">
          <div className="ml-0">
            <div className="text-sm font-medium">
              {worker.name}
            </div>
            <div className="text-xs text-stone-500 dark:text-gray-400">
              {worker.employeeCode || "Sem código"}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-stone-900 dark:text-gray-200">
          {worker.position || "Sem cargo"}
        </div>
        <div className="text-xs text-stone-500 dark:text-gray-400">
          {worker.department || "Sem departamento"}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="min-h-[48px] flex flex-col justify-center transition-all duration-300">
          {latestTimeSheet ? (
            <>
              <div className="text-sm text-stone-900 dark:text-gray-200 leading-tight">
                {formatDateDisplay(latestTimeSheet.date || latestTimeSheet.entryTime || latestTimeSheet.createdAt)}
              </div>
              <div className="text-xs text-stone-500 dark:text-gray-400 leading-tight mt-1">
                {latestTimeSheet.isAbsent
                  ? "Falta registrada"
                  : latestTimeSheet.entryTime
                  ? `Entrada: ${extractTimeFromDateTime(latestTimeSheet.entryTime)}`
                  : "Sem registro de entrada"}
                {latestTimeSheet.leaveTime &&
                  ` | Saída: ${extractTimeFromDateTime(latestTimeSheet.leaveTime)}`}
              </div>
            </>
          ) : (
            <span className="text-sm text-stone-500 dark:text-gray-400">
              Sem registros
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-500 dark:text-gray-400">
        <div className="transition-all duration-300">
          {renderStatus()}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">        <div className="flex justify-center space-x-2">          <Button
            size="sm"
            variant="outline"
            className="flex items-center bg-white dark:bg-gray-800 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 border-green-200 dark:border-green-900 hover:border-green-300 dark:hover:border-green-700 gap-1 cursor-pointer disabled:opacity-50 transition-all duration-200"
            onClick={() => onCheckIn(worker.id!)}
            disabled={hasAnyRecordToday || isSubmitting || isThisWorkerLoading} 
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">
              Entrada
            </span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex items-center bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 border-blue-200 dark:border-blue-900 hover:border-blue-300 dark:hover:border-blue-700 gap-1 cursor-pointer disabled:opacity-50 transition-all duration-200"
            onClick={() => onCheckOut(worker.id!)}
            disabled={!hasCheckedInToday || hasCheckedOutToday || isSubmitting || isThisWorkerLoading} 
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">
              Saída
            </span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex items-center bg-white dark:bg-gray-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 border-red-200 dark:border-red-900 hover:border-red-300 dark:hover:border-red-700 gap-1 cursor-pointer disabled:opacity-50 transition-all duration-200"
            onClick={() => onFaltou(worker.id!, worker.name)}
            disabled={hasAnyRecordToday || isSubmitting || isThisWorkerLoading} 
          >
            <XCircle className="h-4 w-4" />
            <span className="hidden sm:inline">
              Falta
            </span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex items-center bg-white dark:bg-gray-800 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30 border-amber-200 dark:border-amber-900 hover:border-amber-300 dark:hover:border-amber-700 gap-1 md:hidden cursor-pointer transition-all duration-200"
            onClick={() => onNameClick(worker)}
            disabled={isThisWorkerLoading}
          >
            <Info className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
};