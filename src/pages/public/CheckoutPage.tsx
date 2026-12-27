import React, { useEffect, useState } from 'react';
import { CheckIcon, CreditCardIcon, TruckIcon } from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatMoney, generateOrderNumber } from '../../lib/format.ts';
import { createOrder, listAddresses, lookupActiveCoupon } from '../../services/firestoreService.ts';
import { Button, Input, Textarea, useToast } from '../../components/ui/Primitives.tsx';
import type { Coupon, PaymentMethod, PaymentProviderStatus } from '../../types/index.ts';

interface CheckoutPageProps {
  params: URLSearchParams;
  navigate: (to: string) => void;
}

const STEPS = [
  { id: 1, label: 'Client' },
  { id: 2, label: 'Adresse' },
  { id: 3, label: 'Livraison' },
  { id: 4, label: 'Paiement' },
  { id: 5, label: 'Vérification' },
  { id: 6, label: 'Confirmation' },
];

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ params, navigate }) => {
  const { firebaseUser, profile, signIn } = useAuth();
  const { items, subtotalCents, clearCart } = useCart();
  const { currency, language, shippingMethods } = useStore();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('France');
  const [notes, setNotes] = useState('');

  const [selectedShippingId, setSelectedShippingId] = useState('');
  const [providers, setProviders] = useState<PaymentProviderStatus[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('cod');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; number: string; totalCents: number } | null>(null);

  useSeo({
    title: 'Commande & Paiement — JUMO',
    description: 'Finalisez votre commande JUMO en 6 étapes claires avec frais de livraison affichés avant validation.',
  });

  useEffect(() => {
    if (firebaseUser) {
      setCustomerEmail((v) => v || firebaseUser.email || '');
      setCustomerName((v) => v || profile?.displayName || firebaseUser.displayName || '');
      void listAddresses(firebaseUser.uid)
        .then((addrs) => {
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          if (def) {
            setLine1((v) => v || def.line1);
            setLine2((v) => v || def.line2 || '');
            setCity((v) => v || def.city);
            setPostalCode((v) => v || def.postalCode || '');
            setCountry((v) => v || def.country);
            setCustomerPhone((v) => v || def.phone);
          }
        })
        .catch(() => {});
    }
  }, [firebaseUser, profile]);

  useEffect(() => {
    if (shippingMethods.length > 0 && !selectedShippingId) {
      setSelectedShippingId(shippingMethods[0].id);
    }
  }, [shippingMethods, selectedShippingId]);

  useEffect(() => {
    const code = params.get('coupon');
    if (code) {
      void lookupActiveCoupon(code)
        .then((c) => {
          if (c && subtotalCents >= c.minSubtotalCents) setAppliedCoupon(c);
        })
        .catch(() => {});
    }
    fetch('/api/payments/providers')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.providers)) setProviders(d.providers);
      })
      .catch(() => {
        setProviders([
          {
            id: 'cod',
            label: 'Paiement à la livraison',
            description: 'Réglez à la réception de votre commande.',
            configured: true,
            mode: 'manual',
          },
          {
            id: 'bank_transfer',
            label: 'Virement bancaire',
            description: 'Validation après réception confirmée du virement.',
            configured: true,
            mode: 'manual',
          },
        ]);
      });
  }, [params, subtotalCents]);

  const activeShipping = shippingMethods.find((m) => m.id === selectedShippingId) || {
    id: 'standard',
    name: 'Livraison standard',
    priceCents: 0,
    delayLabel: 'À confirmer',
    freeThresholdCents: undefined,
  };

  const discountCents = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.round((subtotalCents * appliedCoupon.value) / 100)
      : Math.min(subtotalCents, appliedCoupon.value)
    : 0;
  const afterDiscount = Math.max(0, subtotalCents - discountCents);
  const shippingCents =
    activeShipping.freeThresholdCents && afterDiscount >= activeShipping.freeThresholdCents
      ? 0
      : activeShipping.priceCents;
  const totalCents = afterDiscount + shippingCents;

  if (items.length === 0 && step !== 6) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Aucun article à commander</h1>
        <div className="mt-6">
          <Button onClick={() => navigate('/catalogue')}>Aller au catalogue</Button>
        </div>
      </div>
    );
  }

  const handleConfirmOrder = async () => {
    if (!firebaseUser) {
      toast.push('Veuillez vous connecter pour enregistrer la commande.', 'error');
      return;
    }
    if (!firebaseUser.emailVerified) {
      toast.push('Votre adresse e-mail doit être vérifiée pour commander.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber();
      const orderId = await createOrder({
        orderNumber,
        userId: firebaseUser.uid,
        customerEmail: customerEmail.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: {
          fullName: customerName.trim(),
          phone: customerPhone.trim(),
          line1: line1.trim(),
          ...(line2.trim() ? { line2: line2.trim() } : {}),
          city: city.trim(),
          ...(postalCode.trim() ? { postalCode: postalCode.trim() } : {}),
          country: country.trim(),
        },
        shippingMethodId: activeShipping.id,
        shippingMethodName: activeShipping.name,
        paymentMethod: selectedPayment,
        currency,
        subtotalCents,
        discountCents,
        shippingCents,
        couponCode: appliedCoupon?.code,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          ...(i.productSlug ? { productSlug: i.productSlug } : {}),
          productName: i.productName,
          formatLabel: i.formatLabel,
          flavorLabel: i.flavorLabel,
          ...(i.imageUrl ? { imageUrl: i.imageUrl } : {}),
          unitPriceCents: i.unitPriceCents,
          quantity: i.quantity,
        })),
        notes: notes.trim() || undefined,
      });
      setConfirmedOrder({ id: orderId, number: orderNumber, totalCents });
      await clearCart();
      setStep(6);
      toast.push('Commande enregistrée avec succès.', 'success');
    } catch (err) {
      console.error('Order creation failed:', err);
      toast.push('Impossible d’enregistrer la commande. Vérifiez vos informations.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-[28px] sm:text-[36px] font-bold text-[#F5F5F5] mb-6">Finaliser la commande</h1>

      {/* Progress Steps */}
      <ol className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 border-b border-[#343A40]">
        {STEPS.map((s) => (
          <li
            key={s.id}
            className={`flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 px-3 py-2 rounded-md ${
              s.id === step
                ? 'bg-[#C8FF3D] text-[#101214]'
                : s.id < step
                  ? 'text-[#38B879]'
                  : 'text-[#A5ABB0]'
            }`}
          >
            <span className="tabular-nums">{s.id}.</span>
            <span>{s.label}</span>
          </li>
        ))}
      </ol>

      {step === 6 && confirmedOrder ? (
        <div className="bg-[#202429] border border-[#38B879] rounded-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#38B879]/20 text-[#38B879] mx-auto flex items-center justify-center">
            <CheckIcon size={24} />
          </div>
          <h2 className="text-2xl font-bold text-[#F5F5F5]">
            Commande {confirmedOrder.number} enregistrée
          </h2>
          <p className="text-sm text-[#A5ABB0] max-w-lg mx-auto">
            Statut initial : <strong className="text-[#F5F5F5]">Paiement en attente</strong>. Aucune somme n’est
            marquée payée sans confirmation réelle côté serveur ou administration.
          </p>
          <p className="text-lg font-bold text-[#C8FF3D] tabular-nums">
            Total : {formatMoney(confirmedOrder.totalCents, currency, language)}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-4">
            <Button onClick={() => navigate('/compte')}>Suivre ma commande</Button>
            <Button variant="secondary" onClick={() => navigate('/catalogue')}>
              Continuer mes achats
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-5">
            {step === 1 && (
              <>
                <h2 className="text-lg font-bold text-[#F5F5F5]">1. Informations client</h2>
                {!firebaseUser ? (
                  <div className="bg-[#101214] border border-[#343A40] rounded-md p-5 space-y-3">
                    <p className="text-sm text-[#A5ABB0]">
                      Connectez-vous avec votre compte Google pour associer cette commande à votre suivi client.
                    </p>
                    <Button onClick={() => void signIn()}>Se connecter avec Google</Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Input label="Nom complet" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
                    <Input label="E-mail" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} required />
                    <Input label="Téléphone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+33 6 00 00 00 00" required />
                    <Button
                      disabled={customerName.trim().length < 2 || customerPhone.trim().length < 5 || !customerEmail.includes('@')}
                      onClick={() => setStep(2)}
                    >
                      Continuer vers l’adresse
                    </Button>
                  </div>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-lg font-bold text-[#F5F5F5]">2. Adresse de livraison</h2>
                <div className="space-y-4">
                  <Input label="Adresse" value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Numéro et rue" required />
                  <Input label="Complément (optionnel)" value={line2} onChange={(e) => setLine2(e.target.value)} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Ville" value={city} onChange={(e) => setCity(e.target.value)} required />
                    <Input label="Code postal" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                  </div>
                  <Input label="Pays" value={country} onChange={(e) => setCountry(e.target.value)} required />
                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={() => setStep(1)}>Retour</Button>
                    <Button disabled={line1.trim().length < 3 || city.trim().length < 1} onClick={() => setStep(3)}>
                      Choisir la livraison
                    </Button>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-lg font-bold text-[#F5F5F5]">3. Méthode de livraison</h2>
                <div className="space-y-3">
                  {(shippingMethods.length > 0 ? shippingMethods : [activeShipping]).map((m) => {
                    const price = m.freeThresholdCents && afterDiscount >= m.freeThresholdCents ? 0 : m.priceCents;
                    const active = selectedShippingId === m.id || (shippingMethods.length === 0 && m.id === 'standard');
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedShippingId(m.id)}
                        className={`w-full text-left p-4 rounded-md border flex items-center justify-between gap-4 cursor-pointer ${
                          active ? 'border-[#C8FF3D] bg-[#101214]' : 'border-[#343A40] bg-[#101214]/40'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <TruckIcon size={18} className="text-[#C8FF3D] mt-0.5 shrink-0" />
                          <div>
                            <div className="text-sm font-semibold text-[#F5F5F5]">{m.name}</div>
                            {m.delayLabel && <div className="text-xs text-[#A5ABB0]">{m.delayLabel}</div>}
                          </div>
                        </div>
                        <span className="text-sm font-bold text-[#F5F5F5] tabular-nums">
                          {price === 0 ? 'Offerte' : formatMoney(price, currency, language)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(2)}>Retour</Button>
                  <Button onClick={() => setStep(4)}>Choisir le paiement</Button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2 className="text-lg font-bold text-[#F5F5F5]">4. Mode de paiement</h2>
                <p className="text-xs text-[#A5ABB0]">
                  Seuls les modes effectivement configurés sur le serveur sont sélectionnables.
                </p>
                <div className="space-y-3">
                  {providers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={!p.configured}
                      onClick={() => p.configured && setSelectedPayment(p.id)}
                      className={`w-full text-left p-4 rounded-md border flex items-start justify-between gap-4 ${
                        !p.configured
                          ? 'opacity-50 border-[#343A40] bg-[#101214]/20 cursor-not-allowed'
                          : selectedPayment === p.id
                            ? 'border-[#C8FF3D] bg-[#101214] cursor-pointer'
                            : 'border-[#343A40] bg-[#101214]/40 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <CreditCardIcon size={18} className="text-[#C8FF3D] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-[#F5F5F5]">{p.label}</div>
                          <div className="text-xs text-[#A5ABB0] mt-0.5">{p.description}</div>
                        </div>
                      </div>
                      <span className="text-xs text-[#A5ABB0] whitespace-nowrap">
                        {p.configured ? 'Disponible' : 'Non configuré'}
                      </span>
                    </button>
                  ))}
                </div>
                <Textarea
                  label="Instructions de livraison (optionnel)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Code d’accès, créneau souhaité..."
                />
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(3)}>Retour</Button>
                  <Button onClick={() => setStep(5)}>Vérifier ma commande</Button>
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <h2 className="text-lg font-bold text-[#F5F5F5]">5. Vérification avant validation</h2>
                <div className="space-y-3 text-sm text-[#A5ABB0]">
                  <div className="pb-3 border-b border-[#343A40]">
                    <div className="text-[#F5F5F5] font-medium">Client</div>
                    <div>{customerName} · {customerEmail} · {customerPhone}</div>
                  </div>
                  <div className="pb-3 border-b border-[#343A40]">
                    <div className="text-[#F5F5F5] font-medium">Livraison</div>
                    <div>{line1}{line2 ? `, ${line2}` : ''}, {postalCode} {city}, {country}</div>
                    <div>{activeShipping.name}</div>
                  </div>
                  <div>
                    <div className="text-[#F5F5F5] font-medium">Paiement</div>
                    <div>{providers.find((p) => p.id === selectedPayment)?.label || selectedPayment}</div>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" onClick={() => setStep(4)}>Retour</Button>
                  <Button loading={submitting} onClick={handleConfirmOrder}>
                    Confirmer la commande ({formatMoney(totalCents, currency, language)})
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Persistent Order Summary */}
          <aside className="lg:col-span-5 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#F5F5F5]">Récapitulatif ({items.length})</h3>
            <ul className="space-y-2.5 text-xs border-b border-[#343A40] pb-4">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span className="text-[#A5ABB0] truncate">
                    {item.quantity} × {item.productName} ({item.formatLabel})
                  </span>
                  <span className="text-[#F5F5F5] tabular-nums shrink-0">
                    {formatMoney(item.unitPriceCents * item.quantity, currency, language)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#A5ABB0]">Sous-total</dt>
                <dd className="tabular-nums">{formatMoney(subtotalCents, currency, language)}</dd>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-[#38B879]">
                  <dt>Code {appliedCoupon?.code}</dt>
                  <dd className="tabular-nums">-{formatMoney(discountCents, currency, language)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#A5ABB0]">Livraison</dt>
                <dd className="tabular-nums">
                  {shippingCents === 0 ? 'Offerte' : formatMoney(shippingCents, currency, language)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#343A40] text-base font-bold">
                <dt>Total</dt>
                <dd className="text-[#C8FF3D] tabular-nums">{formatMoney(totalCents, currency, language)}</dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
};
