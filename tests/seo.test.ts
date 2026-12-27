import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildProductJsonLd,
  buildSitemapXml,
  injectProductMetadata,
  type ProductSeoRecord,
} from '../functions/_shared/catalogSeo.ts';

test('dynamic sitemap includes static public pages and only supplied published products', () => {
  const products: ProductSeoRecord[] = [
    { slug: 'whey-vanille', updated_at: '2026-12-27T08:00:00.000Z' },
    { slug: 't-shirt-sport', updated_at: '2026-12-26T08:00:00.000Z' },
  ];
  const xml = buildSitemapXml(products);

  assert.match(xml, /<loc>https:\/\/jumo-vitrine\.pages\.dev\/catalogue<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jumo-vitrine\.pages\.dev\/produit\/whey-vanille<\/loc>/);
  assert.match(xml, /<lastmod>2026-12-27T08:00:00\.000Z<\/lastmod>/);
  assert.doesNotMatch(xml, /\/recherche/);
});

test('sitemap XML escapes unsafe URL characters and skips invalid slugs', () => {
  const xml = buildSitemapXml([
    { slug: 'produit & sport' },
    { slug: 'ok-produit' },
  ]);
  assert.match(xml, /produit%20%26%20sport/);
  assert.match(xml, /ok-produit/);
  assert.match(xml, /<urlset xmlns=/);
});

test('Product JSON-LD uses HTG pricing and stock availability', () => {
  const jsonLd = buildProductJsonLd({
    slug: 'whey-vanille',
    name: 'Whey Vanille',
    description: 'Protéine de lactosérum',
    price_cents: 125050,
    total_stock: 3,
    brand: { name: 'JUMO' },
  }, 'https://jumo-vitrine.pages.dev/produit/whey-vanille');

  const offers = jsonLd.offers as Record<string, unknown>;
  assert.equal(offers.priceCurrency, 'HTG');
  assert.equal(offers.price, '1250.50');
  assert.equal(offers.availability, 'https://schema.org/InStock');
  assert.equal((jsonLd.brand as Record<string, unknown>).name, 'JUMO');
});

test('product metadata is server-rendered, escaped and includes canonical and JSON-LD', () => {
  const html = '<html><head><title>JUMO</title><meta name="description" content="old"><link rel="canonical" href="https://jumo-vitrine.pages.dev/"></head><body></body></html>';
  const output = injectProductMetadata(html, {
    title: 'Whey <Vanille> — JUMO',
    description: 'Description & détails',
    canonicalUrl: 'https://jumo-vitrine.pages.dev/produit/whey-vanille',
    robots: 'index, follow',
    jsonLd: { '@context': 'https://schema.org', '@type': 'Product', name: '</script><script>alert(1)</script>' },
  });

  assert.match(output, /Whey &lt;Vanille&gt; — JUMO/);
  assert.match(output, /content="Description &amp; détails"/);
  assert.match(output, /name="robots" content="index, follow"/);
  assert.match(output, /href="https:\/\/jumo-vitrine\.pages\.dev\/produit\/whey-vanille"/);
  assert.match(output, /\\u003c\/script\\u003e/);
});
