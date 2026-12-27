import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../../src/lib/supabaseConfig.ts';

export const CANONICAL_ORIGIN = 'https://jumo-vitrine.pages.dev';
const PAGE_SIZE = 1000;
const SITEMAP_LIMIT = 50000;

export interface ProductSeoRecord {
  slug: string;
  name?: string;
  subtitle?: string | null;
  description?: string | null;
  primary_image_url?: string | null;
  price_cents?: number | string | null;
  total_stock?: number | string | null;
  updated_at?: string | null;
  brand?: { name?: string | null } | null;
  category?: { name?: string | null } | null;
}

const supabaseHeaders = {
  apikey: SUPABASE_PUBLISHABLE_KEY,
  accept: 'application/json',
};

async function queryProducts(params: URLSearchParams, range?: string): Promise<ProductSeoRecord[]> {
  const url = new URL('/rest/v1/products', SUPABASE_URL);
  url.search = params.toString();
  const headers = new Headers(supabaseHeaders);
  if (range) {
    headers.set('Range-Unit', 'items');
    headers.set('Range', range);
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    throw new Error(`Supabase catalogue query failed: HTTP ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('Supabase catalogue response was not an array');
  return data as ProductSeoRecord[];
}

export async function fetchPublishedProducts(): Promise<ProductSeoRecord[]> {
  const products: ProductSeoRecord[] = [];
  for (let offset = 0; offset < SITEMAP_LIMIT; offset += PAGE_SIZE) {
    const params = new URLSearchParams({
      select: 'slug,updated_at',
      status: 'eq.published',
      order: 'updated_at.desc',
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    const page = await queryProducts(params);
    products.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return products.slice(0, SITEMAP_LIMIT);
}

export async function fetchPublishedProduct(slug: string): Promise<ProductSeoRecord | null> {
  if (!slug || slug.length > 180) return null;
  const params = new URLSearchParams({
    select: 'slug,name,subtitle,description,primary_image_url,price_cents,total_stock,updated_at,brand:brands(name),category:categories(name)',
    slug: `eq.${slug}`,
    status: 'eq.published',
    limit: '1',
  });
  const products = await queryProducts(params);
  return products[0] ?? null;
}

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character] ?? character);
}

export function buildSitemapXml(products: ProductSeoRecord[], origin = CANONICAL_ORIGIN): string {
  const staticPaths = [
    ['/', 'daily', '1.0'],
    ['/catalogue', 'daily', '0.9'],
    ['/infos/nutrition-sportive', 'monthly', '0.7'],
    ['/infos/equipement-sportif', 'monthly', '0.7'],
    ['/infos/acheter-articles-sport-haiti', 'monthly', '0.7'],
    ['/infos/choisir-proteine-poudre', 'monthly', '0.7'],
    ['/infos/whey-proteine-guide', 'monthly', '0.7'],
    ['/infos/isolate-concentre-whey', 'monthly', '0.7'],
    ['/infos/lire-etiquette-complement', 'monthly', '0.7'],
    ['/infos/shaker-sport-choisir', 'monthly', '0.7'],
    ['/infos/gants-musculation-guide', 'monthly', '0.7'],
    ['/infos/vetements-sport-choisir', 'monthly', '0.7'],
    ['/infos/chaussures-sport-pointure', 'monthly', '0.7'],
    ['/infos/chaussures-running-criteres', 'monthly', '0.7'],
    ['/infos/sac-sport-choisir', 'monthly', '0.7'],
    ['/infos/accessoires-entrainement-maison', 'monthly', '0.7'],
    ['/infos/equipement-fitness-debutant', 'monthly', '0.7'],
    ['/infos/accessoires-salle-sport', 'monthly', '0.7'],
    ['/infos/entretien-vetements-sport', 'monthly', '0.7'],
    ['/infos/entretien-chaussures-sport', 'monthly', '0.7'],
    ['/infos/hydration-entrainement', 'monthly', '0.7'],
    ['/infos/preparer-sac-entrainement', 'monthly', '0.7'],
    ['/infos/comparer-prix-articles-sport', 'monthly', '0.7'],
    ['/infos/acheter-en-ligne-sport-haiti', 'monthly', '0.7'],
    ['/infos/nutrition-sportive-debutant', 'monthly', '0.7'],
    ['/infos/choisir-accessoires-sport', 'monthly', '0.7'],
    ['/infos/a-propos', 'monthly', '0.6'],
    ['/infos/faq', 'monthly', '0.6'],
    ['/infos/livraison', 'monthly', '0.5'],
    ['/infos/retours', 'monthly', '0.5'],
    ['/infos/contact', 'monthly', '0.5'],
    ['/infos/cgv', 'yearly', '0.4'],
    ['/infos/confidentialite', 'yearly', '0.3'],
    ['/infos/cookies', 'yearly', '0.3'],
  ] as const;

  const urls = staticPaths.map(([path, changefreq, priority]) =>
    `  <url><loc>${escapeXml(new URL(path, origin).toString())}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`,
  );

  for (const product of products) {
    if (!product.slug || product.slug.length > 180) continue;
    const loc = new URL(`/produit/${encodeURIComponent(product.slug)}`, origin).toString();
    const lastmod = product.updated_at && Number.isFinite(Date.parse(product.updated_at))
      ? `<lastmod>${new Date(product.updated_at).toISOString()}</lastmod>`
      : '';
    urls.push(`  <url><loc>${escapeXml(loc)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.8</priority></url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function buildProductJsonLd(product: ProductSeoRecord, canonicalUrl: string): Record<string, unknown> {
  const price = Number(product.price_cents ?? 0) / 100;
  const stock = Number(product.total_stock ?? 0);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name || 'Produit JUMO',
    description: product.description || product.subtitle || product.name || 'Produit du catalogue JUMO',
    ...(product.primary_image_url ? { image: [product.primary_image_url] } : {}),
    ...(product.brand?.name ? { brand: { '@type': 'Brand', name: product.brand.name } } : {}),
    ...(product.category?.name ? { category: product.category.name } : {}),
    sku: product.slug,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'HTG',
      price: Number.isFinite(price) ? price.toFixed(2) : '0.00',
      availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
}

export interface ProductPageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  imageUrl?: string | null;
  jsonLd?: Record<string, unknown>;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

function setMeta(html: string, attribute: 'name' | 'property', key: string, value: string): string {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<meta(?=[^>]*\\b${attribute}=["']${escapedKey}["'])[^>]*>`, 'i');
  const tag = `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n</head>`);
}

export function injectProductMetadata(html: string, metadata: ProductPageMetadata): string {
  let output = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metadata.title)}</title>`);
  if (!/<title>[\s\S]*?<\/title>/i.test(html)) {
    output = output.replace('</head>', `  <title>${escapeHtml(metadata.title)}</title>\n</head>`);
  }
  output = setMeta(output, 'name', 'description', metadata.description);
  output = setMeta(output, 'name', 'robots', metadata.robots);
  output = setMeta(output, 'property', 'og:type', 'product');
  output = setMeta(output, 'property', 'og:title', metadata.title);
  output = setMeta(output, 'property', 'og:description', metadata.description);
  output = setMeta(output, 'property', 'og:url', metadata.canonicalUrl);
  output = setMeta(output, 'name', 'twitter:card', metadata.imageUrl ? 'summary_large_image' : 'summary');
  output = setMeta(output, 'name', 'twitter:title', metadata.title);
  output = setMeta(output, 'name', 'twitter:description', metadata.description);
  if (metadata.imageUrl) {
    output = setMeta(output, 'property', 'og:image', metadata.imageUrl);
    output = setMeta(output, 'name', 'twitter:image', metadata.imageUrl);
  }

  const canonicalTag = `<link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />`;
  const canonicalPattern = /<link(?=[^>]*\brel=["']canonical["'])[^>]*>/i;
  output = canonicalPattern.test(output)
    ? output.replace(canonicalPattern, canonicalTag)
    : output.replace('</head>', `  ${canonicalTag}\n</head>`);

  if (metadata.jsonLd) {
    const json = JSON.stringify(metadata.jsonLd).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
    output = output.replace('</head>', `  <script type="application/ld+json">${json}</script>\n</head>`);
  }
  return output;
}
