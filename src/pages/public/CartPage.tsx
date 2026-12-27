import React, { useState } from 'react';
import { ArrowIcon, DeleteIcon, MinusIcon, PlusIcon } from '../../icons/JumoIcons.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatMoney } from '../../lib/format.ts';
import { lookupActiveCoupon } from '../../services/firestoreService.ts';
import { Button, ImageWithFallback, Input, useToast } from '../../components/ui/Primitives.tsx';
import type { Coupon } from '../../types/index.ts';

interface CartPageProps {
  navigate: (to: string) => void;
}

export const CartPage: React.FC<CartPageProps> = ({ navigate }) => {
  const { items, subtotalCents, updateQuantity, removeItem } = useCart();
  const { currency, language, shippingMethods } = useStore();
  const toast = useToast();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useSeo({
    title: 'Votre panier — JUMO',
    description: 'Consultez les articles de votre panier JUMO, appliquez un code de réduction et passez commande.',
  });

  const discountCents = appliedCoupon
    ? subtotalCents >= appliedCoupon.minSubtotalCents
      ? appliedCoupon.discountType === 'percent'
        ? Math.round((subtotalCents * appliedCoupon.value) / 100)
        : Math.min(subtotalCents, appliedCoupon.value)
      : 0
    : 0;

  const afterDiscount = Math.max(0, subtotalCents - discountCents);
  const defaultShip = shippingMethods[0];
  const shippingCents = defaultShip
    ? defaultShip.freeThresholdCents && afterDiscount >= defaultShip.freeThresholdCents
      ? 0
      : defaultShip.priceCents
    : 0;

  const totalCents = afterDiscount + shippingCents;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const found = await lookupActiveCoupon(couponInput);
      if (!found) {
        setAppliedCoupon(null);
        toast.push('Code promo invalide ou expiré.', 'error');
      } else if (subtotalCents < found.minSubtotalCents) {
        setAppliedCoupon(null);
        toast.push(
          `Montant minimum requis : ${formatMoney(found.minSubtotalCents, currency, language)}.`,
          'info',
        );
      } else {
        setAppliedCoupon(found);
        toast.push(`Code ${found.code} appliqué.`, 'success');
      }
    } catch {
      toast.push('Impossible de vérifier ce code actuellement.', 'error');
    } finally {
      setCheckingCoupon(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#F5F5F5]">Votre panier est vide</h1>
        <p className="text-sm text-[#A5ABB0] mt-2">Parcourez notre catalogue pour ajouter vos protéines JUMO.</p>
        <div className="mt-6">
          <Button onClick={() => navigate('/catalogue')}>Découvrir le catalogue</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <h1 className="text-[30px] sm:text-[38px] font-bold text-[#F5F5F5] tracking-tight mb-8">
        Panier
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-[#202429] border border-[#343A40] rounded-lg p-4 sm:p-5 flex gap-4 sm:gap-5"
            >
              <button
                type="button"
                onClick={() => item.productSlug && navigate(`/produit/${item.productSlug}`)}
                className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-md overflow-hidden bg-[#101214] cursor-pointer"
              >
                <ImageWithFallback src={item.imageUrl} alt={item.productName} />
              </button>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold text-[#F5F5F5] truncate">
                      {item.productName}
                    </h2>
                    <p className="text-xs text-[#A5ABB0] mt-0.5">
                      {item.formatLabel} · {item.flavorLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Supprimer l’article"
                    onClick={() => void removeItem(item.id)}
                    className="w-9 h-9 inline-flex items-center justify-center text-[#A5ABB0] hover:text-[#E35D5B] rounded-md cursor-pointer"
                  >
                    <DeleteIcon size={17} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex items-center bg-[#101214] border border-[#343A40] rounded-md">
                    <button
                      type="button"
                      aria-label="Réduire la quantité"
                      onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
                    >
                      <MinusIcon size={14} />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Augmenter la quantité"
                      onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
                    >
                      <PlusIcon size={14} />
                    </button>
                  </div>
                  <span className="text-sm sm:text-base font-bold text-[#F5F5F5] tabular-nums">
                    {formatMoney(item.unitPriceCents * item.quantity, currency, language)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-bold text-[#F5F5F5]">Résumé</h2>

          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="flex-1">
              <Input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Code de réduction"
              />
            </div>
            <Button type="submit" variant="secondary" loading={checkingCoupon}>
              Appliquer
            </Button>
          </form>

          <dl className="space-y-2.5 text-sm border-t border-[#343A40] pt-4">
            <div className="flex justify-between">
              <dt className="text-[#A5ABB0]">Sous-total</dt>
              <dd className="text-[#F5F5F5] font-medium tabular-nums">
                {formatMoney(subtotalCents, currency, language)}
              </dd>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-[#38B879]">
                <dt>Réduction ({appliedCoupon?.code})</dt>
                <dd className="tabular-nums">-{formatMoney(discountCents, currency, language)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#A5ABB0]">Livraison estimée</dt>
              <dd className="text-[#F5F5F5] tabular-nums">
                {shippingCents === 0 ? 'Offerte' : formatMoney(shippingCents, currency, language)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#343A40] text-base font-bold">
              <dt className="text-[#F5F5F5]">Total estimé</dt>
              <dd className="text-[#C8FF3D] tabular-nums">{formatMoney(totalCents, currency, language)}</dd>
            </div>
          </dl>

          <Button
            size="lg"
            className="w-full"
            onClick={() =>
              navigate(
                appliedCoupon ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}` : '/checkout',
              )
            }
          >
            Passer au paiement
            <ArrowIcon size={18} />
          </Button>
        </aside>
      </div>
    </div>
  );
};
