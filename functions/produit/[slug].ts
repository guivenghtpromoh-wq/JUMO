import {
  buildProductJsonLd,
  CANONICAL_ORIGIN,
  fetchPublishedProduct,
  injectProductMetadata,
} from '../_shared/catalogSeo.ts';

interface ProductRouteContext {
  params: { slug: string };
  next: () => Promise<Response>;
}

export async function onRequestGet(context: ProductRouteContext): Promise<Response> {
  const page = await context.next();
  if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return page;

  try {
    const product = await fetchPublishedProduct(context.params.slug);
    const canonicalUrl = new URL(`/produit/${encodeURIComponent(context.params.slug)}`, CANONICAL_ORIGIN).toString();
    const html = await page.text();

    if (!product) {
      const body = injectProductMetadata(html, {
        title: 'Produit introuvable — JUMO',
        description: 'Cet article n’est plus disponible dans le catalogue public JUMO.',
        canonicalUrl,
        robots: 'noindex, follow',
      });
      const headers = new Headers(page.headers);
      headers.set('Cache-Control', 'public, max-age=60, s-maxage=60');
      return new Response(body, { status: page.status, statusText: page.statusText, headers });
    }

    const description = (product.description || product.subtitle || `Découvrez ${product.name} dans le catalogue JUMO.`)
      .replace(/\s+/g, ' ')
      .slice(0, 160);
    const body = injectProductMetadata(html, {
      title: `${product.name} — JUMO`,
      description,
      canonicalUrl,
      robots: 'index, follow',
      imageUrl: product.primary_image_url,
      jsonLd: buildProductJsonLd(product, canonicalUrl),
    });
    const headers = new Headers(page.headers);
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(body, { status: page.status, statusText: page.statusText, headers });
  } catch (error) {
    console.error('Product SEO rendering failed:', error);
    return page;
  }
}
