'use client';
import {
    RefreshCw,
    Settings,
    AlertTriangle,
    CheckCircle,
    Mail,
    Clock,
    Activity,
    MessageSquare,
    Zap,
    Filter,
} from 'lucide-react';
import {
    EstatisticasSistema,
    RespostaSaude
} from '@/types/support/support.type';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/theme/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { forceSyncEmails } from '@/servers/support/support.action';
import React from 'react';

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
export function SupportStats({ data }: { data: EstatisticasSistema }) {

    const stats = [
        {
            title: 'Total de Tickets',
            value: data.tickets.total,
            icon: Mail,
            color: 'text-blue-600 dark:text-white',
            bgColor: 'bg-blue-50 dark:bg-gray-700'
        },
        {
            title: 'Tickets Abertos',
            value: data.tickets.porStatus.pendente,
            icon: AlertTriangle,
            color: 'text-orange-600 dark:text-white',
            bgColor: 'bg-orange-50 dark:bg-gray-700'
        },
        {
            title: 'Em Andamento',
            value: data.tickets.porStatus.em_andamento,
            icon: Clock,
            color: 'text-yellow-600 dark:text-white',
            bgColor: 'bg-yellow-50 dark:bg-gray-700'
        },
        {
            title: 'Resolvidos',
            value: data.tickets.resolvidos,
            icon: CheckCircle,
            color: 'text-green-600 dark:text-white',
            bgColor: 'bg-green-50 dark:bg-gray-700'
        }
    ];

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                    <div key={index} className="flex items-center p-4 rounded-lg shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800">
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

// Componente de Status do Sistema
export function SupportSystemHealth({
    data
}: {
    data: RespostaSaude;
}) {

    // Verificação de segurança no início
    if (!data || !data.services) {
        return (
            <div className="text-center py-4">
                <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                    Dados do sistema indisponíveis
                </p>
            </div>
        );
    }

    const getStatusColor = (isHealthy: boolean) => {
        return isHealthy ? 'text-green-600' : 'text-red-600';
    };

    const getStatusIcon = (isHealthy: boolean) => {
        return isHealthy ? CheckCircle : AlertTriangle;
    };

    const connections = [
        { name: 'Microsoft Graph', status: data.services.microsoft },
        { name: 'Redis', status: data.services.redis },
        { name: 'Banco de Dados', status: data.services.database },
        { name: 'Filas de Processamento', status: data.services.queues }
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {connections.map((conn, index) => {
                    const StatusIcon = getStatusIcon(conn.status);
                    return (
                        <div key={index} className="flex items-center space-x-2 p-3 rounded-lg border">
                            <StatusIcon className={cn("h-4 w-4", getStatusColor(conn.status))} />
                            <div>
                                <p className="text-sm font-medium">{conn.name}</p>
                                <p className={cn("text-xs", getStatusColor(conn.status))}>
                                    {conn.status ? 'Conectado' : 'Erro'}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-gray-50">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Status Geral:</span>
                    <Badge variant={data.status === 'healthy' ? 'default' : 'destructive'}>
                        {data.status === 'healthy' ? 'Sistema Saudável' : 'Sistema com Problemas'}
                    </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                    Uptime: {data.uptime ? `${Math.floor(data.uptime / 3600)}h ${Math.floor((data.uptime % 3600) / 60)}m` : 'N/A'}
                </p>
            </div>
        </div>
    );
}

// Componente do Dashboard
export function SupportDashboard({
    statistics,
    systemHealth,
    onRefresh
}: {
    statistics: EstatisticasSistema | null;
    systemHealth?: RespostaSaude | null;
    onRefresh?: () => void;
}) {
    
    const handleSyncEmails = async () => {
        try {
            await forceSyncEmails(false);
            onRefresh?.();
        } catch {}
    };

    const handleDiagnostico = async () => {
        try {
            onRefresh?.();
        } catch {}
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Filas do Sistema */}
            <Card className='shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800'>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 dark:text-white" />
                        <p className='dark:text-white'>
                            Filas do Sistema
                        </p>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Processamento Email</span>
                            <Badge variant="outline">
                                <p className='dark:text-white'>
                                    {statistics?.filas?.emailProcessing?.waiting || 0} aguardando
                                </p>
                            </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Envio Respostas</span>
                            <Badge variant="outline">
                                <p className='dark:text-white'>
                                    {statistics?.filas?.responseSending?.active || 0} ativo
                                </p>
                            </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Sincronização</span>
                            <Badge variant="outline">
                                <p className='dark:text-white'>
                                    {statistics?.filas?.emailSync?.completed || 0} completo
                                </p>
                            </Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Respostas */}
            <Card className='shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800'>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 dark:text-white" />
                        <p className='dark:text-white'>
                            Respostas
                        </p>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Aguardando</span>
                            <span className="font-medium text-orange-600 dark:text-orange-400">{statistics?.tickets?.porStatus?.pendente || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Em Andamento</span>
                            <span className="font-medium text-yellow-600 dark:text-yellow-400">{statistics?.tickets?.porStatus?.em_andamento || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm dark:text-white">Respondidos</span>
                            <span className="font-medium text-green-600 dark:text-green-400">{statistics?.tickets?.porStatus?.resolvido || 0}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Ações Rápidas */}
            <Card className='shadow-lg border border-stone-100 dark:border-gray-700 dark:bg-gray-800'>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5" />
                        <p className='dark:text-white'>
                            Sistema
                        </p>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Button 
                        className="w-full" 
                        variant="outline"
                        onClick={handleSyncEmails}
                    >
                        <RefreshCw className="h-4 w-4 mr-2 dark:text-white" />
                        <p className='dark:text-white'>
                            Sincronizar Emails
                        </p>
                    </Button>
                    <Button 
                        className="w-full" 
                        variant="outline"
                        onClick={handleDiagnostico}
                    >
                        <Settings className="h-4 w-4 mr-2 dark:text-white" />
                        <p className='dark:text-white'>
                            Diagnóstico do Sistema
                        </p>
                    </Button>

                    <div className="pt-3 ">
                        <hr className='text-gray-300 mb-4' />
                        <p className="text-xs text-muted-foreground">
                            Sistema: {systemHealth?.status === 'healthy' ? 'Online' : 'Verificando...'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}


// Componente de Filtros
interface FilterProps {
    status?: string;
    emailRemetente?: string;
    atendente?: string;
    dataInicio?: string;
    dataFim?: string;
    page: number;
    limit: number;
}

export function SupportFilters({ initialFilters }: { initialFilters: FilterProps }) {

    return (
        <form className="space-y-4">
            <div>
                <label className="text-sm font-medium mb-2 block dark:text-white">Status</label>
                <Select name="status" defaultValue={initialFilters.status || "todos"}                 >
                    <SelectTrigger>
                        <SelectValue placeholder="Todos os status" className='dark:bg-gray-400 dark:text-write' />
                    </SelectTrigger>
                    <SelectContent className='dark:bg-gray-200'>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="aberto">Aberto</SelectItem>
                        <SelectItem value="em_andamento">Em Andamento</SelectItem>
                        <SelectItem value="aguardando_usuario">Aguardando Usuário</SelectItem>
                        <SelectItem value="resolvido">Resolvido</SelectItem>
                        <SelectItem value="fechado">Fechado</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div>
                <label className="text-sm font-medium mb-2 block dark:text-white">Email Remetente</label>
                <Input
                    className='dark:bg-gray-200 dark:border-gray-300 dark:text-gray-800'
                    name="emailRemetente"
                    placeholder="Digite o email..."
                    defaultValue={initialFilters.emailRemetente || ""}
                />
            </div>

            <div>
                <label className="text-sm font-medium mb-2 block dark:text-white">Atendente</label>
                <Input
                    className='dark:bg-gray-200 dark:border-gray-300 dark:text-gray-800'
                    name="atendente"
                    placeholder="Nome do atendente..."
                    defaultValue={initialFilters.atendente || ""}
                />
            </div>

            <div>
                <label className="text-sm font-medium mb-2 block dark:text-white">Data Início</label>
                <Input
                    className='dark:bg-gray-200 dark:border-gray-300 dark:text-gray-800'
                    name="dataInicio"
                    type="date"
                    defaultValue={initialFilters.dataInicio || ""}
                />
            </div>

            <div>
                <label className="text-sm font-medium mb-2 block dark:text-white">Data Fim</label>
                <Input
                    className='dark:bg-gray-200 dark:border-gray-300 dark:text-gray-800'
                    name="dataFim"
                    type="date"
                    defaultValue={initialFilters.dataFim || ""}
                />
            </div>

            <Button type="submit" className="w-full dark:bg-gray-700 dark:text-white">
                <Filter className="h-4 w-4 mr-2 dark:text-write" />
                Aplicar Filtros
            </Button>
        </form>
    );
}