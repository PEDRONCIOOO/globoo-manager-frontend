import { Suspense, lazy } from 'react';
import { getActiveWorkers } from '@/servers/worker/worker.actions';
import { getTimeSheets } from '@/servers/timeSheet/timeSheet.actions';
import { formatDateForAPI } from '@/utils/date/date';
import { TimeSheet } from '@/types/timeSheet/timeSheet.type';

// OTIMIZAÇÃO: Lazy loading do componente client com abas
const TimeSheetPageWithTabs = lazy(() => import('../../../components/pages/timeSheet/TimeSheetPageWithTabs'));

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
      // Preparar dados dos timeSheets - OTIMIZADO para apenas hoje
    const today = new Date();
    const todayFormatted = formatDateForAPI(today);
    
    // Usando tipo específico em vez de any[]
    const workerTimeSheets: Record<string, TimeSheet[]> = {};
    
    // OTIMIZAÇÃO 1: Buscar todos os timeSheets de hoje em uma única query
    const todaysTimeSheets = await getTimeSheets({
      startDate: todayFormatted,
      endDate: todayFormatted,
    });
    
    // OTIMIZAÇÃO 2: Organizar dados por worker de forma eficiente
    const timeSheetsByWorker = todaysTimeSheets.reduce((acc, timeSheet) => {
      const workerId = timeSheet.workerId;
      if (!acc[workerId]) {
        acc[workerId] = [];
      }
      acc[workerId].push(timeSheet);
      return acc;
    }, {} as Record<string, TimeSheet[]>);
    
    // OTIMIZAÇÃO 3: Apenas workers que têm timeSheets hoje ou que precisam aparecer
    workers.forEach(worker => {
      if (worker.id) {
        workerTimeSheets[worker.id] = timeSheetsByWorker[worker.id] || [];
      }
    });    // Filtrar apenas os workers que possuem timeSheets
    return (
      <Suspense fallback={<TimeSheetSkeleton />}>
        <TimeSheetPageWithTabs 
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