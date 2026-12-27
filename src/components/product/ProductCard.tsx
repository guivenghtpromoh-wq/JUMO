import React from 'react';
import { HeartIcon, ScaleIcon } from '../../icons/JumoIcons.tsx';
import { formatMoney } from '../../lib/format.ts';
import { ImageWithFallback } from '../ui/Primitives.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useToast } from '../ui/Primitives.tsx';
import type { Product } from '../../types/index.ts';

interface ProductCardProps {
  product: Product;
  onOpen: (slug: string) => void;
  onToggleCompare?: (product: Product) => void;
  isCompared?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpen,
  onToggleCompare,
  isCompared = false,
}) => {
  const { currency, language } = useStore();
  const { isWishlisted, toggleWishlist } = useCart();
  const { firebaseUser } = useAuth();
  const toast = useToast();
  const wished = isWishlisted(product.id);
  const inStock = product.totalStock > 0;
  const hasDiscount = product.compareAtCents !== undefined && product.compareAtCents > product.priceCents;

  const handleWish = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!firebaseUser) {
      toast.push('Connectez-vous pour enregistrer vos favoris.', 'info');
      return;
    }
    const added = await toggleWishlist(product.id);
    toast.push(added ? 'Ajouté aux favoris.' : 'Retiré des favoris.', 'success');
  };

  return (
    <article
      onClick={() => onOpen(product.slug)}
      className="group flex flex-col bg-[#202429] border border-[#343A40] hover:border-[#A5ABB0]/70 rounded-lg overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
    >
      <div className="relative aspect-square bg-[#16181B] overflow-hidden">
        <ImageWithFallback
          src={product.primaryImageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWish}
            aria-label={wished ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            className={`w-9 h-9 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
              wished
                ? 'bg-[#C8FF3D] text-[#101214]'
                : 'bg-[#101214]/80 text-[#F5F5F5] hover:bg-[#101214]'
            }`}
          >
            <HeartIcon size={17} active={wished} />
          </button>
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(product);
              }}
              aria-label={isCompared ? 'Retirer du comparateur' : 'Comparer ce produit'}
              className={`w-9 h-9 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-[#C8FF3D] text-[#101214]'
                  : 'bg-[#101214]/80 text-[#F5F5F5] hover:bg-[#101214]'
              }`}
            >
              <ScaleIcon size={17} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col p-4 sm:p-5 gap-2">
        <div className="flex items-center gap-2 text-xs text-[#A5ABB0] truncate">
          <span>{product.categoryName || product.brandName || 'JUMO'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.proteinGramsPerServing}g prot.</span>
          {!inStock && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#E35D5B]">Rupture</span>
            </>
          )}
        </div>

        <h3 className="text-base font-semibold text-[#F5F5F5] leading-snug line-clamp-1">
          {product.name}
        </h3>

        {product.subtitle && (
          <p className="text-xs text-[#A5ABB0] line-clamp-1">{product.subtitle}</p>
        )}

        <div className="mt-auto pt-3 flex items-baseline justify-between gap-2 border-t border-[#343A40]/70">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-[#F5F5F5] tabular-nums">
              {formatMoney(product.priceCents, currency, language)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#A5ABB0] line-through tabular-nums">
                {formatMoney(product.compareAtCents!, currency, language)}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-[#C8FF3D] group-hover:underline whitespace-nowrap">
            Voir fiche
          </span>
        </div>
      </div>
    </article>
  );
};
