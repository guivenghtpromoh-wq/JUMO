import React, { useMemo, useState } from 'react';
import { FilterIcon, ScaleIcon, SearchIcon } from '../../icons/JumoIcons.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import { ProductCompareModal } from '../../components/product/ProductCompareModal.tsx';
import { Button, Input, Select, Skeleton, useToast } from '../../components/ui/Primitives.tsx';
import type { Product } from '../../types/index.ts';

interface CatalogPageProps {
  params: URLSearchParams;
  navigate: (to: string) => void;
}

const PAGE_SIZE = 12;

export const CatalogPage: React.FC<CatalogPageProps> = ({ params, navigate }) => {
  const { products, categories, brands, loadingCatalog, catalogError, refreshCatalog } = useStore();
  const toast = useToast();

  const [query, setQuery] = useState(params.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(params.get('cat') || '');
  const [brandFilter, setBrandFilter] = useState(params.get('brand') || '');
  const [formatFilter, setFormatFilter] = useState('');
  const [flavorFilter, setFlavorFilter] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState(params.get('sort') || 'featured');
  const [page, setPage] = useState(1);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [compareOpen, setCompareOpen] = useState(params.get('compare') === '1');
  const selectedCategoryId = categories.find(
    (category) => category.id === categoryFilter || category.slug === categoryFilter,
  )?.id || categoryFilter;

  useSeo({
    title: 'Catalogue sport & nutrition — JUMO',
    description:
      'Parcourez les protéines, accessoires, vêtements, chaussures et équipements sportifs JUMO par catégorie, marque, prix et disponibilité.',
    canonicalUrl: 'https://jumo-vitrine.pages.dev/catalogue',
  });

  const allFormats = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.formats || []))).sort(),
    [products],
  );
  const allFlavors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.flavors || []))).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minC = minPrice ? Math.round(Number(minPrice) * 100) : null;
    const maxC = maxPrice ? Math.round(Number(maxPrice) * 100) : null;

    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.subtitle || ''} ${p.brandName || ''} ${p.categoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (brandFilter && p.brandId !== brandFilter) return false;
      if (formatFilter && !(p.formats || []).includes(formatFilter)) return false;
      if (flavorFilter && !(p.flavors || []).includes(flavorFilter)) return false;
      if (onlyInStock && p.totalStock <= 0) return false;
      if (minC !== null && !Number.isNaN(minC) && p.priceCents < minC) return false;
      if (maxC !== null && !Number.isNaN(maxC) && p.priceCents > maxC) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.priceCents - b.priceCents);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.priceCents - a.priceCents);
        break;
      case 'protein-desc':
        sorted.sort((a, b) => b.proteinGramsPerServing - a.proteinGramsPerServing);
        break;
      case 'bestsellers':
        sorted.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
        break;
      default:
        sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return sorted;
  }, [products, query, selectedCategoryId, brandFilter, formatFilter, flavorFilter, onlyInStock, minPrice, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('');
    setBrandFilter('');
    setFormatFilter('');
    setFlavorFilter('');
    setOnlyInStock(false);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
    setPage(1);
  };

  const toggleCompare = (prod: Product) => {
    setCompareList((prev) => {
      if (prev.some((x) => x.id === prod.id)) {
        return prev.filter((x) => x.id !== prod.id);
      }
      if (prev.length >= 3) {
        toast.push('Vous pouvez comparer jusqu’à 3 produits simultanément.', 'info');
        return prev;
      }
      toast.push(`${prod.name} ajouté au comparateur.`, 'success');
      return [...prev, prod];
    });
  };

  const FilterControls = (
    <div className="space-y-5">
      <div>
        <div className="relative">
          <SearchIcon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A5ABB0]" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher protéines, gants, vêtements, chaussures..."
            aria-label="Rechercher dans le catalogue"
            className="pl-10"
          />
        </div>
      </div>

      <Select
        label="Catégorie"
        value={selectedCategoryId}
        onChange={(e) => {
          setCategoryFilter(e.target.value);
          setPage(1);
        }}
      >
        <option value="">Toutes les catégories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>

      {brands.length > 0 && (
        <Select
          label="Marque"
          value={brandFilter}
          onChange={(e) => {
            setBrandFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Toutes les marques</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      )}

      {allFormats.length > 0 && (
        <Select
          label="Taille, pointure ou format"
          value={formatFilter}
          onChange={(e) => {
            setFormatFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tous les formats</option>
          {allFormats.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      )}

      {allFlavors.length > 0 && (
        <Select
          label="Couleur ou saveur"
          value={flavorFilter}
          onChange={(e) => {
            setFlavorFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Toutes les saveurs</option>
          {allFlavors.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Prix minimum (HTG)"
          type="number"
          min="0"
          value={minPrice}
          onChange={(e) => {
            setMinPrice(e.target.value);
            setPage(1);
          }}
          placeholder="0"
        />
        <Input
          label="Prix maximum (HTG)"
          type="number"
          min="0"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          placeholder="150"
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-[#F5F5F5] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(e) => {
            setOnlyInStock(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-[#C8FF3D]"
        />
        En stock uniquement
      </label>

      <Button variant="secondary" size="sm" onClick={resetFilters} className="w-full">
        Réinitialiser les filtres
      </Button>
    </div>
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#343A40]">
        <div>
          <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight text-[#F5F5F5]" >Tous les produits</h1>
          <p className="text-sm text-[#A5ABB0] mt-1 tabular-nums">
            {filtered.length} produit{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          {compareList.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <ScaleIcon size={16} />
              Comparer ({compareList.length})
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            aria-expanded={showFiltersMobile}
            aria-controls="catalog-mobile-filters"
            onClick={() => setShowFiltersMobile((v) => !v)}
          >
            <FilterIcon size={16} />
            {showFiltersMobile ? 'Masquer les filtres' : 'Filtres'}
          </Button>
          <select
            aria-label="Trier les produits"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-md border border-[#343A40] bg-[#202429] px-3 text-xs font-medium text-[#F5F5F5] outline-none focus:border-[#C8FF3D] sm:flex-none"
          >
            <option value="featured">Sélection JUMO</option>
            <option value="bestsellers">Sélection du vendeur</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
            <option value="protein-desc">Protéines / dose (décroissant)</option>
          </select>
        </div>
      </div>

      <div id="catalog-mobile-filters" hidden={!showFiltersMobile} className="mb-6 rounded-2xl border border-[#343A40] bg-[#191D21] p-4 sm:p-5 lg:hidden">
        {FilterControls}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="sticky top-24 hidden rounded-2xl border border-[#343A40] bg-[#191D21] p-5 lg:col-span-3 lg:block">
          <h2 className="text-sm font-semibold text-[#F5F5F5] mb-4">Filtrer</h2>
          {FilterControls}
        </aside>

        <div className="lg:col-span-9">
          {catalogError && (
            <div className="mb-6 bg-[#E35D5B]/10 border border-[#E35D5B]/40 rounded-lg p-5 flex items-center justify-between gap-4">
              <p className="text-sm text-[#F5F5F5]">{catalogError}</p>
              <Button variant="secondary" size="sm" onClick={() => void refreshCatalog()}>
                Réessayer
              </Button>
            </div>
          )}

          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-[370px]" />
              ))}
            </div>
          ) : paged.length === 0 ? (
            <div className="rounded-2xl border border-[#343A40] bg-[#191D21] px-5 py-12 text-center sm:px-10">
              <h3 className="text-lg font-semibold text-[#F5F5F5]">Aucun produit trouvé</h3>
              <p className="text-sm text-[#A5ABB0] mt-2">
                Ajustez vos filtres ou réinitialisez votre recherche pour parcourir tout le catalogue.
              </p>
              <div className="mt-5">
                <Button variant="secondary" onClick={resetFilters}>
                  Afficher tout le catalogue
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {paged.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onOpen={(slug) => navigate(`/produit/${slug}`)}
                    onToggleCompare={toggleCompare}
                    isCompared={compareList.some((x) => x.id === p.id)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((x) => Math.max(1, x - 1))}
                  >
                    Précédent
                  </Button>
                  <span className="px-3 text-sm text-[#A5ABB0] tabular-nums">
                    Page {page} / {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((x) => Math.min(totalPages, x + 1))}
                  >
                    Suivant
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ProductCompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        products={compareList}
        onRemove={(id) => setCompareList((prev) => prev.filter((p) => p.id !== id))}
        onOpenProduct={(slug) => navigate(`/produit/${slug}`)}
      />
    </div>
  );
};
