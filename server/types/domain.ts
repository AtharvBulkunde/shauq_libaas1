export type UserRole = 'customer' | 'admin' | 'manager' | 'warehouse';

export type ProductStatus = 'published' | 'hidden' | 'archived';

export type ProductLabel =
  | 'SALE'
  | 'NEW'
  | 'BESTSELLER'
  | 'LIMITED STOCK'
  | 'SOLD OUT'
  | 'OUT OF STOCK'
  | 'COMING SOON';

export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'returned';

export type PaymentStatus =
  | 'unpaid'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'partially_refunded'
  | 'refunded';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

export interface Address {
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

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  passwordHash: string;
  addresses: Address[];
  wishlistProductIds: string[];
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface ProductVariantRecord {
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

export interface ProductRecord {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  materials: string;
  dimensions: string;
  origin: string;
  mrpPaise: number;
  sellingPaise: number;
  minAllowedPaise: number;
  imageUrl: string;
  galleryImages: string[];
  visualKind: 'photo' | 'blueprint_vase' | 'blueprint_speaker';
  status: ProductStatus;
  manualLabels: ProductLabel[];
  featured: boolean;
  trending: boolean;
  scheduledLaunchAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductView extends ProductRecord {
  categoryName: string;
  variants: ProductVariantRecord[];
  effectiveSellingPaise: number;
  activePromotionTitle?: string;
  discountPercent: number;
  totalAvailableStock: number;
  totalReservedStock: number;
  totalSoldStock: number;
  isSoldOut: boolean;
  isLowStock: boolean;
  computedLabels: ProductLabel[];
  ratingAverage: number;
  reviewCount: number;
}

export interface PriceHistoryRecord {
  id: string;
  productId: string;
  productName: string;
  previousMrpPaise: number;
  newMrpPaise: number;
  previousSellingPaise: number;
  newSellingPaise: number;
  reason: string;
  changedBy: string;
  changedAt: string;
}

export interface PromotionRecord {
  id: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountPaise?: number;
  scope: 'all' | 'category' | 'product';
  targetIds: string[];
  startsAt: string;
  expiresAt: string;
  active: boolean;
  stackable: boolean;
  labelBadge: ProductLabel;
  createdAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderPaise: number;
  maxDiscountPaise?: number;
  usageLimit: number;
  usedCount: number;
  startsAt: string;
  expiresAt: string;
  active: boolean;
}

export interface StockMovementRecord {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  variantSku: string;
  type: 'restock' | 'deduction' | 'reserve' | 'release' | 'adjustment' | 'refund_restore';
  quantityDelta: number;
  availableAfter: number;
  reservedAfter: number;
  reason: string;
  referenceId?: string;
  actor: string;
  createdAt: string;
}

export interface OrderItemRecord {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  imageUrl: string;
  visualKind: ProductRecord['visualKind'];
  quantity: number;
  mrpPaise: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface OrderTimelineEvent {
  status: string;
  note: string;
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  items: OrderItemRecord[];
  subtotalPaise: number;
  promotionDiscountPaise: number;
  couponDiscountPaise: number;
  couponCode?: string;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
  currency: 'INR';
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  razorpayOrderId: string;
  reservationExpiresAt?: string;
  trackingNumber?: string;
  carrier?: string;
  returnReason?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  method: PaymentMethod;
  amountPaise: number;
  refundedPaise: number;
  status: PaymentStatus;
  webhookVerified: boolean;
  failureReason?: string;
  idempotencyKey: string;
  createdAt: string;
  verifiedAt?: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  paymentId: string;
  razorpayRefundId: string;
  amountPaise: number;
  type: 'full' | 'partial';
  reason: string;
  restoreInventory: boolean;
  status: 'processed' | 'pending';
  processedBy: string;
  createdAt: string;
}

export interface WebhookEventRecord {
  id: string;
  eventId: string;
  eventType: string;
  razorpayOrderId: string;
  verified: boolean;
  status: 'processed' | 'duplicate_ignored' | 'rejected';
  receivedAt: string;
}

export interface ReviewRecord {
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

export interface SupportTicketRecord {
  id: string;
  ticketNumber: string;
  name: string;
  email: string;
  orderNumber?: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  type: 'low_stock' | 'sold_out' | 'order' | 'refund' | 'payment';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface StoreSettingsRecord {
  storeName: string;
  supportEmail: string;
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
  gstRatePercent: number;
  reservationWindowMinutes: number;
  allowBackordersGlobally: boolean;
}

export interface DatabaseState {
  adminCredentialHash: string | null;
  users: UserRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  variants: ProductVariantRecord[];
  priceHistory: PriceHistoryRecord[];
  promotions: PromotionRecord[];
  coupons: CouponRecord[];
  stockMovements: StockMovementRecord[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  refunds: RefundRecord[];
  webhookEvents: WebhookEventRecord[];
  reviews: ReviewRecord[];
  supportTickets: SupportTicketRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  settings: StoreSettingsRecord;
}
