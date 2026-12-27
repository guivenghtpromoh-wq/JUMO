import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { listContactMessages, updateContactMessageStatus, writeAuditLog } from '../../services/supabaseService.ts';
import { Button, Skeleton, useToast } from '../../components/ui/Primitives.tsx';
import type { ContactMessage } from '../../types/index.ts';

type MessageFilter = 'all' | ContactMessage['status'];

const STATUS_LABEL: Record<ContactMessage['status'], string> = {
  new: 'Nouveau',
  replied: 'Répondu',
  closed: 'Clôturé',
};

export const AdminContacts: React.FC = () => {
  const { supabaseUser } = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useSeo({ title: 'Messages — Administration JUMO', description: 'Gestion des messages reçus depuis le site JUMO.' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMessages(await listContactMessages(150));
    } catch (error) {
      console.error('Admin contact messages load failed:', error);
      toast.push('Impossible de charger les messages.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  const visibleMessages = useMemo(
    () => filter === 'all' ? messages : messages.filter((message) => message.status === filter),
    [filter, messages],
  );

  const changeStatus = async (message: ContactMessage, status: ContactMessage['status']) => {
    setUpdatingId(message.id);
    try {
      await updateContactMessageStatus(message.id, status);
      if (supabaseUser) {
        await writeAuditLog({
          actorUid: supabaseUser.id,
          actorEmail: supabaseUser.email || undefined,
          action: 'contact_message_status_changed',
          targetType: 'contact_message',
          targetId: message.id,
          details: status,
        });
      }
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, status } : item));
      toast.push('Statut du message mis à jour.', 'success');
    } catch (error) {
      console.error('Contact message status update failed:', error);
      toast.push('Impossible de modifier ce message.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = {
    all: messages.length,
    new: messages.filter((message) => message.status === 'new').length,
    replied: messages.filter((message) => message.status === 'replied').length,
    closed: messages.filter((message) => message.status === 'closed').length,
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">Relation client</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Messages reçus</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A5ABB0]">Consultez les demandes envoyées depuis le formulaire de contact et suivez leur traitement.</p>
        </div>
        <Button variant="secondary" onClick={() => void load()}>Actualiser</Button>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ['Tous', counts.all],
          ['Nouveaux', counts.new],
          ['Répondus', counts.replied],
          ['Clôturés', counts.closed],
        ] as const).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[#343A40] bg-[#191D21] p-4">
            <p className="text-xs text-[#8E989F]">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-white">{value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les messages">
        {([
          ['all', 'Tous'],
          ['new', 'Nouveaux'],
          ['replied', 'Répondus'],
          ['closed', 'Clôturés'],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}
            className={`min-h-10 rounded-lg border px-4 text-sm font-semibold transition-colors ${filter === value ? 'border-[#C8FF3D] bg-[#C8FF3D] text-[#101214]' : 'border-[#343A40] bg-[#191D21] text-[#A5ABB0] hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-36 rounded-xl" />)}</div>
      ) : visibleMessages.length === 0 ? (
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] px-5 py-16 text-center">
          <h2 className="text-base font-semibold text-white">Aucun message à afficher</h2>
          <p className="mt-2 text-sm text-[#8E989F]">Les messages reçus depuis le formulaire public apparaîtront ici.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleMessages.map((message) => (
            <article key={message.id} className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white">{message.subject}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${message.status === 'new' ? 'bg-[#E5B64A]/10 text-[#E5B64A]' : message.status === 'replied' ? 'bg-[#4BBF83]/10 text-[#4BBF83]' : 'bg-white/10 text-[#A5ABB0]'}`}>{STATUS_LABEL[message.status]}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#A5ABB0]">{message.name} · <a className="text-[#C8FF3D] hover:underline" href={`mailto:${encodeURIComponent(message.email)}`}>{message.email}</a></p>
                  <p className="mt-1 text-xs text-[#7F8991]">{message.createdAt ? new Date(message.createdAt).toLocaleString('fr-HT') : 'Date non renseignée'}</p>
                </div>
                <a href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#343A40] px-4 text-sm font-semibold text-white hover:border-[#C8FF3D]">Répondre par e-mail</a>
              </div>
              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-[#D9DEE1]">{message.message}</p>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                {message.status !== 'new' && <Button size="sm" variant="secondary" disabled={updatingId === message.id} onClick={() => void changeStatus(message, 'new')}>Marquer nouveau</Button>}
                {message.status !== 'replied' && <Button size="sm" variant="secondary" disabled={updatingId === message.id} onClick={() => void changeStatus(message, 'replied')}>Marquer répondu</Button>}
                {message.status !== 'closed' && <Button size="sm" variant="ghost" disabled={updatingId === message.id} onClick={() => void changeStatus(message, 'closed')}>Clôturer</Button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
