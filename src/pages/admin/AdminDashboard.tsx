import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, formatMoney, ORDER_STATUS_LABELS } from '../../lib/format.ts';
import {
  initializeJumoCatalog,
  listAllOrders,
  listAllUsers,
  listProducts,
  listProductVariants,
} from '../../services/firestoreService.ts';
import { Button, Skeleton, useToast } from '../../components/ui/Primitives.tsx';
import type { Order, Product, ProductVariant, UserProfile } from '../../types/index.ts';

interface AdminDashboardProps {
  navigate: (to: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ navigate }) => {
  const { firebaseUser } = useAuth();
  const { currency, language, refreshCatalog, refreshSettings } = useStore();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<{ productName: string; variant: ProductVariant }[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  useSeo({ title: 'Tableau de bord Admin — JUMO', description: 'Statistiques réelles de la boutique JUMO.' });

  const load = async () => {
    setLoading(true);
    try {
      const [ords, users, prods] = await Promise.all([
        listAllOrders(200),
        listAllUsers(200),
        listProducts(true, 150),
      ]);
      setOrders(ords);
      setCustomers(users);
      setProducts(prods);

      const alerts: { productName: string; variant: ProductVariant }[] = [];
      for (const p of prods.slice(0, 25)) {
        const vars = await listProductVariants(p.id);
        for (const v of vars) {
          if (v.stockQuantity <= v.lowStockThreshold) {
            alerts.push({ productName: p.name, variant: v });
          }
        }
      }
      setLowStockAlerts(alerts);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      toast.push('Erreur de chargement des statistiques.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'paid' || o.status === 'delivered'),
    [orders],
  );

  const revenueCents = useMemo(
    () => paidOrders.reduce((s, o) => s + o.totalCents, 0),
    [paidOrders],
  );

  const avgOrderCents = paidOrders.length > 0 ? Math.round(revenueCents / paidOrders.length) : 0;

  // Real revenue grouped by date (last 14 days present or empty state)
  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      const d = o.createdAt?.toDate ? o.createdAt.toDate() : null;
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + o.totalCents / 100);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([day, total]) => ({ day: day.slice(5), total: Number(total.toFixed(2)) }));
  }, [orders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revCents: number }>();
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      for (const item of o.items) {
        const cur = map.get(item.productId) || { name: item.productName, qty: 0, revCents: 0 };
        cur.qty += item.quantity;
        cur.revCents += item.unitPriceCents * item.quantity;
        map.set(item.productId, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [orders]);

  const handleInitCatalog = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await initializeJumoCatalog(firebaseUser.uid, firebaseUser.email || undefined);
      await Promise.all([refreshCatalog(), refreshSettings(), load()]);
      toast.push('Catalogue JUMO initialisé avec succès.', 'success');
    } catch (err) {
      console.error(err);
      toast.push('Échec de l’initialisation du catalogue.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5]">Tableau de bord</h1>
          <p className="text-sm text-[#A5ABB0] mt-1">
            Toutes les mesures proviennent en direct de la base Firestore.
          </p>
        </div>
        {products.length === 0 && (
          <Button loading={seeding} onClick={handleInitCatalog}>
            Initialiser le catalogue JUMO
          </Button>
        )}
      </div>

      {/* Real KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Chiffre d’affaires encaissé', value: formatMoney(revenueCents, currency, language), note: `${paidOrders.length} commande(s) payée(s)` },
          { label: 'Commandes totales', value: String(orders.length), note: `${orders.filter((o) => o.status === 'pending_payment').length} en attente` },
          { label: 'Clients enregistrés', value: String(customers.length), note: 'Comptes vérifiés' },
          { label: 'Panier moyen (encaissé)', value: formatMoney(avgOrderCents, currency, language), note: `${products.length} produit(s) au catalogue` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#202429] border border-[#343A40] rounded-lg p-5">
            <div className="text-xs text-[#A5ABB0]">{kpi.label}</div>
            <div className="text-2xl font-bold text-[#F5F5F5] mt-2 tabular-nums">{kpi.value}</div>
            <div className="text-xs text-[#A5ABB0] mt-1">{kpi.note}</div>
          </div>
        ))}
      </div>

      {/* Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#202429] border border-[#343A40] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#F5F5F5] mb-4">Évolution des commandes ({currency})</h2>
          {chartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-[#A5ABB0] border border-dashed border-[#343A40] rounded-md">
              Aucune vente enregistrée pour le moment. Les données apparaîtront dès la première commande réelle.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#343A40" vertical={false} />
                  <XAxis dataKey="day" stroke="#A5ABB0" fontSize={12} />
                  <YAxis stroke="#A5ABB0" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101214',
                      borderColor: '#343A40',
                      color: '#F5F5F5',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" fill="#C8FF3D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#F5F5F5]">Alertes de stock</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/stocks')}
              className="text-xs text-[#C8FF3D] hover:underline cursor-pointer"
            >
              Gérer
            </button>
          </div>
          {lowStockAlerts.length === 0 ? (
            <p className="text-sm text-[#A5ABB0]">Aucune variante sous le seuil d’alerte.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {lowStockAlerts.slice(0, 6).map((a) => (
                <li key={a.variant.id} className="flex items-center justify-between gap-2 pb-2 border-b border-[#343A40]/60">
                  <div className="min-w-0">
                    <div className="text-[#F5F5F5] font-medium truncate">{a.productName}</div>
                    <div className="text-xs text-[#A5ABB0] truncate">
                      {a.variant.formatLabel} · {a.variant.flavorLabel}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#E35D5B] tabular-nums shrink-0">
                    {a.variant.stockQuantity} rest.
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Orders + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#202429] border border-[#343A40] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#F5F5F5]">Commandes récentes</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/commandes')}
              className="text-xs text-[#C8FF3D] hover:underline cursor-pointer"
            >
              Voir toutes
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-[#A5ABB0]">Aucune commande enregistrée.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="border-b border-[#343A40] text-xs text-[#A5ABB0]">
                    <th className="py-2 pr-3 font-medium">Référence</th>
                    <th className="py-2 px-3 font-medium">Client</th>
                    <th className="py-2 px-3 font-medium">Statut</th>
                    <th className="py-2 px-3 font-medium">Date</th>
                    <th className="py-2 pl-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => {
                    const st = ORDER_STATUS_LABELS[o.status] || { fr: o.status, en: o.status, tone: '' };
                    return (
                      <tr key={o.id} className="border-b border-[#343A40]/50 last:border-b-0">
                        <td className="py-3 pr-3 font-medium tabular-nums">{o.orderNumber}</td>
                        <td className="py-3 px-3 text-[#A5ABB0]">{o.customerName}</td>
                        <td className={`py-3 px-3 text-xs font-medium ${st.tone}`}>{st[language]}</td>
                        <td className="py-3 px-3 text-xs text-[#A5ABB0] tabular-nums">{formatDate(o.createdAt, language)}</td>
                        <td className="py-3 pl-3 text-right font-semibold tabular-nums">
                          {formatMoney(o.totalCents, o.currency, language)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#202429] border border-[#343A40] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#F5F5F5] mb-4">Produits les plus commandés</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-[#A5ABB0]">Aucune vente enregistrée.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {topProducts.map((tp) => (
                <li key={tp.name} className="flex items-center justify-between gap-3 pb-2 border-b border-[#343A40]/50">
                  <div className="min-w-0">
                    <div className="font-medium text-[#F5F5F5] truncate">{tp.name}</div>
                    <div className="text-xs text-[#A5ABB0] tabular-nums">{tp.qty} unité(s)</div>
                  </div>
                  <span className="font-semibold tabular-nums shrink-0">
                    {formatMoney(tp.revCents, currency, language)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
