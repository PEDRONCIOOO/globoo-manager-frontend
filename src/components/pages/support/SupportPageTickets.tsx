'use client';
import {
    Mail,
    Calendar,
    User,
    Eye,
    Reply,
    Paperclip,
    Clock,
    Send,
    LogOut
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';
import {
    canUserRespondToTicket,
    canUserTakeTicket,
    canUserRemoveTicket,
    formatDate,
    getStatusBadge
} from '@/app/pages/support/helper';
import {
    enviarResposta,
    getTicketRespostas,
    updateTicket
} from '@/servers/support/support.action';
import { RespostaTicket, Ticket, } from '@/types/support/support.type';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { getCurrentUserEmail } from '@/servers/user/user.actions';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export function SupportTicketList({ tickets, ticketLength }: { tickets: Ticket[], ticketLength?: number  }) {

    const [viewTicket, setViewTicket] = useState<boolean>(false);
    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [responseText, setResponseText] = useState<string>('');
    const [responseSend, setResponseSend] = useState<boolean>(false);
    const [responseSendText, setResponseSendText] = useState<RespostaTicket[]>([]);
    const [responseSubject, setResponseSubject] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false); const [view, setView] = useState<boolean>(false);
    const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
    const [ticketLengthState, setTicketLengthState] = useState<number>(ticketLength || 0);
    const router = useRouter();

    // Buscar email do usuário logado ao carregar o componente
    useEffect(() => {
        const fetchUserEmail = async () => {
            const userEmail = await getCurrentUserEmail();
            setCurrentUserEmail(userEmail);
        };
        fetchUserEmail();
    }, []);    // Sincronizar o estado local com o prop ticketLength
    useEffect(() => {
        if (ticketLength !== undefined) {
            setTicketLengthState(ticketLength);
        }
    }, [ticketLength]);    // Detectar novos tickets e mostrar toast (sistema legado - será substituído)
    useEffect(() => {
        if (ticketLength !== undefined && ticketLength > ticketLengthState) {
            if (ticketLengthState > 0) { // Evitar toast no carregamento inicial
                // Este toast foi desabilitado pois o novo sistema de notificações já cuida disso
                // const newTicketsCount = ticketLength - ticketLengthState;
                // toast.info(`${newTicketsCount} novo${newTicketsCount > 1 ? 's' : ''} ticket${newTicketsCount > 1 ? 's' : ''} recebido${newTicketsCount > 1 ? 's' : ''}!`);
            }
            setTicketLengthState(ticketLength);
        }
    }, [ticketLength, ticketLengthState]);

  const handleDeclineTicket = async (ticket: Ticket) => {
    try {

        // Atualizar o ticket removendo o atendente e voltando para status "recebido"
        const result = await updateTicket(ticket.id, {
            status: 'recebido',
            atendente: null
        });

        if (result.error) {
            console.error('❌ Erro na atualização:', result.error);
            toast.error('Erro ao remover atendente: ' + result.error);
            return;
        }

        toast.warning('Ticket removido da sua responsabilidade e retornado para a fila');

        router.refresh();

    } catch (error) {
        console.error('💥 Erro inesperado:', error);
        toast.error('Erro inesperado ao remover atendente do ticket');
    }
}

    const handleViewTicket = async (ticket: Ticket) => {
        // Verificar se o ticket foi atualizado por outro usuário antes de abrir
        responseHasText(ticket.id);
        setView(false)
        setSelectedTicket(ticket);
        setResponseSubject(`Re: ${ticket.assunto}`);
        setViewTicket(true);
        router.refresh();        
        
    };

    const handleCloseModal = () => {
        setViewTicket(false);
        setSelectedTicket(null);
        setResponseText('');
        setResponseSubject('');
        setIsSubmitting(false);
    };

    const handleSubmitResponse = async () => {
        if (!selectedTicket || !responseText.trim()) return;

        // Verificar se o usuário pode responder ao ticket
        if (!canUserRespondToTicket(selectedTicket, currentUserEmail || '')) {
            toast.error('Você não pode responder a este ticket. Ele está sendo atendido por outro atendente.');
            return;
        }

        setIsSubmitting(true);
        try {
            // Obter email do usuário logado
            const userEmail = await getCurrentUserEmail();
            if (!userEmail) {
                toast.error('Erro: Não foi possível obter dados do usuário logado');
                setIsSubmitting(false);
                return;
            }

            // Verificação adicional: se o ticket tem atendente, deve ser o usuário atual
            if (selectedTicket.atendente && selectedTicket.atendente !== userEmail) {
                toast.error(`Este ticket está sendo atendido por: ${selectedTicket.atendente}`);
                setIsSubmitting(false);
                return;
            }

            // Primeiro envia a resposta
            const responseResult = await enviarResposta(selectedTicket.id, {
                conteudo: responseText,
                remetente: selectedTicket.emailRemetente,
                assuntoResposta: responseSubject,
            });

            if (responseResult.error) {
                toast.error('Erro ao enviar resposta: ' + responseResult.error);
                setIsSubmitting(false);
                return;
            }

            // Depois atualiza o status do ticket com o email do usuário logado como atendente
            const updateResult = await updateTicket(selectedTicket.id, {
                status: 'respondido',
                atendente: userEmail
            });

            if (updateResult.error) {
                toast.error('Erro ao atualizar status: ' + updateResult.error);
                setIsSubmitting(false);
                return;
            }

            toast.success('Resposta enviada com sucesso!');
            handleCloseModal();
            router.refresh();

        } catch (error) {
            console.error('Erro inesperado:', error);
            toast.error('Erro inesperado ao processar resposta');
            setIsSubmitting(false);
        }
    }
  

    const handleAnswerTicket = async (ticket: Ticket) => {
        // Verificar se o usuário pode assumir este ticket
        if (!canUserTakeTicket(ticket, currentUserEmail || '')) {
            toast.error('Este ticket já está sendo atendido por outro atendente');
            return;
        }

        // Verificar se já tem atendente e não é o usuário atual
        if (ticket.atendente && ticket.atendente !== currentUserEmail) {
            toast.error(`Este ticket já está sendo atendido por: ${ticket.atendente}`);
            return;
        }

        setView(true);
        setSelectedTicket(ticket);
        setResponseSubject(`Re: ${ticket.assunto}`);
        setViewTicket(true);

        try {
            // Obter email do usuário logado
            const userEmail = await getCurrentUserEmail();
            if (!userEmail) {
                toast.error('Erro: Não foi possível obter dados do usuário logado');
                handleCloseModal();
                return;
            }

            const result = await updateTicket(ticket.id, {
                status: 'em_andamento',
                atendente: userEmail
            });

            if (result.error) {
                toast.error("Erro ao atualizar status: " + result.error);
                handleCloseModal();
                return;
            }

            toast.success('Ticket assumido e marcado como "Em Andamento"');
            router.refresh();
        } catch (error) {
            console.error('Erro inesperado:', error);
            toast.error("Erro inesperado ao atualizar ticket");
            handleCloseModal();
        }
    }

    async function responseHasText(id: string) {
        await getTicketRespostas(id).then((res) => {
            if (res && res.length > 0) {
                setResponseSend(true);
                setResponseSendText(res);
            }
        })
    }


    return (
        <div className="space-y-4">
            {/* Lista de Tickets */}            <div className="space-y-3">
                {tickets.map((ticket) => (
                    <div 
                        key={ticket.id} 
                        data-ticket-id={ticket.id}
                        className="shadow-xl border border-stone-100 rounded-lg p-4 hover:bg-gray-200 dark:hover:bg-[#0E2032] transition-colors"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <h3 className="font-medium text-sm dark:text-white">{ticket.assunto}</h3>
                                    {getStatusBadge(ticket.status)}
                                    {ticket.temAnexos && (
                                        <Badge variant="outline" className="text-xs dark:text-white">
                                            <Mail className="h-3 w-3 mr-1 dark:text-white" />
                                            Anexos
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                                    <span className="flex items-center gap-1">
                                        <User className="h-3 w-3 dark:text-white" />
                                        <p className='dark:text-white'>
                                            {ticket.nomeRemetente}
                                        </p>
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Mail className="h-3 w-3 dark:text-white" />
                                        <p className='dark:text-white'>
                                            {ticket.emailRemetente}
                                        </p>
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3 dark:text-white" />
                                        <p className='dark:text-white'>
                                            {formatDate(ticket.recebidoEm)}
                                        </p>
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2 dark:text-white">
                                    {ticket.corpo.substring(0, 150)}...
                                </p>
                                {ticket.atendente && (
                                    <div className="mt-2">
                                        <span className={`text-xs ${ticket.atendente === currentUserEmail
                                            ? 'text-green-600 dark:text-green-400'
                                            : 'text-orange-600 dark:text-orange-400'
                                            }`}>
                                            {ticket.atendente === currentUserEmail
                                                ? `✓ Atendente: ${ticket.atendente} (você)`
                                                : `🔒 Atendente: ${ticket.atendente}`
                                            }
                                        </span>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                                <Button variant="outline" size="sm"
                                    onClick={() => handleViewTicket(ticket)}
                                    className='hover:bg-green-400 dark:hover:bg-green-500'>
                                    <Eye className="h-4 w-4 dark:text-white" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleAnswerTicket(ticket)}
                                    disabled={
                                        ticket.status === 'respondido' ||
                                        ticket.status === 'resolvido' ||
                                        ticket.status === 'fechado' ||
                                        !canUserTakeTicket(ticket, currentUserEmail || '')
                                    }
                                    className='hover:bg-blue-400 dark:hover:bg-blue-500'
                                    title={
                                        !canUserTakeTicket(ticket, currentUserEmail || '')
                                            ? `Ticket já sendo atendido por: ${ticket.atendente}`
                                            : 'Responder ticket'
                                    }>
                                    <Reply className="h-4 w-4 dark:text-white" />
                                </Button>
                                {!(ticket.status === 'respondido') &&
                                    <Button variant="outline" size="sm"
                                        onClick={() => handleDeclineTicket(ticket)}
                                        disabled={
                                            !canUserRemoveTicket(ticket, currentUserEmail || '') ||
                                            ticket.status === 'resolvido' ||
                                            ticket.status === 'fechado'
                                        }
                                        className='hover:bg-red-400 dark:hover:bg-red-500'
                                        title={
                                            !ticket.atendente
                                                ? 'Ticket não possui atendente'
                                                : ticket.atendente !== currentUserEmail
                                                    ? `Apenas ${ticket.atendente} pode remover este ticket`
                                                    : 'Remover ticket da sua responsabilidade'
                                        }>
                                        <LogOut className="h-4 w-4 dark:text-white" />
                                    </Button>
                                }
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal de Visualização e Resposta do Ticket */}
            <Dialog open={viewTicket} onOpenChange={setViewTicket}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <DialogTitle className="text-xl font-semibold dark:text-white">
                                Ticket #{selectedTicket?.id}
                            </DialogTitle>
                        </div>
                    </DialogHeader>

                    {selectedTicket && (
                        <div className="space-y-6">
                            {/* Informações do Ticket */}
                            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <User className="h-4 w-4 text-gray-500 dark:text-white" />
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-white">{selectedTicket.emailRemetente}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-gray-500 dark:text-white" />
                                            <span className="text-sm dark:text-white">
                                                Recebido em: {formatDate(selectedTicket.recebidoEm)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {selectedTicket.atendente && (
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-blue-500 dark:text-white" />
                                                <span className={`text-sm ${selectedTicket.atendente === currentUserEmail
                                                    ? 'text-green-600 dark:text-green-400'
                                                    : 'text-orange-600 dark:text-orange-400'
                                                    }`}>
                                                    {selectedTicket.atendente === currentUserEmail
                                                        ? `✓ Atendente: ${selectedTicket.atendente} (você)`
                                                        : `🔒 Atendente: ${selectedTicket.atendente}`
                                                    }
                                                </span>
                                            </div>
                                        )}

                                        {selectedTicket.temAnexos && (
                                            <div className="flex items-center gap-2">
                                                <Paperclip className="h-4 w-4 text-gray-500 dark:text-white" />
                                                <span className="text-sm dark:text-white">Contém anexos</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Assunto */}
                            <div>
                                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Assunto
                                </Label>
                                <p className="mt-1 text-lg font-medium dark:text-white">{selectedTicket.assunto}</p>
                            </div>

                            <Separator />
                            {/* Conteúdo do Email */}
                            <div>
                                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Mensagem Original
                                </Label>
                                <div className="mt-2 p-4 bg-white dark:bg-gray-900 border rounded-lg">
                                    <p className="text-sm whitespace-pre-wrap dark:text-white">{selectedTicket.corpo}</p>
                                </div>
                            </div>


                            <Separator />
                            {/* Resposta do Email */}
                            {responseSend &&
                                <div>
                                    <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                        Resposta
                                    </Label>
                                    {responseSendText.map((item, index) => (
                                        <div key={index}>
                                            <div className="mt-6 p-4 bg-white dark:bg-gray-900 border rounded-lg">
                                                <p className="text-sm whitespace-pre-wrap dark:text-white">{item.conteudo}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-gray-500 dark:text-white" />
                                                <span className="text-sm dark:text-white">
                                                    Respondido em: {formatDate(item.enviadoEm)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            }

                            <Separator />
                            {/* Formulário de Resposta */}
                            {view && (
                                <div className="space-y-4">
                                    <h3 className="text-lg font-semibold dark:text-white">Responder Ticket</h3>

                                    {/* Aviso se o usuário não pode responder */}
                                    {selectedTicket && !canUserRespondToTicket(selectedTicket, currentUserEmail || '') && (
                                        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <div className="text-orange-600 dark:text-orange-400">🔒</div>
                                                <div>
                                                    <h4 className="font-medium text-orange-800 dark:text-orange-200">
                                                        Ticket já está sendo atendido
                                                    </h4>
                                                    <p className="text-sm text-orange-700 dark:text-orange-300">
                                                        Este ticket está sendo atendido por: <strong>{selectedTicket.atendente}</strong>
                                                    </p>
                                                </div>
                                            </div>
                                        </div>)}

                                    {/* Campos de resposta - só mostrar se o usuário pode responder */}
                                    {selectedTicket && canUserRespondToTicket(selectedTicket, currentUserEmail || '') && (
                                        <>
                                            {/* Assunto da Resposta */}
                                            <div>
                                                <Label htmlFor="subject" className='dark:text-white'>Assunto da Resposta</Label>
                                                <Input
                                                    id="subject"
                                                    value={responseSubject}
                                                    onChange={(e) => setResponseSubject(e.target.value)}
                                                    placeholder="Assunto da resposta"
                                                    className='mt-2 dark:text-white' />
                                            </div>

                                            {/* Texto da Resposta */}
                                            <div>
                                                <Label htmlFor="response" className="dark:text-white">Mensagem de Resposta</Label>
                                                <Textarea
                                                    id="response"
                                                    value={responseText}
                                                    onChange={(e) => setResponseText(e.target.value)}
                                                    placeholder="Digite sua resposta aqui..."
                                                    rows={8}
                                                    className="resize-none mt-2  dark:text-white" />
                                            </div>
                                        </>
                                    )}

                                    {/* Upload de Anexos */}
                                    {/* <div>
                                    <Label htmlFor="attachments">Anexos</Label>
                                    <div className="mt-2 space-y-2">
                                        <Input
                                            id="attachments"
                                            type="file"
                                            multiple
                                            onChange={handleFileUpload}
                                            className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                        />                                        
                                        {attachments.length > 0 && (
                                            <div className="space-y-2">
                                                {attachments.map((file, index) => (
                                                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                                        <div className="flex items-center gap-2">
                                                            <Paperclip className="h-4 w-4" />
                                                            <span className="text-sm">{file.name}</span>
                                                            <span className="text-xs text-gray-500">
                                                                ({(file.size / 1024).toFixed(1)} KB)
                                                            </span>
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => removeAttachment(index)}
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div> */}
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter className="flex justify-between items-center pt-6">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <Clock className="h-4 w-4 dark:text-gray-500" />
                            <span className='dark:text-gray-500'>Última atualização: {selectedTicket && formatDate(selectedTicket.recebidoEm)}</span>
                        </div>

                        <div className="flex gap-3">
                            <Button
                                variant="outline"
                                onClick={handleCloseModal}
                                disabled={isSubmitting}>
                                <p className='dark:text-white font-bold'>
                                    Cancelar
                                </p>
                            </Button>
                            {view && selectedTicket && canUserRespondToTicket(selectedTicket, currentUserEmail || '') && <Button
                                onClick={handleSubmitResponse}
                                disabled={isSubmitting || !responseText.trim()}
                                className="min-w-[120px] bg-[#00B8DB]">
                                {isSubmitting ? (
                                    <div className="flex items-center">
                                        <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                                        Enviando...
                                    </div>
                                ) : (
                                    <div className="flex items-center">
                                        <Send className="h-4 w-4 mr-2 dark:text-white" />
                                        <p className='dark:text-white font-bold'>
                                            Enviar Resposta
                                        </p>
                                    </div>
                                )}
                            </Button>}
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
