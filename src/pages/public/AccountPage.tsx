import React, { useEffect, useState } from 'react';
import { DeleteIcon, LogOutIcon, OrdersIcon, UserIcon } from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, formatMoney, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../lib/format.ts';
import { addressSchema } from '../../lib/validation.ts';
import {
  deleteAddress,
  getUserPrivateInfo,
  listAddresses,
  listOrderHistory,
  listUserOrders,
  saveAddress,
  saveUserPrivateInfo,
} from '../../services/firestoreService.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import { Button, Input, Modal, useToast } from '../../components/ui/Primitives.tsx';
import type { Address, Order, OrderHistoryEvent } from '../../types/index.ts';

interface AccountPageProps {
  navigate: (to: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ navigate }) => {
  const { firebaseUser, profile, authReady, isAdmin, signIn, signOut } = useAuth();
  const { products, currency, language } = useStore();
  const { wishlistIds } = useCart();
  const toast = useToast();

  const [tab, setTab] = useState<'orders' | 'profile' | 'addresses' | 'wishlist'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [phone, setPhone] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryEvent[]>([]);

  const [addrForm, setAddrForm] = useState({
    label: 'Domicile',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    postalCode: '',
    country: 'France',
    isDefault: true,
  });

  useSeo({
    title: 'Mon compte — JUMO',
    description: 'Gérez votre profil client, vos adresses, vos favoris et suivez vos commandes JUMO.',
  });

  useEffect(() => {
    if (!firebaseUser) return;
    void Promise.all([
      listUserOrders(firebaseUser.uid).then(setOrders),
      listAddresses(firebaseUser.uid).then(setAddresses),
      getUserPrivateInfo(firebaseUser.uid).then((info) => {
        if (info?.phone) setPhone(info.phone);
      }),
    ]).catch((err) => console.error('Account load error:', err));
  }, [firebaseUser]);

  const openOrder = async (order: Order) => {
    setSelectedOrder(order);
    try {
      const hist = await listOrderHistory(order.id);
      setOrderHistory(hist);
    } catch {
      setOrderHistory([]);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 py-20 text-center text-sm text-[#A5ABB0]">
        Chargement de votre session...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-[#202429] border border-[#343A40] rounded-lg p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-md bg-[#101214] text-[#C8FF3D] mx-auto flex items-center justify-center">
            <UserIcon size={24} />
          </div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Espace client JUMO</h1>
          <p className="text-sm text-[#A5ABB0] leading-relaxed">
            Connectez-vous pour accéder à vos commandes, suivre vos livraisons, gérer vos adresses et retrouver vos favoris.
          </p>
          <Button size="lg" className="w-full" onClick={() => void signIn()}>
            Continuer avec Google
          </Button>
          <p className="text-xs text-[#A5ABB0]">
            L’authentification utilise Google Sign-In via Firebase.
          </p>
        </div>
      </div>
    );
  }

  const wishProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPhone(true);
    try {
      await saveUserPrivateInfo(firebaseUser.uid, { email: firebaseUser.email || '', phone: phone.trim() });
      toast.push('Coordonnées enregistrées.', 'success');
    } catch {
      toast.push('Erreur lors de la sauvegarde.', 'error');
    } finally {
      setSavingPhone(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = addressSchema.safeParse(addrForm);
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Adresse invalide.', 'error');
      return;
    }
    try {
      await saveAddress(firebaseUser.uid, null, parsed.data);
      const next = await listAddresses(firebaseUser.uid);
      setAddresses(next);
      setAddrForm({ label: 'Domicile', fullName: '', phone: '', line1: '', line2: '', city: '', postalCode: '', country: 'France', isDefault: false });
      toast.push('Adresse ajoutée.', 'success');
    } catch {
      toast.push('Impossible d’enregistrer cette adresse.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await deleteAddress(firebaseUser.uid, id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    toast.push('Adresse supprimée.', 'success');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#343A40] mb-8">
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5]">
            {profile?.displayName || firebaseUser.displayName || 'Mon compte'}
          </h1>
          <p className="text-sm text-[#A5ABB0]">{firebaseUser.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Button variant="primary" size="sm" onClick={() => navigate('/admin')}>
              Administration
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => void signOut()}>
            <LogOutIcon size={16} />
            Déconnexion
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { id: 'orders', label: `Commandes (${orders.length})` },
          { id: 'profile', label: 'Profil' },
          { id: 'addresses', label: `Adresses (${addresses.length})` },
          { id: 'wishlist', label: `Favoris (${wishProducts.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`h-10 px-4 rounded-md text-sm font-medium cursor-pointer transition-colors ${
              tab === t.id ? 'bg-[#C8FF3D] text-[#101214]' : 'bg-[#202429] text-[#A5ABB0] hover:text-[#F5F5F5]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#202429] border border-[#343A40] rounded-lg p-10 text-center space-y-3">
              <OrdersIcon size={28} className="mx-auto text-[#A5ABB0]" />
              <p className="text-sm text-[#A5ABB0]">Vous n’avez pas encore passé de commande.</p>
              <Button variant="secondary" onClick={() => navigate('/catalogue')}>
                Parcourir la boutique
              </Button>
            </div>
          ) : (
            orders.map((o) => {
              const st = ORDER_STATUS_LABELS[o.status] || { fr: o.status, en: o.status, tone: 'text-[#F5F5F5]' };
              return (
                <div
                  key={o.id}
                  className="bg-[#202429] border border-[#343A40] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-bold text-[#F5F5F5] tabular-nums">{o.orderNumber}</span>
                      <span className="text-[#A5ABB0]">·</span>
                      <span className={st.tone}>{st[language]}</span>
                    </div>
                    <div className="text-xs text-[#A5ABB0] tabular-nums">
                      {formatDate(o.createdAt, language, true)} · {o.items.length} article{o.items.length > 1 ? 's' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-base font-bold text-[#F5F5F5] tabular-nums">
                      {formatMoney(o.totalCents, o.currency, language)}
                    </span>
                    <Button variant="secondary" size="sm" onClick={() => void openOrder(o)}>
                      Détails
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSavePhone} className="max-w-lg bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4">
          <h2 className="text-base font-bold text-[#F5F5F5]">Coordonnées privées</h2>
          <Input label="Nom affiché" value={profile?.displayName || firebaseUser.displayName || ''} disabled />
          <Input label="Adresse e-mail" value={firebaseUser.email || ''} disabled />
          <Input label="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+33 6 00 00 00 00" />
          <Button type="submit" loading={savingPhone}>Enregistrer</Button>
        </form>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-3">
            {addresses.length === 0 ? (
              <p className="text-sm text-[#A5ABB0]">Aucune adresse enregistrée.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-4 flex justify-between gap-4">
                  <div className="text-sm">
                    <div className="font-semibold text-[#F5F5F5]">{a.label} — {a.fullName}</div>
                    <div className="text-[#A5ABB0] mt-1">
                      {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.postalCode} {a.city}, {a.country}
                    </div>
                    <div className="text-xs text-[#A5ABB0] mt-1">{a.phone}</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Supprimer l’adresse"
                    onClick={() => void handleDeleteAddress(a.id)}
                    className="w-9 h-9 text-[#A5ABB0] hover:text-[#E35D5B] cursor-pointer"
                  >
                    <DeleteIcon size={17} />
                  </button>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAddAddress} className="lg:col-span-6 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-3">
            <h2 className="text-base font-bold text-[#F5F5F5]">Ajouter une adresse</h2>
            <Input label="Libellé" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} required />
            <Input label="Nom complet" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} required />
            <Input label="Téléphone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} required />
            <Input label="Adresse" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} required />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Ville" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} required />
              <Input label="Code postal" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} />
            </div>
            <Input label="Pays" value={addrForm.country} onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })} required />
            <Button type="submit">Enregistrer l’adresse</Button>
          </form>
        </div>
      )}

      {tab === 'wishlist' && (
        wishProducts.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Vous n’avez aucun favori enregistré.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {wishProducts.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={(slug) => navigate(`/produit/${slug}`)} />
            ))}
          </div>
        )
      )}

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Commande ${selectedOrder.orderNumber}` : ''}
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-3 text-xs text-[#A5ABB0]">
              <span>Statut : <strong className="text-[#F5F5F5]">{ORDER_STATUS_LABELS[selectedOrder.status]?.[language]}</strong></span>
              <span>·</span>
              <span>Paiement : <strong className="text-[#F5F5F5]">{PAYMENT_STATUS_LABELS[selectedOrder.paymentStatus]?.[language]}</strong></span>
              {selectedOrder.trackingNumber && (
                <>
                  <span>·</span>
                  <span>Suivi : <strong className="text-[#C8FF3D]">{selectedOrder.trackingNumber}</strong></span>
                </>
              )}
            </div>
            <div className="border-t border-[#343A40] pt-4 space-y-2">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="text-[#F5F5F5]">
                    {item.quantity} × {item.productName} — {item.formatLabel} / {item.flavorLabel}
                  </span>
                  <span className="tabular-nums text-[#F5F5F5]">
                    {formatMoney(item.unitPriceCents * item.quantity, selectedOrder.currency, language)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-3 border-t border-[#343A40] font-bold">
                <span>Total</span>
                <span className="text-[#C8FF3D] tabular-nums">
                  {formatMoney(selectedOrder.totalCents, selectedOrder.currency, language)}
                </span>
              </div>
            </div>
            <div className="border-t border-[#343A40] pt-4">
              <h4 className="font-semibold text-[#F5F5F5] mb-3">Historique de suivi</h4>
              <ul className="space-y-2.5 text-xs">
                {orderHistory.map((ev) => (
                  <li key={ev.id} className="flex justify-between gap-3 pb-2 border-b border-[#343A40]/50">
                    <div>
                      <span className="text-[#F5F5F5] font-medium">{ev.note}</span>
                    </div>
                    <span className="text-[#A5ABB0] whitespace-nowrap">{formatDate(ev.createdAt, language, true)}</span>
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
