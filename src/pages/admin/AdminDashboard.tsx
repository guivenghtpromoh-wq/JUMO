import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate } from '../../lib/format.ts';
import { listCategories, listProducts } from '../../services/firestoreService.ts';
import { Button, Skeleton } from '../../components/ui/Primitives.tsx';
import type { Category, Product } from '../../types/index.ts';

interface AdminDashboardProps {
  navigate: (to: string) => void;
}

const STATUS_COLORS: Record<string, string> = { Publiés: '#C8FF3D', Brouillons: '#E5B64A', Archivés: '#6E7971' };

function timestampValue(value: Product['createdAt']): number {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  return 0;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ navigate }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: 'Vue d’ensemble — Administration JUMO',
    description: 'État réel du catalogue et des produits JUMO.',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, categoryRows] = await Promise.all([
        listProducts(true, 150),
        listCategories(true),
      ]);
      setProducts(productRows);
      setCategories(categoryRows);
    } catch (loadError) {
      console.error('Admin catalogue dashboard load failed:', loadError);
      setError('Impossible de charger les données du catalogue. Vérifiez la connexion puis réessayez.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const stats = useMemo(() => {
    const published = products.filter((product) => product.status === 'published').length;
    const drafts = products.filter((product) => product.status === 'draft').length;
    const archived = products.filter((product) => product.status === 'archived').length;
    const withPhoto = products.filter((product) => Boolean(product.primaryImageUrl)).length;
    const totalStock = products.reduce((sum, product) => sum + Math.max(0, Number(product.totalStock) || 0), 0);
    return {
      total: products.length,
      published,
      drafts,
      archived,
      withPhoto,
      withoutPhoto: products.length - withPhoto,
      totalStock,
    };
  }, [products]);

  const statusData = useMemo(() => [
    { name: 'Publiés', value: stats.published },
    { name: 'Brouillons', value: stats.drafts },
    { name: 'Archivés', value: stats.archived },
  ].filter((item) => item.value > 0), [stats]);

  const imageData = useMemo(() => [
    { name: 'Avec photo principale', value: stats.withPhoto },
    { name: 'Sans photo principale', value: stats.withoutPhoto },
  ].filter((item) => item.value > 0), [stats]);

  const categoryData = useMemo(() => {
    const known = categories.map((category) => ({
      name: category.name,
      products: products.filter((product) => product.categoryId === category.id).length,
    }));
    const knownIds = new Set(categories.map((category) => category.id));
    const unassigned = products.filter((product) => !knownIds.has(product.categoryId));
    if (unassigned.length > 0) known.push({ name: 'Autres / sans catégorie', products: unassigned.length });
    return known.filter((item) => item.products > 0).sort((a, b) => b.products - a.products).slice(0, 8);
  }, [categories, products]);

  const recentProducts = useMemo(
    () => [...products].sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt)).slice(0, 6),
    [products],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-32 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Produits au catalogue', value: stats.total, note: 'Produits chargés, tous statuts' },
    { label: 'Produits publiés', value: stats.published, note: 'Visibles sur le site public' },
    { label: 'À compléter', value: stats.drafts, note: 'Brouillons à vérifier' },
    { label: 'Stock déclaré', value: stats.totalStock, note: 'Unités selon les variantes' },
  ];

  return (
    <div className="space-y-7 sm:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">Administration JUMO</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Vue d’ensemble</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A5ABB0]">
            Suivi du catalogue, de la publication et des informations produits. Aucun chiffre de vente ou de revenu n’est estimé ici.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => navigate('/admin/produits')}>Gérer les produits</Button>
          <Button variant="secondary" onClick={() => navigate('/admin/stocks')}>Voir les stocks</Button>
        </div>
      </header>

      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E35D5B]/30 bg-[#E35D5B]/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#F5F5F5]">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => void load()}>Réessayer</Button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicateurs du catalogue">
        {kpis.map((item, index) => (
          <div key={item.label} className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#A5ABB0]">{item.label}</p>
              <span className={`h-2 w-2 rounded-full ${index === 1 ? 'bg-[#C8FF3D]' : index === 2 ? 'bg-[#E5B64A]' : 'bg-[#4BBF83]'}`} />
            </div>
            <p className="mt-3 text-3xl font-extrabold tabular-nums tracking-tight text-white">{item.value.toLocaleString('fr-HT')}</p>
            <p className="mt-1 text-xs text-[#7F8991]">{item.note}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white">État des publications</h2>
              <p className="mt-1 text-xs text-[#7F8991]">Répartition réelle des produits enregistrés.</p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#A5ABB0]">{stats.total} au total</span>
          </div>
          {statusData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-center text-sm text-[#8E989F]">Aucun produit enregistré.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={4} stroke="none">
                    {statusData.map((entry) => <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#6E7971'} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#101214', borderColor: '#343A40', color: '#F5F5F5', borderRadius: 10 }} />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 12, color: '#A5ABB0' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
          <div>
            <h2 className="text-base font-bold text-white">Produits par catégorie</h2>
            <p className="mt-1 text-xs text-[#7F8991]">Top 8 des catégories par nombre de produits.</p>
          </div>
          {categoryData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-center text-sm text-[#8E989F]">Aucune catégorie avec produit à afficher.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#343A40" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#7F8991" fontSize={11} />
                  <YAxis type="category" dataKey="name" width={112} stroke="#A5ABB0" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#101214', borderColor: '#343A40', color: '#F5F5F5', borderRadius: 10 }} />
                  <Bar dataKey="products" name="Produits" fill="#C8FF3D" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6 xl:col-span-1">
          <h2 className="text-base font-bold text-white">Couverture photo</h2>
          <p className="mt-1 text-xs text-[#7F8991]">Produits disposant d’une photo principale.</p>
          {imageData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-center text-sm text-[#8E989F]">Aucun produit à analyser.</div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={imageData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={4} stroke="none">
                      {imageData.map((entry) => <Cell key={entry.name} fill={entry.name === 'Avec photo principale' ? '#4BBF83' : '#E5B64A'} />)}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#101214', borderColor: '#343A40', color: '#F5F5F5', borderRadius: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div><p className="text-xl font-bold text-[#4BBF83] tabular-nums">{stats.withPhoto}</p><p className="text-[11px] text-[#8E989F]">Avec photo</p></div>
                <div><p className="text-xl font-bold text-[#E5B64A] tabular-nums">{stats.withoutPhoto}</p><p className="text-[11px] text-[#8E989F]">Sans photo</p></div>
              </div>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">Produits récemment ajoutés</h2>
              <p className="mt-1 text-xs text-[#7F8991]">Les dernières fiches enregistrées dans le catalogue.</p>
            </div>
            <button type="button" onClick={() => navigate('/admin/produits')} className="shrink-0 text-xs font-semibold text-[#C8FF3D] hover:underline">Tout voir</button>
          </div>
          {recentProducts.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-center text-sm text-[#8E989F]">Aucun produit enregistré. Ajoutez la première fiche pour commencer.</div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {recentProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{product.name}</p>
                    <p className="mt-1 text-xs text-[#7F8991]">{product.categoryName || 'Sans catégorie'} · {product.createdAt ? formatDate(product.createdAt, 'fr', true) : 'Date non renseignée'}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${product.status === 'published' ? 'bg-[#4BBF83]/10 text-[#4BBF83]' : product.status === 'draft' ? 'bg-[#E5B64A]/10 text-[#E5B64A]' : 'bg-white/10 text-[#A5ABB0]'}`}>
                    {product.status === 'published' ? 'Publié' : product.status === 'draft' ? 'Brouillon' : 'Archivé'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
