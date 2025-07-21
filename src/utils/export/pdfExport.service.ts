import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TimeSheet } from '@/types/timeSheet/timeSheet.type';
import { Worker } from '@/types/worker/worker.type';

// Tipos para autoTable
interface AutoTableOptions {
  head?: string[][];
  body?: string[][];
  startY?: number;
  theme?: string;
  styles?: Record<string, unknown>;
  headStyles?: Record<string, unknown>;
  alternateRowStyles?: Record<string, unknown>;
  columnStyles?: Record<number, Record<string, unknown>>;
  margin?: Record<string, number>;
}

// Interface para jsPDF com autoTable
interface PDFWithAutoTable extends jsPDF {
  autoTable: (options: AutoTableOptions) => jsPDF;
  lastAutoTable?: { finalY: number };
  getNumberOfPages: () => number;
}

export interface ExportFilters {
  workerId?: string;
  workerName?: string;
  startDate?: string;
  endDate?: string;
}

export class PDFExportService {
  /**
   * Exporta timeSheets filtrados para PDF
   */
  static async exportTimeSheetsToPDF(
    timeSheets: TimeSheet[],
    filters: ExportFilters = {},
    workers: Worker[] = []
  ): Promise<void> {
    try {
      // Validar se há dados para exportar
      if (!timeSheets || timeSheets.length === 0) {
        throw new Error('Nenhum registro encontrado para exportar');
      }

      // Criar documento PDF
      const doc = new jsPDF();

      // Configurar fonte padrão
      doc.setFont('helvetica');

      // Adicionar cabeçalho
      this.addHeader(doc, filters);

      // Preparar dados para a tabela
      const tableData = this.prepareTableData(timeSheets, workers);

      // Adicionar tabela
      this.addTable(doc, tableData);

      // Adicionar rodapé
      this.addFooter(doc, timeSheets);

      // Gerar nome do arquivo baseado nos filtros
      const fileName = this.generateFileName(filters);

      // Baixar o arquivo
      doc.save(fileName);

    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
      throw error;
    }
  }

  /**
   * Adiciona cabeçalho ao PDF
   */
  private static addHeader(doc: jsPDF, filters: ExportFilters): void {
    const pageWidth = doc.internal.pageSize.width;

    // Título principal
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('CONTROLE DE PONTO', pageWidth / 2, 20, { align: 'center' });

    // Informações do filtro
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    let yPosition = 35;

    if (filters.workerName) {
      doc.text(`Funcionário: ${filters.workerName}`, 20, yPosition);
      yPosition += 6;
    }

    if (filters.startDate && filters.endDate) {
      const startDate = this.formatDateForDisplay(filters.startDate);
      const endDate = this.formatDateForDisplay(filters.endDate);
      doc.text(`Período: ${startDate} a ${endDate}`, 20, yPosition);
      yPosition += 6;
    }

    if (filters.startDate && !filters.endDate) {
      const startDate = this.formatDateForDisplay(filters.startDate);
      doc.text(`Data: ${startDate}`, 20, yPosition);
      yPosition += 6;
    }

    // Data e hora de geração
    const now = new Date();
    const generateDateTime = now.toLocaleString('pt-BR');
    doc.text(`Gerado em: ${generateDateTime}`, 20, yPosition);
  }
  /**
   * Prepara dados para a tabela
   */
  private static prepareTableData(timeSheets: TimeSheet[], workers: Worker[]): string[][] {
    return timeSheets.map(timeSheet => {
      // Buscar nome do trabalhador
      const worker = workers.find(w => w.id === timeSheet.workerId);
      const workerName = worker?.name || timeSheet.worker?.name || 'Funcionário não encontrado';

      // Formatar dados
      const date = this.formatDateForDisplay(timeSheet.date);
      const entryTime = this.formatTimeForDisplay(timeSheet.entryTime);
      const leaveTime = this.formatTimeForDisplay(timeSheet.leaveTime);
      const hoursWorked = this.calculateDisplayHours(timeSheet);
      const status = this.getStatusText(timeSheet);

      return [workerName, date, entryTime, leaveTime, hoursWorked, status];
    });
  }
  /**
   * Adiciona tabela ao PDF
   */
  private static addTable(doc: jsPDF, tableData: string[][]): void {
    const headers = [
      'Funcionário',
      'Data',
      'Entrada',
      'Saída',
      'Horas Trab.',
      'Status'
    ];    // Adicionar tabela
    autoTable(doc, {
      head: [headers],
      body: tableData,
      startY: 55,
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [66, 66, 66],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
      columnStyles: {
        0: { cellWidth: 40 }, // Funcionário
        1: { cellWidth: 25 }, // Data
        2: { cellWidth: 20 }, // Entrada
        3: { cellWidth: 20 }, // Saída
        4: { cellWidth: 25 }, // Horas
        5: { cellWidth: 25 }, // Status
      },
      margin: { left: 15, right: 15 },
    });
  }

