import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { listWishlistIds, toggleWishlistItem } from '../services/firestoreService.ts';
import { useAuth } from './useAuth.tsx';
import type { CartItem } from '../types/index.ts';

const GUEST_CART_KEY = 'jumo_cart_v1';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
  wishlistIds: string[];
  addItem: (item: Omit<CartItem, 'id'>) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
  isWishlisted: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeItemId(productId: string, variantId: string): string {
  return `${productId}__${variantId}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, authReady } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => readGuestCart());
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setWishlistIds([]);
      return;
    }

    let cancelled = false;
    const sync = async () => {
      try {
        const uid = firebaseUser.uid;
        const [cartSnap, wishes] = await Promise.all([
          getDocs(query(collection(db, 'users', uid, 'cart'), limit(50))),
          listWishlistIds(uid),
        ]);
        if (cancelled) return;
        const remoteItems = cartSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CartItem, 'id'>),
        }));
        const guestItems = readGuestCart();
        if (guestItems.length > 0 && remoteItems.length === 0) {
          for (const g of guestItems) {
            await setDoc(doc(db, 'users', uid, 'cart', g.id), {
              productId: g.productId,
              variantId: g.variantId,
              ...(g.productSlug ? { productSlug: g.productSlug } : {}),
              productName: g.productName,
              formatLabel: g.formatLabel,
              flavorLabel: g.flavorLabel,
              ...(g.imageUrl ? { imageUrl: g.imageUrl } : {}),
              unitPriceCents: g.unitPriceCents,
              quantity: Math.min(99, Math.max(1, g.quantity)),
              updatedAt: serverTimestamp(),
            });
          }
          writeGuestCart([]);
          setItems(guestItems);
        } else {
          setItems(remoteItems);
        }
        setWishlistIds(wishes);
      } catch (err) {
        console.error('Cart sync error:', err);
      }
    };
    void sync();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser, authReady]);

  const addItem = useCallback(
    async (input: Omit<CartItem, 'id'>) => {
      const id = makeItemId(input.productId, input.variantId);
      setItems((prev) => {
        const existing = prev.find((p) => p.id === id);
        const nextQty = Math.min(99, (existing?.quantity ?? 0) + input.quantity);
        const nextItem: CartItem = { ...input, id, quantity: nextQty };
        const next = existing ? prev.map((p) => (p.id === id ? nextItem : p)) : [...prev, nextItem];
        if (!firebaseUser) writeGuestCart(next);
        return next;
      });
      if (firebaseUser) {
        const existing = items.find((p) => p.id === id);
        const nextQty = Math.min(99, (existing?.quantity ?? 0) + input.quantity);
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'cart', id), {
            productId: input.productId,
            variantId: input.variantId,
            ...(input.productSlug ? { productSlug: input.productSlug } : {}),
            productName: input.productName,
            formatLabel: input.formatLabel,
            flavorLabel: input.flavorLabel,
            ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
            unitPriceCents: input.unitPriceCents,
            quantity: nextQty,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error('Persist cart add failed:', err);
        }
      }
    },
    [firebaseUser, items],
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => {
          const next = prev.filter((p) => p.id !== itemId);
          if (!firebaseUser) writeGuestCart(next);
          return next;
        });
        if (firebaseUser) {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'cart', itemId)).catch(console.error);
        }
        return;
      }
      const clamped = Math.min(99, Math.round(quantity));
      setItems((prev) => {
        const next = prev.map((p) => (p.id === itemId ? { ...p, quantity: clamped } : p));
        if (!firebaseUser) writeGuestCart(next);
        return next;
      });
      if (firebaseUser) {
        const item = items.find((p) => p.id === itemId);
        if (item) {
          await setDoc(
            doc(db, 'users', firebaseUser.uid, 'cart', itemId),
            {
              productId: item.productId,
              variantId: item.variantId,
              ...(item.productSlug ? { productSlug: item.productSlug } : {}),
              productName: item.productName,
              formatLabel: item.formatLabel,
              flavorLabel: item.flavorLabel,
              ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
              unitPriceCents: item.unitPriceCents,
              quantity: clamped,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          ).catch(console.error);
        }
      }
    },
    [firebaseUser, items],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      await updateQuantity(itemId, 0);
    },
    [updateQuantity],
  );

  const clearCart = useCallback(async () => {
    const current = items;
    setItems([]);
    writeGuestCart([]);
    if (firebaseUser) {
      await Promise.all(
        current.map((item) => deleteDoc(doc(db, 'users', firebaseUser.uid, 'cart', item.id)).catch(console.error)),
      );
    }
  }, [firebaseUser, items]);

  const toggleWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!firebaseUser) return false;
      const already = wishlistIds.includes(productId);
      setWishlistIds((prev) => (already ? prev.filter((id) => id !== productId) : [...prev, productId]));
      try {
        await toggleWishlistItem(firebaseUser.uid, productId, !already);
        return !already;
      } catch (err) {
        setWishlistIds((prev) => (already ? [...prev, productId] : prev.filter((id) => id !== productId)));
        console.error('Wishlist update failed:', err);
        return already;
      }
    },
    [firebaseUser, wishlistIds],
  );

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, itemCount, subtotalCents, wishlistIds, addItem, updateQuantity, removeItem, clearCart, toggleWishlist, isWishlisted }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
