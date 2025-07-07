import { Metadata } from 'next';
import {
  getTickets,
  getEstatisticasSistema,
  getSystemHealth,
} from '@/servers/support/support.action';
import { ErrorMessage } from './helper';
import SupportPageComponent from '@/components/pages/support/SupportPageComponent';

export const metadata: Metadata = {
  title: 'Suporte - Atendimento de Tickets',
  description: 'Sistema de atendimento e gerenciamento de tickets de suporte',
};

export default async function SupportPage({
  searchParams
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  // Await searchParams antes de usar
  const params = await searchParams;


  // Agora use params em vez de searchParams
  const filters = {
    status: params.status as string,
    emailRemetente: params.emailRemetente as string,
    atendente: params.atendente as string,
    dataInicio: params.dataInicio as string,
    dataFim: params.dataFim as string,
    page: params.page ? parseInt(params.page as string, 10) : 1,
    limit: params.limit ? parseInt(params.limit as string, 10) : 10,
  };

  // Buscar dados do servidor em paralelo
  const [
    ticketsData,
    estatisticas,
    systemHealth
  ] = await Promise.all([
    getTickets(filters),
    getEstatisticasSistema(),
    getSystemHealth(),
  ]);

  // Verificar se houve erro ao carregar dados críticos
  if (!ticketsData) {
    return (
      <div className="container mx-auto p-6">
        <ErrorMessage
          title="Erro ao carregar dados do suporte"
          message="Não foi possível carregar os dados do sistema de suporte. Verifique sua conexão e tente novamente."
        />
      </div>
    );
  }
  return (
    <SupportPageComponent
      filters={filters}
      ticketsData={ticketsData}
      estatisticas={estatisticas}
      systemHealth={systemHealth}
    />
  );
}




