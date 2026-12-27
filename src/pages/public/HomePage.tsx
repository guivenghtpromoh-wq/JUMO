import React, { useEffect, useState } from 'react';
import { ArrowIcon, StarIcon } from '../../icons/JumoIcons.tsx';
import { JUMO_ASSETS } from '../../data/initialCatalog.ts';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { UI_COPY } from '../../lib/format.ts';
import { newsletterSchema } from '../../lib/validation.ts';
import { listApprovedReviews, subscribeNewsletter } from '../../services/firestoreService.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import { Button, ImageWithFallback, Input, Skeleton, useToast } from '../../components/ui/Primitives.tsx';
import type { Review } from '../../types/index.ts';

interface HomePageProps {
  navigate: (to: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { categories, products, loadingCatalog, language } = useStore();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const copy = UI_COPY[language];
  const [reviews, setReviews] = useState<Review[]>([]);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useSeo({
    title: 'JUMO — Nutrition Sportive & Protéines Premium',
    description:
      'Boutique officielle JUMO : whey isolate, whey concentrate, caséine micellaire, protéines végétales et mass gainers. Fuel Your Potential.',
  });

  useEffect(() => {
    void listApprovedReviews(6).then(setReviews).catch(() => setReviews([]));
  }, []);

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const featured = products.filter((p) => p.isFeatured).slice(0, 3);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email, language });
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Adresse invalide.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletter(parsed.data.email, parsed.data.language);
      setEmail('');
      toast.push('Inscription confirmée. Merci !', 'success');
    } catch {
      toast.push('Impossible d’enregistrer votre inscription pour le moment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* D. Hero Section — Editorial split composition */}
      <section className="relative bg-[#101214] overflow-hidden border-b border-[#343A40]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px] lg:min-h-[620px]">
            <div className="lg:col-span-6 flex flex-col justify-center py-12 lg:py-20 pr-0 lg:pr-12 relative z-10">
              <p className="text-xs font-semibold text-[#C8FF3D] tracking-wide mb-4">
                {copy.tagline}
              </p>
              <h1 className="text-[36px] leading-[1.08] sm:text-[48px] lg:text-[60px] font-extrabold tracking-tight text-[#F5F5F5] max-w-xl">
                {copy.heroTitle}
              </h1>
              <p className="mt-5 text-[15px] sm:text-base text-[#A5ABB0] leading-relaxed max-w-lg">
                {copy.heroSubtitle}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => navigate('/catalogue')}>
                  {copy.shopAll}
                  <ArrowIcon size={18} />
                </Button>
                <Button variant="secondary" size="lg" onClick={() => navigate('/catalogue?compare=1')}>
                  {copy.compareProducts}
                </Button>
              </div>
              {isAdmin && products.length === 0 && !loadingCatalog && (
                <div className="mt-6 pt-5 border-t border-[#343A40] max-w-lg">
                  <p className="text-xs text-[#A5ABB0] mb-2">
                    Espace propriétaire détecté : aucun produit publié en base.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/parametres')}
                    className="text-xs font-semibold text-[#C8FF3D] hover:underline cursor-pointer"
                  >
                    Initialiser le catalogue JUMO depuis l’administration
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] lg:min-h-full -mx-4 sm:-mx-6 lg:mx-0">
              <ImageWithFallback
                src={JUMO_ASSETS.heroLineup}
                alt="Gamme de protéines JUMO et shaker mat"
                loading="eager"
                className="w-full h-full object-cover object-right lg:object-center"
                containerClassName="w-full h-full"
              />
              <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#101214] to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* E. Product Categories */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5] tracking-tight">
              {copy.categoriesTitle}
            </h2>
            <p className="text-sm text-[#A5ABB0] mt-1">
              Explorez chaque formule selon vos objectifs d’apport protéique et énergétique.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/catalogue')}
            className="text-sm font-semibold text-[#C8FF3D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tout voir
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          {(categories.length > 0
            ? categories
            : [
                { id: 'whey-isolate', slug: 'whey-isolate', name: 'Whey Isolate', imageUrl: JUMO_ASSETS.wheyIsolate },
                { id: 'whey-concentrate', slug: 'whey-concentrate', name: 'Whey Concentrate', imageUrl: JUMO_ASSETS.wheyConcentrate },
                { id: 'casein', slug: 'casein', name: 'Caséine', imageUrl: JUMO_ASSETS.caseinNight },
                { id: 'plant-protein', slug: 'plant-protein', name: 'Protéine Végétale', imageUrl: JUMO_ASSETS.plantProtein },
                { id: 'mass-gainer', slug: 'mass-gainer', name: 'Mass Gainer', imageUrl: JUMO_ASSETS.massGainer },
              ]
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/catalogue?cat=${cat.slug}`)}
              className="group text-left bg-[#202429] border border-[#343A40] hover:border-[#C8FF3D] rounded-lg overflow-hidden transition-colors cursor-pointer"
            >
              <div className="aspect-square bg-[#16181B] overflow-hidden">
                <ImageWithFallback
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </div>
              <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#F5F5F5] truncate">{cat.name}</span>
                <ArrowIcon size={15} className="text-[#A5ABB0] group-hover:text-[#C8FF3D] shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* F. Best Sellers */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <h2 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5] tracking-tight">
            {copy.bestSellersTitle}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/catalogue?sort=bestsellers')}
            className="text-sm font-semibold text-[#C8FF3D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Voir le catalogue
          </button>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[380px]" />
            ))}
          </div>
        ) : bestSellers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={(slug) => navigate(`/produit/${slug}`)} />
            ))}
          </div>
        ) : (
          <div className="bg-[#202429] border border-[#343A40] rounded-lg p-8 text-center">
            <h3 className="text-base font-semibold text-[#F5F5F5]">{copy.emptyCatalogTitle}</h3>
            <p className="text-sm text-[#A5ABB0] mt-2 max-w-md mx-auto">{copy.emptyCatalogDesc}</p>
          </div>
        )}
      </section>

      {/* I. Brand Presentation & J. Quality — Editorial Light Surface (#F5F2EA) */}
      <section className="bg-[#F5F2EA] text-[#101214] my-14 py-16 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold text-[#4A525A] tracking-wide">
                Identité JUMO
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.12] tracking-tight text-[#101214]">
                Clarté nutritionnelle, sans discours superflu.
              </h2>
              <p className="text-[15px] text-[#343A40] leading-relaxed max-w-xl">
                Chaque fiche produit JUMO présente l’ensemble des macros par dose, la liste d’ingrédients, les allergènes
                déclarés, les variantes disponibles et le stock réel avant l’ajout au panier.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-[#101214]/15">
                <div>
                  <div className="text-base font-bold text-[#101214]">Macros lisibles</div>
                  <p className="text-xs text-[#4A525A] mt-1 leading-relaxed">
                    Protéines, glucides, sucres, lipides et BCAA affichés par portion.
                  </p>
                </div>
                <div>
                  <div className="text-base font-bold text-[#101214]">Variantes suivies</div>
                  <p className="text-xs text-[#4A525A] mt-1 leading-relaxed">
                    Formats, saveurs, numéros de lot et dates suivis en base.
                  </p>
                </div>
                <div>
                  <div className="text-base font-bold text-[#101214]">Commande vérifiée</div>
                  <p className="text-xs text-[#4A525A] mt-1 leading-relaxed">
                    Aucun paiement n’est validé côté navigateur sans confirmation serveur.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <Button variant="light" onClick={() => navigate('/infos/a-propos')}>
                  Découvrir la marque
                  <ArrowIcon size={16} />
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#101214]/10">
                <ImageWithFallback
                  src={JUMO_ASSETS.wheyConcentrate}
                  alt="Présentation produit JUMO sur travertin"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. New Arrivals & H. Featured */}
      {newArrivals.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex items-end justify-between gap-4 mb-8">
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5] tracking-tight">
              {copy.newArrivalsTitle}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/catalogue')}
              className="text-sm font-semibold text-[#C8FF3D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tout découvrir
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={(slug) => navigate(`/produit/${slug}`)} />
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <h2 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5] tracking-tight mb-8">
            {copy.featuredTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={(slug) => navigate(`/produit/${slug}`)} />
            ))}
          </div>
        </section>
      )}

      {/* K. Customer Reviews (only real approved reviews from Firestore) */}
      {reviews.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-[28px] sm:text-[34px] font-bold text-[#F5F5F5] tracking-tight mb-8">
            Avis clients vérifiés
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-[#202429] border border-[#343A40] rounded-lg p-6 flex flex-col gap-3">
                <div className="flex items-center gap-1 text-[#C8FF3D]" aria-label={`${rev.rating} sur 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <StarIcon key={n} size={15} active={n <= rev.rating} />
                  ))}
                </div>
                <h3 className="text-sm font-semibold text-[#F5F5F5]">{rev.title}</h3>
                <p className="text-sm text-[#A5ABB0] leading-relaxed flex-1">{rev.comment}</p>
                <span className="text-xs text-[#F5F5F5] font-medium pt-2 border-t border-[#343A40]">
                  {rev.authorName}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* L. Newsletter */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
        <div className="bg-[#202429] border border-[#343A40] rounded-lg p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-lg">
            <h2 className="text-2xl sm:text-[28px] font-bold text-[#F5F5F5]">{copy.newsletterTitle}</h2>
            <p className="text-sm text-[#A5ABB0] mt-2">{copy.newsletterSubtitle}</p>
          </div>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto lg:min-w-[420px]">
            <div className="flex-1">
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.emailPlaceholder}
                aria-label="Adresse e-mail newsletter"
              />
            </div>
            <Button type="submit" loading={submitting} size="md">
              {copy.subscribe}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
};
