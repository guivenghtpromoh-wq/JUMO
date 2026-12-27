import React, { useEffect, useState } from 'react';
import { DeleteIcon, StarIcon } from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { couponSchema } from '../../lib/validation.ts';
import {
  deleteCoupon,
  deleteReview,
  initializeJumoCatalog,
  listAllOrders,
  listAllReviews,
  listAllUsers,
  listAuditLogs,
  listContactMessages,
  listCoupons,
  listShippingMethods,
  moderateReview,
  saveCoupon,
  saveShippingMethod,
  saveStoreSettings,
} from '../../services/firestoreService.ts';
import { Button, Input, Select, useToast } from '../../components/ui/Primitives.tsx';
import type {
  AuditLog,
  ContactMessage,
  Coupon,
  Currency,
  Language,
  Order,
  PaymentProviderStatus,
  Review,
  ShippingMethod,
  UserProfile,
} from '../../types/index.ts';

// ---------- Customers ----------
export const AdminCustomers: React.FC = () => {
  const { currency, language } = useStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');

  useSeo({ title: 'Clients Admin — JUMO', description: 'Liste des comptes clients.' });

  useEffect(() => {
    void Promise.all([listAllUsers(150), listAllOrders(200)])
      .then(([u, o]) => {
        setUsers(u);
        setOrders(o);
      })
      .catch(console.error);
  }, []);

  const filtered = users.filter((u) => u.displayName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Clients</h1>
          <p className="text-sm text-[#A5ABB0] mt-1">
            Données personnelles cloisonnées conformément à la politique de confidentialité.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un client..." />
        </div>
      </div>

      <div className="bg-[#202429] border border-[#343A40] rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-[#343A40] text-xs text-[#A5ABB0]">
              <th className="py-3 px-4 font-medium">Nom</th>
              <th className="py-3 px-3 font-medium">Rôle</th>
              <th className="py-3 px-3 font-medium">Statut</th>
              <th className="py-3 px-3 font-medium text-right">Commandes</th>
              <th className="py-3 px-4 font-medium text-right">Volume</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const uOrders = orders.filter((o) => o.userId === u.uid);
              const vol = uOrders.reduce((s, o) => s + o.totalCents, 0);
              return (
                <tr key={u.uid} className="border-b border-[#343A40]/60 last:border-b-0">
                  <td className="py-3 px-4 font-medium text-[#F5F5F5]">{u.displayName}</td>
                  <td className="py-3 px-3 text-xs text-[#A5ABB0]">{u.role}</td>
                  <td className="py-3 px-3 text-xs text-[#38B879]">{u.accountStatus}</td>
                  <td className="py-3 px-3 text-right tabular-nums">{uOrders.length}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatMoney(vol, currency, language)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------- Promotions & Reviews ----------
export const AdminPromotions: React.FC = () => {
  const { currency, language } = useStore();
  const toast = useToast();

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percent' as 'percent' | 'fixed_cents',
    value: '10',
    minSubtotalEur: '0',
    maxUses: '100',
    isActive: true,
    expiresAt: '',
  });

  useSeo({ title: 'Promotions & Avis Admin — JUMO', description: 'Codes de réduction, avis et messages.' });

  const load = async () => {
    const [c, r, m] = await Promise.all([listCoupons(), listAllReviews(100), listContactMessages(50)]);
    setCoupons(c);
    setReviews(r);
    setMessages(m);
  };

  useEffect(() => {
    void load().catch(console.error);
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = {
      code: form.code.toUpperCase(),
      discountType: form.discountType,
      value: form.discountType === 'percent' ? Math.round(Number(form.value)) : Math.round(Number(form.value) * 100),
      minSubtotalCents: Math.round(Number(form.minSubtotalEur) * 100),
      maxUses: Math.round(Number(form.maxUses)),
      isActive: form.isActive,
      expiresAt: form.expiresAt || undefined,
    };
    const parsed = couponSchema.safeParse(raw);
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Code invalide.', 'error');
      return;
    }
    try {
      await saveCoupon({ ...parsed.data, usedCount: 0 }, true);
      setForm({ ...form, code: '', expiresAt: '' });
      await load();
      toast.push('Code promo créé.', 'success');
    } catch {
      toast.push('Erreur lors de la création.', 'error');
    }
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Promotions & codes de réduction</h1>
        <form onSubmit={handleCreateCoupon} className="bg-[#202429] border border-[#343A40] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="JUMO10" required />
          <Select label="Type" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as 'percent' | 'fixed_cents' })}>
            <option value="percent">Pourcentage (%)</option>
            <option value="fixed_cents">Montant fixe ({currency})</option>
          </Select>
          <Input label="Valeur" type="number" min="1" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
          <Input label="Minimum" type="number" min="0" value={form.minSubtotalEur} onChange={(e) => setForm({ ...form, minSubtotalEur: e.target.value })} />
          <Input label="Limite usages" type="number" min="0" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
          <Button type="submit">Créer le code</Button>
        </form>

        <div className="space-y-2">
          {coupons.map((c) => (
            <div key={c.code} className="bg-[#202429] border border-[#343A40] rounded-md px-4 py-3 flex items-center justify-between gap-4 text-sm">
              <div>
                <span className="font-bold text-[#C8FF3D]">{c.code}</span>
                <span className="text-[#A5ABB0] ml-3 tabular-nums">
                  {c.discountType === 'percent' ? `-${c.value}%` : `-${formatMoney(c.value, currency, language)}`} · {c.usedCount}/{c.maxUses} utilisés
                </span>
              </div>
              <button
                type="button"
                aria-label="Supprimer le code"
                onClick={async () => {
                  await deleteCoupon(c.code);
                  setCoupons((prev) => prev.filter((x) => x.code !== c.code));
                }}
                className="text-[#A5ABB0] hover:text-[#E35D5B] cursor-pointer"
              >
                <DeleteIcon size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F5F5F5]">Modération des avis ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Aucun avis reçu pour le moment.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex text-[#C8FF3D]">
                      {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} size={13} active={n <= r.rating} />)}
                    </span>
                    <span className="text-sm font-semibold text-[#F5F5F5]">{r.title}</span>
                    <span className={`text-xs ${r.approved ? 'text-[#38B879]' : 'text-[#E5B85B]'}`}>
                      {r.approved ? 'Approuvé' : 'En attente'}
                    </span>
                  </div>
                  <p className="text-sm text-[#A5ABB0]">{r.comment}</p>
                  <div className="text-xs text-[#A5ABB0]">{r.authorName} · {formatDate(r.createdAt, language)}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await moderateReview(r.id, r.productId, !r.approved);
                      await load();
                    }}
                  >
                    {r.approved ? 'Masquer' : 'Approuver'}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      await deleteReview(r.id);
                      await load();
                    }}
                  >
                    Supprimer
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F5F5F5]">Messages de contact ({messages.length})</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Aucun message reçu.</p>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-5 space-y-1.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-[#F5F5F5]">{m.subject}</span>
                  <span className="text-xs text-[#A5ABB0]">{formatDate(m.createdAt, language, true)}</span>
                </div>
                <div className="text-xs text-[#C8FF3D]">{m.name} · {m.email}</div>
                <p className="text-[#A5ABB0]">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ---------- Settings, Shipping, Payments, Audit Logs ----------
