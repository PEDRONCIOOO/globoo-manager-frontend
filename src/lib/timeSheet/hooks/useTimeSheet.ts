import { useState, useCallback } from 'react';
import { Worker } from '@/types/worker/worker.type';
import { TimeSheet } from '@/types/timeSheet/timeSheet.type';
import { 
  handleCreateTimeSheet,
  handleUpdateTimeSheet
} from '@/servers/timeSheet/timeSheet.actions';

export function useTimeSheet(
  initialWorkers: Worker[],
  initialWorkerTimeSheets: Record<string, TimeSheet[]>
) {
  const [workers] = useState<Worker[]>(initialWorkers);
  const [workerTimeSheets, setWorkerTimeSheets] = useState<Record<string, TimeSheet[]>>(
    initialWorkerTimeSheets
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const updateTimeSheetInState = useCallback((
    workerId: string, 
    timeSheet: TimeSheet, 
    action: 'create' | 'update'
  ) => {
    setWorkerTimeSheets(prev => {
      const workerSheets = prev[workerId] || [];
      
      if (action === 'create') {
        return {
          ...prev,
          [workerId]: [timeSheet, ...workerSheets]
        };
      } else {
        const updatedSheets = workerSheets.map(sheet => 
          sheet.id === timeSheet.id ? timeSheet : sheet
        );
        return {
          ...prev,
          [workerId]: updatedSheets
        };
      }
    });
  }, []);

  const handleCheckIn = useCallback(async (workerId: string): Promise<void> => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearMessages();
      
      const today = new Date();
      const response = await handleCreateTimeSheet({
        workerId: workerId,
        date: today.toISOString().split('T')[0],
        entryTime: today.toISOString(),
        isAbsent: false
      });
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      if (response.timeSheet) {
        updateTimeSheetInState(workerId, response.timeSheet, 'create');
      }
      
      setSuccessMessage("Entrada registrada com sucesso!");
      
    } catch (error) {
      console.error("Erro ao registrar entrada:", error);
      setError("Não foi possível registrar a entrada.");
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, clearMessages, updateTimeSheetInState]);

  const handleCheckOut = useCallback(async (workerId: string): Promise<void> => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearMessages();
      
      const today = new Date();
      const workerSheets = workerTimeSheets[workerId] || [];
      
      const todayTimeSheet = workerSheets.find(sheet => {
        const sheetDate = new Date(sheet.date || sheet.createdAt || '');
        return (
          today.getFullYear() === sheetDate.getFullYear() &&
          today.getMonth() === sheetDate.getMonth() &&
          today.getDate() === sheetDate.getDate()
        );
      });
      
      if (!todayTimeSheet || !todayTimeSheet.entryTime) {
        setError("Este funcionário precisa registrar entrada antes de registrar saída.");
        return;
      }
      
      const response = await handleUpdateTimeSheet(todayTimeSheet.id!, {
        leaveTime: today.toISOString(),
      });
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      if (response.timeSheet) {
        updateTimeSheetInState(workerId, response.timeSheet, 'update');
      }
      
      setSuccessMessage("Saída registrada com sucesso!");
      
    } catch (error) {
      console.error("Erro ao registrar saída:", error);
      setError("Não foi possível registrar a saída.");
    } finally {
      setIsSubmitting(false);
    }
  }, [workerTimeSheets, isSubmitting, clearMessages, updateTimeSheetInState]);

  const handleAbsence = useCallback(async (workerId: string, reason: string): Promise<void> => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearMessages();
      
      const today = new Date();
      const response = await handleCreateTimeSheet({
        workerId: workerId,
        date: today.toISOString().split('T')[0],
        isAbsent: true,
        notes: reason
      });
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      if (response.timeSheet) {
        updateTimeSheetInState(workerId, response.timeSheet, 'create');
      }
      
      setSuccessMessage("Falta registrada com sucesso!");
      
    } catch (error) {
      console.error("Erro ao registrar falta:", error);
      setError("Não foi possível registrar a falta.");
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, clearMessages, updateTimeSheetInState]);

  return {
    workers,
    workerTimeSheets,
    isSubmitting,
    error,
    successMessage,
    clearMessages,
    handleCheckIn,
    handleCheckOut,
    handleAbsence,
    setError,
    setSuccessMessage
  };
}