'use client'
import { Suspense, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner, SupportStats } from '@/app/pages/support/helper';
import { motion } from 'framer-motion';
import { SupportTicketList } from './SupportPageTickets';
import { EstatisticasDiarias, RespostaSaude, Ticket } from '@/types/support/support.type';
import { BarChart3, Mail, Tag } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@radix-ui/react-tabs';
import { useSupportNotifications } from '@/hooks/useSupport/useSupportNotifications';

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
   systemHealth?: RespostaSaude | null;
   estatisticasDiarias?: EstatisticasDiarias | null;
}




export default function SupportPageComponent({ ticketsData, estatisticasDiarias }: SupportPageProps) {
   // incluir o tab (novamente) e separar os email para listar de forma simples
   const [activeTab, setActiveTab] = useState<'tickets' | 'response'>('tickets');

   // Hook de notificações para tickets em tempo real
   const {
      tickets: liveTickets
   } = useSupportNotifications({
      initialTickets: ticketsData?.tickets || [],
      pollingInterval: 60000, // 60 segundos - mais saudável para o backend
      enabled: true
   });

   useEffect(() => {
       // Verificar o tema inicial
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

   // Usar tickets atualizados em tempo real
   const currentTickets = liveTickets.length > 0 ? liveTickets : (ticketsData?.tickets || []);

   const itemVariants = {
      hidden: { opacity: 0, y: 20 },
      visible: {
         opacity: 1,
         y: 0,
         transition: { type: "spring", stiffness: 260, damping: 20 }
      }
   }; const ticketResponse = currentTickets.filter(ticket => ticket.status === 'respondido') || [];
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

         {/* Tabs */}

         {/* Cards de Estatísticas */}
         {estatisticasDiarias && (
            <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
               <CardHeader>
                  <CardTitle className='dark:text-white'>Estatísticas de Suporte</CardTitle>
               </CardHeader>
               <CardContent>
                  <SupportStats data={estatisticasDiarias} />
               </CardContent>
            </Card>
         )}
         <motion.div
            variants={itemVariants}
            className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900"               >
            <Tabs
               value={activeTab}
               onValueChange={(value) =>
                  setActiveTab(value as 'tickets' | 'response')}
               className="w-full">
               <TabsList className="grid w-full grid-cols-2 dark:bg-gray-800 shadow-sm border-b border-stone-50 dark:border-gray-700">
                  <TabsTrigger value="tickets" className="flex items-center justify-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 data-[state=active]:bg-gray-200 dark:data-[state=active]:text-white cursor-pointer w-full p-2">
                     <BarChart3 className="h-4 w-4" />
                     <span>Tickets Recebidos</span>
                  </TabsTrigger>
                  <TabsTrigger value="response" className="flex items-center justify-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 data-[state=active]:bg-gray-200 dark:data-[state=active]:text-white cursor-pointer">
                     <Tag className="h-4 w-4" />
                     <span>Tickets Respondidos</span>
                  </TabsTrigger>
               </TabsList>

               <TabsContent value="tickets" className="space-y-6 p-6">
                  <motion.div className="space-y-6">
                     {/* Lista de Tickets */}
                     <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <CardHeader className="pb-3">
                           <div className="flex justify-between items-center">
                              <CardTitle className='dark:text-white'>
                                 Tickets de Suporte
                                 {currentTickets && (
                                    <Badge variant="secondary" className="ml-2">
                                       {currentTickets.filter(ticket => ticket.status !== 'respondido').length} tickets
                                    </Badge>
                                 )}
                              </CardTitle>
                           </div>
                        </CardHeader>
                        <CardContent>
                           <Suspense fallback={<LoadingSpinner />}>
                              {currentTickets && currentTickets.length > 0 ? (
                                 <SupportTicketList
                                    tickets={currentTickets.filter(ticket => ticket.status !== 'respondido')}
                                    ticketLength={currentTickets.length}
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
               </TabsContent>

               <TabsContent value="response" className="space-y-6 p-6">
                  <motion.div className="pb-3 ">
                     <Card className="shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <CardHeader className="pb-3">
                           <div className="flex justify-between items-center">                              <CardTitle className='dark:text-white'>
                              Tickets de Suporte
                              {currentTickets && (
                                 <Badge variant="secondary" className="ml-2">
                                    {ticketResponse.length} tickets
                                 </Badge>
                              )}
                           </CardTitle>
                           </div>
                        </CardHeader>                        <CardContent>
                           <Suspense fallback={<LoadingSpinner />}>
                              {currentTickets && currentTickets.length > 0 ? (
                                 <SupportTicketList
                                    tickets={ticketResponse}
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
               </TabsContent>
            </Tabs>

         </motion.div>

      </div>
   )
}
