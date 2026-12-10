export type SLPage =
  | 'home'
  | 'shop'
  | 'mens'
  | 'womens'
  | 'kids'
  | 'new-arrivals'
  | 'best-sellers'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'shipping'
  | 'track'
  | 'admin';

export interface SLSocialLinks {
  instagram: string;
  facebook: string;
  twitter: string;
  youtube: string;
  linkedin: string;
}

export interface SLAboutTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

export interface SLAboutGalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
}

export interface SLAboutSectionItem {
  id: string;
  title: string;
  description: string;
}

export interface SLAboutAchievement {
  id: string;
  metric: string;
  label: string;
}

export interface SLAboutContent {
  companyIntro: {
    heading: string;
    subtitle: string;
    description: string;
    imageUrl: string;
    published: boolean;
  };
  ourStory: {
    heading: string;
    body: string;
    published: boolean;
  };
  mission: {
    heading: string;
    body: string;
    published: boolean;
  };
  vision: {
    heading: string;
    body: string;
    published: boolean;
  };
  values: {
    heading: string;
    items: SLAboutSectionItem[];
    published: boolean;
  };
  whyChooseUs: {
    heading: string;
    items: SLAboutSectionItem[];
    published: boolean;
  };
  productsServices: {
    heading: string;
    body: string;
    items: SLAboutSectionItem[];
    published: boolean;
  };
  achievements: {
    heading: string;
    items: SLAboutAchievement[];
    published: boolean;
  };
  team: {
    heading: string;
    members: SLAboutTeamMember[];
    published: boolean;
  };
  gallery: {
    heading: string;
    items: SLAboutGalleryItem[];
    published: boolean;
  };
  social: {
    heading: string;
    links: SLSocialLinks;
    published: boolean;
  };
}

export interface SLContactContent {
  businessName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  googleMapsUrl: string;
  googleMapsQuery: string;
  workingHours: string;
  socialLinks: SLSocialLinks;
}

export interface SLFooterContent {
  logoUrl: string;
  logoText: string;
  description: string;
  copyrightText: string;
  showAbout: boolean;
  showContact: boolean;
  showPrivacy: boolean;
  showTerms: boolean;
  showReturns: boolean;
  showShipping: boolean;
  socialLinks: SLSocialLinks;
  shippingPolicyHeading: string;
  shippingPolicyBody: string;
}

export type SLEnquiryStatus = 'New' | 'In Progress' | 'Replied' | 'Resolved';

export interface SLEnquiryHistoryItem {
  type: 'created' | 'status' | 'reply';
  actor: string;
  status?: SLEnquiryStatus;
  note: string;
  timestamp: string;
}

export interface SLContactEnquiry {
  id: number;
  enquiryNumber: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  status: SLEnquiryStatus;
  historyJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface SLBanner {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetPage: SLPage;
  imageUrl: string;
  active: boolean;
}

export interface SLSupportChatMessage {
  id: number;
  threadId: number;
  senderRole: 'customer' | 'owner';
  senderName: string;
  message: string;
  createdAt: string;
}

export interface SLSupportChatThread {
  id: number;
  threadKey: string;
  customerName: string;
  customerEmail: string;
  orderNumber?: string | null;
  status: 'open' | 'active' | 'resolved';
  createdAt: string;
  updatedAt: string;
  messages: SLSupportChatMessage[];
}

export interface SLCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface SLProductImage {
  id?: number;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface SLVariant {
  id: number;
  productId: number;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  stockQuantity: number;
  reservedQuantity: number;
  soldQuantity: number;
  lowStockThreshold: number;
}

export interface SLProduct {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  originalPricePaise: number;
  sellingPricePaise: number;
  discountPercent: number;
  sizes: string[];
  colors: string[];
  fabric: string;
  fit: string;
  visualMotif: string;
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  images?: SLProductImage[];
  variants: SLVariant[];
  totalStock: number;
  isSoldOut: boolean;
  isLowStock: boolean;
  ratingAverage: number;
  reviewCount: number;
}

export interface SLStoreSettings {
  storeName: string;
  upiId: string;
  merchantName: string;
  whatsappNumber: string;
  supportEmail: string;
  freeShippingThresholdPaise: number;
  shippingChargePaise: number;
  gstRatePercent: number;
  heroTitle: string;
  heroSubtitle: string;
  announcementText: string;
}

export interface SLAddress {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export interface SLUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  role: string;
  addresses: SLAddress[];
  wishlistProductIds: number[];
}

export interface SLCartItem {
  productId: number;
  variantId: number;
  quantity: number;
}

export interface SLOrderItem {
  id: number;
  productId: number;
  variantId: number;
  sku: string;
  productName: string;
  size: string;
  color: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface SLPayment {
  id: number;
  orderId: number;
  orderNumber: string;
  upiId: string;
  upiUri: string;
  amountPaise: number;
  utrReference?: string | null;
  screenshotDataUrl?: string | null;
  status: 'pending' | 'verified' | 'failed' | 'refunded';
  verifiedBy?: string | null;
  verificationNote?: string | null;
  createdAt: string;
}

export interface SLOrder {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressJson: string;
  subtotalPaise: number;
  discountPaise: number;
  couponCode?: string | null;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  status: string;
  paymentStatus: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  timelineJson: string;
  createdAt: string;
  items: SLOrderItem[];
  payment?: SLPayment | null;
}
