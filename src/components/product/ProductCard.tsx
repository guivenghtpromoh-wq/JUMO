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
    <article
      role="link"
      tabIndex={0}
      aria-label={`Voir le produit ${product.name}`}
      onClick={() => onOpen(product.slug)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onOpen(product.slug);
        }
      }}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#343A40] bg-[#191D21] transition-all duration-300 hover:-translate-y-1 hover:border-[#C8FF3D]/60 hover:shadow-[0_18px_50px_rgba(0,0,0,0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8FF3D]"
    >
      <div className="relative aspect-[4/4.2] overflow-hidden bg-[#14171A] sm:aspect-[4/4.5]">
        <ImageWithFallback src={product.primaryImageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {product.isNewArrival && <span className="rounded-full bg-[#C8FF3D] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#101214]">Nouveau</span>}
          {!inStock && <span className="rounded-full border border-white/10 bg-black/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Indisponible</span>}
        </div>
        {onToggleCompare && (
          <button type="button" onClick={(event) => { event.stopPropagation(); onToggleCompare(product); }} aria-label={isCompared ? 'Retirer de la comparaison' : 'Comparer le produit'} className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 backdrop-blur-md transition-colors ${isCompared ? 'bg-[#C8FF3D] text-[#101214]' : 'bg-black/55 text-white hover:bg-black/80'}`}>
            <ScaleIcon size={16} />
          </button>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9AA2A9]">
          <span className="truncate">{product.categoryName || product.brandName || 'JUMO'}</span>
          <span className={inStock ? 'text-[#7ED9A7]' : 'text-[#E58A83]'}>{inStock ? 'Disponible' : 'Épuisé'}</span>
        </div>
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-white transition-colors group-hover:text-[#C8FF3D]">{product.name}</h3>
        {product.subtitle && <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#A5ABB0]">{product.subtitle}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7F8991]">Prix</div>
            <div className="mt-1 text-base font-extrabold tabular-nums text-white sm:text-lg">{formatMoney(product.priceCents, currency, language)}</div>
            {hasDiscount && <div className="text-xs tabular-nums text-[#879099] line-through">{formatMoney(product.compareAtCents!, currency, language)}</div>}
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C8FF3D] transition-transform group-hover:translate-x-1">Voir le produit <span aria-hidden="true">→</span></span>
        </div>
      </div>
    </article>
  );
};