export const AdminSettings: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { settings, language, refreshSettings, refreshCatalog } = useStore();
  const toast = useToast();

  const [form, setForm] = useState({
    storeName: settings.storeName || 'JUMO',
    tagline: settings.tagline || 'Fuel Your Potential.',
    announcementText: settings.announcementText || '',
    announcementEnabled: settings.announcementEnabled ?? true,
    currency: (settings.currency || 'EUR') as Currency,
    defaultLanguage: (settings.defaultLanguage || 'fr') as Language,
    supportEmail: settings.supportEmail || '',
    taxRatePercent: String(settings.taxRatePercent ?? 20),
  });
  const [shipping, setShipping] = useState<ShippingMethod[]>([]);
  const [providers, setProviders] = useState<PaymentProviderStatus[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useSeo({ title: 'Paramètres Admin — JUMO', description: 'Configuration de la boutique, livraisons, paiements et logs.' });

  const load = async () => {
    const [ships, audit] = await Promise.all([listShippingMethods(true), listAuditLogs(40)]);
    setShipping(ships);
    setLogs(audit);
    fetch('/api/payments/providers')
      .then((r) => r.json())
      .then((d) => Array.isArray(d.providers) && setProviders(d.providers))
      .catch(() => {});
  };

  useEffect(() => {
    void load().catch(console.error);
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreSettings({
        storeName: form.storeName,
        tagline: form.tagline,
        announcementText: form.announcementText,
        announcementEnabled: form.announcementEnabled,
        currency: form.currency,
        defaultLanguage: form.defaultLanguage,
        supportEmail: form.supportEmail,
        taxRatePercent: Number(form.taxRatePercent) || 0,
        catalogSeeded: settings.catalogSeeded,
      });
      await refreshSettings();
      toast.push('Paramètres enregistrés.', 'success');
    } catch {
      toast.push('Erreur de sauvegarde.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await initializeJumoCatalog(firebaseUser.uid, firebaseUser.email || undefined);
      await Promise.all([refreshCatalog(), refreshSettings(), load()]);
      toast.push('Catalogue de départ JUMO créé avec succès.', 'success');
    } catch (err) {
      console.error(err);
      toast.push('Échec de l’initialisation.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Paramètres de la boutique</h1>
          <p className="text-sm text-[#A5ABB0] mt-1">Devise, langue, annonce, livraisons et état des paiements serveur.</p>
        </div>
        <Button variant="secondary" loading={seeding} onClick={handleSeed}>
          Initialiser le catalogue JUMO
        </Button>
      </div>

      <form onSubmit={handleSaveSettings} className="bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4 max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Nom de marque" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} required />
          <Input label="Signature" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </div>
        <Input label="Bannière d’annonce" value={form.announcementText} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select label="Devise" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as Currency })}>
            <option value="EUR">EUR (€)</option>
            <option value="USD">USD ($)</option>
            <option value="CAD">CAD ($)</option>
            <option value="HTG">HTG (G)</option>
          </Select>
          <Select label="Langue par défaut" value={form.defaultLanguage} onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value as Language })}>
            <option value="fr">Français</option>
            <option value="en">English</option>
          </Select>
          <Input label="TVA (%)" type="number" step="0.1" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })} />
        </div>
        <Input label="E-mail de support" type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={form.announcementEnabled} onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })} className="accent-[#C8FF3D]" />
          Afficher la bannière d’annonce
        </label>
        <Button type="submit" loading={saving}>Enregistrer les paramètres</Button>
      </form>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F5F5F5]">Méthodes de livraison</h2>
        <div className="space-y-3">
          {shipping.map((m) => (
            <div key={m.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <div className="font-semibold text-[#F5F5F5]">{m.name}</div>
                <div className="text-xs text-[#A5ABB0]">{m.delayLabel} · {formatMoney(m.priceCents, form.currency, language)}</div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await saveShippingMethod(m.id, { ...m, isActive: !m.isActive });
                  await load();
                }}
              >
                {m.isActive ? 'Désactiver' : 'Activer'}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F5F5F5]">Prestataires de paiement (vérification serveur)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => (
            <div key={p.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F5F5F5]">{p.label}</span>
                <span className={`text-xs font-medium ${p.configured ? 'text-[#38B879]' : 'text-[#A5ABB0]'}`}>
                  {p.configured ? 'Actif' : 'Non configuré'}
                </span>
              </div>
              <p className="text-xs text-[#A5ABB0]">{p.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#F5F5F5]">Journal d’activité</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Aucune action enregistrée.</p>
        ) : (
          <div className="bg-[#202429] border border-[#343A40] rounded-lg p-4 space-y-2 text-xs">
            {logs.map((l) => (
              <div key={l.id} className="flex justify-between gap-4 pb-2 border-b border-[#343A40]/50 last:border-b-0">
                <span><strong className="text-[#F5F5F5]">{l.action}</strong> — {l.details || l.targetId}</span>
                <span className="text-[#A5ABB0] whitespace-nowrap">{formatDate(l.createdAt, language, true)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
