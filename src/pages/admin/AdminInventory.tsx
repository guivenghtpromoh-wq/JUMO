import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate } from '../../lib/format.ts';
import {
  adjustVariantStock,
  listInventoryMovements,
  listProducts,
  listProductVariants,
} from '../../services/firestoreService.ts';
import { Button, Input, Modal, Select, useToast } from '../../components/ui/Primitives.tsx';
import type { InventoryMovement, InventoryReason, ProductVariant } from '../../types/index.ts';

interface StockRow {
  productId: string;
  productName: string;
  variant: ProductVariant;
}

export const AdminInventory: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { language, refreshCatalog } = useStore();
  const toast = useToast();

  const [rows, setRows] = useState<StockRow[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [selected, setSelected] = useState<StockRow | null>(null);
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState<InventoryReason>('restock');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useSeo({ title: 'Stocks & Lots Admin — JUMO', description: 'Gestion des stocks, seuils d’alerte et mouvements.' });

  const load = async () => {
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
      setMovements(movs);
    } catch {
      toast.push('Erreur de chargement des stocks.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !firebaseUser) return;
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
        actorUid: firebaseUser.uid,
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Stocks & Lots</h1>
        <p className="text-sm text-[#A5ABB0] mt-1">
          Ajustements transactionnels avec prévention de stock négatif et journalisation complète.
        </p>
      </div>

      <div className="bg-[#202429] border border-[#343A40] rounded-lg overflow-x-auto">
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
            {rows.map((r) => {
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

      <section className="bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4">
        <h2 className="text-base font-bold text-[#F5F5F5]">Historique des mouvements</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-[#A5ABB0]">Aucun mouvement enregistré pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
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
                {movements.map((m) => (
                  <tr key={m.id} className="border-b border-[#343A40]/50 last:border-b-0">
                    <td className="py-2.5 pr-3 text-[#A5ABB0] tabular-nums">{formatDate(m.createdAt, language, true)}</td>
                    <td className="py-2.5 px-3 text-[#F5F5F5]">{m.productName || m.productId} ({m.sku})</td>
                    <td className="py-2.5 px-3 text-[#A5ABB0]">{m.reason}</td>
                    <td className={`py-2.5 px-3 text-right font-bold tabular-nums ${m.delta >= 0 ? 'text-[#38B879]' : 'text-[#E35D5B]'}`}>
                      {m.delta >= 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="py-2.5 pl-3 text-right tabular-nums">{m.previousQty} → {m.newQty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
