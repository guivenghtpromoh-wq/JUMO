import test from 'node:test';
import assert from 'node:assert/strict';

import { formatDate, formatMoney, sanitizeId, slugify } from '../src/lib/format.ts';
import {
  contactSchema,
  isSafeMediaUrl,
  newsletterSchema,
  productSchema,
} from '../src/lib/validation.ts';

test('slugify normalizes accents, spaces and punctuation', () => {
  assert.equal(slugify('  Protéine Whey — Vanille!  '), 'proteine-whey-vanille');
});

test('sanitizeId removes unsafe characters and enforces its length limit', () => {
  assert.equal(sanitizeId('sku/été #01'), 'sku_t_01');
  assert.equal(sanitizeId('a'.repeat(140)).length, 128);
});

test('formatMoney handles non-finite values without throwing', () => {
  assert.match(formatMoney(Number.NaN, 'HTG', 'fr'), /0/);
  assert.match(formatMoney(125050, 'HTG', 'fr'), /HTG/);
});

test('formatDate returns a fallback for missing or invalid dates', () => {
  assert.equal(formatDate(null), '—');
  assert.equal(formatDate('not-a-date'), '—');
  assert.notEqual(formatDate('2026-12-27T12:00:00.000Z'), '—');
});

test('media URL validation allows supported paths and rejects unsafe schemes', () => {
  assert.equal(isSafeMediaUrl('https://cdn.example.com/item.webp'), true);
  assert.equal(isSafeMediaUrl('/assets/item.webp'), true);
  assert.equal(isSafeMediaUrl('/api/media/item.webp'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:image/svg+xml;base64,AAAA'), false);
  assert.equal(isSafeMediaUrl('https://example.com/' + 'a'.repeat(510)), false);
});

test('newsletter and contact schemas accept valid input and reject invalid input', () => {
  assert.equal(newsletterSchema.safeParse({ email: 'client@example.com', language: 'fr' }).success, true);
  assert.equal(newsletterSchema.safeParse({ email: 'bad-email', language: 'fr' }).success, false);
  assert.equal(contactSchema.safeParse({
    name: 'Jean Michel',
    email: 'jean@example.com',
    subject: 'Question produit',
    message: 'Je souhaite obtenir des informations sur ce produit.',
  }).success, true);
  assert.equal(contactSchema.safeParse({
    name: 'J',
    email: 'bad-email',
    subject: '',
    message: 'court',
  }).success, false);
});

test('product schema supports non-nutrition products and enforces price integrity', () => {
  const clothingProduct = {
    productType: 'clothing',
    name: 'T-shirt de sport',
    slug: 't-shirt-sport',
    description: 'T-shirt respirant pour entraînement.',
    categoryId: 'cat-clothing',
    brandId: 'brand-jumo',
    status: 'published',
    priceCents: 250000,
    proteinGramsPerServing: 0,
    servingSizeGrams: 1,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
  };

  assert.equal(productSchema.safeParse(clothingProduct).success, true);
  assert.equal(productSchema.safeParse({
    ...clothingProduct,
    compareAtCents: 200000,
  }).success, false);
  assert.equal(productSchema.safeParse({
    ...clothingProduct,
    productType: 'unknown',
  }).success, false);
});
