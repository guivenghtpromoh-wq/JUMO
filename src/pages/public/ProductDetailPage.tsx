import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatMoney } from '../../lib/format.ts';
import { getProductByIdOrSlug, listProductMedia } from '../../services/supabaseService.ts';
import { Button, ImageWithFallback, Skeleton } from '../../components/ui/Primitives.tsx';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import type { Product, ProductMedia } from '../../types/index.ts';

interface ProductDetailPageProps { slug: string; navigate: (to: string) => void; }
export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug, navigate }) => {
  const { currency, language, products, settings } = useStore();
  const sellerWhatsApp = (settings.whatsappPhone || '50955362378').replace(/\D/g, '') || '50955362378';
  const [product, setProduct] = useState<Product | null>(null);
  const [media, setMedia] = useState<ProductMedia[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [shareFeedback, setShareFeedback] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProduct(null);
    setSelected(0);
    setMedia([]);
    setShareFeedback('');
    void (async () => {
      try {
        const result = await getProductByIdOrSlug(slug, false);
        if (!active) return;
        setProduct(result);
        if (result) {
          try {
            const images = await listProductMedia(result.id);
            if (active) setMedia(images.filter((item) => item.kind === 'image').sort((a, b) => a.sortOrder - b.sortOrder));
          } catch (mediaError) {
            console.error('Product media load failed:', mediaError);
          }
        }
      } catch (error) {
        console.error('Product detail load failed:', error);
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [slug]);

  useSeo({
    title: product ? `${product.name} — JUMO` : 'Produit — JUMO',
    description: product?.description?.slice(0, 155) || 'Consultez les détails et le prix des produits JUMO.',
    canonicalUrl: `${window.location.origin}/produit/${encodeURIComponent(slug)}`,
    robots: product ? 'index, follow' : 'noindex, follow',
    jsonLd: product ? {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || product.subtitle || `${product.name} — JUMO`,
      image: product.primaryImageUrl ? [product.primaryImageUrl] : undefined,
      sku: product.id,
      brand: product.brandName ? { '@type': 'Brand', name: product.brandName } : undefined,
      category: product.categoryName,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'HTG',
        price: (product.priceCents / 100).toFixed(2),
        availability: product.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: `${window.location.origin}/produit/${encodeURIComponent(slug)}`,
      },
    } : null,
  });

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => item.status === 'published' && item.id !== product.id && item.categoryId === product.categoryId)
      .slice(0, 4);
  }, [products, product]);

  if (loading) return (
    <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-14">
      <Skeleton className="aspect-square rounded-3xl" />
      <div className="space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-28 w-full" /><Skeleton className="h-14 w-full" /></div>
    </div>
  );

  if (!product) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">Catalogue JUMO</p>
      <h1 className="mt-3 text-3xl font-extrabold text-white">Produit introuvable</h1>
      <p className="mt-3 text-sm leading-6 text-[#A5ABB0]">Cet article n'est plus disponible dans le catalogue public.</p>
      <Button className="mt-6" onClick={() => navigate('/catalogue')}>Retour aux produits</Button>
    </div>
  );

  const images = media.length ? media : product.primaryImageUrl ? [{
    id: 'primary', productId: product.id, kind: 'image' as const,
    url: product.primaryImageUrl, alt: product.name, sortOrder: 0,
  }] : [];
  const activeImage = images[selected] || images[0];
  const available = product.totalStock > 0;
  const price = formatMoney(product.priceCents, currency, language);
  const message = `Bonjour, je suis intéressé(e) par le produit « ${product.name} » au prix affiché de ${price}. Est-il disponible ? Voici le lien : ${window.location.href}`;
  const whatsappUrl = `https://wa.me/${sellerWhatsApp}?text=${encodeURIComponent(message)}`;
  const handleShare = async () => {
    const shareData = { title: `${product.name} — JUMO`, text: `Découvrez ${product.name} sur JUMO.`, url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setShareFeedback('Lien copié');
        return;
      }
      window.prompt('Copiez le lien du produit :', window.location.href);
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') setShareFeedback('Partage indisponible sur cet appareil');
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-9 lg:px-8 lg:py-14">
      <nav aria-label="Fil d’Ariane" className="mb-6 flex min-w-0 items-center gap-2 overflow-hidden text-xs text-[#858E96] sm:mb-9">
        <button type="button" onClick={() => navigate('/')} className="shrink-0 rounded py-2 hover:text-white focus-visible:outline-2 focus-visible:outline-[#C8FF3D]">Accueil</button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate('/catalogue')} className="shrink-0 rounded py-2 hover:text-white focus-visible:outline-2 focus-visible:outline-[#C8FF3D]">Produits</button>
        <span aria-hidden="true">/</span>
        <span className="truncate text-white" aria-current="page">{product.name}</span>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0 space-y-3 lg:sticky lg:top-28">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[#191D21] sm:rounded-[28px]">
            {activeImage ? (
              <ImageWithFallback src={activeImage.url} alt={activeImage.alt || product.name} className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[#737D85]">Aucune photo disponible pour ce produit.</div>
            )}
            {images.length > 1 && <span className="absolute bottom-3 right-3 rounded-full border border-white/10 bg-black/65 px-3 py-1.5 text-[11px] font-semibold text-white">{selected + 1} / {images.length}</span>}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Photos du produit">
              {images.map((image, index) => (
                <button key={image.id} type="button" onClick={() => setSelected(index)} aria-label={`Afficher la photo ${index + 1}`} aria-pressed={selected === index}
                  className={`h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border-2 transition-colors sm:h-20 sm:w-20 ${selected === index ? 'border-[#C8FF3D]' : 'border-white/10 hover:border-white/40'}`}>
                  <ImageWithFallback src={image.url} alt={image.alt || product.name} className="h-full w-full bg-[#14171A] object-contain p-1" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 lg:pt-3">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">{product.categoryName || 'Collection JUMO'}</p>
          <h1 className="mt-3 break-words text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-5xl">{product.name}</h1>
          {product.subtitle && <p className="mt-3 text-sm leading-6 text-[#A5ABB0] sm:text-base">{product.subtitle}</p>}
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-3xl font-extrabold tabular-nums text-white sm:text-4xl">{price}</p>
            <span className="text-xs text-[#7F8991]">Prix affiché en HTG</span>
          </div>
          <div className={`mt-4 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${available ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300' : 'border-red-400/20 bg-red-400/10 text-red-300'}`}>
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${available ? 'bg-emerald-300' : 'bg-red-300'}`} />
            {available ? 'Disponibilité à confirmer auprès du vendeur' : 'Actuellement indisponible'}
          </div>

          <div className="mt-7 border-y border-white/10 py-6 sm:mt-8">
            <h2 className="text-sm font-bold text-white">À propos de ce produit</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#A5ABB0]">{product.description || 'Aucune description supplémentaire pour le moment.'}</p>
          </div>

          {(product.productType === 'nutrition' && (product.proteinGramsPerServing > 0 || product.servingSizeGrams > 0 || product.caloriesPerServing || product.carbsGramsPerServing || product.fatGramsPerServing || product.sugarGramsPerServing || product.bcaaGramsPerServing)) && (
            <section className="mt-7" aria-labelledby="nutrition-title">
              <h2 id="nutrition-title" className="text-sm font-bold text-white">Informations nutritionnelles</h2>
              <p className="mt-1 text-xs text-[#7F8991]">Valeurs par portion, selon les informations fournies pour ce produit.</p>
              <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  ['Protéines', product.proteinGramsPerServing, 'g'],
                  ['Calories', product.caloriesPerServing, 'kcal'],
                  ['Glucides', product.carbsGramsPerServing, 'g'],
                  ['Lipides', product.fatGramsPerServing, 'g'],
                  ['Sucres', product.sugarGramsPerServing, 'g'],
                  ['BCAA', product.bcaaGramsPerServing, 'g'],
                ].filter((item) => item[1] !== undefined && Number(item[1]) > 0).map(([label, value, unit]) => (
                  <div key={String(label)} className="rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3">
                    <dt className="text-[11px] text-[#8E989F]">{label}</dt>
                    <dd className="mt-1 text-lg font-bold tabular-nums text-white">{value} <span className="text-xs font-medium text-[#8E989F]">{unit}</span></dd>
                  </div>
                ))}
              </dl>
              {product.servingSizeGrams > 0 && <p className="mt-3 text-xs text-[#8E989F]">Portion : {product.servingSizeGrams} g{product.servingsCount ? ` · ${product.servingsCount} portions` : ''}</p>}
            </section>
          )}

          {(product.formats?.length || product.flavors?.length) && (
            <section className="mt-7 space-y-4">
              <h2 className="text-sm font-bold text-white">Tailles, pointures, formats et options</h2>
              {product.formats && product.formats.length > 0 && <div><p className="mb-2 text-xs text-[#8E989F]">Formats</p><div className="flex flex-wrap gap-2">{product.formats.map((format) => <span key={format} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-[#D9DEE1]">{format}</span>)}</div></div>}
              {product.flavors && product.flavors.length > 0 && <div><p className="mb-2 text-xs text-[#8E989F]">Saveurs</p><div className="flex flex-wrap gap-2">{product.flavors.map((flavor) => <span key={flavor} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-[#D9DEE1]">{flavor}</span>)}</div></div>}
            </section>
          )}

          {(product.ingredients || product.allergens || product.usageDirections || product.manufacturerInfo) && (
            <section className="mt-7 space-y-4">
              {product.ingredients && <div><h2 className="text-sm font-bold text-white">Ingrédients</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#A5ABB0]">{product.ingredients}</p></div>}
              {product.allergens && <div><h2 className="text-sm font-bold text-white">Allergènes</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#A5ABB0]">{product.allergens}</p></div>}
              {product.usageDirections && <div><h2 className="text-sm font-bold text-white">Conseils d’utilisation</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#A5ABB0]">{product.usageDirections}</p></div>}
              {product.manufacturerInfo && <div><h2 className="text-sm font-bold text-white">Informations fabricant</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#A5ABB0]">{product.manufacturerInfo}</p></div>}
            </section>
          )}

          <div className="mt-8 space-y-3 lg:mt-9">
            {available ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#C8FF3D] px-5 py-3 text-center text-sm font-extrabold text-[#101214] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#d8ff70] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8FF3D]">
                Contacter le vendeur sur WhatsApp <span aria-hidden="true">↗</span>
              </a>
            ) : <button type="button" disabled className="min-h-14 w-full cursor-not-allowed rounded-xl bg-[#292E32] px-5 text-sm font-bold text-[#7F8991]">Produit indisponible</button>}
            <button type="button" onClick={() => void handleShare()} className="flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#C8FF3D]/60 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8FF3D]">
              {shareFeedback || 'Partager ce produit'}
            </button>
            <p className="text-center text-xs leading-5 text-[#7F8991]">La disponibilité, le prix final et les modalités d’achat sont à confirmer directement avec le vendeur.</p>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10 sm:mt-20">
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">À découvrir</p><h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">Dans la même catégorie</h2></div>
            <button type="button" onClick={() => navigate('/catalogue')} className="shrink-0 text-xs font-bold text-[#C8FF3D] hover:underline sm:text-sm">Tout voir</button>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => <ProductCard key={item.id} product={item} onOpen={(nextSlug) => navigate(`/produit/${nextSlug}`)} />)}
          </div>
        </section>
      )}
      <div className="mt-12 border-t border-white/10 pt-7"><Button variant="secondary" onClick={() => navigate('/catalogue')}>Continuer à explorer les produits</Button></div>
    </div>
  );
};
