import { buildSitemapXml, fetchPublishedProducts } from './_shared/catalogSeo.ts';

export async function onRequestGet(): Promise<Response> {
  try {
    const products = await fetchPublishedProducts();
    return new Response(buildSitemapXml(products), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Dynamic sitemap generation failed:', error);
    return new Response('Sitemap temporarily unavailable', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'Retry-After': '60',
      },
    });
  }
}
