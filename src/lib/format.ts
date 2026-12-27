import type { Timestamp } from 'firebase/firestore';
import type { Currency, Language, OrderStatus, PaymentStatus } from '../types/index.ts';

export function formatMoney(cents: number, currency: Currency = 'EUR', lang: Language = 'fr'): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  const amount = safeCents / 100;
  const locale = lang === 'en' ? 'en-US' : 'fr-FR';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatDate(
  value: Timestamp | Date | string | null | undefined,
  lang: Language = 'fr',
  withTime = false,
): string {
  if (!value) return '—';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  const locale = lang === 'en' ? 'en-US' : 'fr-FR';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `JUMO-${y}${m}${d}-${rand}`;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, { fr: string; en: string; tone: string }> = {
  pending: { fr: 'En attente', en: 'Pending', tone: 'text-[#A5ABB0]' },
  pending_payment: { fr: 'Paiement en attente', en: 'Awaiting payment', tone: 'text-[#E5B85B]' },
  paid: { fr: 'Payée', en: 'Paid', tone: 'text-[#38B879]' },
  preparing: { fr: 'En préparation', en: 'Preparing', tone: 'text-[#C8FF3D]' },
  shipped: { fr: 'Expédiée', en: 'Shipped', tone: 'text-[#73B7FF]' },
  delivered: { fr: 'Livrée', en: 'Delivered', tone: 'text-[#38B879]' },
  cancelled: { fr: 'Annulée', en: 'Cancelled', tone: 'text-[#E35D5B]' },
  refunded: { fr: 'Remboursée', en: 'Refunded', tone: 'text-[#A5ABB0]' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { fr: string; en: string }> = {
  unpaid: { fr: 'Non payé', en: 'Unpaid' },
  processing: { fr: 'Paiement en cours', en: 'Processing' },
  paid: { fr: 'Payé', en: 'Paid' },
  failed: { fr: 'Échoué', en: 'Failed' },
  refunded: { fr: 'Remboursé', en: 'Refunded' },
};

export const UI_COPY: Record<Language, Record<string, string>> = {
  fr: {
    navHome: 'Accueil',
    navCatalog: 'Boutique',
    navSearch: 'Rechercher',
    navAbout: 'À propos',
    navAdmin: 'Administration',
    navAccount: 'Compte',
    navCart: 'Panier',
    tagline: 'Fuel Your Potential.',
    heroTitle: 'Nutrition sportive de précision.',
    heroSubtitle:
      'Protéines filtrées, formules lisibles et valeurs nutritionnelles détaillées pour accompagner chaque phase d’entraînement.',
    shopAll: 'Découvrir la boutique',
    compareProducts: 'Comparer les protéines',
    categoriesTitle: 'Catégories',
    bestSellersTitle: 'Meilleures ventes',
    newArrivalsTitle: 'Nouveautés',
    featuredTitle: 'Sélection JUMO',
    addToCart: 'Ajouter au panier',
    outOfStock: 'Rupture de stock',
    inStock: 'En stock',
    lowStock: 'Stock limité',
    emptyCatalogTitle: 'Le catalogue est en cours de préparation',
    emptyCatalogDesc: 'Aucun produit publié pour le moment. Les produits apparaîtront dès leur publication depuis l’administration.',
    newsletterTitle: 'Restez informé',
    newsletterSubtitle: 'Recevez nos lancements de produits et actualités nutrition.',
    subscribe: 'S’inscrire',
    emailPlaceholder: 'Votre adresse e-mail',
  },
  en: {
    navHome: 'Home',
    navCatalog: 'Shop',
    navSearch: 'Search',
    navAbout: 'About',
    navAdmin: 'Admin',
    navAccount: 'Account',
    navCart: 'Bag',
    tagline: 'Fuel Your Potential.',
    heroTitle: 'Precision sports nutrition.',
    heroSubtitle:
      'Filtered proteins, clear ingredient labels, and detailed nutrition profiles engineered for every training block.',
    shopAll: 'Shop all products',
    compareProducts: 'Compare proteins',
    categoriesTitle: 'Categories',
    bestSellersTitle: 'Best sellers',
    newArrivalsTitle: 'New arrivals',
    featuredTitle: 'Featured formulas',
    addToCart: 'Add to bag',
    outOfStock: 'Out of stock',
    inStock: 'In stock',
    lowStock: 'Low stock',
    emptyCatalogTitle: 'Catalog is being prepared',
    emptyCatalogDesc: 'No products are published yet. Products appear here once published from the admin console.',
    newsletterTitle: 'Stay updated',
    newsletterSubtitle: 'Get notified about new releases and nutrition updates.',
    subscribe: 'Subscribe',
    emailPlaceholder: 'Your email address',
  },
};
