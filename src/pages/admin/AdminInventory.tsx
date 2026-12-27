import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate } from '../../lib/format.ts';
import {
  adjustProductStock,
  adjustVariantStock,
  listInventoryMovements,
  listProducts,
  listProductVariants,
} from '../../services/supabaseService.ts';
import { Button, Input, Modal, Select, Skeleton, useToast } from '../../components/ui/Primitives.tsx';
import type { InventoryMovement, InventoryReason, Product, ProductVariant } from '../../types/index.ts';

interface StockRow {
  productId: string;
  productName: string;
  variant: ProductVariant;
}

const MOVEMENT_LABELS: Record<InventoryReason, string> = {
  restock: 'Réapprovisionnement',
  manual_adjustment: 'Ajustement manuel',
  order_reserved: 'Réservation de commande',
  order_cancelled: 'Annulation de commande',
  return: 'Retour',
  damaged: 'Produit endommagé',
};

export const AdminInventory: React.FC = () => {
  const { supabaseUser } = useAuth();
  const { language, refreshCatalog } = useStore();
  const toast = useToast();

  const [rows, setRows] = useState<StockRow[]>([]);
  const [standaloneProducts, setStandaloneProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [selected, setSelected] = useState<StockRow | null>(null);
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState<InventoryReason>('restock');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useSeo({ title: 'Stocks & Lots Admin — JUMO', description: 'Gestion des stocks, seuils d’alerte et mouvements.' });

  const load = async () => {
    setLoading(true);
    try {
      const [prods, movs] = await Promise.all([listProducts(true, 150), listInventoryMovements(60)]);
      const allRows: StockRow[] = [];
      for (let index = 0; index < prods.length; index += 10) {
        const batch = await Promise.all(
          prods.slice(index, index + 10).map(async (product) => ({
            product,
            variants: await listProductVariants(product.id),
          })),
        );
        for (const { product, variants } of batch) {
          for (const variant of variants) {
            allRows.push({ productId: product.id, productName: product.name, variant });
          }
        }
      }
      setRows(allRows);
      const productsWithVariants = new Set(allRows.map((row) => row.productId));
      setStandaloneProducts(prods.filter((product) => !productsWithVariants.has(product.id)));
      setMovements(movs);
    } catch {
      toast.push('Erreur de chargement des stocks.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const totalUnits = rows.filter((row) => row.variant.isAvailable).reduce((sum, row) => sum + row.variant.stockQuantity, 0) + standaloneProducts.reduce((sum, product) => sum + Math.max(0, product.totalStock), 0);
  const lowStockCount = rows.filter((row) => row.variant.isAvailable && row.variant.stockQuantity <= row.variant.lowStockThreshold).length + standaloneProducts.filter((product) => product.totalStock > 0 && product.totalStock <= 2).length;
  const outOfStockCount = rows.filter((row) => row.variant.isAvailable && row.variant.stockQuantity === 0).length + standaloneProducts.filter((product) => product.totalStock === 0).length;

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !supabaseUser) return;
    const d = Math.round(Number(delta));
    if (!Number.isFinite(d) || d === 0) {
      toast.push('Indiquez une quantité non nulle (positive ou négative).', 'error');
      return;
    }
    setSaving(true);
    try {
      await adjustVariantStock({
        productId: selected.productId,
        productName: selected.productName,
        variantId: selected.variant.id,
        sku: selected.variant.sku,
        delta: d,
        reason,
        note: note.trim() || undefined,
        actorUid: supabaseUser.id,
      });
      setSelected(null);
      setDelta('');
      setNote('');
      await Promise.all([load(), refreshCatalog()]);
      toast.push('Stock ajusté et historisé.', 'success');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Ajustement refusé.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !supabaseUser) return;
    const d = Math.round(Number(delta));
    if (!Number.isFinite(d) || d === 0) {
      toast.push('Indiquez une quantité non nulle (positive ou négative).', 'error');
      return;
    }
    setSaving(true);
    try {
      await adjustProductStock({
        productId: selectedProduct.id,
        delta: d,
        reason,
        note: note.trim() || undefined,
        actorUid: supabaseUser.id,
      });
      setSelectedProduct(null);
      setDelta('');
      setNote('');
      await Promise.all([load(), refreshCatalog()]);
      toast.push('Stock du produit ajusté et historisé.', 'success');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Ajustement refusé.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Stocks & Lots</h1>
        <p className="text-sm text-[#A5ABB0] mt-1">
          Ajustements transactionnels avec prévention de stock négatif et journalisation complète.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4"><p className="text-xs text-[#8E989F]">Unités en stock</p><p className="mt-2 text-2xl font-extrabold tabular-nums text-white">{loading ? '…' : totalUnits.toLocaleString('fr-HT')}</p></div>
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4"><p className="text-xs text-[#8E989F]">Articles à surveiller (≤ 2)</p><p className="mt-2 text-2xl font-extrabold tabular-nums text-[#E5B64A]">{loading ? '…' : lowStockCount}</p></div>
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4"><p className="text-xs text-[#8E989F]">Articles épuisés</p><p className="mt-2 text-2xl font-extrabold tabular-nums text-[#E35D5B]">{loading ? '…' : outOfStockCount}</p></div>
      </div>

      {standaloneProducts.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-white">Produits sans variantes</h2>
            <p className="mt-1 text-xs text-[#8E989F]">Stock global géré directement sur la fiche produit.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {standaloneProducts.map((product) => (
              <article key={product.id} className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="truncate text-sm font-bold text-white">{product.name}</h3>
                  <span className={product.totalStock > 0 ? 'rounded-full bg-[#4BBF83]/10 px-2.5 py-1 text-xs font-bold text-[#4BBF83]' : 'rounded-full bg-[#E35D5B]/10 px-2.5 py-1 text-xs font-bold text-[#E35D5B]'}>
                    {product.totalStock} unité{product.totalStock > 1 ? 's' : ''}
                  </span>
                </div>
                <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => { setSelectedProduct(product); setDelta(''); setNote(''); }}>
                  Ajuster le stock
                </Button>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {loading ? <Skeleton className="h-28 rounded-2xl" /> : rows.map((row) => {
          const low = row.variant.stockQuantity <= row.variant.lowStockThreshold;
          return (
            <article key={row.variant.id} className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-white">{row.productName}</h2>
                  <p className="mt-1 text-xs text-[#A5ABB0]">{row.variant.formatLabel} · {row.variant.flavorLabel}</p>
                  <p className="mt-1 text-[11px] text-[#7F8991]">SKU : {row.variant.sku}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${low ? 'bg-[#E35D5B]/10 text-[#E35D5B]' : 'bg-[#4BBF83]/10 text-[#4BBF83]'}`}>
                  {row.variant.stockQuantity} unités
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#8E989F]">
                <span>Seuil : {row.variant.lowStockThreshold}</span>
                {row.variant.batchNumber && <span>Lot : {row.variant.batchNumber}</span>}
                {row.variant.expiryDate && <span>Expire : {row.variant.expiryDate}</span>}
              </div>
              <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => { setSelected(row); setDelta(''); setNote(''); }}>Ajuster le stock</Button>
            </article>
          );
        })}
        {!loading && rows.length === 0 && <p className="rounded-xl border border-[#343A40] bg-[#191D21] p-6 text-center text-sm text-[#8E989F]">Aucune variante enregistrée.</p>}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border border-[#343A40] bg-[#202429] md:block">
        <table className="w-full text-sm text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-[#343A40] text-xs text-[#A5ABB0]">
              <th className="py-3 px-4 font-medium">Produit / Variante</th>
              <th className="py-3 px-3 font-medium">SKU</th>
              <th className="py-3 px-3 font-medium">Lot / Expiration</th>
              <th className="py-3 px-3 font-medium text-right">Stock</th>
              <th className="py-3 px-3 font-medium text-right">Seuil</th>
              <th className="py-3 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="py-8 text-center text-sm text-[#8E989F]">Chargement des variantes…</td></tr>}
            {!loading && rows.map((r) => {
              const low = r.variant.stockQuantity <= r.variant.lowStockThreshold;
              return (
                <tr key={r.variant.id} className="border-b border-[#343A40]/60 last:border-b-0">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#F5F5F5]">{r.productName}</div>
                    <div className="text-xs text-[#A5ABB0]">{r.variant.formatLabel} · {r.variant.flavorLabel}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#A5ABB0] tabular-nums">{r.variant.sku}</td>
                  <td className="py-3 px-3 text-xs text-[#A5ABB0]">
                    {r.variant.batchNumber || '—'} {r.variant.expiryDate ? `· ${r.variant.expiryDate}` : ''}
                  </td>
                  <td className={`py-3 px-3 text-right font-bold tabular-nums ${low ? 'text-[#E35D5B]' : 'text-[#38B879]'}`}>
                    {r.variant.stockQuantity}
                  </td>
                  <td className="py-3 px-3 text-right text-xs text-[#A5ABB0] tabular-nums">{r.variant.lowStockThreshold}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="secondary" size="sm" onClick={() => { setSelected(r); setDelta(''); setNote(''); }}>Ajuster</Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#F5F5F5]">Historique des mouvements</h2>
        {loading ? (
          <p className="text-sm text-[#8E989F]">Chargement de l’historique…</p>
        ) : movements.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Aucun mouvement enregistré pour le moment.</p>
        ) : (
          <>
          <div className="space-y-2 md:hidden">
            {movements.map((movement) => (
              <article key={movement.id} className="rounded-xl border border-[#343A40] bg-[#101214]/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{movement.productName || movement.productId}</p>
                    <p className="mt-1 text-[11px] text-[#8E989F]">{movement.sku || 'Stock global'} · {formatDate(movement.createdAt, language, true)}</p>
                  </div>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${movement.delta >= 0 ? 'text-[#4BBF83]' : 'text-[#E35D5B]'}`}>
                    {movement.delta >= 0 ? `+${movement.delta}` : movement.delta}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-[#8E989F]">
                  <span>{MOVEMENT_LABELS[movement.reason]}</span>
                  <span className="tabular-nums">{movement.previousQty} → {movement.newQty}</span>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-xs text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#343A40] text-[#A5ABB0]">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium">Produit / SKU</th>
                  <th className="py-2 px-3 font-medium">Motif</th>
                  <th className="py-2 px-3 font-medium text-right">Variation</th>
                  <th className="py-2 pl-3 font-medium text-right">Avant → Après</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id} className="border-b border-[#343A40]/50 last:border-b-0">
                    <td className="py-2.5 pr-3 text-[#A5ABB0] tabular-nums">{formatDate(movement.createdAt, language, true)}</td>
                    <td className="py-2.5 px-3 text-[#F5F5F5]">{movement.productName || movement.productId} ({movement.sku || 'stock global'})</td>
                    <td className="py-2.5 px-3 text-[#A5ABB0]">{MOVEMENT_LABELS[movement.reason]}</td>
                    <td className={`py-2.5 px-3 text-right font-bold tabular-nums ${movement.delta >= 0 ? 'text-[#38B879]' : 'text-[#E35D5B]'}`}>
                      {movement.delta >= 0 ? `+${movement.delta}` : movement.delta}
                    </td>
                    <td className="py-2.5 pl-3 text-right tabular-nums">{movement.previousQty} → {movement.newQty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct ? `Ajuster le stock — ${selectedProduct.name}` : ''}
      >
        {selectedProduct && (
          <form onSubmit={handleAdjustProduct} className="space-y-4">
            <p className="text-sm text-[#A5ABB0]">
              Stock actuel : <strong className="text-white tabular-nums">{selectedProduct.totalStock}</strong>
            </p>
            <Input label="Variation (+ ajout / - retrait)" type="number" step="1" placeholder="Ex. 5 ou -2" value={delta} onChange={(e) => setDelta(e.target.value)} required />
            <Select label="Motif" value={reason} onChange={(e) => setReason(e.target.value as InventoryReason)}>
              <option value="restock">Réapprovisionnement</option>
              <option value="manual_adjustment">Ajustement manuel</option>
              <option value="return">Retour client</option>
              <option value="damaged">Produit endommagé</option>
            </Select>
            <Input label="Note (optionnel)" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" loading={saving}>Valider l’ajustement</Button>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Ajuster le stock — ${selected.variant.sku}` : ''}
      >
        {selected && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <p className="text-sm text-[#A5ABB0]">
              Stock actuel : <strong className="text-[#F5F5F5] tabular-nums">{selected.variant.stockQuantity}</strong>
            </p>
            <Input
              label="Variation (+ ajout / - retrait)"
              type="number"
              step="1"
              placeholder="Ex. 5 ou -2"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              required
            />
            <Select label="Motif" value={reason} onChange={(e) => setReason(e.target.value as InventoryReason)}>
              <option value="restock">Réapprovisionnement</option>
              <option value="manual_adjustment">Ajustement manuel</option>
              <option value="return">Retour client</option>
              <option value="damaged">Produit endommagé</option>
            </Select>
            <Input label="Note (optionnel)" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" loading={saving}>Valider l’ajustement</Button>
          </form>
        )}
      </Modal>
    </div>
  );
};
