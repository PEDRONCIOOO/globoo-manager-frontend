import { Suspense } from 'react';
import { getActiveWorkers } from '@/servers/worker/worker.actions';
import { getTimeSheets } from '@/servers/timeSheet/timeSheet.actions';
import { formatDateForAPI } from '@/utils/date/date';
import TimeSheetPageClient from '../../../components/pages/timeSheet/TimeSheetPageClient';
import { TimeSheet } from '@/types/timeSheet/timeSheet.type';

// Skeleton component para loading
function TimeSheetSkeleton() {
  return (
    <div className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950">
      <div className="mb-6">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-2 animate-pulse"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-96 animate-pulse"></div>
      </div>
      
      {/* Skeleton para tabela de timeSheets */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900">
        <div className="p-4 border-b dark:border-gray-700">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 animate-pulse"></div>
        </div>
        
        {/* Skeleton para cabeçalho da tabela */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 dark:divide-gray-700">
            <thead className="bg-stone-50 dark:bg-gray-900">
              <tr>
                {[1,2,3,4,5].map(i => (
                  <th key={i} className="px-6 py-3">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                  </th>
                ))}
              </tr>
            </thead>

            {/* Skeleton para linhas da tabela */}
            <tbody>
              {[1,2,3,4,5].map(i => (
                <tr key={i}>
                  {[1,2,3,4,5].map(j => (
                    <td key={j} className="px-6 py-4">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Busca dados no servidor
export default async function TimeSheetPage() {
  try {
    // Buscar funcionários ativos
    const workers = await getActiveWorkers();
    
    // Preparar dados dos timeSheets
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    // Usando tipo específico em vez de any[]
    const workerTimeSheets: Record<string, TimeSheet[]> = {};
    
    // Buscar timeSheets para cada worker em paralelo para melhor performance
    const timeSheetPromises = workers.map(async (worker) => {
      if (!worker.id) return { workerId: worker.id, timeSheets: [] as TimeSheet[] };
      
      // Verificar se o worker tem ID válido
      try {
        const timeSheets = await getTimeSheets({
          workerId: worker.id,
          startDate: formatDateForAPI(thirtyDaysAgo),
          endDate: formatDateForAPI(today),
        });
        
        // Verificar se timeSheets é um array e ordenar por data
        if (timeSheets && timeSheets.length > 0) {
          timeSheets.sort((a, b) => {
            const dateA = new Date(a.date || a.createdAt || '');
            const dateB = new Date(b.date || b.createdAt || '');
            return dateB.getTime() - dateA.getTime();
          });
          return { workerId: worker.id, timeSheets: timeSheets as TimeSheet[] };
        }
        
        // Se não houver timeSheets, retornar array vazio
        return { workerId: worker.id, timeSheets: [] as TimeSheet[] };
      } catch (error) {
        console.error(`Erro ao buscar dados para o funcionário ${worker.id}:`, error);
        return { workerId: worker.id, timeSheets: [] as TimeSheet[] };
      }
    });
    
    // Aguardar todas as promessas
    const timeSheetResults = await Promise.all(timeSheetPromises);
    
    // Organizar dados
    timeSheetResults.forEach(({ workerId, timeSheets }) => {
      if (workerId) {
        workerTimeSheets[workerId] = timeSheets;
      }
    });

    // Filtrar apenas os workers que possuem timeSheets
    return (
      <Suspense fallback={<TimeSheetSkeleton />}>
        <TimeSheetPageClient 
          initialWorkers={workers}
          initialWorkerTimeSheets={workerTimeSheets}
        />
      </Suspense>
    );
    
    // Se não houver nenhum worker com timeSheets, retornar uma mensagem
  } catch (error) {
    console.error('Erro ao carregar página de TimeSheet:', error);
    
    // Fallback em caso de erro
    return (
      <div className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-stone-800 dark:text-white">Controle de Ponto</h1>
          <p className="text-stone-500 dark:text-gray-400 mt-1">
            Gerencie as entradas, saídas e faltas dos funcionários.
          </p>
        </div>
        
        {/* Exibir mensagem de erro */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900 p-8 text-center">
          <p className="text-red-600 dark:text-red-400">
            Erro ao carregar dados. Tente recarregar a página.
          </p>
        </div>
      </div>
    );
  }
}