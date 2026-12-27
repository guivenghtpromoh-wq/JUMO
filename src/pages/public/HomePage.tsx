import React from 'react';
import { Whey3DShowcase } from '../../components/product/Whey3DShowcase.tsx';
import { ArrowIcon } from '../../icons/JumoIcons.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import { Button, ImageWithFallback, Skeleton } from '../../components/ui/Primitives.tsx';

interface HomePageProps { navigate: (to: string) => void; }

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { categories, products, loadingCatalog, catalogError, refreshCatalog, settings } = useStore();
  const whatsappNumber = (settings.whatsappPhone || '50955362378').replace(/\D/g, '') || '50955362378';
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=Bonjour%2C%20je%20souhaite%20avoir%20des%20informations%20sur%20vos%20produits.`;
  const availableProducts = products.filter((product) => product.status === 'published');
  const featured = availableProducts.filter((product) => product.isFeatured).slice(0, 4);
  const displayProducts = featured.length ? featured : availableProducts.slice(0, 4);
  const presentationProduct = availableProducts.find((product) => product.productType === 'nutrition' && product.primaryImageUrl)\n    || availableProducts.find((product) => product.primaryImageUrl);

  useSeo({
    title: 'JUMO — Nutrition et équipements sportifs',
    description: 'Découvrez la nutrition sportive, les accessoires, les vêtements et les chaussures de sport JUMO.',
    canonicalUrl: 'https://jumo-vitrine.pages.dev/',
  });

  const visibleCategories = categories;

  return (
    <div className="overflow-hidden">
      <section className="relative isolate border-b border-white/10 bg-[#101214]">
        <div className="pointer-events-none absolute -right-24 top-0 h-[460px] w-[460px] rounded-full bg-[#C8FF3D]/[0.07] blur-[110px]" />
        <div className="mx-auto grid min-h-[570px] max-w-[1320px] items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="relative z-10 jumo-hero-stagger">
            <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#C8FF3D]">
              <span className="h-px w-8 bg-[#C8FF3D]" /> Nutrition, vêtements & équipements sportifs
            </p>
            <h1 className="max-w-[650px] text-[clamp(2.45rem,8.5vw,4.75rem)] font-extrabold leading-[0.98] tracking-[-0.055em] text-white sm:text-6xl lg:text-[76px]">
              Découvrez les produits qui vous <span className="text-[#C8FF3D]">font avancer.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-[#A5ABB0] sm:text-lg">
              Protéines, shakers, gants, vêtements et chaussures : trouvez l’essentiel pour votre entraînement, puis contactez directement le vendeur.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => navigate('/catalogue')}>Explorer les produits <ArrowIcon size={17} /></Button>
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center rounded-lg border border-white/15 px-5 text-sm font-bold text-white transition-all hover:border-[#C8FF3D]/60 hover:bg-white/5">Contacter le vendeur</a>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-xs font-semibold uppercase tracking-wider text-[#7F8991]">
              <span>Nutrition & compléments</span><span>Équipements & vêtements</span><span>Contact direct</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[610px] jumo-hero-stagger">
            <div className="absolute -inset-4 rounded-[34px] border border-[#C8FF3D]/15 rotate-3" />
            {presentationProduct?.productType === 'nutrition' && presentationProduct.primaryImageUrl ? (
              <Whey3DShowcase productName={presentationProduct.name} imageUrl={presentationProduct.primaryImageUrl} />
            ) : (
              <div className="relative aspect-[5/5.2] overflow-hidden rounded-[28px] border border-white/10 bg-[#191D21] shadow-2xl">
                {presentationProduct ? <ImageWithFallback src={presentationProduct.primaryImageUrl} alt={presentationProduct.name} className="h-full w-full object-contain p-7 sm:p-10" /> : (
                  <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_42%,rgba(200,255,61,0.12),transparent_48%),linear-gradient(145deg,#202429,#101214)]">
                    <div className="max-w-xs px-8 text-center">
                      <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#C8FF3D]/30 bg-[#C8FF3D]/10 text-4xl font-black text-[#C8FF3D]">J</div>
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C8FF3D]">JUMO</p>
                      <p className="mt-3 text-sm leading-6 text-[#A5ABB0]">Les nouveautés publiées apparaîtront ici.</p>
                    </div>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-6 pt-24">
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF3D]">{presentationProduct ? 'Produit présenté' : 'Catalogue officiel'}</p>
                  <p className="mt-2 text-2xl font-extrabold text-white">{presentationProduct ? presentationProduct.name : 'Produits publiés par le vendeur.'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="jumo-scroll-reveal mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">Parcourir</p><h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Explorer par catégorie</h2><p className="mt-2 text-sm text-[#929BA3]">Trouvez rapidement ce que vous recherchez.</p></div>
          <button onClick={() => navigate('/catalogue')} className="hidden text-sm font-bold text-[#C8FF3D] hover:underline sm:block">Tout voir →</button>
        </div>
        {visibleCategories.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {visibleCategories.slice(0, 5).map((category, index) => (
            <button key={category.id} onClick={() => navigate(`/catalogue?cat=${category.slug}`)} className={`jumo-category-card jumo-category-delay-${index % 5} group relative aspect-[0.88] overflow-hidden rounded-2xl border border-white/10 bg-[#191D21] text-left`}>
              <ImageWithFallback src={category.imageUrl} alt={category.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4"><span className="text-[10px] font-bold uppercase tracking-widest text-[#C8FF3D]">0{index + 1}</span><h3 className="mt-1 text-sm font-extrabold text-white sm:text-base">{category.name}</h3></div>
            </button>
          ))}
        </div> : <p className="rounded-xl border border-dashed border-white/10 px-5 py-8 text-sm text-[#929BA3]">Les familles de produits seront affichées ici dès leur configuration par l’administrateur.</p>}
      </section>

      <section className="jumo-scroll-reveal border-y border-white/5 bg-[#0B0D0F] py-16 lg:py-20">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">À découvrir</p><h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Notre sélection</h2></div><button onClick={() => navigate('/catalogue')} className="text-sm font-bold text-[#C8FF3D] hover:underline">Voir le catalogue →</button></div>
          {loadingCatalog ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0,1,2,3].map((item) => <Skeleton key={item} className="h-[390px]" />)}</div> :
            catalogError ? <div className="rounded-2xl border border-[#E35D5B]/30 bg-[#E35D5B]/[0.06] p-8 text-center"><p className="text-sm text-[#F5F5F5]">{catalogError}</p><Button variant="secondary" className="mt-4" onClick={() => void refreshCatalog()}>Réessayer</Button></div> :
            displayProducts.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{displayProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={(slug) => navigate(`/produit/${slug}`)} />)}</div> :
            <div className="rounded-2xl border border-white/10 bg-[#191D21] p-8 text-center sm:p-10"><h3 className="text-lg font-bold text-white">Le catalogue arrive bientôt</h3><p className="mt-2 text-sm text-[#929BA3]">Les produits seront affichés ici dès leur publication.</p></div>}
        </div>
      </section>

      <section className="jumo-scroll-reveal mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="relative overflow-hidden rounded-[28px] border border-[#C8FF3D]/20 bg-[#191D21] p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-[#C8FF3D]/10 blur-[90px]" />
          <div className="relative max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF3D]">Besoin d'un renseignement ?</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Équipez votre entraînement avec JUMO.</h2><p className="mt-4 text-sm leading-6 text-[#A5ABB0]">Une question sur une protéine, une taille, une pointure ou un accessoire ? Le vendeur vous répond directement sur WhatsApp.</p><a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex h-12 items-center rounded-lg bg-[#C8FF3D] px-6 text-sm font-extrabold text-[#101214] transition-all hover:-translate-y-0.5 hover:bg-[#d8ff70]">Contacter sur WhatsApp <span className="ml-3">↗</span></a></div>
        </div>
      </section>
    </div>
  );
};
