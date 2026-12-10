export type ProductLabel =
  | 'SALE'
  | 'NEW'
  | 'BESTSELLER'
  | 'LIMITED STOCK'
  | 'SOLD OUT'
  | 'OUT OF STOCK'
  | 'COMING SOON';

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  size: string;
  color: string;
  colorHex: string;
  priceDeltaPaise: number;
  availableStock: number;
  reservedStock: number;
  soldStock: number;
  lowStockThreshold: number;
  minStockLevel: number;
  backordersEnabled: boolean;
}

export interface ProductItem {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  materials: string;
  dimensions: string;
  origin: string;
  mrpPaise: number;
  sellingPaise: number;
  minAllowedPaise: number;
  effectiveSellingPaise: number;
  activePromotionTitle?: string;
  discountPercent: number;
  imageUrl: string;
  galleryImages: string[];
  visualKind: 'photo' | 'blueprint_vase' | 'blueprint_speaker';
  status: 'published' | 'hidden' | 'archived';
  manualLabels: ProductLabel[];
  computedLabels: ProductLabel[];
  featured: boolean;
  trending: boolean;
  scheduledLaunchAt?: string;
  variants: ProductVariant[];
  totalAvailableStock: number;
  totalReservedStock: number;
  totalSoldStock: number;
  isSoldOut: boolean;
  isLowStock: boolean;
  ratingAverage: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface PromotionItem {
  id: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  scope: 'all' | 'category' | 'product';
  targetIds: string[];
  startsAt: string;
  expiresAt: string;
  active: boolean;
  labelBadge: ProductLabel;
}

export interface CouponSummary {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderPaise: number;
}

export interface AddressItem {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  addresses: AddressItem[];
  wishlistProductIds: string[];
}

export interface CartEntry {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface ReviewItem {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  imageUrl: string;
  visualKind: ProductItem['visualKind'];
  quantity: number;
  mrpPaise: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: AddressItem;
  items: OrderItem[];
  subtotalPaise: number;
  promotionDiscountPaise: number;
  couponDiscountPaise: number;
  couponCode?: string;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
  currency: 'INR';
  status: string;
  paymentStatus: string;
  razorpayOrderId: string;
  trackingNumber?: string;
  carrier?: string;
  returnReason?: string;
  timeline: { status: string; note: string; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
  gstRatePercent: number;
  reservationWindowMinutes: number;
}
