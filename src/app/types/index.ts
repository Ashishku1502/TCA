export interface CatalogProduct {
  id: string;
  name: string;
  category: 'outerwear' | 'tops' | 'utility';
  price: number;
  priceString: string;
  image: string;
  altImage: string;
  description: string;
  colors?: { name: string; hex: string; image: string }[];
  sizes?: string[];
  specs?: string[];
  stock?: number;
  scarcityMarkup?: boolean;
  images?: string[];
  sizeChart?: {
    headers: string[];
    rows: string[][];
  } | null;
  hasChanges?: boolean;
  publicData?: any | null;
  benefits?: string[];
  usageInstructions?: string[];
  faqs?: { question: string; answer: string }[];
  popularBadge?: boolean;
  demandLevel?: 'low' | 'medium' | 'high';
  salePrice?: number;
  rating?: { average: number; count: number };
  createdAt?: string;
  salesCount?: number;
}

export interface CartItem {
  id: string; // product-color-size
  productId: string;
  name: string;
  price: number;
  priceString: string;
  color: string;
  size: string;
  quantity: number;
  image: string;
  is_subscription?: boolean;
  subscription_interval?: string;
}

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  priceString: string;
  image: string;
  category: string;
}

export interface FunnelSession {
  id: string;
  userIdentifier: string;
  location: string;
  startedAt: string;
  lastActive: string;
  currentPage: string;
  funnelStage: 'view' | 'detail' | 'cart' | 'checkout' | 'purchased';
  events: { timestamp: string; action: string }[];
  cartItemsCount: number;
  cartTotal: number;
  status: 'active' | 'abandoned' | 'completed' | 'email_sent';
  email: string | null;
}

export interface PromoCode {
  id: string;
  code: string;
  type: 'percentage' | 'flat' | 'free_shipping';
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  items: { name: string; size: string; color: string; qty: number; price: number }[];
  total: number;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  tax?: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' | 'pending_b2b_approval' | 'approved' | 'rejected' | 'pending_payment' | 'processing';
  trackingNumber: string | null;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  paymentMethod?: string;
  customerPhone?: string;
  invoiceUrl?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  totalSpend: number;
  ordersCount: number;
  tier: 'vip' | 'regular' | 'new' | 'admin';
  role?: 'owner' | 'manager' | 'staff' | 'customer';
  lastActiveAt: string;
  joinedAt: string;
  location: string;
  companyName?: string;
  companyNumber?: string;
  vatNumber?: string;
  wholesaleLicenseUrl?: string;
  wholesaleStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  wholesaleDiscount?: number;
  creditLimit?: number;
  creditBalance?: number;
  birthday?: string;
  loyalty_points?: number;
  referral_code?: string;
  referred_by?: string;
  affiliate_status?: 'inactive' | 'pending' | 'active';
  affiliate_balance?: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'general' | 'promo' | 'drop' | 'wholesale';
  userId?: string | null;
  createdAt: string;
  read?: boolean;
}

export interface ChatConversation {
  id: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  guestName?: string | null;
  guestEmail?: string | null;
  guestToken?: string | null;
  status: 'active' | 'resolved' | 'archived';
  lastMessageAt: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string | null; // NULL indicates administrator/system OR guest
  messageText: string;
  channel: 'web' | 'sms' | 'email';
  isRead: boolean;
  isFromAdmin?: boolean;
  createdAt: string;
}



export interface ActivityLogEntry {
  id: string;
  action: string;
  detail: string;
  category: 'product' | 'order' | 'campaign' | 'customer' | 'system' | 'settings';
  timestamp: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  size: number;
  type: 'image' | 'video';
  usedIn: string[];
  uploadedAt: string;
}

export interface StoreSettings {
  storeName: string;
  storeLogo: string;
  currency: string;
  socialLinks: { platform: string; url: string }[];
  shippingZones: { zone: string; rate: number; freeAbove: number }[];
  taxRate: number;
  paymentGateways: { name: string; enabled: boolean }[];
  storefrontImages?: Record<string, string>;
  wholesaleQuantityLimit?: number;
  birthdayDiscount?: number;
  notificationPreferences?: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    discord: boolean;
    discordWebhookUrl: string;
    discordOrderWebhook?: string;
    discordSizingWebhook?: string;
    discordSupportWebhook?: string;
    discordFulfillmentWebhook?: string;
  };
  analyticsSettings?: {
    ga4Id?: string;
    metaPixelId?: string;
    googleAdsId?: string;
    clarityId?: string;
    metaCapiToken?: string;
    enabled?: {
      ga4: boolean;
      metaPixel: boolean;
      googleAds: boolean;
      clarity: boolean;
      capi: boolean;
    };
  };
}

export interface ABExperiment {
  id: string;
  name: string;
  description: string;
  status: 'running' | 'completed' | 'paused';
  variantA: { label: string; views: number; conversions: number };
  variantB: { label: string; views: number; conversions: number };
  startedAt: string;
  winner: 'A' | 'B' | null;
  trafficSplit?: number;
}
