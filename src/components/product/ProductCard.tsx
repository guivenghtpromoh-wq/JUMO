import React from 'react';
import { ScaleIcon } from '../../icons/JumoIcons.tsx';
import { formatMoney } from '../../lib/format.ts';
import { ImageWithFallback } from '../ui/Primitives.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import type { Product } from '../../types/index.ts';

interface ProductCardProps {
  product: Product;
  onOpen: (slug: string) => void;
  onToggleCompare?: (product: Product) => void;
  isCompared?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onOpen, onToggleCompare, isCompared = false }) => {
  const { currency, language } = useStore();
  const inStock = product.totalStock > 0;
  const hasDiscount = product.compareAtCents !== undefined && product.compareAtCents > product.priceCents;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#343A40] bg-[#191D21] transition-all duration-300 hover:-translate-y-1 hover:border-[#C8FF3D]/60 hover:shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
      <div className="relative aspect-[4/4.2] overflow-hidden bg-[#14171A] sm:aspect-[4/4.5]">
        <button type="button" onClick={() => onOpen(product.slug)} aria-label={`Voir le produit ${product.name}`} className="absolute inset-0 block h-full w-full text-left focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#C8FF3D]">
          <ImageWithFallback src={product.primaryImageUrl} alt={product.name} className="h-full w-full object-contain p-3 transition-transform duration-700 ease-out group-hover:scale-[1.04] sm:p-4" />
          <span className="absolute left-3 top-3 flex flex-wrap gap-2">
            {product.isNewArrival && <span className="rounded-full bg-[#C8FF3D] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#101214]">Nouveau</span>}
            {!inStock && <span className="rounded-full border border-white/10 bg-black/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Indisponible</span>}
          </span>
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />
        </button>
        {onToggleCompare && (
          <button type="button" onClick={() => onToggleCompare(product)} aria-pressed={isCompared} aria-label={isCompared ? 'Retirer de la comparaison' : 'Comparer le produit'} className={`absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8FF3D] ${isCompared ? 'bg-[#C8FF3D] text-[#101214]' : 'bg-black/65 text-white hover:bg-black/85'}`}>
            <ScaleIcon size={16} />
          </button>
        )}
      </div>

      <button type="button" onClick={() => onOpen(product.slug)} className="flex flex-1 flex-col p-3.5 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C8FF3D] sm:p-5">
        <span className="mb-2 flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9AA2A9] sm:text-[11px]">
          <span className="truncate">{product.categoryName || product.brandName || 'JUMO'}</span>
          <span className={inStock ? 'shrink-0 text-[#7ED9A7]' : 'shrink-0 text-[#E58A83]'}>{inStock ? 'Disponible' : 'Épuisé'}</span>
        </span>
        <span className="line-clamp-2 text-sm font-bold leading-snug text-white transition-colors group-hover:text-[#C8FF3D] sm:text-base">{product.name}</span>
        {product.subtitle && <span className="mt-1 line-clamp-2 text-xs leading-5 text-[#A5ABB0]">{product.subtitle}</span>}
        <span className="mt-auto flex w-full items-end justify-between gap-3 border-t border-white/10 pt-4">
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#7F8991]">Prix · HTG</span>
            <span className="mt-1 block text-base font-extrabold tabular-nums text-white sm:text-lg">{formatMoney(product.priceCents, currency, language)}</span>
            {hasDiscount && <span className="block text-xs tabular-nums text-[#879099] line-through">{formatMoney(product.compareAtCents!, currency, language)}</span>}
          </span>
          <span className="shrink-0 text-[11px] font-bold text-[#C8FF3D] sm:text-xs">Voir le produit <span aria-hidden="true">→</span></span>
        </span>
      </button>
    </article>
  );
};
