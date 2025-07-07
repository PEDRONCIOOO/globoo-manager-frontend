'use client'
import { Suspense, useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
   RefreshCw,
   Settings,
   Mail,
   BarChart3,
   Tag,
} from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoadingSpinner, SupportDashboard, SupportFilters, SupportStats } from '@/app/pages/support/helper';
import { motion } from 'framer-motion';
import { SupportTicketList } from './SupportPageTickets';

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
      tickets: Array<import('@/types/support/support.type').Ticket>;
      total: number;
   } | null;
   estatisticas: import('@/types/support/support.type').EstatisticasSistema | null;
   systemHealth: import('@/types/support/support.type').RespostaSaude | null;
}
export default function SupportPageComponent({ filters, ticketsData, estatisticas, systemHealth }: SupportPageProps) {

   const [activeTab, setActiveTab] = useState<'tickets' | 'dashboard'>('tickets');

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

            <div className="flex gap-2">
               <Button variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2 dark:text-white" />
                  <p className='dark:text-white'>
                     Sincronizar
                  </p>
               </Button>
               <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2 dark:text-white" />
                  <p className='dark:text-white'>
                     Configurações
                  </p>
               </Button>
            </div>
         </div>


         <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'dashboard' | 'tickets')} className="w-full">
            <TabsList className="grid w-full grid-cols-2 dark:bg-gray-800">
               <TabsTrigger value="tickets" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer">
                  <Tag className="h-4 w-4" />
                  <span>Tickets</span>
               </TabsTrigger>
               <TabsTrigger value="dashboard" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer">
                  <BarChart3 className="h-4 w-4" />
                  <span>Dashboard</span>
               </TabsTrigger>
            </TabsList>

            <TabsContent value="tickets" className="space-y-6 p-6">
               <motion.div className="grid-cols-1 gap-6">
                  {/* Dashboard Principal */}
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                     {/* Filtros */}
                     <div className="lg:col-span-1">
                        <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                           <CardHeader>
                              <CardTitle className='dark:text-white'>Filtros</CardTitle>
                           </CardHeader>
                           <CardContent>
                              <Suspense fallback={<LoadingSpinner />}>
                                 <SupportFilters initialFilters={filters} />
                              </Suspense>
                           </CardContent>
                        </Card>
                     </div>

                     {/* Lista de Tickets */}
                     <div className="lg:col-span-3">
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

                                 <div className="text-sm text-muted-foreground dark:text-white">
                                    Página {filters.page} de {ticketsData ? Math.ceil(ticketsData.total / filters.limit) : 1}
                                 </div>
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
                     </div>
                  </div>

               </motion.div>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-6 p-6">
               <motion.div className="grid-cols-1 md:grid-cols-3 gap-6">

                  {/* Status do Sistema
                  {systemHealth && (
                     <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <CardHeader className="pb-3">
                           <CardTitle className="flex items-center gap-2">
                              {systemHealth.status === 'healthy' ? (
                                 <CheckCircle className="h-5 w-5 text-green-500" />
                              ) : (
                                 <AlertTriangle className="h-5 w-5 text-yellow-500" />
                              )}
                              Status do Sistema
                           </CardTitle>
                        </CardHeader>
                        <CardContent>
                           <SupportSystemHealth data={systemHealth} />
                        </CardContent>
                     </Card>
                  )} */}

                  {/* Estatísticas do Sistema */}
                  {estatisticas && (
                     <Card className="shadow-lg border-2 border-stone-100 dark:border-gray-700 dark:bg-gray-800 mb-8">
                        <CardHeader>
                           <CardTitle className='dark:text-white'>Estatísticas Gerais</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <SupportStats data={estatisticas} />
                        </CardContent>
                     </Card>
                  )}


                  {/* Dashboard de Monitoramento */}
                  {(estatisticas || systemHealth) && (
                     <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <CardHeader>
                           <CardTitle className='dark:text-white'>Dashboard de Monitoramento</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <Suspense fallback={<LoadingSpinner />}>
                              <SupportDashboard
                                 statistics={estatisticas}
                                 systemHealth={systemHealth}
                              />
                           </Suspense>
                        </CardContent>
                     </Card>
                  )}
               </motion.div>
            </TabsContent>
         </Tabs>

      </div>
   )
}
