import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { sanitizeId } from '../lib/format.ts';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_METHODS,
} from '../data/initialCatalog.ts';
import type {
  Address,
  AuditLog,
  Brand,
  Category,
  ContactMessage,
  Coupon,
  InventoryMovement,
  InventoryReason,
  Language,
  Order,
  OrderHistoryEvent,
  OrderItemSnapshot,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductMedia,
  ProductVariant,
  Review,
  ShippingAddressSnapshot,
  ShippingMethod,
  StoreSettings,
  UserPrivateInfo,
  UserProfile,
} from '../types/index.ts';

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

// ---------- Store Settings ----------
export async function getStoreSettings(): Promise<StoreSettings | null> {
  const path = 'storeSettings/store';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'store'));
    return snap.exists() ? (snap.data() as StoreSettings) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'storeSettings/store';
  try {
    await setDoc(
      doc(db, 'storeSettings', 'store'),
      { ...settings, updatedAt: serverTimestamp() },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------- Audit Logs ----------
export async function writeAuditLog(entry: {
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
}): Promise<void> {
  const id = genId('log');
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: entry.actorUid,
      ...(entry.actorEmail ? { actorEmail: entry.actorEmail.slice(0, 200) } : {}),
      action: entry.action.slice(0, 80),
      ...(entry.targetType ? { targetType: entry.targetType.slice(0, 60) } : {}),
      ...(entry.targetId ? { targetId: entry.targetId.slice(0, 128) } : {}),
      ...(entry.details ? { details: entry.details.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listAuditLogs(max = 50): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

// ---------- Categories & Brands ----------
export async function listCategories(includeInactive = false): Promise<Category[]> {
  try {
    const col = collection(db, 'categories');
    const q = includeInactive
      ? query(col, orderBy('sortOrder', 'asc'), limit(100))
      : query(col, where('isActive', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function saveCategory(
  id: string,
  data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `categories/${safeId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', safeId), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', safeId), {
        ...data,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listBrands(includeInactive = false): Promise<Brand[]> {
  try {
    const col = collection(db, 'brands');
    const q = includeInactive ? query(col, limit(100)) : query(col, where('isActive', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Brand, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'brands');
  }
}

export async function saveBrand(id: string, data: Omit<Brand, 'id' | 'createdAt'>): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await setDoc(doc(db, 'brands', safeId), {
      ...data,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `brands/${safeId}`);
  }
}

// ---------- Products ----------
export async function listProducts(includeUnpublished = false, max = 120): Promise<Product[]> {
  try {
    const col = collection(db, 'products');
    const q = includeUnpublished
      ? query(col, limit(max))
      : query(col, where('status', '==', 'published'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function getProductByIdOrSlug(idOrSlug: string, includeUnpublished = false): Promise<Product | null> {
  const safe = sanitizeId(idOrSlug);
  try {
    const directSnap = await getDoc(doc(db, 'products', safe));
    if (directSnap.exists()) {
      const prod = { id: directSnap.id, ...(directSnap.data() as Omit<Product, 'id'>) };
      if (includeUnpublished || prod.status === 'published') return prod;
      return null;
    }
    const q = includeUnpublished
      ? query(collection(db, 'products'), where('slug', '==', idOrSlug), limit(1))
      : query(
          collection(db, 'products'),
          where('status', '==', 'published'),
          where('slug', '==', idOrSlug),
          limit(1),
        );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<Product, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `products/${safe}`);
  }
}

export async function saveProduct(
  id: string,
  payload: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `products/${safeId}`;
  try {
    const cleaned = Object.fromEntries(
      Object.entries(payload).filter(([, v]) => v !== undefined),
    );
    if (isNew) {
      await setDoc(doc(db, 'products', safeId), {
        ...cleaned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', safeId), {
        ...cleaned,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  try {
    const variants = await listProductVariants(safeId);
    const media = await listProductMedia(safeId);
    const batch = writeBatch(db);
    variants.forEach((v) => batch.delete(doc(db, 'products', safeId, 'variants', v.id)));
    media.forEach((m) => batch.delete(doc(db, 'products', safeId, 'media', m.id)));
    batch.delete(doc(db, 'products', safeId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${safeId}`);
  }
}

// ---------- Variants & Stock Rollup ----------
export async function listProductVariants(productId: string): Promise<ProductVariant[]> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}/variants`;
  try {
    const snap = await getDocs(query(collection(db, 'products', safeId, 'variants'), limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductVariant, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function syncProductRollupFromVariants(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  const variants = await listProductVariants(safeId);
  const totalStock = variants.reduce((sum, v) => sum + (v.isAvailable ? Math.max(0, v.stockQuantity) : 0), 0);
  const formats = Array.from(new Set(variants.map((v) => v.formatLabel))).slice(0, 15);
  const flavors = Array.from(new Set(variants.map((v) => v.flavorLabel))).slice(0, 25);
  const minPrice = variants.length ? Math.min(...variants.map((v) => v.priceCents)) : undefined;

  const updates: Record<string, unknown> = {
    totalStock,
    formats,
    flavors,
    updatedAt: serverTimestamp(),
  };
  if (minPrice !== undefined) updates.priceCents = minPrice;
  await updateDoc(doc(db, 'products', safeId), updates);
}

export async function saveProductVariant(
  productId: string,
  variantId: string,
  data: Omit<ProductVariant, 'id' | 'productId' | 'updatedAt'>,
): Promise<void> {
  const pId = sanitizeId(productId);
  const vId = sanitizeId(variantId);
  const path = `products/${pId}/variants/${vId}`;
  try {
    const cleaned = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    await setDoc(doc(db, 'products', pId, 'variants', vId), {
      ...cleaned,
      productId: pId,
      updatedAt: serverTimestamp(),
    });
    await syncProductRollupFromVariants(pId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProductVariant(productId: string, variantId: string): Promise<void> {
  const pId = sanitizeId(productId);
  const vId = sanitizeId(variantId);
  try {
    await deleteDoc(doc(db, 'products', pId, 'variants', vId));
    await syncProductRollupFromVariants(pId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${pId}/variants/${vId}`);
  }
}

export async function adjustVariantStock(params: {
  productId: string;
  productName: string;
  variantId: string;
  sku: string;
  delta: number;
  reason: InventoryReason;
  note?: string;
  actorUid: string;
}): Promise<number> {
  const pId = sanitizeId(params.productId);
  const vId = sanitizeId(params.variantId);
  const varRef = doc(db, 'products', pId, 'variants', vId);
  const movId = genId('mov');
  const movRef = doc(db, 'inventoryMovements', movId);

  try {
    const newQty = await runTransaction(db, async (tx) => {
      const snap = await tx.get(varRef);
      if (!snap.exists()) throw new Error('Variante introuvable.');
      const current = snap.data() as ProductVariant;
      const next = current.stockQuantity + params.delta;
      if (next < 0) {
        throw new Error(`Stock insuffisant (${current.stockQuantity} disponibles).`);
      }
      tx.update(varRef, { stockQuantity: next, updatedAt: serverTimestamp() });
      tx.set(movRef, {
        productId: pId,
        variantId: vId,
        sku: params.sku.slice(0, 64),
        productName: params.productName.slice(0, 140),
        delta: params.delta,
        previousQty: current.stockQuantity,
        newQty: next,
        reason: params.reason,
        ...(params.note ? { note: params.note.slice(0, 300) } : {}),
        actorUid: params.actorUid,
        createdAt: serverTimestamp(),
      });
      return next;
    });
    await syncProductRollupFromVariants(pId);
    return newQty;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${pId}/variants/${vId}`);
  }
}

export async function listInventoryMovements(max = 80): Promise<InventoryMovement[]> {
  try {
    const q = query(collection(db, 'inventoryMovements'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryMovement, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'inventoryMovements');
  }
}

// ---------- Media ----------
export async function listProductMedia(productId: string): Promise<ProductMedia[]> {
  const safeId = sanitizeId(productId);
  try {
    const snap = await getDocs(query(collection(db, 'products', safeId, 'media'), limit(50)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ProductMedia, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `products/${safeId}/media`);
  }
}

export async function addProductMedia(
  productId: string,
  media: Omit<ProductMedia, 'id' | 'productId' | 'createdAt'>,
): Promise<ProductMedia> {
  const safeId = sanitizeId(productId);
  const mediaId = genId('med');
  try {
    const cleaned = Object.fromEntries(Object.entries(media).filter(([, v]) => v !== undefined));
    await setDoc(doc(db, 'products', safeId, 'media', mediaId), {
      ...cleaned,
      productId: safeId,
      createdAt: serverTimestamp(),
    });
    if (media.kind === 'image' && media.sortOrder === 0) {
      await updateDoc(doc(db, 'products', safeId), {
        primaryImageUrl: media.url,
        updatedAt: serverTimestamp(),
      });
    }
    return { id: mediaId, productId: safeId, ...media };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${safeId}/media/${mediaId}`);
  }
}

export async function deleteProductMedia(productId: string, mediaId: string): Promise<void> {
  const pId = sanitizeId(productId);
  const mId = sanitizeId(mediaId);
  try {
    await deleteDoc(doc(db, 'products', pId, 'media', mId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${pId}/media/${mId}`);
  }
}

// ---------- Users & Addresses ----------
export async function listAllUsers(max = 100): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(max)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function getUserPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${safeUid}/private/info`);
  }
}

export async function saveUserPrivateInfo(uid: string, data: { email: string; phone?: string; defaultAddressId?: string }): Promise<void> {
  const safeUid = sanitizeId(uid);
  try {
    await setDoc(
      doc(db, 'users', safeUid, 'private', 'info'),
      {
        uid: safeUid,
        email: data.email,
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.defaultAddressId !== undefined ? { defaultAddressId: data.defaultAddressId } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${safeUid}/private/info`);
  }
}

export async function listAddresses(uid: string): Promise<Address[]> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDocs(query(collection(db, 'users', safeUid, 'addresses'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Address, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${safeUid}/addresses`);
  }
}

export async function saveAddress(
  uid: string,
  addressId: string | null,
  data: Omit<Address, 'id' | 'ownerId' | 'createdAt'>,
): Promise<string> {
  const safeUid = sanitizeId(uid);
  const id = addressId ? sanitizeId(addressId) : genId('addr');
  try {
    const cleaned = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    if (!addressId) {
      await setDoc(doc(db, 'users', safeUid, 'addresses', id), {
        ...cleaned,
        ownerId: safeUid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', safeUid, 'addresses', id), cleaned);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${safeUid}/addresses/${id}`);
  }
}

export async function deleteAddress(uid: string, addressId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const aId = sanitizeId(addressId);
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'addresses', aId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${safeUid}/addresses/${aId}`);
  }
}

// ---------- Wishlist ----------
export async function listWishlistIds(uid: string): Promise<string[]> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDocs(query(collection(db, 'users', safeUid, 'wishlist'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${safeUid}/wishlist`);
  }
}

export async function toggleWishlistItem(uid: string, productId: string, add: boolean): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safePid = sanitizeId(productId);
  try {
    const ref = doc(db, 'users', safeUid, 'wishlist', safePid);
    if (add) {
      await setDoc(ref, { productId: safePid, createdAt: serverTimestamp() });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${safeUid}/wishlist/${safePid}`);
  }
}

// ---------- Shipping Methods ----------
export async function listShippingMethods(includeInactive = false): Promise<ShippingMethod[]> {
  try {
    const col = collection(db, 'shippingMethods');
    const q = includeInactive ? query(col, limit(50)) : query(col, where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ShippingMethod, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shippingMethods');
  }
}

export async function saveShippingMethod(id: string, data: Omit<ShippingMethod, 'id'>): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    const cleaned = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    await setDoc(doc(db, 'shippingMethods', safeId), cleaned);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shippingMethods/${safeId}`);
  }
}

// ---------- Coupons ----------
export async function lookupActiveCoupon(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  if (!normalized || normalized.length < 2) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (!snap.exists()) return null;
    const c = { id: snap.id, ...(snap.data() as Omit<Coupon, 'id'>) };
    if (!c.isActive) return null;
    if (c.maxUses > 0 && c.usedCount >= c.maxUses) return null;
    if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) return null;
    return c;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `coupons/${normalized}`);
  }
}

export async function listCoupons(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function saveCoupon(
  data: Omit<Coupon, 'id' | 'createdAt'>,
  isNew: boolean,
): Promise<void> {
  const safeCode = data.code.toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  try {
    const cleaned = Object.fromEntries(Object.entries({ ...data, code: safeCode }).filter(([, v]) => v !== undefined));
    if (isNew) {
      await setDoc(doc(db, 'coupons', safeCode), { ...cleaned, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'coupons', safeCode), cleaned);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `coupons/${safeCode}`);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', sanitizeId(code)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${code}`);
  }
}

// ---------- Orders ----------
export async function createOrder(params: {
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: ShippingAddressSnapshot;
  shippingMethodId: string;
  shippingMethodName: string;
  paymentMethod: PaymentMethod;
  currency: Order['currency'];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  couponCode?: string;
  items: OrderItemSnapshot[];
  notes?: string;
}): Promise<string> {
  const orderId = genId('ord');
  const eventId = genId('evt');
  const totalCents = Math.max(0, params.subtotalCents - params.discountCents + params.shippingCents);
  const path = `orders/${orderId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), {
      orderNumber: params.orderNumber,
      userId: params.userId,
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      shippingAddress: params.shippingAddress,
      shippingMethodId: params.shippingMethodId,
      shippingMethodName: params.shippingMethodName,
      paymentMethod: params.paymentMethod,
      paymentStatus: 'unpaid',
      status: 'pending_payment',
      currency: params.currency,
      subtotalCents: params.subtotalCents,
      discountCents: params.discountCents,
      shippingCents: params.shippingCents,
      totalCents,
      ...(params.couponCode ? { couponCode: params.couponCode } : {}),
      items: params.items,
      ...(params.notes ? { notes: params.notes.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'orders', orderId, 'history', eventId), {
      orderId,
      status: 'pending_payment',
      note: 'Commande enregistrée — en attente de confirmation de paiement.',
      actorUid: params.userId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return orderId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function listAllOrders(max = 150): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function listOrderHistory(orderId: string): Promise<OrderHistoryEvent[]> {
  const safeId = sanitizeId(orderId);
  try {
    const snap = await getDocs(query(collection(db, 'orders', safeId, 'history'), limit(50)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderHistoryEvent, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `orders/${safeId}/history`);
  }
}

export async function updateOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  trackingNumber?: string;
  note: string;
  actorUid: string;
  actorEmail?: string;
}): Promise<void> {
  const safeId = sanitizeId(params.orderId);
  const evtId = genId('evt');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', safeId), {
      status: params.status,
      paymentStatus: params.paymentStatus,
      ...(params.trackingNumber !== undefined ? { trackingNumber: params.trackingNumber.slice(0, 80) } : {}),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'orders', safeId, 'history', evtId), {
      orderId: safeId,
      status: params.status,
      note: params.note.slice(0, 400),
      actorUid: params.actorUid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog({
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      action: 'order_status_updated',
      targetType: 'order',
      targetId: safeId,
      details: `${params.status} / ${params.paymentStatus} — ${params.note}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${safeId}`);
  }
}

// ---------- Reviews ----------
export async function listProductReviews(productId: string, includeUnapproved = false): Promise<Review[]> {
  try {
    const q = includeUnapproved
      ? query(collection(db, 'reviews'), where('productId', '==', sanitizeId(productId)), limit(100))
      : query(
          collection(db, 'reviews'),
          where('productId', '==', sanitizeId(productId)),
          where('approved', '==', true),
          limit(100),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function listApprovedReviews(max = 12): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function listAllReviews(max = 100): Promise<Review[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(params: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<void> {
  const id = genId('rev');
  try {
    await setDoc(doc(db, 'reviews', id), {
      productId: sanitizeId(params.productId),
      userId: params.userId,
      authorName: params.authorName.slice(0, 80),
      rating: params.rating,
      title: params.title.slice(0, 120),
      comment: params.comment.slice(0, 1500),
      approved: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function moderateReview(reviewId: string, productId: string, approved: boolean): Promise<void> {
  const rId = sanitizeId(reviewId);
  try {
    await updateDoc(doc(db, 'reviews', rId), { approved });
    const allApproved = await listProductReviews(productId, false);
    const count = allApproved.length;
    const avg = count ? Math.round((allApproved.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
    await updateDoc(doc(db, 'products', sanitizeId(productId)), {
      ratingAvg: avg,
      reviewCount: count,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${rId}`);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const rId = sanitizeId(reviewId);
  try {
    await deleteDoc(doc(db, 'reviews', rId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${rId}`);
  }
}

// ---------- Newsletter & Contact ----------
export async function subscribeNewsletter(email: string, language: Language): Promise<void> {
  const id = genId('sub');
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      email: email.trim().toLowerCase(),
      language,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `newsletterSubscribers/${id}`);
  }
}

export async function submitContactMessage(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = genId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function listContactMessages(max = 60): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

// ---------- Explicit Admin-Only Starter Catalog Seed ----------
export async function initializeJumoCatalog(actorUid: string, actorEmail?: string): Promise<void> {
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'storeSettings', 'store'),
    {
      storeName: 'JUMO',
      tagline: 'Fuel Your Potential.',
      announcementText: 'Livraison standard offerte dès 80,00 € d’achat.',
      announcementEnabled: true,
      currency: 'EUR',
      defaultLanguage: 'fr',
      supportEmail: 'contact@jumo-nutrition.com',
      taxRatePercent: 20,
      catalogSeeded: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  batch.set(doc(db, 'brands', 'jumo'), {
    slug: 'jumo',
    name: 'JUMO',
    description: 'Nutrition sportive, protéines et compléments alimentaires.',
    isActive: true,
    createdAt: serverTimestamp(),
  });

  for (const cat of INITIAL_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      slug: cat.slug,
      name: cat.name,
      nameEn: cat.nameEn,
      description: cat.description,
      imageUrl: cat.imageUrl,
      sortOrder: cat.sortOrder,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const method of INITIAL_SHIPPING_METHODS) {
    batch.set(doc(db, 'shippingMethods', method.id), {
      name: method.name,
      description: method.description,
      delayLabel: method.delayLabel,
      priceCents: method.priceCents,
      freeThresholdCents: method.freeThresholdCents,
      isActive: method.isActive,
      sortOrder: method.sortOrder,
    });
  }

  for (const prod of INITIAL_PRODUCTS) {
    const totalStock = prod.variants.reduce((s, v) => s + v.stockQuantity, 0);
    const formats = Array.from(new Set(prod.variants.map((v) => v.formatLabel)));
    const flavors = Array.from(new Set(prod.variants.map((v) => v.flavorLabel)));
    batch.set(doc(db, 'products', prod.id), {
      slug: prod.slug,
      name: prod.name,
      subtitle: prod.subtitle,
      description: prod.description,
      categoryId: prod.categoryId,
      categoryName: prod.categoryName,
      brandId: prod.brandId,
      brandName: prod.brandName,
      status: 'published',
      priceCents: prod.priceCents,
      ...(prod.compareAtCents !== undefined ? { compareAtCents: prod.compareAtCents } : {}),
      proteinGramsPerServing: prod.proteinGramsPerServing,
      servingSizeGrams: prod.servingSizeGrams,
      servingsCount: prod.servingsCount,
      caloriesPerServing: prod.caloriesPerServing,
      carbsGramsPerServing: prod.carbsGramsPerServing,
      fatGramsPerServing: prod.fatGramsPerServing,
      sugarGramsPerServing: prod.sugarGramsPerServing,
      bcaaGramsPerServing: prod.bcaaGramsPerServing,
      ingredients: prod.ingredients,
      allergens: prod.allergens,
      manufacturerInfo: prod.manufacturerInfo,
      usageDirections: prod.usageDirections,
      primaryImageUrl: prod.primaryImageUrl,
      totalStock,
      isFeatured: prod.isFeatured,
      isBestSeller: prod.isBestSeller,
      isNewArrival: prod.isNewArrival,
      ratingAvg: 0,
      reviewCount: 0,
      formats,
      flavors,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();

  // Variants & primary media need parent products to exist first
  const childBatch = writeBatch(db);
  for (const prod of INITIAL_PRODUCTS) {
    for (const v of prod.variants) {
      childBatch.set(doc(db, 'products', prod.id, 'variants', v.id), {
        productId: prod.id,
        sku: v.sku,
        formatLabel: v.formatLabel,
        flavorLabel: v.flavorLabel,
        priceCents: v.priceCents,
        ...(v.compareAtCents !== undefined ? { compareAtCents: v.compareAtCents } : {}),
        stockQuantity: v.stockQuantity,
        lowStockThreshold: v.lowStockThreshold,
        isAvailable: true,
        updatedAt: serverTimestamp(),
      });
    }
    childBatch.set(doc(db, 'products', prod.id, 'media', `${prod.id}-main`), {
      productId: prod.id,
      kind: 'image',
      url: prod.primaryImageUrl,
      alt: prod.name,
      sortOrder: 0,
      createdAt: serverTimestamp(),
    });
  }
  await childBatch.commit();

  await writeAuditLog({
    actorUid,
    actorEmail,
    action: 'catalog_initialized',
    targetType: 'store',
    targetId: 'jumo',
    details: 'Initialisation du catalogue de départ JUMO (5 produits, 5 catégories, 2 livraisons).',
  });
}
