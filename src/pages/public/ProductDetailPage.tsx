import React, { useEffect, useState } from 'react';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatMoney } from '../../lib/format.ts';
import { getProductByIdOrSlug, listProductMedia } from '../../services/firestoreService.ts';
import { Button, ImageWithFallback, Skeleton } from '../../components/ui/Primitives.tsx';
import type { Product, ProductMedia } from '../../types/index.ts';

interface ProductDetailPageProps { slug: string; navigate: (to: string) => void; }
const SELLER_WHATSAPP = '50955362378';

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug, navigate }) => {
  const { currency, language } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [media, setMedia] = useState<ProductMedia[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelected(0);
    setMedia([]);
    void (async () => {
      try {
        const result = await getProductByIdOrSlug(slug, false);
        if (!active) return;
        setProduct(result);
        if (result) {
          try {
            const images = await listProductMedia(result.id);
            if (active) setMedia(images.filter((item) => item.kind === 'image'));
          } catch (mediaError) {
            console.error('Product media load failed:', mediaError);
            if (active) setMedia([]);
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

  useSeo({ title: product ? `${product.name} — JUMO` : 'Produit — JUMO', description: product?.description?.slice(0, 155) || 'Consultez les détails et le prix de ce produit JUMO.' });

  if (loading) return <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 lg:grid-cols-2"><Skeleton className="aspect-square" /><div className="space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-28 w-full" /></div></div>;
  if (!product) return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="text-3xl font-extrabold text-white">Produit introuvable</h1><p className="mt-3 text-sm text-[#A5ABB0]">Ce produit n'est plus disponible dans le catalogue.</p><Button className="mt-6" onClick={() => navigate('/catalogue')}>Retour aux produits</Button></div>;

  const images = media.length ? media : product.primaryImageUrl ? [{ id: 'primary', productId: product.id, kind: 'image' as const, url: product.primaryImageUrl, alt: product.name, sortOrder: 0 }] : [];
  const activeImage = images[selected] || images[0];
  const available = product.status === 'published' && product.totalStock > 0;
  const price = formatMoney(product.priceCents, currency, language);
  const message = `Bonjour, je suis intéressé(e) par le produit « ${product.name} » au prix affiché de ${price}. Est-il disponible ? Voici le lien : ${window.location.href}`;
  const whatsappUrl = `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(message)}`;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
      <nav className="mb-8 flex items-center gap-2 text-xs text-[#858E96]"><button onClick={() => navigate('/')} className="hover:text-white">Accueil</button><span>/</span><button onClick={() => navigate('/catalogue')} className="hover:text-white">Produits</button><span>/</span><span className="text-white">{product.name}</span></nav>
      <div className="grid items-start gap-9 lg:grid-cols-2 lg:gap-14">
        <div className="space-y-3">
          <div className="aspect-square overflow-hidden rounded-[24px] border border-white/10 bg-[#191D21]">{activeImage ? <ImageWithFallback src={activeImage.url} alt={activeImage.alt || product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-[#737D85]">Aucune photo disponible</div>}</div>
          {images.length > 1 && <div className="flex gap-3 overflow-x-auto pb-2">{images.map((image, index) => <button key={image.id} onClick={() => setSelected(index)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${selected === index ? 'border-[#C8FF3D]' : 'border-white/10'}`}><ImageWithFallback src={image.url} alt={image.alt || product.name} className="h-full w-full object-cover" /></button>)}</div>}
        </div>
        <div className="lg:sticky lg:top-28">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">{product.categoryName || 'Collection JUMO'}</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">{product.name}</h1>
          {product.subtitle && <p className="mt-3 text-base text-[#A5ABB0]">{product.subtitle}</p>}
          <p className="mt-7 text-3xl font-extrabold tabular-nums text-white">{price}</p>
          <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${available ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300' : 'border-red-400/20 bg-red-400/10 text-red-300'}`}>{available ? 'Disponibilité à confirmer auprès du vendeur' : 'Actuellement indisponible'}</div>
          <div className="mt-8 border-y border-white/10 py-6"><h2 className="text-sm font-bold text-white">À propos de ce produit</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#A5ABB0]">{product.description || 'Aucune description supplémentaire.'}</p></div>
          <div className="mt-7 space-y-3">
            {available ? <a href={whatsappUrl} target="_blank" rel="noreferrer" className="flex h-14 w-full items-center justify-center rounded-xl bg-[#C8FF3D] px-5 text-sm font-extrabold text-[#101214] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#d8ff70]">Contacter le vendeur sur WhatsApp <span className="ml-3">↗</span></a> : <button disabled className="h-14 w-full cursor-not-allowed rounded-xl bg-[#292E32] text-sm font-bold text-[#7F8991]">Produit indisponible</button>}
            <p className="text-center text-xs leading-5 text-[#7F8991]">La disponibilité et les modalités d'achat sont confirmées directement avec le vendeur sur WhatsApp.</p>
          </div>
        </div>
      </div>
      <section className="mt-16 border-t border-white/10 pt-10"><h2 className="text-2xl font-extrabold text-white">Vous pourriez aussi aimer</h2><div className="mt-6"><Button variant="secondary" onClick={() => navigate('/catalogue')}>Continuer à explorer les produits</Button></div></section>
    </div>
  );
};
