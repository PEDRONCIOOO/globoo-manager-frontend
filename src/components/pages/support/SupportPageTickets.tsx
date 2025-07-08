'use client';
import {
    Mail,
    Calendar,
    User,
    Eye,
    Reply,
    Paperclip,
    Clock,
    Send
} from 'lucide-react';
import {
    RespostaTicket,
    Ticket,
} from '@/types/support/support.type';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { formatDate } from '@/app/pages/support/helper';
import { Textarea } from '@/components/ui/textarea';
import { enviarResposta, getTicketRespostas, updateTicket } from '@/servers/support/support.action';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export function SupportTicketList({
    tickets,
}: {
    tickets: Ticket[];
    total: number;
    currentPage: number;
    pageSize: number;
}) {

    const getStatusBadge = (status: string) => {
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

    const [viewTicket, setViewTicket] = useState<boolean>(false);

    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [responseText, setResponseText] = useState<string>('');
    const [responseSend, setResponseSend] = useState<boolean>(false);
    const [responseSendText, setResponseSendText] = useState<RespostaTicket[]>([]);
    const [responseSubject, setResponseSubject] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [view, setView] = useState<boolean>(false);

    const router = useRouter();

    const handleViewTicket = async (ticket: Ticket) => {
        responseHasText(ticket.id);
        setView(false)
        setSelectedTicket(ticket);
        setResponseSubject(`Re: ${ticket.assunto}`);
        setViewTicket(true);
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
        setIsSubmitting(true);
        try {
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

            // Depois atualiza o status do ticket
            const updateResult = await updateTicket(selectedTicket.id, {
                status: 'respondido',
                atendente: selectedTicket.atendente || ''
            });

            if (updateResult.error) {
                toast.error('Erro ao atualizar status: ' + updateResult.error);
                setIsSubmitting(false);
                return;
            }

            toast.success('Resposta enviada e ticket atualizado com sucesso!');
            handleCloseModal();
            router.refresh();
        } catch (error) {
            console.error('Erro inesperado:', error);
            toast.error('Erro inesperado ao processar resposta');
            setIsSubmitting(false);
        }
    }

    const handleAnswerTicket = async (ticket: Ticket) => {
        setView(true);
        setSelectedTicket(ticket);
        setResponseSubject(`Re: ${ticket.assunto}`);
        setViewTicket(true);

        try {
            const result = await updateTicket(ticket.id, {
                status: 'em_andamento',
                atendente: ticket.atendente || ''
            });

            if (result.error) {
                toast.error("Erro ao atualizar status: " + result.error);
                handleCloseModal();
                return;
            }

            toast.success('Ticket marcado como "Em Andamento"');
            router.refresh();
        } catch (error) {
            console.error('Erro inesperado:', error);
            toast.error("Erro inesperado ao atualizar ticket");
            handleCloseModal();
        }
    }
    useEffect(() => {
        const interval = setInterval(() => {
            router.refresh();
        }, 60000);
        return () => {
            clearInterval(interval);
        };
    }, [router]);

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
            {/* Lista de Tickets */}
            <div className="space-y-3">
                {tickets.map((ticket) => (
                    <div key={ticket.id} className="shadow-xl border border-stone-100 rounded-lg p-4 hover:bg-gray-200 dark:hover:bg-[#0E2032] transition-colors">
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
                                        <span className="text-xs text-blue-600 dark:text-blue-200">
                                            Atendente: {ticket.atendente}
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
                                    disabled={ticket.status === 'respondido' || ticket.status === 'resolvido' || ticket.status === 'fechado'}
                                    className='hover:bg-blue-400 dark:hover:bg-blue-500'>
                                    <Reply className="h-4 w-4 dark:text-white" />
                                </Button>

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
                                                <span className="text-sm dark:text-white">
                                                    Atendente: {selectedTicket.atendente}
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
                            {view && <Button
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

