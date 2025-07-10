'use client';
import {
    AlertTriangle,
    CheckCircle,
    Mail,
    Clock,
    Calendar
} from 'lucide-react';
import { EstatisticasDiarias, Ticket } from '@/types/support/support.type';
import { cn } from '@/utils/theme/utils';
import React from 'react';
import { Badge } from '@/components/ui/badge';


export const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

// Componente de Loading Spinner
export function LoadingSpinner() {
    return (
        <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
    );
}

// Componente de Mensagem de Erro
export function ErrorMessage({ title, message }: { title: string; message: string }) {
    return (
        <div className="flex items-center justify-center p-8">
            <div className="text-center">
                <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-red-700">{title}</h3>
                <p className="text-red-600 mt-2">{message}</p>
            </div>
        </div>
    );
}


// Componente de Estatísticas
export function SupportStats({ data }: {data: EstatisticasDiarias}) {
    const stats = [
        {
            title: 'Recebido Hoje',
            value: data.recebidos,
            icon: Calendar,
            color: 'text-blue-600 dark:text-white',
            bgColor: 'bg-blue-50 dark:bg-gray-700'
        },
        {
            title: 'Abertos hoje',
            value: data.abertos,
            icon: Mail,
            color: 'text-orange-600 dark:text-white',
            bgColor: 'bg-orange-50 dark:bg-gray-700'
        },
        {
            title: 'Em Andamento',
            value: data.emAndamento,
            icon: Clock,
            color: 'text-yellow-600 dark:text-white',
            bgColor: 'bg-yellow-50 dark:bg-gray-700'
        },
        {
            title: 'Respondidos hoje',
            value: data.respondidos,
            icon: CheckCircle,
            color: 'text-green-600 dark:text-white',
            bgColor: 'bg-green-50 dark:bg-gray-700'
        },
        //   {
        //     title: 'Resovidos hoje',
        //     value: data.resolvidos,
        //     icon: RefreshCw,
        //     color: 'text-green-600 dark:text-white',
        //     bgColor: 'bg-green-50 dark:bg-gray-700'
        // }
    ];

    return (
        <div className="flex justify-around">
            {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                    <div key={index} className="flex items-center w-full p-4 mx-4 rounded-lg shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
                        <div className={cn("p-2 rounded-lg", stat.bgColor)}>
                            <Icon className={cn("h-5 w-5", stat.color)} />
                        </div>
                        <div className="ml-3">
                            <p className="text-2xl font-bold dark:text-white">{stat.value ?? 0}</p>
                            <p className="text-sm text-muted-foreground dark:text-white">{stat.title}</p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

    export const getStatusBadge = (status: string) => {
        const statusConfig = {
            'recebido': { variant: 'recebido' as const, label: 'Recebido' },
            'em_andamento': { variant: 'andamento' as const, label: 'Em Andamento' },
            'respondido': { variant: 'respondido' as const, label: 'Respondido' },
            'resolvido': { variant: 'outline' as const, label: 'Resolvido' },
            'fechado': { variant: 'outline' as const, label: 'Fechado' }
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.recebido;
        return <Badge variant={config.variant} className='border-2 border-gray-500 text-black dark:text-gray-500'>{config.label}</Badge>;
    };

       export const canUserRespondToTicket = (ticket: Ticket, currentUserEmail: string): boolean => {
            // Se o ticket não tem atendente, qualquer um pode responder
            if (!ticket.atendente) {
                return true;
            }
    
            // Se o ticket já tem atendente, só esse atendente pode responder
            return ticket.atendente === currentUserEmail;
        };
    
        // Função para verificar se o usuário atual pode assumir o ticket
        // Previne que um ticket já assumido seja "roubado" por outro atendente
       export const canUserTakeTicket = (ticket: Ticket, currentUserEmail: string): boolean => {
            return !ticket.atendente || ticket.atendente === currentUserEmail;
        }; 

        // Função para verificar se o usuário pode remover o ticket da sua responsabilidade
        // Só o atendente atual pode remover o ticket e retorná-lo para a fila
        export const canUserRemoveTicket = (ticket: Ticket, currentUserEmail: string): boolean => {
            // Só pode remover se tem atendente E o atendente é o usuário atual
            return !!ticket.atendente && ticket.atendente === currentUserEmail;
        };