import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, formatMoney, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../lib/format.ts';
import { listAllOrders, listOrderHistory, updateOrderStatus } from '../../services/firestoreService.ts';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui/Primitives.tsx';
import type { Order, OrderHistoryEvent, OrderStatus, PaymentStatus } from '../../types/index.ts';

export const AdminOrders: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { language } = useStore();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [history, setHistory] = useState<OrderHistoryEvent[]>([]);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('pending_payment');
  const [nextPayment, setNextPayment] = useState<PaymentStatus>('unpaid');
  const [tracking, setTracking] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useSeo({ title: 'Commandes Admin — JUMO', description: 'Gestion des statuts de commandes et historique.' });

  const load = async () => {
    try {
      const list = await listAllOrders(150);
      setOrders(list);
    } catch {
      toast.push('Erreur de chargement des commandes.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openOrder = async (o: Order) => {
    setSelected(o);
    setNextStatus(o.status);
    setNextPayment(o.paymentStatus);
    setTracking(o.trackingNumber || '');
    setNote('');
    const hist = await listOrderHistory(o.id);
    setHistory(hist);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !firebaseUser) return;
    setSaving(true);
    try {
      await updateOrderStatus({
        orderId: selected.id,
        status: nextStatus,
        paymentStatus: nextPayment,
        trackingNumber: tracking.trim() || undefined,
        note: note.trim() || `Statut mis à jour : ${ORDER_STATUS_LABELS[nextStatus].fr}.`,
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || undefined,
      });
      await load();
      const hist = await listOrderHistory(selected.id);
      setHistory(hist);
      setSelected({ ...selected, status: nextStatus, paymentStatus: nextPayment, trackingNumber: tracking.trim() || undefined });
      setNote('');
      toast.push('Commande mise à jour et historisée.', 'success');
    } catch {
      toast.push('Erreur lors de la mise à jour.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filtered = filterStatus ? orders.filter((o) => o.status === filterStatus) : orders;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Commandes</h1>
          <p className="text-sm text-[#A5ABB0] mt-1">Chaque modification de statut est consignée dans un historique immuable.</p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-11 rounded-md bg-[#202429] border border-[#343A40] px-3 text-sm text-[#F5F5F5]"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v.fr}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#202429] border border-[#343A40] rounded-lg p-10 text-center text-sm text-[#A5ABB0]">
          Aucune commande trouvée.
        </div>
      ) : (
        <div className="bg-[#202429] border border-[#343A40] rounded-lg overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#343A40] text-xs text-[#A5ABB0]">
                <th className="py-3 px-4 font-medium">Référence</th>
                <th className="py-3 px-3 font-medium">Client</th>
                <th className="py-3 px-3 font-medium">Statut</th>
                <th className="py-3 px-3 font-medium">Paiement</th>
                <th className="py-3 px-3 font-medium">Date</th>
                <th className="py-3 px-3 font-medium text-right">Total</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const st = ORDER_STATUS_LABELS[o.status] || { fr: o.status, en: o.status, tone: '' };
                return (
                  <tr key={o.id} className="border-b border-[#343A40]/60 last:border-b-0">
                    <td className="py-3 px-4 font-semibold tabular-nums">{o.orderNumber}</td>
                    <td className="py-3 px-3 text-[#A5ABB0]">{o.customerName}</td>
                    <td className={`py-3 px-3 text-xs font-medium ${st.tone}`}>{st[language]}</td>
                    <td className="py-3 px-3 text-xs text-[#A5ABB0]">{PAYMENT_STATUS_LABELS[o.paymentStatus]?.[language]}</td>
                    <td className="py-3 px-3 text-xs text-[#A5ABB0] tabular-nums">{formatDate(o.createdAt, language)}</td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      {formatMoney(o.totalCents, o.currency, language)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="secondary" size="sm" onClick={() => void openOrder(o)}>Gérer</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Commande ${selected.orderNumber}` : ''}
        maxWidthClass="max-w-3xl"
      >
        {selected && (
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#101214] border border-[#343A40] rounded-md p-4">
              <div>
                <div className="text-xs text-[#A5ABB0]">Client</div>
                <div className="font-semibold text-[#F5F5F5] mt-0.5">{selected.customerName}</div>
                <div className="text-xs text-[#A5ABB0]">{selected.customerEmail} · {selected.customerPhone}</div>
              </div>
              <div>
                <div className="text-xs text-[#A5ABB0]">Livraison</div>
                <div className="text-xs text-[#F5F5F5] mt-0.5">
                  {selected.shippingAddress.line1}, {selected.shippingAddress.postalCode} {selected.shippingAddress.city}, {selected.shippingAddress.country}
                </div>
                <div className="text-xs text-[#A5ABB0]">{selected.shippingMethodName}</div>
              </div>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select label="Statut commande" value={nextStatus} onChange={(e) => setNextStatus(e.target.value as OrderStatus)}>
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v.fr}</option>
                  ))}
                </Select>
                <Select label="Statut paiement" value={nextPayment} onChange={(e) => setNextPayment(e.target.value as PaymentStatus)}>
                  {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v.fr}</option>
                  ))}
                </Select>
                <Input label="Numéro de suivi" value={tracking} onChange={(e) => setTracking(e.target.value)} />
              </div>
              <Textarea label="Note interne / client" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. Paiement vérifié, colis déposé chez le transporteur." />
              <Button type="submit" loading={saving}>Enregistrer la mise à jour</Button>
            </form>

            <div className="border-t border-[#343A40] pt-4">
              <h4 className="font-semibold text-[#F5F5F5] mb-3">Historique immuable</h4>
              <ul className="space-y-2 text-xs">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between gap-4 pb-2 border-b border-[#343A40]/50">
                    <span><strong className="text-[#F5F5F5]">{ORDER_STATUS_LABELS[h.status as OrderStatus]?.fr || h.status}</strong> — {h.note}</span>
                    <span className="text-[#A5ABB0] whitespace-nowrap">{formatDate(h.createdAt, language, true)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
