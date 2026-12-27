import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getStoreSettings,
  listBrands,
  listCategories,
  listProducts,
  listShippingMethods,
} from '../services/firestoreService.ts';
import type { Brand, Category, Currency, Language, Product, ShippingMethod, StoreSettings } from '../types/index.ts';

interface StoreContextValue {
  settings: StoreSettings;
  language: Language;
  currency: Currency;
  setLanguage: (lang: Language) => void;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  shippingMethods: ShippingMethod[];
  loadingCatalog: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'JUMO',
  tagline: 'Fuel Your Potential.',
  announcementText: 'Découvrez nos produits et contactez directement le vendeur.',
  announcementEnabled: true,
  currency: 'HTG',
  defaultLanguage: 'fr',
  supportEmail: 'contact@jumo-nutrition.com',
  whatsappPhone: '50955362378',
  taxRatePercent: 20,
  catalogSeeded: false,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('jumo_lang');
      return saved === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('jumo_lang', lang);
    } catch {
      // Ignore storage failures
    }
    document.documentElement.lang = lang;
  };

  const refreshSettings = useCallback(async () => {
    try {
      const loaded = await getStoreSettings();
      if (loaded) {
        const merged = { ...DEFAULT_SETTINGS, ...loaded, currency: 'HTG' as const };
        setSettings(merged);
        try {
          const savedLanguage = localStorage.getItem('jumo_lang');
          if (!savedLanguage && (merged.defaultLanguage === 'fr' || merged.defaultLanguage === 'en')) {
            setLanguageState(merged.defaultLanguage);
            document.documentElement.lang = merged.defaultLanguage;
          }
        } catch {
          // Keep the in-memory language if local storage is unavailable.
        }
      }
    } catch (err) {
      console.error('Could not load store settings:', err);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [cats, brs, prods, ships] = await Promise.all([
        listCategories(false),
        listBrands(false),
        listProducts(false),
        listShippingMethods(false),
      ]);
      setCategories(cats);
      setBrands(brs);
      setProducts(prods);
      setShippingMethods(ships);
    } catch (err) {
      console.error('Catalog load error:', err);
      setCatalogError('Impossible de charger le catalogue pour le moment. Vérifiez votre connexion et réessayez.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    void refreshSettings();
    void refreshCatalog();
  }, [refreshSettings, refreshCatalog]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        language,
        currency: 'HTG',
        setLanguage,
        categories,
        brands,
        products,
        shippingMethods,
        loadingCatalog,
        catalogError,
        refreshCatalog,
        refreshSettings,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
