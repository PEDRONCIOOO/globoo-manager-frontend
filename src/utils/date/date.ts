// Funções utilitárias para manipulação de datas

// Compara se duas datas são do mesmo dia
export function isSameDay(dateA: Date | string | undefined | null, dateB: Date | string | undefined | null): boolean {
  if (!dateA || !dateB) return false;
  
  try {
    // Extrair ano, mês e dia de dateA
    let yearA: number, monthA: number, dayA: number;
    
    // Verifica se dateA é uma string ou um objeto Date
    if (typeof dateA === 'string') {
      if (dateA.includes('T')) {
        [yearA, monthA, dayA] = dateA.split('T')[0].split('-').map(Number);
      } else if (dateA.includes('-')) {
        [yearA, monthA, dayA] = dateA.split('-').map(Number);
      } else {
        const date = new Date(dateA);
        yearA = date.getFullYear();
        monthA = date.getMonth() + 1;
        dayA = date.getDate();
      }
    } else {
      yearA = dateA.getFullYear();
      monthA = dateA.getMonth() + 1;
      dayA = dateA.getDate();
    }
    
    // Extrair ano, mês e dia de dateB
    let yearB: number, monthB: number, dayB: number;
    
    if (typeof dateB === 'string') {
      if (dateB.includes('T')) {
        [yearB, monthB, dayB] = dateB.split('T')[0].split('-').map(Number);
      } else if (dateB.includes('-')) {
        [yearB, monthB, dayB] = dateB.split('-').map(Number);
      } else {
        const date = new Date(dateB);
        yearB = date.getFullYear();
        monthB = date.getMonth() + 1;
        dayB = date.getDate();
      }
    } else {
      yearB = dateB.getFullYear();
      monthB = dateB.getMonth() + 1;
      dayB = dateB.getDate();
    }
    
    // Comparar ano, mês e dia
    return yearA === yearB && monthA === monthB && dayA === dayB;
  } catch (error) {
    console.error('Erro ao comparar datas:', error);
    return false;
  }
}

// Formata data e hora para exibição
export const formatDateTime = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return "Não registrada";

  try {
    // Garantir que estamos trabalhando com um objeto Date
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    
    // Verificar se a data é válida
    if (isNaN(date.getTime())) return "Data inválida";

    // Normalizar para o fuso horário local sem alterar a data/hora
    const formattedDate = date.toLocaleDateString("pt-BR");
    const formattedTime = date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false // Garantir formato 24h para evitar confusões
    });

    // Retornar a data e hora formatadas
    return `${formattedDate} às ${formattedTime}`;
  } catch (error) {
    console.error("Erro formatando data:", error);
    return "Erro no formato";
  }
};

// Formata apenas a data para exibição (DD/MM/AAAA)
export const formatDate = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return "Não registrada";

  try {
    // Garantir que estamos trabalhando com um objeto Date
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    
    // Verificar se a data é válida
    if (isNaN(date.getTime())) return "Data inválida";
    
    // Usar formatação manual para evitar problemas de fuso horário
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error("Erro formatando data:", error);
    return "Erro no formato";
  }
};


// Formata data no formato aceito pela API (AAAA-MM-DD) 
export const formatDateForAPI = (date: Date): string => {
  // Cria uma cópia da data e ajusta para meio-dia para prevenir problemas de fuso horário
  const adjustedDate = new Date(date);
  adjustedDate.setHours(12, 0, 0, 0);
  
  // Usar formatação manual para garantir consistência
  const year = adjustedDate.getFullYear();
  const month = String(adjustedDate.getMonth() + 1).padStart(2, '0');
  const day = String(adjustedDate.getDate()).padStart(2, '0');
  
  // Retorna a data formatada no padrão AAAA-MM-DD
  return `${year}-${month}-${day}`;
};

// Obtém nome do dia da semana em português
export const getWeekdayName = (date: Date): string => {
  const weekdays = [
    'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 
    'quinta-feira', 'sexta-feira', 'sábado'
  ];
  
  // Verifica se a data é válida
  return weekdays[date.getDay()];
};

// Obtém nome do mês em português
export const getMonthName = (date: Date): string => {
  const months = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ];
  
  return months[date.getMonth()];
};

// Formata data no formato extenso 
export const formatDateExtended = (date: Date): string => {
  const weekday = getWeekdayName(date);
  const day = date.getDate();
  const month = getMonthName(date);
  const year = date.getFullYear();
  
  return `${weekday}, ${day} de ${month} de ${year}`;
};

// Adicione esta função para extrair apenas a hora de um timestamp ISO
export const extractTimeFromDateTime = (dateTime: string | Date | null): string => {
  if (!dateTime) return '-';
  
  try {
    // Se for uma string ISO
    if (typeof dateTime === 'string' && dateTime.includes('T')) {
      // Extrair a parte da hora (HH:MM)
      return dateTime.split('T')[1].substring(0, 5);
    }
    
    // Se for um objeto Date
    if (dateTime instanceof Date) {
      return `${String(dateTime.getHours()).padStart(2, '0')}:${String(dateTime.getMinutes()).padStart(2, '0')}`;
    }
    
    return '-';
  } catch (error) {
    console.error('Erro ao extrair hora:', error);
    return '-';
  }
};

// Função para corrigir os problemas de fuso horário nas datas do backend
export const fixDateFromBackend = (dateString: string | Date | null): string => {
  if (!dateString) return formatDateForAPI(new Date());
  
  try {
    // Para strings ISO (formato que vem do backend)
    if (typeof dateString === 'string' && dateString.includes('T')) {
      // Extrair diretamente os componentes da data sem converter para Date
      // Isso evita completamente problemas de fuso horário
      const [year, month, day] = dateString.split('T')[0].split('-').map(Number);
      
      // Retornar no formato YYYY-MM-DD sem alterar o dia
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    
    // Para outros formatos
    return formatDateForAPI(new Date(dateString));
  } catch (error) {
    console.error('Erro ao ajustar data do backend:', error);
    return formatDateForAPI(new Date());
  }
};
