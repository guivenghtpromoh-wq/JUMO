import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowIcon,
  HeartIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  StarIcon,
  TruckIcon,
} from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { reviewSchema } from '../../lib/validation.ts';
import {
  getProductByIdOrSlug,
  listProductMedia,
  listProductReviews,
  listProductVariants,
  submitReview,
} from '../../services/firestoreService.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import {
  Button,
  ImageWithFallback,
  Input,
  Modal,
  Skeleton,
  Textarea,
  useToast,
} from '../../components/ui/Primitives.tsx';
import type { Product, ProductMedia, ProductVariant, Review } from '../../types/index.ts';

interface ProductDetailPageProps {
  slug: string;
  navigate: (to: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug, navigate }) => {
  const { products, currency, language } = useStore();
  const { addItem, isWishlisted, toggleWishlist } = useCart();
  const { firebaseUser, profile } = useAuth();
  const toast = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [media, setMedia] = useState<ProductMedia[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState('');
  const [selectedFlavor, setSelectedFlavor] = useState('');
  const [qty, setQty] = useState(1);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    const load = async () => {
      try {
        const prod = await getProductByIdOrSlug(slug, false);
        if (!active) return;
        if (!prod) {
          setNotFound(true);
          setProduct(null);
          setLoading(false);
          return;
        }
        setProduct(prod);
        const [vars, meds, revs] = await Promise.all([
          listProductVariants(prod.id),
          listProductMedia(prod.id),
          listProductReviews(prod.id, false),
        ]);
        if (!active) return;
        setVariants(vars);
        setMedia(meds);
        setReviews(revs);
        const firstAvailable = vars.find((v) => v.isAvailable && v.stockQuantity > 0) || vars[0];
        if (firstAvailable) {
          setSelectedFormat(firstAvailable.formatLabel);
          setSelectedFlavor(firstAvailable.flavorLabel);
        }
      } catch (err) {
        console.error('Product load error:', err);
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const formats = useMemo(() => Array.from(new Set(variants.map((v) => v.formatLabel))), [variants]);
  const flavors = useMemo(() => Array.from(new Set(variants.map((v) => v.flavorLabel))), [variants]);

  const selectedVariant = useMemo(() => {
    return (
      variants.find((v) => v.formatLabel === selectedFormat && v.flavorLabel === selectedFlavor) ||
      variants.find((v) => v.formatLabel === selectedFormat) ||
      variants[0] ||
      null
    );
  }, [variants, selectedFormat, selectedFlavor]);

  const galleryItems: { kind: 'image' | 'video'; url: string; alt: string }[] = useMemo(() => {
    if (media.length > 0) {
      return media.map((m) => ({ kind: m.kind, url: m.url, alt: m.alt || product?.name || 'JUMO' }));
    }
    if (product?.primaryImageUrl) {
      return [{ kind: 'image', url: product.primaryImageUrl, alt: product.name }];
    }
    return [];
  }, [media, product]);

  const currentMedia = galleryItems[selectedMediaIdx] || galleryItems[0] || null;
  const priceCents = selectedVariant ? selectedVariant.priceCents : product?.priceCents ?? 0;
  const compareAtCents = selectedVariant?.compareAtCents ?? product?.compareAtCents;
  const inStock = selectedVariant
    ? selectedVariant.isAvailable && selectedVariant.stockQuantity > 0
    : (product?.totalStock ?? 0) > 0;
  const maxQty = selectedVariant ? Math.min(99, selectedVariant.stockQuantity) : 10;

  const similarProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.isBestSeller))
      .slice(0, 4);
  }, [products, product]);

  useSeo({
    title: product ? `${product.name} — JUMO` : 'Produit — JUMO',
    description: product?.subtitle || product?.description?.slice(0, 155) || 'Fiche produit nutrition sportive JUMO.',
    jsonLd: product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          brand: { '@type': 'Brand', name: product.brandName || 'JUMO' },
          sku: selectedVariant?.sku,
          offers: {
            '@type': 'Offer',
            price: (priceCents / 100).toFixed(2),
            priceCurrency: currency,
            availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }
      : null,
  });

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Skeleton className="lg:col-span-6 aspect-square" />
          <div className="lg:col-span-6 space-y-4">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#F5F5F5]">Produit introuvable</h1>
        <p className="text-sm text-[#A5ABB0] mt-2">
          Ce produit n’existe pas ou n’est pas encore publié dans la boutique.
        </p>
        <div className="mt-6">
          <Button onClick={() => navigate('/catalogue')}>Retour au catalogue</Button>
        </div>
      </div>
    );
  }

  const wished = isWishlisted(product.id);

  const handleAdd = async () => {
    if (!inStock) return;
    const varId = selectedVariant?.id || 'default';
    await addItem({
      productId: product.id,
      variantId: varId,
      productSlug: product.slug,
      productName: product.name,
      formatLabel: selectedVariant?.formatLabel || 'Standard',
      flavorLabel: selectedVariant?.flavorLabel || 'Nature',
      imageUrl: product.primaryImageUrl,
      unitPriceCents: priceCents,
      quantity: Math.min(maxQty || 1, Math.max(1, qty)),
    });
    toast.push(`${product.name} ajouté au panier.`, 'success');
  };

  const handleWish = async () => {
    if (!firebaseUser) {
      toast.push('Connectez-vous pour enregistrer ce produit en favori.', 'info');
      navigate('/compte');
      return;
    }
    const added = await toggleWishlist(product.id);
    toast.push(added ? 'Ajouté aux favoris.' : 'Retiré des favoris.', 'success');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      toast.push('Connectez-vous pour publier un avis.', 'info');
      navigate('/compte');
      return;
    }
    const parsed = reviewSchema.safeParse({
      rating: reviewRating,
      title: reviewTitle,
      comment: reviewComment,
    });
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Avis invalide.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReview({
        productId: product.id,
        userId: firebaseUser.uid,
        authorName: profile?.displayName || firebaseUser.displayName || 'Client JUMO',
        ...parsed.data,
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      toast.push('Merci ! Votre avis sera publié après modération.', 'success');
    } catch {
      toast.push('Impossible d’enregistrer votre avis pour le moment.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-[#A5ABB0] mb-6" aria-label="Fil d’Ariane">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#F5F5F5] cursor-pointer">
          Accueil
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate('/catalogue')} className="hover:text-[#F5F5F5] cursor-pointer">
          Boutique
        </button>
        {product.categoryName && (
          <>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => navigate(`/catalogue?cat=${product.categoryId}`)}
              className="hover:text-[#F5F5F5] cursor-pointer"
            >
              {product.categoryName}
            </button>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-[#F5F5F5]">{product.name}</span>
      </nav>

      {/* Main Split: Sticky Gallery + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
          <div className="relative aspect-square bg-[#202429] border border-[#343A40] rounded-lg overflow-hidden">
            {currentMedia?.kind === 'video' ? (
              <video src={currentMedia.url} controls className="w-full h-full object-cover" />
            ) : (
              <button
                type="button"
                onClick={() => currentMedia && setZoomOpen(true)}
                className="w-full h-full block cursor-zoom-in"
                aria-label="Agrandir l’image"
              >
                <ImageWithFallback
                  src={currentMedia?.url}
                  alt={currentMedia?.alt || product.name}
                  loading="eager"
                />
              </button>
            )}
          </div>
          {galleryItems.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {galleryItems.map((m, idx) => (
                <button
                  key={`${m.url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedMediaIdx(idx)}
                  className={`w-20 h-20 shrink-0 rounded-md overflow-hidden border cursor-pointer ${
                    idx === selectedMediaIdx ? 'border-[#C8FF3D]' : 'border-[#343A40]'
                  }`}
                >
                  {m.kind === 'video' ? (
                    <div className="w-full h-full bg-[#202429] flex items-center justify-center text-xs text-[#F5F5F5]">
                      Vidéo
                    </div>
                  ) : (
                    <ImageWithFallback src={m.url} alt={m.alt} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#343A40] pb-6">
            <div className="flex items-center gap-2 text-xs text-[#A5ABB0]">
              <span>{product.brandName || 'JUMO'}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName || 'Nutrition sportive'}</span>
              {product.reviewCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#C8FF3D] tabular-nums">
                    <StarIcon size={13} active />
                    {product.ratingAvg.toFixed(1)} ({product.reviewCount})
                  </span>
                </>
              )}
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-bold tracking-tight text-[#F5F5F5] leading-tight">
              {product.name}
            </h1>
            {product.subtitle && <p className="text-sm text-[#A5ABB0]">{product.subtitle}</p>}
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-2xl sm:text-3xl font-bold text-[#F5F5F5] tabular-nums">
                {formatMoney(priceCents, currency, language)}
              </span>
              {compareAtCents !== undefined && compareAtCents > priceCents && (
                <span className="text-base text-[#A5ABB0] line-through tabular-nums">
                  {formatMoney(compareAtCents, currency, language)}
                </span>
              )}
            </div>
            <div className="text-xs font-medium pt-1">
              {inStock ? (
                <span className="text-[#38B879] tabular-nums">
                  En stock
                  {selectedVariant ? ` · ${selectedVariant.stockQuantity} disponible${selectedVariant.stockQuantity > 1 ? 's' : ''}` : ''}
                </span>
              ) : (
                <span className="text-[#E35D5B]">Indisponible actuellement</span>
              )}
              {selectedVariant && (
                <span className="text-[#A5ABB0] ml-2 tabular-nums">SKU : {selectedVariant.sku}</span>
              )}
            </div>
          </div>

          {/* Variants: Format */}
          {formats.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#A5ABB0]">
                Format : <span className="text-[#F5F5F5]">{selectedFormat}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {formats.map((f) => {
                  const active = f === selectedFormat;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSelectedFormat(f)}
                      className={`h-11 px-4 rounded-md text-sm font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#C8FF3D] text-[#101214] border-[#C8FF3D]'
                          : 'bg-[#202429] text-[#F5F5F5] border-[#343A40] hover:border-[#A5ABB0]'
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Variants: Flavor */}
          {flavors.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#A5ABB0]">
                Saveur : <span className="text-[#F5F5F5]">{selectedFlavor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {flavors.map((fl) => {
                  const matchingVar = variants.find(
                    (v) => v.formatLabel === selectedFormat && v.flavorLabel === fl,
                  );
                  const unavailable = !matchingVar || !matchingVar.isAvailable || matchingVar.stockQuantity <= 0;
                  const active = fl === selectedFlavor;
                  return (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => setSelectedFlavor(fl)}
                      className={`h-11 px-4 rounded-md text-sm font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#C8FF3D] text-[#101214] border-[#C8FF3D]'
                          : unavailable
                            ? 'bg-[#16181B] text-[#6E767E] border-[#343A40] line-through'
                            : 'bg-[#202429] text-[#F5F5F5] border-[#343A40] hover:border-[#A5ABB0]'
                      }`}
                    >
                      {fl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="h-14 flex items-center bg-[#202429] border border-[#343A40] rounded-md px-2 shrink-0">
              <button
                type="button"
                aria-label="Diminuer la quantité"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#101214] rounded cursor-pointer"
              >
                <MinusIcon size={16} />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Augmenter la quantité"
                onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))}
                className="w-10 h-10 inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#101214] rounded cursor-pointer"
              >
                <PlusIcon size={16} />
              </button>
            </div>
            <Button
              size="lg"
              disabled={!inStock}
              onClick={handleAdd}
              className="flex-1"
            >
              <ShoppingBagIcon size={18} />
              {inStock ? 'Ajouter au panier' : 'Rupture de stock'}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={handleWish}
              aria-label={wished ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className="px-4"
            >
              <HeartIcon size={18} active={wished} className={wished ? 'text-[#C8FF3D]' : ''} />
            </Button>
          </div>

          {/* Quick Macro Highlights */}
          <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#343A40]">
            <div>
              <div className="text-xl font-bold text-[#F5F5F5] tabular-nums">{product.proteinGramsPerServing} g</div>
              <div className="text-xs text-[#A5ABB0]">Protéines / dose</div>
            </div>
            <div>
              <div className="text-xl font-bold text-[#F5F5F5] tabular-nums">{product.servingSizeGrams} g</div>
              <div className="text-xs text-[#A5ABB0]">Taille de dose</div>
            </div>
            <div>
              <div className="text-xl font-bold text-[#F5F5F5] tabular-nums">{product.servingsCount ?? '—'}</div>
              <div className="text-xs text-[#A5ABB0]">Portions</div>
            </div>
          </div>

          {/* Description & Delivery Info */}
          <div className="space-y-4 text-sm text-[#A5ABB0] leading-relaxed">
            <p className="text-[#F5F5F5]/90">{product.description}</p>
            <div className="flex items-start gap-3 pt-2 text-xs">
              <TruckIcon size={18} className="text-[#C8FF3D] shrink-0 mt-0.5" />
              <div>
                <span className="text-[#F5F5F5] font-medium">Livraison & retours :</span> frais calculés avant validation
                finale dans le parcours de paiement. Retours possibles sous 14 jours pour tout produit scellé.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Nutrition, Ingredients & Manufacturer */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 bg-[#202429] border border-[#343A40] rounded-lg p-6">
          <h2 className="text-lg font-bold text-[#F5F5F5] mb-4">Valeurs nutritionnelles (par dose)</h2>
          <table className="w-full text-sm border-collapse">
            <tbody>
              {[
                ['Taille de la portion', `${product.servingSizeGrams} g`],
                ['Énergie', product.caloriesPerServing !== undefined ? `${product.caloriesPerServing} kcal` : '—'],
                ['Protéines', `${product.proteinGramsPerServing} g`],
                ['Glucides', product.carbsGramsPerServing !== undefined ? `${product.carbsGramsPerServing} g` : '—'],
                ['Dont sucres', product.sugarGramsPerServing !== undefined ? `${product.sugarGramsPerServing} g` : '—'],
                ['Lipides', product.fatGramsPerServing !== undefined ? `${product.fatGramsPerServing} g` : '—'],
                ['BCAA', product.bcaaGramsPerServing !== undefined ? `${product.bcaaGramsPerServing} g` : '—'],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-[#343A40]/70 last:border-b-0">
                  <td className="py-3 text-[#A5ABB0]">{label}</td>
                  <td className="py-3 text-right font-semibold text-[#F5F5F5] tabular-nums">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-6 bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-5 text-sm">
          <div>
            <h2 className="text-base font-bold text-[#F5F5F5] mb-2">Ingrédients</h2>
            <p className="text-[#A5ABB0] leading-relaxed">{product.ingredients || 'Non renseigné.'}</p>
          </div>
          <div className="pt-4 border-t border-[#343A40]">
            <h3 className="text-base font-bold text-[#F5F5F5] mb-2">Allergènes</h3>
            <p className="text-[#A5ABB0] leading-relaxed">{product.allergens || 'Consulter l’étiquette du pot.'}</p>
          </div>
          <div className="pt-4 border-t border-[#343A40]">
            <h3 className="text-base font-bold text-[#F5F5F5] mb-2">Conseils d’utilisation</h3>
            <p className="text-[#A5ABB0] leading-relaxed">{product.usageDirections || 'Suivre la dose indiquée sur l’emballage.'}</p>
          </div>
          {product.manufacturerInfo && (
            <div className="pt-4 border-t border-[#343A40]">
              <h3 className="text-base font-bold text-[#F5F5F5] mb-2">Fabricant & conservation</h3>
              <p className="text-[#A5ABB0] leading-relaxed">{product.manufacturerInfo}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 pt-12 border-t border-[#343A40]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-bold text-[#F5F5F5]">Avis clients ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#A5ABB0]">Aucun avis approuvé pour ce produit pour le moment.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[#C8FF3D]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <StarIcon key={n} size={14} active={n <= r.rating} />
                      ))}
                    </div>
                    <span className="text-xs text-[#A5ABB0]">{formatDate(r.createdAt, language)}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F5F5F5]">{r.title}</h3>
                  <p className="text-sm text-[#A5ABB0] leading-relaxed">{r.comment}</p>
                  <div className="text-xs font-medium text-[#F5F5F5]">{r.authorName}</div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="bg-[#202429] border border-[#343A40] rounded-lg p-6 space-y-4">
              <h3 className="text-base font-bold text-[#F5F5F5]">Partager votre avis</h3>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                    className={`p-1.5 cursor-pointer ${n <= reviewRating ? 'text-[#C8FF3D]' : 'text-[#A5ABB0]'}`}
                  >
                    <StarIcon size={20} active={n <= reviewRating} />
                  </button>
                ))}
              </div>
              <Input
                label="Titre"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Ex. Bonne solubilité"
                required
              />
              <Textarea
                label="Votre avis"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Décrivez votre expérience avec ce produit..."
                required
              />
              <Button type="submit" loading={submittingReview} className="w-full">
                Envoyer mon avis
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#343A40]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-[#F5F5F5]">Produits similaires</h2>
            <button
              type="button"
              onClick={() => navigate('/catalogue')}
              className="text-sm font-semibold text-[#C8FF3D] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Tout voir
              <ArrowIcon size={15} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={(s) => navigate(`/produit/${s}`)} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Modal */}
      <Modal open={zoomOpen} onClose={() => setZoomOpen(false)} title={product.name} maxWidthClass="max-w-3xl">
        <div className="aspect-square bg-[#101214] rounded-md overflow-hidden">
          <ImageWithFallback src={currentMedia?.url} alt={currentMedia?.alt || product.name} />
        </div>
      </Modal>
    </div>
  );
};
