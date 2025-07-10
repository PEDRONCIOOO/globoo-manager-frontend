'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface NotificationStatusProps {
  isEnabled: boolean;
  isPolling: boolean;
  lastCheck: Date | null;
  errorCount: number;
  consecutiveErrors?: number;
  isDisabledDueToErrors?: boolean;
  nextRetryAt?: Date | null;
  onToggle: () => void;
  onCheckNow: () => void;
}

export function NotificationStatus({
  isEnabled,
  isPolling,
  lastCheck,
  errorCount,
  consecutiveErrors = 0,
  isDisabledDueToErrors = false,
  nextRetryAt,
  onToggle,
  onCheckNow
}: NotificationStatusProps) {
  const getStatusColor = () => {
    if (isDisabledDueToErrors) return 'destructive';
    if (!isEnabled) return 'secondary';
    if (consecutiveErrors > 2) return 'destructive';
    if (consecutiveErrors > 0) return 'destructive';
    if (isPolling) return 'default';
    return 'default';
  };

  const getStatusText = () => {
    if (isDisabledDueToErrors) return 'Desabilitado por erros';
    if (!isEnabled) return 'Notificações desativadas';
    if (isPolling) return 'Verificando novos tickets...';
    if (consecutiveErrors > 2) return `Instável (${consecutiveErrors} erros)`;
    if (consecutiveErrors > 0) return `Erro recente (${consecutiveErrors})`;
    return 'Notificações ativas';
  };

  const getStatusIcon = () => {
    if (isDisabledDueToErrors) return <WifiOff className="h-3 w-3" />;
    if (!isEnabled || consecutiveErrors > 2) return <WifiOff className="h-3 w-3" />;
    if (consecutiveErrors > 0) return <AlertTriangle className="h-3 w-3" />;
    return <Wifi className="h-3 w-3" />;
  };

  const getNextRetryText = () => {
    if (nextRetryAt) {
      const now = new Date();
      const diff = nextRetryAt.getTime() - now.getTime();
      if (diff > 0) {
        const seconds = Math.ceil(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        if (minutes > 0) {
          return `Próxima tentativa em ${minutes}m ${seconds % 60}s`;
        }
        return `Próxima tentativa em ${seconds}s`;
      }
    }
    return null;
  };
  return (
    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border">
      <div className="flex items-center gap-2">
        <Badge variant={getStatusColor()} className="flex items-center gap-1">
          {getStatusIcon()}
          {getStatusText()}
        </Badge>
        
        <div className="flex flex-col gap-1">
          {lastCheck && (
            <span className="text-xs text-muted-foreground">
              Última verificação: {format(lastCheck, 'HH:mm:ss', { locale: ptBR })}
            </span>
          )}
          
          {getNextRetryText() && (
            <span className="text-xs text-orange-600 dark:text-orange-400">
              {getNextRetryText()}
            </span>
          )}
          
          {errorCount > 0 && (
            <span className="text-xs text-red-600 dark:text-red-400">
              Total de erros: {errorCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-2 ml-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onCheckNow}
          disabled={isPolling}
          className="h-8"
        >
          <RefreshCw className={`h-3 w-3 mr-1 ${isPolling ? 'animate-spin' : ''}`} />
          Verificar agora
        </Button>
        
        <Button
          variant={isEnabled && !isDisabledDueToErrors ? "destructive" : "default"}
          size="sm"
          onClick={onToggle}
          className="h-8"
        >
          {isEnabled && !isDisabledDueToErrors ? 'Desativar' : 'Ativar'}
        </Button>
      </div>
    </div>
  );
}
