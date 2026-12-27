import { supabase } from '../lib/supabase.ts';
import { sanitizeId } from '../lib/format.ts';
import type { AuditLog, Brand, Category, ContactMessage, InventoryMovement, InventoryReason, Product, ProductMedia, ProductVariant, StoreSettings } from '../types/index.ts';

type Row = Record<string, unknown>;
const toSnake = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(toSnake);
  if (!value || typeof value !== 'object' || value instanceof Date) return value;
  return Object.fromEntries(Object.entries(value as Row).map(([key, item]) => [key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`), toSnake(item)]));
};
const toCamel = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(toCamel);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value as Row).map(([key, item]) => [key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()), toCamel(item)]));
};
const rows = <T>(data: unknown): T[] => (Array.isArray(data) ? data.map((row) => toCamel(row) as T) : []);
const one = <T>(data: unknown): T => toCamel(data) as T;
const fail = (error: { message: string } | null): void => { if (error) throw new Error(error.message); };
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const clean = (value: Row) => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined));
const mapProduct = (row: any): Product => {
  const product = one<Product>(row);
  for (const key of ['priceCents','compareAtCents','proteinGramsPerServing','servingSizeGrams','servingsCount','caloriesPerServing','carbsGramsPerServing','fatGramsPerServing','sugarGramsPerServing','bcaaGramsPerServing','totalStock','ratingAvg','reviewCount'] as const) {
    const value = (product as any)[key];
    if (value !== null && value !== undefined) (product as any)[key] = Number(value);
  }
  return { ...product, categoryName: row.category?.name, brandName: row.brand?.name, categoryId: product.categoryId || '', brandId: product.brandId || '' };
};
const mapVariant = (row: unknown): ProductVariant => {
  const variant = one<ProductVariant>(row);
  for (const key of ['priceCents','compareAtCents','stockQuantity','lowStockThreshold'] as const) {
    const value = (variant as any)[key];
    if (value !== null && value !== undefined) (variant as any)[key] = Number(value);
  }
  return variant;
};

export async function getStoreSettings(): Promise<StoreSettings | null> {
  const { data, error } = await supabase.from('store_settings').select('*').eq('id', 'store').maybeSingle();
  fail(error); if (!data) return null; const settings = one<StoreSettings>(data); if (settings.taxRatePercent !== undefined) settings.taxRatePercent = Number(settings.taxRatePercent); return settings;
}
export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const payload = clean(toSnake(settings) as Row); delete payload.catalog_seeded;
  const { error } = await supabase.from('store_settings').upsert({ id: 'store', ...payload, updated_at: new Date().toISOString() });
  fail(error);
}
export async function writeAuditLog(entry: { actorUid: string; actorEmail?: string; action: string; targetType?: string; targetId?: string; details?: string }): Promise<void> {
  const { error } = await supabase.from('audit_logs').insert({ id: id('log'), actor_uid: entry.actorUid, actor_email: entry.actorEmail, action: entry.action.slice(0,80), target_type: entry.targetType, target_id: entry.targetId, details: entry.details?.slice(0,500) });
  fail(error);
}
export async function listAuditLogs(max = 50): Promise<AuditLog[]> {
  const { data, error } = await supabase.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(max);
  fail(error); return rows<AuditLog>(data);
}
export async function listCategories(includeInactive = false): Promise<Category[]> {
  let q = supabase.from('categories').select('*').order('sort_order').limit(100);
  if (!includeInactive) q = q.eq('is_active', true);
  const { data,error } = await q; fail(error); return rows<Category>(data);
}
export async function saveCategory(categoryId: string, data: Omit<Category,'id'|'createdAt'|'updatedAt'>, isNew: boolean): Promise<void> {
  const payload = { ...clean(toSnake(data) as Row), id: sanitizeId(categoryId), updated_at: new Date().toISOString() };
  const { error } = isNew ? await supabase.from('categories').insert(payload) : await supabase.from('categories').update(payload).eq('id',payload.id);
  fail(error);
}
export async function listBrands(includeInactive = false): Promise<Brand[]> {
  let q = supabase.from('brands').select('*').order('name').limit(100);
  if (!includeInactive) q = q.eq('is_active',true);
  const { data,error } = await q; fail(error); return rows<Brand>(data);
}
export async function saveBrand(brandId: string, data: Omit<Brand,'id'|'createdAt'>, isNew = false): Promise<void> {
  const payload = { ...clean(toSnake(data) as Row), id: sanitizeId(brandId), updated_at: new Date().toISOString() };
  const { error } = isNew ? await supabase.from('brands').insert(payload) : await supabase.from('brands').update(payload).eq('id',payload.id);
  fail(error);
}
export async function listProducts(includeUnpublished = false, max = 120): Promise<Product[]> {
  let q = supabase.from('products').select('*,category:categories(name),brand:brands(name)').order('created_at',{ascending:false}).limit(max);
  if (!includeUnpublished) q = q.eq('status','published');
  const { data,error } = await q; fail(error); return (data || []).map(mapProduct);
}
export async function getProductByIdOrSlug(idOrSlug: string, includeUnpublished = false): Promise<Product | null> {
  const safe = sanitizeId(idOrSlug);
  const selection = '*,category:categories(name),brand:brands(name)';
  let idQuery = supabase.from('products').select(selection).eq('id',safe);
  if (!includeUnpublished) idQuery = idQuery.eq('status','published');
  let { data,error } = await idQuery.maybeSingle();
  fail(error);
  if (!data) {
    let slugQuery = supabase.from('products').select(selection).eq('slug',idOrSlug).limit(1);
    if (!includeUnpublished) slugQuery = slugQuery.eq('status','published');
    const result = await slugQuery.maybeSingle(); data = result.data; error = result.error; fail(error);
  }
  return data ? mapProduct(data) : null;
}
export async function saveProduct(productId: string, payload: Omit<Product,'id'|'createdAt'|'updatedAt'>, isNew: boolean): Promise<void> {
  const mapped = clean(toSnake(payload) as Row); delete mapped.category_name; delete mapped.brand_name; if (mapped.brand_id === '') mapped.brand_id = null;
  const dbPayload = { ...mapped, id: sanitizeId(productId), updated_at: new Date().toISOString() };
  const { error } = isNew ? await supabase.from('products').insert(dbPayload) : await supabase.from('products').update(dbPayload).eq('id',dbPayload.id);
  fail(error);
}
export async function deleteProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id',sanitizeId(productId)); fail(error);
}
export async function listProductVariants(productId: string): Promise<ProductVariant[]> {
  const { data,error } = await supabase.from('product_variants').select('*').eq('product_id',sanitizeId(productId)).order('format_label').limit(100);
  fail(error); return (data || []).map(mapVariant);
}
export async function syncProductRollupFromVariants(productId: string): Promise<void> {
  const variants = await listProductVariants(productId);
  const totalStock = variants.reduce((sum,v)=>sum+(v.isAvailable?Math.max(0,v.stockQuantity):0),0);
  const formats = [...new Set(variants.map(v=>v.formatLabel))].slice(0,15);
  const flavors = [...new Set(variants.map(v=>v.flavorLabel))].slice(0,25);
  const price = variants.length ? Math.min(...variants.map(v=>v.priceCents)) : undefined;
  const update: Row = { total_stock:totalStock,formats,flavors,updated_at:new Date().toISOString() };
  if(price!==undefined) update.price_cents=price;
  const {error}=await supabase.from('products').update(update).eq('id',sanitizeId(productId)); fail(error);
}
export async function saveProductVariant(productId: string, variantId: string, data: Omit<ProductVariant,'id'|'productId'|'updatedAt'>): Promise<void> {
  const payload = { ...clean(toSnake(data) as Row), id:sanitizeId(variantId), product_id:sanitizeId(productId), updated_at:new Date().toISOString() };
  const {error}=await supabase.from('product_variants').upsert(payload); fail(error); await syncProductRollupFromVariants(productId);
}
export async function deleteProductVariant(productId: string, variantId: string): Promise<void> {
  const {error}=await supabase.from('product_variants').delete().eq('id',sanitizeId(variantId)).eq('product_id',sanitizeId(productId)); fail(error); await syncProductRollupFromVariants(productId);
}
export async function adjustProductStock(params:{productId:string;delta:number;reason:InventoryReason;note?:string;actorUid:string}):Promise<number>{
  const {data,error}=await supabase.rpc('jumo_adjust_product_stock',{
    p_product_id:sanitizeId(params.productId),
    p_delta:params.delta,
    p_reason:params.reason,
    p_note:params.note||null,
    p_actor_uid:params.actorUid,
  });
  fail(error); return Number(data);
}
export async function adjustVariantStock(params:{productId:string;productName:string;variantId:string;sku:string;delta:number;reason:InventoryReason;note?:string;actorUid:string}):Promise<number>{
  const {data,error}=await supabase.rpc('jumo_adjust_variant_stock',{p_product_id:sanitizeId(params.productId),p_variant_id:sanitizeId(params.variantId),p_delta:params.delta,p_reason:params.reason,p_note:params.note||null,p_actor_uid:params.actorUid,p_product_name:params.productName.slice(0,140),p_sku:params.sku.slice(0,64)});
  fail(error); return Number(data);
}
export async function listInventoryMovements(max=80):Promise<InventoryMovement[]>{
  const {data,error}=await supabase.from('inventory_movements').select('*').order('created_at',{ascending:false}).limit(max);
  fail(error); return rows<InventoryMovement>(data);
}
export async function listProductMedia(productId:string):Promise<ProductMedia[]>{
  const {data,error}=await supabase.from('product_media').select('*').eq('product_id',sanitizeId(productId)).order('sort_order').limit(100);
  fail(error); return rows<ProductMedia>(data);
}
export async function addProductMedia(productId:string,media:Omit<ProductMedia,'id'|'productId'|'createdAt'>):Promise<ProductMedia>{
  const payload={...clean(toSnake(media) as Row),id:id('med'),product_id:sanitizeId(productId)};
  const {data,error}=await supabase.from('product_media').insert(payload).select('*').single(); fail(error);
  if(media.kind==='image'&&media.sortOrder===0){const update=await supabase.from('products').update({primary_image_url:media.url,updated_at:new Date().toISOString()}).eq('id',sanitizeId(productId));fail(update.error);}
  return one<ProductMedia>(data);
}
export async function deleteProductMedia(productId:string,mediaId:string):Promise<void>{
  const {error}=await supabase.from('product_media').delete().eq('id',sanitizeId(mediaId)).eq('product_id',sanitizeId(productId)); fail(error);
}


export async function listContactMessages(max = 100): Promise<ContactMessage[]> {
  const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(max);
  fail(error);
  return rows<ContactMessage>(data);
}

export async function updateContactMessageStatus(messageId: string, status: ContactMessage['status']): Promise<void> {
  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', sanitizeId(messageId));
  fail(error);
}