  /**
   * Adiciona rodapé com resumo
   */
  private static addFooter(doc: jsPDF, timeSheets: TimeSheet[]): void {
    const pageHeight = doc.internal.pageSize.height;

    // Calcular estatísticas
    const totalRecords = timeSheets.length;
    const absences = timeSheets.filter(ts => ts.isAbsent).length;
    const presents = totalRecords - absences;
    const totalHours = this.calculateTotalHours(timeSheets);
    const currentY = (doc as PDFWithAutoTable).lastAutoTable?.finalY ?
      (doc as PDFWithAutoTable).lastAutoTable!.finalY + 15 : 100;
    doc.setLineWidth(0.5);
    doc.line(15, currentY, doc.internal.pageSize.width - 15, currentY);

    // Adicionar resumo
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('RESUMO:', 20, currentY + 10);

    doc.setFont('helvetica', 'normal');
    doc.text(`Total de registros: ${totalRecords}`, 20, currentY + 18);
    doc.text(`Presenças: ${presents}`, 20, currentY + 26);
    doc.text(`Faltas: ${absences}`, 20, currentY + 34);

    if (totalHours > 0) {
      doc.text(`Total de horas trabalhadas: ${totalHours.toFixed(1)}h`, 20, currentY + 42);
    }
    doc.text(`Assinatura do Funcionário:___________________________________________________________`, 20, currentY + 50);
    const pageCount = (doc as PDFWithAutoTable).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(`Página ${i} de ${pageCount}`, doc.internal.pageSize.width - 30, pageHeight - 10);
    }
  }

  /**
   * Gera nome do arquivo baseado nos filtros
   */
  private static generateFileName(filters: ExportFilters): string {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];

    let fileName = 'Controle_Ponto';

    if (filters.workerName) {
      const cleanName = filters.workerName.replace(/[^a-zA-Z0-9]/g, '');
      fileName += `-${cleanName}`;
    }

    if (filters.startDate && filters.endDate) {
      fileName += `-${filters.startDate}_${filters.endDate}`;
    } else if (filters.startDate) {
      fileName += `-${filters.startDate}`;
    }

    fileName += `-${dateStr}.pdf`;

    return fileName;
  }
  /**
   * Formata data para exibição
   */
  private static formatDateForDisplay(date: string | Date | null | undefined): string {
    if (!date) return '-';

    try {
      // Se for uma string no formato YYYY-MM-DD, formatar diretamente
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-');
        return `${day}/${month}/${year}`;
      }

      // Se for uma string de data ISO (com hora), extrair apenas a parte da data
      if (typeof date === 'string' && date.includes('T')) {
        const dateOnly = date.split('T')[0];
        const [year, month, day] = dateOnly.split('-');
        return `${day}/${month}/${year}`;
      }

      // Para objetos Date, usar UTC para evitar problemas de fuso horário
      if (date instanceof Date) {
        const day = String(date.getUTCDate()).padStart(2, '0');
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const year = date.getUTCFullYear();
        return `${day}/${month}/${year}`;
      }

      // Fallback para outros formatos
      const dateObj = new Date(date);
      const day = String(dateObj.getUTCDate()).padStart(2, '0');
      const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
      const year = dateObj.getUTCFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return '-';
    }
  }  /**
   * Formata horário para exibição
   */
  private static formatTimeForDisplay(time: string | Date | null | undefined): string {
    if (!time) return '-';

    try {
      // Se for string no formato ISO (YYYY-MM-DDTHH:MM:SS), extrair apenas o horário
      if (typeof time === 'string' && time.includes('T')) {
        const timePart = time.split('T')[1];
        if (timePart) {
          const [hours, minutes] = timePart.split(':');
          return `${hours}:${minutes}`;
        }
      }

      // Se for apenas horário no formato HH:MM ou HH:MM:SS
      if (typeof time === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
        const [hours, minutes] = time.split(':');
        return `${hours}:${minutes}`;
      }

      // Para objetos Date, usar UTC para evitar problemas de fuso horário
      if (time instanceof Date) {
        const hours = String(time.getUTCHours()).padStart(2, '0');
        const minutes = String(time.getUTCMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
      }

      // Fallback - tentar converter e usar UTC
      const timeObj = new Date(time);
      if (!isNaN(timeObj.getTime())) {
        const hours = String(timeObj.getUTCHours()).padStart(2, '0');
        const minutes = String(timeObj.getUTCMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
      }

      return '-';
    } catch {
      return '-';
    }
  }

  /**
   * Calcula horas trabalhadas para exibição
   */
  private static calculateDisplayHours(timeSheet: TimeSheet): string {
    if (timeSheet.isAbsent) return '-';

    // Usar hoursWorked se disponível
    if (timeSheet.hoursWorked && typeof timeSheet.hoursWorked === 'number' && timeSheet.hoursWorked > 0) {
      return `${timeSheet.hoursWorked.toFixed(1)}h`;
    }

    // Calcular a partir dos horários
    if (timeSheet.entryTime && timeSheet.leaveTime) {
      try {
        const entry = new Date(timeSheet.entryTime);
        const leave = new Date(timeSheet.leaveTime);

        if (!isNaN(entry.getTime()) && !isNaN(leave.getTime())) {
          const diffInMs = leave.getTime() - entry.getTime();
          if (diffInMs > 0) {
            const diffInHours = diffInMs / (1000 * 60 * 60);
            return `${diffInHours.toFixed(1)}h`;
          }
        }
      } catch {
        // Ignorar erro de cálculo
      }
    }

    return '-';
  }

  /**
   * Obtém texto do status
   */
  private static getStatusText(timeSheet: TimeSheet): string {
    if (timeSheet.isAbsent) {
      return 'Falta';
    }

    if (timeSheet.entryTime && timeSheet.leaveTime) {
      return 'Completo';
    }

    if (timeSheet.entryTime && !timeSheet.leaveTime) {
      return 'Entrada';
    }

    return 'Incompleto';
  }

  /**
   * Calcula total de horas trabalhadas
   */
  private static calculateTotalHours(timeSheets: TimeSheet[]): number {
    return timeSheets.reduce((total, timeSheet) => {
      if (timeSheet.isAbsent) return total;

      if (timeSheet.hoursWorked && typeof timeSheet.hoursWorked === 'number') {
        return total + timeSheet.hoursWorked;
      }

      if (timeSheet.entryTime && timeSheet.leaveTime) {
        try {
          const entry = new Date(timeSheet.entryTime);
          const leave = new Date(timeSheet.leaveTime);

          if (!isNaN(entry.getTime()) && !isNaN(leave.getTime())) {
            const diffInMs = leave.getTime() - entry.getTime();
            if (diffInMs > 0) {
              const diffInHours = diffInMs / (1000 * 60 * 60);
              return total + diffInHours;
            }
          }
        } catch {
          // Ignorar erro de cálculo
        }
      }

      return total;
    }, 0);
  }
}
