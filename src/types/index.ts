export type Timestamp = string | null;

export type Language = 'fr' | 'en';
export type Currency = 'EUR' | 'USD' | 'CAD' | 'HTG';
export type ProductStatus = 'draft' | 'published' | 'archived';
export type ProductType = 'nutrition' | 'accessory' | 'clothing' | 'footwear' | 'equipment';
export type UserRole = 'customer' | 'admin';
export type OrderStatus =
  | 'pending'
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';
export type PaymentMethod = 'cod' | 'bank_transfer' | 'stripe' | 'paypal' | 'moncash';
export type PaymentStatus = 'unpaid' | 'processing' | 'paid' | 'failed' | 'refunded';
export type InventoryReason =
  | 'restock'
  | 'manual_adjustment'
  | 'order_reserved'
  | 'order_cancelled'
  | 'return'
  | 'damaged';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  preferredLanguage: Language;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  defaultAddressId?: string;
  updatedAt?: Timestamp | null;
}

export interface Address {
  id: string;
  ownerId: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
  isDefault: boolean;
  createdAt?: Timestamp | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameEn?: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
}

export interface Product {
  id: string;
  productType: ProductType;
  slug: string;
  name: string;
  subtitle?: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  brandId: string;
  brandName?: string;
  status: ProductStatus;
  priceCents: number;
  compareAtCents?: number;
  proteinGramsPerServing: number;
  servingSizeGrams: number;
  servingsCount?: number;
  caloriesPerServing?: number;
  carbsGramsPerServing?: number;
  fatGramsPerServing?: number;
  sugarGramsPerServing?: number;
  bcaaGramsPerServing?: number;
  ingredients?: string;
  allergens?: string;
  manufacturerInfo?: string;
  usageDirections?: string;
  primaryImageUrl?: string;
  totalStock: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  ratingAvg: number;
  reviewCount: number;
  formats?: string[];
  flavors?: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  formatLabel: string;
  flavorLabel: string;
  priceCents: number;
  compareAtCents?: number;
  stockQuantity: number;
  lowStockThreshold: number;
  batchNumber?: string;
  expiryDate?: string;
  isAvailable: boolean;
  updatedAt?: Timestamp | null;
}

export interface ProductMedia {
  id: string;
  productId: string;
  kind: 'image' | 'video';
  url: string;
  alt?: string;
  mimeType?: string;
  sizeBytes?: number;
  sortOrder: number;
  createdAt?: Timestamp | null;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  variantId: string | null;
  sku?: string;
  productName?: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: InventoryReason;
  note?: string;
  actorUid: string;
  createdAt?: Timestamp | null;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  productSlug?: string;
  productName: string;
  formatLabel: string;
  flavorLabel: string;
  imageUrl?: string;
  unitPriceCents: number;
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  productSlug?: string;
  productName: string;
  formatLabel: string;
  flavorLabel: string;
  imageUrl?: string;
  unitPriceCents: number;
  quantity: number;
}

export interface ShippingAddressSnapshot {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: ShippingAddressSnapshot;
  shippingMethodId: string;
  shippingMethodName: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  currency: Currency;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  couponCode?: string;
  trackingNumber?: string;
  items: OrderItemSnapshot[];
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderHistoryEvent {
  id: string;
  orderId: string;
  status: string;
  note: string;
  actorUid: string;
  createdAt?: Timestamp | null;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed_cents';
  value: number;
  minSubtotalCents: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string;
  createdAt?: Timestamp | null;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  approved: boolean;
  createdAt?: Timestamp | null;
}

export interface ShippingMethod {
  id: string;
  name: string;
  description?: string;
  delayLabel?: string;
  priceCents: number;
  freeThresholdCents?: number;
  isActive: boolean;
  sortOrder: number;
}

export interface StoreSettings {
  storeName: string;
  tagline?: string;
  announcementText?: string;
  announcementEnabled?: boolean;
  currency: Currency;
  defaultLanguage: Language;
  supportEmail?: string;
  whatsappPhone?: string;
  taxRatePercent?: number;
  catalogSeeded?: boolean;
  updatedAt?: Timestamp | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  createdAt?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
  createdAt?: Timestamp | null;
}

export interface PaymentProviderStatus {
  id: PaymentMethod;
  label: string;
  description: string;
  configured: boolean;
  mode: string;
}
