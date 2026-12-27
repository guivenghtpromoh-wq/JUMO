import React, { useEffect, useMemo, useState } from 'react';
import { CloseIcon, SearchIcon } from '../../icons/JumoIcons.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { ProductCard } from '../../components/product/ProductCard.tsx';
import { Button, Input, Skeleton } from '../../components/ui/Primitives.tsx';

interface SearchPageProps {
  params: URLSearchParams;
  navigate: (to: string) => void;
}

const HISTORY_KEY = 'jumo_search_history_v1';

function loadHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export const SearchPage: React.FC<SearchPageProps> = ({ params, navigate }) => {
  const { products, categories, loadingCatalog, catalogError, refreshCatalog } = useStore();
  const [term, setTerm] = useState(params.get('q') || '');
  const [cat, setCat] = useState('');
  const [history, setHistory] = useState<string[]>(() => loadHistory());

  useEffect(() => {
    setTerm(params.get('q') || '');
  }, [params]);

  useSeo({
    title: term ? `Recherche : ${term} — JUMO` : 'Rechercher un produit — JUMO',
    description: 'Recherche instantanée dans le catalogue JUMO par nom, marque, catégorie ou saveur.',
    canonicalUrl: 'https://jumo-vitrine.pages.dev/recherche',
    robots: 'noindex, follow',
  });

  const saveQuery = (value: string) => {
    const clean = value.trim();
    if (clean.length < 2) return;
    const next = [clean, ...history.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    navigate(`/recherche?q=${encodeURIComponent(clean)}`);
  };

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    return products.filter((p) => {
      if (p.status !== 'published') return false;
      if (cat && p.categoryId !== cat) return false;
      if (!q) return false;
      const hay = [
        p.name,
        p.subtitle || '',
        p.brandName || '',
        p.categoryName || '',
        ...(p.flavors || []),
        ...(p.formats || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [products, term, cat]);

  const suggestions = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (q.length < 1) {
      return categories.slice(0, 5).map((c) => c.name);
    }
    const matches = products
      .filter((p) => p.status === 'published')
      .filter((p) => p.name.toLowerCase().includes(q) || (p.brandName || '').toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => p.name);
    return Array.from(new Set(matches));
  }, [products, categories, term]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <h1 className="text-[30px] sm:text-[38px] font-bold text-[#F5F5F5] tracking-tight mb-6">
        Rechercher
      </h1>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          saveQuery(term);
        }}
        className="flex flex-col sm:flex-row gap-3 mb-5"
      >
        <div className="relative flex-1">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A5ABB0]" />
          <Input
            value={term}
            aria-label="Rechercher dans le catalogue JUMO"
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Nom, marque, catégorie ou saveur..."
            className="pl-11 pr-10"
          />
          {term && (
            <button
              type="button"
              onClick={() => { setTerm(''); navigate('/recherche'); }}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5ABB0] hover:text-[#F5F5F5] cursor-pointer"
            >
              <CloseIcon size={16} />
            </button>
          )}
        </div>
        <Button type="submit">Rechercher</Button>
      </form>

      {/* Suggestions & History */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A5ABB0] mb-6 pb-6 border-b border-[#343A40]">
        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span>Suggestions :</span>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setTerm(s);
                  saveQuery(s);
                }}
                className="text-[#F5F5F5] hover:text-[#C8FF3D] underline-offset-4 hover:underline cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span>Récents :</span>
            {history.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => { setTerm(h); saveQuery(h); }}
                className="text-[#C8FF3D] hover:underline cursor-pointer"
              >
                {h}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Filter */}
      {categories.length > 0 && term.trim() && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            type="button"
            aria-pressed={cat === ''}
            onClick={() => setCat('')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer ${
              cat === '' ? 'bg-[#C8FF3D] text-[#101214]' : 'bg-[#202429] text-[#A5ABB0] hover:text-[#F5F5F5]'
            }`}
          >
            Toutes catégories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={cat === c.id}
              onClick={() => setCat(c.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer ${
                cat === c.id ? 'bg-[#C8FF3D] text-[#101214]' : 'bg-[#202429] text-[#A5ABB0] hover:text-[#F5F5F5]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {catalogError && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#E35D5B]/40 bg-[#E35D5B]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#F5F5F5]">{catalogError}</p>
          <Button variant="secondary" size="sm" onClick={() => void refreshCatalog()}>Réessayer</Button>
        </div>
      )}

      {loadingCatalog ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-[360px] rounded-2xl" />)}
        </div>
      ) : !term.trim() ? (
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] px-5 py-12 text-center text-sm text-[#A5ABB0] sm:px-10">
          Saisissez un mot-clé pour afficher instantanément les produits correspondants.
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-[#343A40] bg-[#191D21] px-5 py-12 text-center sm:px-10">
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            Aucun résultat pour « {term} »
          </h2>
          <p className="text-sm text-[#A5ABB0] mt-2">
            Essayez un autre terme ou explorez l’ensemble du catalogue.
          </p>
          <div className="mt-5">
            <Button variant="secondary" onClick={() => navigate('/catalogue')}>
              Parcourir le catalogue
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} onOpen={(slug) => navigate(`/produit/${slug}`)} />
          ))}
        </div>
      )}
    </div>
  );
};
