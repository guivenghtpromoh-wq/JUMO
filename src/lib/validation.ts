import { z } from 'zod';

export const LIMITS = {
  NAME_MAX: 140,
  SLUG_MAX: 120,
  DESC_MAX: 4000,
  EMAIL_MAX: 200,
  PHONE_MAX: 40,
  URL_MAX: 500,
  NOTE_MAX: 500,
} as const;

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > LIMITS.URL_MAX) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('/api/media/') ||
    url.startsWith('/src/assets/') ||
    url.startsWith('/assets/')
  );
}

export const newsletterSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.').max(LIMITS.EMAIL_MAX),
  language: z.enum(['fr', 'en']),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Nom trop court.').max(120),
  email: z.string().trim().email('Adresse e-mail invalide.').max(LIMITS.EMAIL_MAX),
  subject: z.string().trim().min(2, 'Sujet requis.').max(140),
  message: z.string().trim().min(10, 'Message trop court (10 caractères min).').max(2500),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Libellé requis.').max(60),
  fullName: z.string().trim().min(2, 'Nom complet requis.').max(120),
  phone: z.string().trim().min(5, 'Téléphone requis.').max(LIMITS.PHONE_MAX),
  line1: z.string().trim().min(3, 'Adresse requise.').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1, 'Ville requise.').max(100),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(30).optional(),
  country: z.string().trim().min(2, 'Pays requis.').max(80),
  isDefault: z.boolean(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, 'Titre trop court.').max(120),
  comment: z.string().trim().min(5, 'Commentaire trop court.').max(1500),
});

export const productSchema = z.object({
  productType: z.enum(['nutrition', 'accessory', 'clothing', 'footwear', 'equipment']),
  name: z.string().trim().min(2, 'Nom requis.').max(LIMITS.NAME_MAX),
  slug: z.string().trim().min(1, 'Slug requis.').max(LIMITS.SLUG_MAX).regex(/^[a-z0-9\-]+$/, 'Lettres minuscules, chiffres et tirets uniquement.'),
  subtitle: z.string().trim().max(200).optional(),
  description: z.string().trim().max(LIMITS.DESC_MAX),
  categoryId: z.string().trim().min(1, 'Catégorie requise.').max(128),
  brandId: z.string().trim().min(1, 'Marque requise.').max(128),
  status: z.enum(['draft', 'published', 'archived']),
  priceCents: z.number().int().min(1, 'Le prix doit être supérieur à zéro.').max(100000000),
  compareAtCents: z.number().int().min(0).max(100000000).optional(),
  proteinGramsPerServing: z.number().min(0).max(200),
  servingSizeGrams: z.number().min(1).max(500),
  servingsCount: z.number().int().min(0).max(1000).optional(),
  caloriesPerServing: z.number().int().min(0).max(5000).optional(),
  carbsGramsPerServing: z.number().min(0).max(500).optional(),
  fatGramsPerServing: z.number().min(0).max(200).optional(),
  sugarGramsPerServing: z.number().min(0).max(300).optional(),
  bcaaGramsPerServing: z.number().min(0).max(50).optional(),
  ingredients: z.string().trim().max(2000).optional(),
  allergens: z.string().trim().max(500).optional(),
  manufacturerInfo: z.string().trim().max(500).optional(),
  usageDirections: z.string().trim().max(1000).optional(),
  primaryImageUrl: z.string().trim().max(LIMITS.URL_MAX).refine(isSafeMediaUrl, 'URL média non autorisée.').optional(),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
  isNewArrival: z.boolean(),
}).refine(
  (product) => product.compareAtCents === undefined || product.compareAtCents > product.priceCents,
  { message: 'Le prix précédent doit être supérieur au prix actuel.', path: ['compareAtCents'] },
);

export const variantSchema = z.object({
  sku: z.string().trim().min(2, 'SKU requis.').max(64),
  formatLabel: z.string().trim().min(1, 'Format requis.').max(60),
  flavorLabel: z.string().trim().min(1, 'Saveur requise.').max(60),
  priceCents: z.number().int().min(1, 'Le prix doit être supérieur à zéro.').max(100000000),
  compareAtCents: z.number().int().min(0).max(100000000).optional(),
  stockQuantity: z.number().int().min(0).max(1000000),
  lowStockThreshold: z.number().int().min(0).max(10000),
  batchNumber: z.string().trim().max(60).optional(),
  expiryDate: z.string().trim().max(20).optional(),
  isAvailable: z.boolean(),
}).refine(
  (variant) => variant.compareAtCents === undefined || variant.compareAtCents > variant.priceCents,
  { message: 'Le prix précédent doit être supérieur au prix actuel.', path: ['compareAtCents'] },
);

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(40).regex(/^[A-Z0-9\-]+$/, 'Code alphanumérique majuscule uniquement.'),
  discountType: z.enum(['percent', 'fixed_cents']),
  value: z.number().int().min(1).max(10000000),
  minSubtotalCents: z.number().int().min(0).max(100000000),
  maxUses: z.number().int().min(0).max(1000000),
  isActive: z.boolean(),
  expiresAt: z.string().trim().max(40).optional(),
});
