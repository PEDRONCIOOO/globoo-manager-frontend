'use client'
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner,  SupportStats } from '@/app/pages/support/helper';
import { motion } from 'framer-motion';
import { SupportTicketList } from './SupportPageTickets';
import { EstatisticasSistema, RespostaSaude, Ticket } from '@/types/support/support.type';
import { Mail } from 'lucide-react';

interface SupportPageProps {
   filters: {
      status?: string;
      emailRemetente?: string;
      atendente?: string;
      dataInicio?: string;
      dataFim?: string;
      page: number;
      limit: number;
   };
   ticketsData: {
      tickets: Array<Ticket>;
      total: number;
   } | null;
   estatisticas: EstatisticasSistema | null;
   systemHealth?: RespostaSaude | null;
}

export default function SupportPageComponent({ filters, ticketsData, estatisticas }: SupportPageProps) {
  

   return (
      <div className="container mx-auto p-6 space-y-6">
         {/* Header da página */}
         <div className="flex justify-between items-center">
            <div>
               <h1 className="text-3xl font-bold tracking-tight dark:text-white">
                  Suporte & Atendimento
               </h1>
               <p className="text-muted-foreground dark:text-white">
                  Gerencie tickets de suporte e monitore o sistema
               </p>
            </div>
         </div>

               <motion.div className="space-y-6">
                  {/* Cards de Estatísticas */}
                  {estatisticas && (
                     <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <CardHeader>
                           <CardTitle className='dark:text-white'>Estatísticas de Suporte</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <SupportStats data={estatisticas} />
                        </CardContent>
                     </Card>
                  )}

                  {/* Lista de Tickets */}
                  <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                     <CardHeader className="pb-3">
                        <div className="flex justify-between items-center">
                           <CardTitle className='dark:text-white'>
                              Tickets de Suporte
                              {ticketsData && (
                                 <Badge variant="secondary" className="ml-2">
                                    {ticketsData.total} tickets
                                 </Badge>
                              )}
                           </CardTitle>
                        </div>
                     </CardHeader>
                     <CardContent>
                        <Suspense fallback={<LoadingSpinner />}>
                           {ticketsData && ticketsData.tickets.length > 0 ? (
                              <SupportTicketList
                                 tickets={ticketsData.tickets}
                                 total={ticketsData.total}
                                 currentPage={filters.page}
                                 pageSize={filters.limit}
                              />
                           ) : (
                              <div className="text-center py-8">
                                 <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                 <p className="text-muted-foreground dark:text-white">
                                    Nenhum ticket encontrado com os filtros aplicados.
                                 </p>
                              </div>
                           )}
                        </Suspense>
                     </CardContent>
                  </Card>
               </motion.div>


      </div>
   )
}
