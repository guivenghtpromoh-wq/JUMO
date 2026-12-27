import React from 'react';
import { Modal, ImageWithFallback, Button } from '../ui/Primitives.tsx';
import { formatMoney } from '../../lib/format.ts';
import { useStore } from '../../hooks/useStore.tsx';
import type { Product } from '../../types/index.ts';

interface ProductCompareModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  onRemove: (id: string) => void;
  onOpenProduct: (slug: string) => void;
}

export const ProductCompareModal: React.FC<ProductCompareModalProps> = ({
  open,
  onClose,
  products,
  onRemove,
  onOpenProduct,
}) => {
  const { currency, language } = useStore();

  const rows: { label: string; render: (p: Product) => string }[] = [
    { label: 'Catégorie', render: (p) => p.categoryName || '—' },
    { label: 'Prix', render: (p) => formatMoney(p.priceCents, currency, language) },
    { label: 'Protéines / dose', render: (p) => `${p.proteinGramsPerServing} g` },
    { label: 'Taille de dose', render: (p) => `${p.servingSizeGrams} g` },
    { label: 'Calories / dose', render: (p) => (p.caloriesPerServing !== undefined ? `${p.caloriesPerServing} kcal` : '—') },
    { label: 'Glucides / dose', render: (p) => (p.carbsGramsPerServing !== undefined ? `${p.carbsGramsPerServing} g` : '—') },
    { label: 'Sucres / dose', render: (p) => (p.sugarGramsPerServing !== undefined ? `${p.sugarGramsPerServing} g` : '—') },
    { label: 'Lipides / dose', render: (p) => (p.fatGramsPerServing !== undefined ? `${p.fatGramsPerServing} g` : '—') },
    { label: 'BCAA / dose', render: (p) => (p.bcaaGramsPerServing !== undefined ? `${p.bcaaGramsPerServing} g` : '—') },
    { label: 'Portions', render: (p) => (p.servingsCount !== undefined ? String(p.servingsCount) : '—') },
    { label: 'Disponibilité', render: (p) => (p.totalStock > 0 ? `En stock (${p.totalStock})` : 'Rupture') },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Comparer les protéines" maxWidthClass="max-w-4xl">
      {products.length === 0 ? (
        <p className="text-sm text-[#A5ABB0]">Sélectionnez jusqu’à 3 produits dans le catalogue pour comparer leurs valeurs nutritionnelles.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-[#343A40]">
                <th className="py-3 pr-4 text-xs font-medium text-[#A5ABB0] w-40">Caractéristique</th>
                {products.map((p) => (
                  <th key={p.id} className="py-3 px-3 align-top">
                    <div className="flex flex-col gap-2">
                      <div className="w-20 h-20 rounded-md overflow-hidden bg-[#101214]">
                        <ImageWithFallback src={p.primaryImageUrl} alt={p.name} />
                      </div>
                      <div className="text-sm font-semibold text-[#F5F5F5]">{p.name}</div>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenProduct(p.slug);
                          }}
                          className="text-[#C8FF3D] hover:underline cursor-pointer"
                        >
                          Voir
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(p.id)}
                          className="text-[#A5ABB0] hover:text-[#E35D5B] cursor-pointer"
                        >
                          Retirer
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-[#343A40]/60">
                  <td className="py-3 pr-4 text-xs text-[#A5ABB0]">{row.label}</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-sm text-[#F5F5F5] tabular-nums">
                      {row.render(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-5 flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Fermer
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
