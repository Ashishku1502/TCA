import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CatalogProduct, CartItem, WishlistItem, FunnelSession, PromoCode, Order, Customer, ActivityLogEntry, MediaAsset, StoreSettings, ABExperiment, ChatConversation, ChatMessage, Notification } from './types';
import { CATALOG_PRODUCTS } from './data/products';
import { DEFAULT_STOREFRONT_IMAGES } from './data/defaultImages';
import { supabase } from './lib/supabase';
import { Hero } from './components/Hero';
import { Manifesto } from './components/Manifesto';
import { Lookbook } from './components/Lookbook';
import { CollectionCatalog } from './components/CollectionCatalog';
import { OutfitBuilder } from './components/OutfitBuilder';
import { LeadCapture } from './components/LeadCapture';
import { FinalCTA } from './components/FinalCTA';
import { ManufacturingPipeline } from './components/ManufacturingPipeline';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { VideoInterstitial } from './components/VideoInterstitial';
import { WishlistDrawer } from './components/WishlistDrawer';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { SearchOverlay } from './components/SearchOverlay';
import { Toaster, toast } from 'sonner';
import { MessageSquare, X, Send } from 'lucide-react';
import { validateVatNumber } from './utils/vat';
import { LegalPages } from './components/LegalPages';
import { initAnalytics, trackPageview, trackAddToCart, trackInitiateCheckout, trackPurchase } from './utils/analytics';
import { initWebVitals, initLongTaskMonitor } from './utils/monitoring';

import { Header } from './components/Header';
import { motion, AnimatePresence } from 'motion/react';
import { CookieConsent } from './components/CookieConsent';
import { getCookie, setCookie, deleteCookie } from './utils/cookies';

// Route-based dynamic lazy-loaded page and modal components
const CheckoutModal = React.lazy(() => import('./components/CheckoutModal').then(m => ({ default: m.CheckoutModal })));
const ProductsPage = React.lazy(() => import('./components/ProductsPage').then(m => ({ default: m.ProductsPage })));
const ProductDetailPage = React.lazy(() => import('./components/ProductDetailPage').then(m => ({ default: m.ProductDetailPage })));
const AdminPage = React.lazy(() => import('./components/AdminPage').then(m => ({ default: m.AdminPage })));
const AuthModal = React.lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));
const ProfilePage = React.lazy(() => import('./components/ProfilePage').then(m => ({ default: m.ProfilePage })));
const AboutPage = React.lazy(() => import('./components/AboutPage').then(m => ({ default: m.AboutPage })));
const ServicesPage = React.lazy(() => import('./components/ServicesPage').then(m => ({ default: m.ServicesPage })));
const WholesalePage = React.lazy(() => import('./components/WholesalePage').then(m => ({ default: m.WholesalePage })));
const FaqsPage = React.lazy(() => import('./components/FaqsPage').then(m => ({ default: m.FaqsPage })));
const ContactPage = React.lazy(() => import('./components/ContactPage').then(m => ({ default: m.ContactPage })));
const ShippingPage = React.lazy(() => import('./components/ShippingPage').then(m => ({ default: m.ShippingPage })));
const CartPage = React.lazy(() => import('./components/CartPage').then(m => ({ default: m.CartPage })));
const BuyingGuidePage = React.lazy(() => import('./components/BuyingGuidePage').then(m => ({ default: m.BuyingGuidePage })));

export function getProxyUrl(url: string, width?: number): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:') || !url.startsWith('http')) {
    return url;
  }
  if (url.startsWith('/api/proxy') || url.includes('/api/proxy?url=')) {
    return url;
  }
  const baseUrl = `/api/proxy?url=${encodeURIComponent(url)}`;
  return width ? `${baseUrl}&w=${width}` : baseUrl;
}

export function cleanProxyUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/api/proxy')) {
    const match = url.match(/[?&]url=([^&]+)/);
    if (match && match[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch (e) {
        return url;
      }
    }
  }
  return url;
}

const mapDbProductToCatalog = (db: any): CatalogProduct => ({
  id: db.id,
  name: db.name,
  category: db.category,
  price: Number(db.price),
  priceString: db.price_string,
  image: getProxyUrl(db.image, 1200),
  altImage: getProxyUrl(db.alt_image, 1200),
  description: db.description,
  colors: db.colors ? db.colors.map((c: any) => ({ ...c, image: getProxyUrl(c.image, 1200) })) : [],
  sizes: db.sizes,
  specs: db.specs,
  stock: db.stock,
  scarcityMarkup: db.scarcity_markup,
  images: db.images ? db.images.map((img: string) => getProxyUrl(img, 1200)) : [],
  sizeChart: db.size_chart || null,
  hasChanges: db.has_changes !== undefined ? db.has_changes : false,
  salePrice: db.sale_price !== undefined && db.sale_price !== null ? Number(db.sale_price) : undefined,
  rating: db.rating,
  createdAt: db.created_at,
  salesCount: db.sales_count !== undefined && db.sales_count !== null ? Number(db.sales_count) : undefined,
  publicData: db.public_data ? {
    ...db.public_data,
    image: getProxyUrl(db.public_data.image, 1200),
    alt_image: getProxyUrl(db.public_data.alt_image, 1200),
    colors: db.public_data.colors ? db.public_data.colors.map((c: any) => ({ ...c, image: getProxyUrl(c.image, 1200) })) : [],
    images: db.public_data.images ? db.public_data.images.map((img: string) => getProxyUrl(img, 1200)) : [],
  } : null
});

const mapCatalogProductToDb = (product: CatalogProduct): any => ({
  id: product.id,
  name: product.name,
  category: product.category,
  price: product.price,
  price_string: product.priceString,
  image: cleanProxyUrl(product.image),
  alt_image: cleanProxyUrl(product.altImage || ''),
  description: product.description,
  colors: product.colors ? product.colors.map((c: any) => ({ ...c, image: cleanProxyUrl(c.image) })) : [],
  sizes: product.sizes || [],
  specs: product.specs || [],
  stock: product.stock !== undefined ? product.stock : 10,
  scarcity_markup: product.scarcityMarkup || false,
  images: product.images ? product.images.map(cleanProxyUrl) : [],
  size_chart: product.sizeChart || null,
  has_changes: product.hasChanges !== undefined ? product.hasChanges : true,
  sale_price: product.salePrice || null,
  rating: product.rating || null,
  created_at: product.createdAt || null,
  sales_count: product.salesCount || null,
  public_data: product.publicData ? {
    ...product.publicData,
    image: cleanProxyUrl(product.publicData.image),
    alt_image: cleanProxyUrl(product.publicData.alt_image || ''),
    colors: product.publicData.colors ? product.publicData.colors.map((c: any) => ({ ...c, image: cleanProxyUrl(c.image) })) : [],
    images: product.publicData.images ? product.publicData.images.map((img: string) => cleanProxyUrl(img)) : [],
  } : null
});

const mapDbExperimentToModel = (db: any): ABExperiment => ({
  id: db.id,
  name: db.name,
  description: db.description,
  status: db.status as 'running' | 'completed' | 'paused',
  variantA: {
    label: db.variant_a_label,
    views: Number(db.variant_a_views || 0),
    conversions: Number(db.variant_a_conversions || 0)
  },
  variantB: {
    label: db.variant_b_label,
    views: Number(db.variant_b_views || 0),
    conversions: Number(db.variant_b_conversions || 0)
  },
  startedAt: db.started_at,
  winner: db.winner as 'A' | 'B' | null,
  trafficSplit: db.traffic_split !== undefined ? Number(db.traffic_split) : 50
});

const mapModelExperimentToDb = (model: ABExperiment): any => ({
  id: model.id,
  name: model.name,
  description: model.description,
  status: model.status,
  variant_a_label: model.variantA.label,
  variant_a_views: model.variantA.views,
  variant_a_conversions: model.variantA.conversions,
  variant_b_label: model.variantB.label,
  variant_b_views: model.variantB.views,
  variant_b_conversions: model.variantB.conversions,
  started_at: model.startedAt,
  winner: model.winner,
  traffic_split: model.trafficSplit
});

// Storefront settings are loaded asynchronously from Supabase, with fallbacks defined in defaultImages.ts

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'about' | 'services' | 'products' | 'wholesale' | 'faqs' | 'contact' | 'shipping' | 'product-detail' | 'admin' | 'profile' | 'checkout' | 'cart' | 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer' | 'buying-guide'>('home');
  const [adminActiveTab, setAdminActiveTab] = useState<'analytics' | 'inventory' | 'orders' | 'customers' | 'campaign' | 'leads' | 'settings' | 'inbox' | undefined>(undefined);
  const [adminSelectedConversationId, setAdminSelectedConversationId] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const consent = getCookie('tca_cookie_consent');
      if (consent === 'accepted') {
        const saved = getCookie('tca_cart_items');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse cart items from cookies:', e);
    }
    return [];
  });

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>(() => {
    try {
      const consent = getCookie('tca_cookie_consent');
      if (consent === 'accepted') {
        const saved = getCookie('tca_wishlist_items');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse wishlist items from cookies:', e);
    }
    return [];
  });

  // Synchronize cart & wishlist state to cookies if consent is active
  useEffect(() => {
    const consent = getCookie('tca_cookie_consent');
    if (consent === 'accepted') {
      setCookie('tca_cart_items', cartItems, 30);
    } else if (consent === 'declined') {
      deleteCookie('tca_cart_items');
    }
  }, [cartItems]);

  useEffect(() => {
    const consent = getCookie('tca_cookie_consent');
    if (consent === 'accepted') {
      setCookie('tca_wishlist_items', wishlistItems, 30);
    } else if (consent === 'declined') {
      deleteCookie('tca_wishlist_items');
    }
  }, [wishlistItems]);

  const handleAcceptCookies = () => {
    setCookie('tca_cart_items', cartItems, 30);
    setCookie('tca_wishlist_items', wishlistItems, 30);
    toast.success('Preferences Saved', {
      description: "We'll remember your cart and saved items next time you visit.",
      style: { fontFamily: "'Inter', sans-serif" }
    });
  };

  const handleDeclineCookies = () => {
    deleteCookie('tca_cart_items');
    deleteCookie('tca_wishlist_items');
    toast.info('Preferences Declined', {
      description: "We won't save your cart or items after you close this page.",
      style: { fontFamily: "'Inter', sans-serif" }
    });
  };

  // Dynamic client-side SEO headers and Canonical URL updates
  useEffect(() => {
    // Determine title & meta description mapping
    const seoMeta: Record<string, { title: string; description: string }> = {
      home: {
        title: 'TCA Garment Services | Premium Blank Clothing Manufacturing',
        description: 'The Clothing Agency (TCA) is a premium streetwear blanks manufacturer. Heavyweight combed cotton tees, organic French Terry hoodies, and utility cargos.'
      },
      about: {
        title: 'About The Clothing Agency | Premium Brutalist Streetwear Manufacturer',
        description: 'Discover the architectural craftsmanship, modular fabric selections, and founder story of The Clothing Agency (TCA) — your strategic B2B streetwear supply partner.'
      },
      services: {
        title: 'Manufacturing & Sourcing Services | The Clothing Agency',
        description: 'Explore TCA premium apparel manufacturing, custom fabric dyeing, pattern drafting, and logistics scaling operations tailored for high-end streetwear brands.'
      },
      products: {
        title: 'Heavyweight Streetwear Blanks Catalog | The Clothing Agency',
        description: 'Browse the TCA collections of blank boxy crop hoodies, oversized tees, Twill utility cargos, and technical bombers. Live cloud stock reservations active.'
      },
      wholesale: {
        title: 'B2B Custom Wholesale Production | The Clothing Agency',
        description: 'Scale your clothing brand with custom B2B manufacturing. Live quote estimations, custom swatches selectors, and bank wire invoices triggered instantly.'
      },
      faqs: {
        title: 'Frequently Asked Questions (FAQ) | The Clothing Agency',
        description: 'Find answers on custom design orders, minimum order quantities (MOQ), global shipping zones, custom taxes, and secure payment wire guidelines.'
      },
      contact: {
        title: 'Contact TCA Operational Team | Streetwear Blanks Supply',
        description: 'Get in touch with the TCA logistics and production desk to launch custom apparel runs, request fabric swatches, or inquire about wholesale volume discounts.'
      },
      shipping: {
        title: 'Global Shipping Zones & Logistics Rates | The Clothing Agency',
        description: 'Learn about global courier logistics, customs duties, sea cargo freight terms, and free shipping thresholds across North America, Europe, and Rest of World.'
      },
      'buying-guide': {
        title: 'Streetwear Blanks Buying Guide & Technical Editorial | The Clothing Agency',
        description: 'Learn about GSM fabric weights, combed cotton shrinkage, reactive wash chemistry, and drop-shoulder streetwear draping specs from TCA specialists.'
      }
    };

    const currentMeta = seoMeta[currentPage];
    if (currentPage !== 'product-detail' && currentMeta) {
      document.title = currentMeta.title;

      // Update Meta Description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', currentMeta.description);

      // Update Canonical Link
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      const pagePath = currentPage === 'home' ? '' : `/${currentPage}`;
      canonical.setAttribute('href', `${window.location.origin}${pagePath}`);
      trackPageview(pagePath, currentMeta.title);
    }
  }, [currentPage]);

  // Initialize performance monitoring (Web Vitals + Long Task detection)
  useEffect(() => {
    initWebVitals();
    initLongTaskMonitor();
  }, []);

  // B2B User Sessions & Whitelists
  const [activeUser, setActiveUser] = useState<Customer | null>(null);
  const [whitelistedGuest, setWhitelistedGuest] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [justPlacedOrderId, setJustPlacedOrderId] = useState<string | null>(null);

  // Phase 14: Agency Features States
  const [showExitIntent, setShowExitIntent] = useState(false);
  const [compareProductIds, setCompareProductIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  useEffect(() => {
    // 1. Capture referral codes
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem('tca_referred_by', ref);
      toast.success('Referral code activated', {
        description: `Your session is now linked to referral partner: ${ref}.`
      });
    }

    // 2. Exit intent trigger
    const loadTime = Date.now();
    const handleMouseLeave = (e: MouseEvent) => {
      // Guard: prevent exit-intent popup from showing within the first 5 seconds of page load
      if (Date.now() - loadTime < 5000) return;

      if (e.clientY < 5) {
        const hasShown = sessionStorage.getItem('tca_exit_intent_shown');
        if (!hasShown) {
          setShowExitIntent(true);
          sessionStorage.setItem('tca_exit_intent_shown', 'true');
        }
      }
    };
    document.addEventListener('mouseleave', handleMouseLeave);

    // 3. Comparison updates listener
    const syncCompare = () => {
      try {
        const compareStr = localStorage.getItem('tca_compare_products');
        setCompareProductIds(compareStr ? JSON.parse(compareStr) : []);
      } catch (e) {}
    };
    syncCompare();
    window.addEventListener('tcaCompareProductsUpdated', syncCompare);

    return () => {
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('tcaCompareProductsUpdated', syncCompare);
    };
  }, []);

  // Stale closure refs for realtime subscribers
  const activeUserRef = React.useRef<Customer | null>(null);
  React.useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  // Telemetry funnel logging hook
  const logFunnelStep = async (stepName: 'view_catalog' | 'view_item' | 'add_to_cart' | 'init_checkout' | 'purchase_complete') => {
    try {
      let session_id = localStorage.getItem('tca_funnel_session_id');
      if (!session_id) {
        session_id = `sess-${Math.floor(100000 + Math.random() * 900000)}`;
        localStorage.setItem('tca_funnel_session_id', session_id);
      }
      await supabase.from('funnel_analytics').insert({
        session_id,
        step_name: stepName
      });
    } catch (e) {
      console.warn('[Telemetry] Failed to log funnel step:', e);
    }
  };


  const conversationsRef = React.useRef<ChatConversation[]>([]);
  React.useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  /* ─────────────────────── REAL-TIME FUNNEL TRACKING STATES ─────────────────────── */
  const [activeSession, setActiveSession] = useState<FunnelSession>(() => {
    const sesId = `SES-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      id: sesId,
      userIdentifier: 'Guest (You)',
      location: 'Berlin, Germany',
      startedAt: new Date().toLocaleTimeString(),
      lastActive: new Date().toLocaleTimeString(),
      currentPage: 'Home',
      funnelStage: 'view',
      events: [
        { timestamp: new Date().toLocaleTimeString(), action: 'Entered storefront' }
      ],
      cartItemsCount: 0,
      cartTotal: 0,
      status: 'active',
      email: null
    };
  });

  const [historicalSessions, setHistoricalSessions] = useState<FunnelSession[]>([]);

  const logSessionEvent = (
    action: string, 
    meta?: { 
      currentPage?: string; 
      funnelStage?: 'view' | 'detail' | 'cart' | 'checkout' | 'purchased'; 
      email?: string;
      cartItems?: CartItem[];
    }
  ) => {
    setActiveSession((prev) => {
      const timestamp = new Date().toLocaleTimeString();
      const updatedEvents = [...prev.events, { timestamp, action }];
      
      const newPage = meta?.currentPage || prev.currentPage;
      let newStage = meta?.funnelStage || prev.funnelStage;
      
      // Calculate cart state
      const currentCart = meta?.cartItems || cartItems;
      const cartCount = currentCart.reduce((sum, item) => sum + item.quantity, 0);
      const cartTotal = currentCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      // Automatically elevate stage if appropriate
      if (newStage === 'view') {
        if (prev.funnelStage !== 'view') {
          newStage = prev.funnelStage;
        }
      } else if (newStage === 'detail') {
        if (prev.funnelStage === 'cart' || prev.funnelStage === 'checkout' || prev.funnelStage === 'purchased') {
          newStage = prev.funnelStage;
        }
      } else if (newStage === 'cart') {
        if (prev.funnelStage === 'checkout' || prev.funnelStage === 'purchased') {
          newStage = prev.funnelStage;
        }
      } else if (newStage === 'checkout') {
        if (prev.funnelStage === 'purchased') {
          newStage = prev.funnelStage;
        }
      }
      
      const newEmail = meta?.email || prev.email;
      const newUserIdentifier = newEmail ? newEmail : prev.userIdentifier;

      return {
        ...prev,
        userIdentifier: newUserIdentifier,
        lastActive: timestamp,
        currentPage: newPage,
        funnelStage: newStage,
        events: updatedEvents,
        cartItemsCount: cartCount,
        cartTotal: cartTotal,
        email: newEmail,
        status: newStage === 'purchased' ? 'completed' : prev.status
      };
    });
  };

  const sendDiscordNotification = async (content: string, type: 'order' | 'sizing' | 'support' | 'fulfillment') => {
    const prefs = storeSettings?.notificationPreferences;
    const enableDiscord = prefs?.discord ?? false;
    if (!enableDiscord) return;

    let webhookUrl = "";
    if (type === 'order') {
      webhookUrl = prefs?.discordOrderWebhook || prefs?.discordWebhookUrl || "";
    } else if (type === 'sizing') {
      webhookUrl = prefs?.discordSizingWebhook || prefs?.discordWebhookUrl || "";
    } else if (type === 'support') {
      webhookUrl = prefs?.discordSupportWebhook || prefs?.discordWebhookUrl || "";
    } else if (type === 'fulfillment') {
      webhookUrl = prefs?.discordFulfillmentWebhook || prefs?.discordWebhookUrl || "";
    }

    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content })
        });
      } catch (err) {
        console.warn(`Failed to send Discord alert webhook for type [${type}]:`, err);
      }
    }
  };

  const handleSendRecoveryEmail = (sessionId: string) => {
    if (activeSession.id === sessionId) {
      setActiveSession((prev) => ({
        ...prev,
        status: 'email_sent',
        events: [
          ...prev.events,
          { timestamp: new Date().toLocaleTimeString(), action: `Automated lead recovery email dispatched (Coupon: VOID-RECOVERY-15)` }
        ]
      }));
      return;
    }

    setHistoricalSessions((prev) =>
      prev.map((s) => {
        if (s.id === sessionId) {
          return {
            ...s,
            status: 'email_sent',
            events: [
              ...s.events,
              { timestamp: new Date().toLocaleTimeString(), action: `Automated lead recovery email dispatched (Coupon: VOID-RECOVERY-15)` }
            ]
          };
        }
        return s;
      })
    );
  };

  useEffect(() => {
    if (activeSession.events.length > 1 || currentPage !== 'home') {
      const pageName = currentPage.charAt(0).toUpperCase() + currentPage.slice(1);
      logSessionEvent(`Navigated to ${pageName} page`, { currentPage: pageName });
    }
  }, [currentPage]);
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  const [activeDetailProduct, setActiveDetailProduct] = useState<CatalogProduct | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    if (currentPage === 'products' || currentPage === 'wholesale') {
      logFunnelStep('view_catalog');
    } else if (currentPage === 'product-detail' || isDetailOpen) {
      logFunnelStep('view_item');
    } else if (currentPage === 'checkout') {
      logFunnelStep('init_checkout');
    }
  }, [currentPage, isDetailOpen]);

  // Recently viewed product tracking
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);

  // B2B Order Calculator States (Lifted from WholesalePage)
  const [selectedBaseId, setSelectedBaseId] = useState('hoodie');
  const [calcQuantity, setCalcQuantity] = useState(150);
  const [selectedServices, setSelectedServices] = useState<string[]>(['dyeing', 'printing', 'tags']);
  const [isSwatchModalOpen, setIsSwatchModalOpen] = useState(false);
  const [studioName, setStudioName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [emailAddress, setEmailAddress] = useState('');

  /* ─────────────────────── SUPPORT WIDGET STATES ─────────────────────── */
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ sender: 'bot' | 'user'; text: string }[]>([
    { sender: 'bot', text: 'Hi! Welcome to TCA. How can we help you with your clothing brand or custom order today?' }
  ]);
  const [chatEmail, setChatEmail] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // New guest support state selectors
  const [chatMode, setChatMode] = useState<'bot' | 'agent'>(() => {
    return (localStorage.getItem('tca_active_chat_mode') as 'bot' | 'agent') || 'bot';
  });
  const [showGuestConnectForm, setShowGuestConnectForm] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState('');
  const [guestEmailInput, setGuestEmailInput] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isTyping, isChatOpen]);

  const clientConversation = useMemo(() => {
    if (activeUser) {
      return conversations.find(c => c.customerId === activeUser.id);
    } else {
      const guestConvId = localStorage.getItem('tca_guest_conv_id');
      return guestConvId ? conversations.find(c => c.id === guestConvId) : null;
    }
  }, [conversations, activeUser]);

  const clientMessages = useMemo(() => 
    clientConversation 
      ? messages.filter(m => m.conversationId === clientConversation.id).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) 
      : [],
    [messages, clientConversation]
  );


  /* ─────────────────────── LIFTED ADMINISTRATIVE STATES ─────────────────────── */
  
  const [products, setProducts] = useState<CatalogProduct[]>(() =>
    CATALOG_PRODUCTS.map((p) => {
      const charSum = p.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const ratingAverage = Number((4.4 + (charSum % 6) * 0.1).toFixed(1)); // 4.4 to 4.9 stars
      const ratingCount = 8 + (charSum % 110); // 8 to 117 reviews
      const salesCount = 40 + (charSum % 850); // 40 to 889 sales
      
      // Release date in the last 120 days
      const daysAgo = (charSum % 120);
      // Construct stable past date in 2026
      const createdDate = new Date(Date.UTC(2026, 2, 20 - daysAgo)).toISOString();
      
      // Dynamic salePrice simulation for visual styling (e.g. 15% off for items over $200 and even charSum)
      let salePrice: number | undefined = undefined;
      if (p.id === 'm-hoodie-01') {
        salePrice = 180;
      } else if (p.id === 'm-bomber-02') {
        salePrice = 295;
      } else if (p.price > 200 && charSum % 2 === 0) {
        salePrice = Math.round(p.price * 0.85); // 15% discount
      }

      return {
        ...p,
        image: getProxyUrl(p.image, 1200),
        altImage: getProxyUrl(p.altImage, 1200),
        colors: p.colors ? p.colors.map((c: any) => ({ ...c, image: getProxyUrl(c.image, 1200) })) : [],
        images: p.images ? p.images.map((img: string) => getProxyUrl(img, 1200)) : [],
        rating: p.rating || { average: ratingAverage, count: ratingCount },
        salesCount: p.salesCount || salesCount,
        createdAt: p.createdAt || createdDate,
        salePrice: p.salePrice || salePrice,
      };
    })
  );

  // Memoized array of published products for storefront rendering
  const publicProducts = useMemo(() => {
    return products.map((p) => {
      const pub = p.publicData;
      if (!pub) {
        return p;
      }
      return {
        ...p,
        name: pub.name !== undefined ? pub.name : p.name,
        category: pub.category !== undefined ? pub.category : p.category,
        price: pub.price !== undefined ? Number(pub.price) : p.price,
        priceString: pub.price_string !== undefined ? pub.price_string : (pub.priceString !== undefined ? pub.priceString : p.priceString),
        image: getProxyUrl(pub.image !== undefined ? pub.image : p.image, 1200),
        altImage: getProxyUrl(pub.alt_image !== undefined ? pub.alt_image : (pub.altImage !== undefined ? pub.altImage : p.altImage), 1200),
        description: pub.description !== undefined ? pub.description : p.description,
        colors: pub.colors !== undefined ? pub.colors.map((c: any) => ({ ...c, image: getProxyUrl(c.image, 1200) })) : (p.colors || []).map((c: any) => ({ ...c, image: getProxyUrl(c.image, 1200) })),
        sizes: pub.sizes !== undefined ? pub.sizes : p.sizes,
        specs: pub.specs !== undefined ? pub.specs : p.specs,
        stock: pub.stock !== undefined ? Number(pub.stock) : p.stock,
        scarcityMarkup: pub.scarcity_markup !== undefined ? pub.scarcity_markup : (pub.scarcityMarkup !== undefined ? pub.scarcityMarkup : p.scarcityMarkup),
        images: pub.images !== undefined ? pub.images.map((img: string) => getProxyUrl(img, 1200)) : (p.images || []).map((img: string) => getProxyUrl(img, 1200)),
        sizeChart: pub.size_chart !== undefined ? pub.size_chart : (pub.sizeChart !== undefined ? pub.sizeChart : p.sizeChart),
        salePrice: pub.sale_price !== undefined ? Number(pub.sale_price) : (pub.salePrice !== undefined ? Number(pub.salePrice) : p.salePrice),
        rating: pub.rating !== undefined ? pub.rating : p.rating,
        createdAt: pub.created_at !== undefined ? pub.created_at : (pub.createdAt !== undefined ? pub.createdAt : p.createdAt),
        salesCount: pub.sales_count !== undefined ? Number(pub.sales_count) : (pub.salesCount !== undefined ? Number(pub.salesCount) : p.salesCount),
      };
    });
  }, [products]);

  // Marquee announcement lines
  const [marqueeMessages, setMarqueeMessages] = useState<string[]>([
    "566+ active blanks & silhouettes ready for custom B2B manufacturing",
    "Wholesale Custom Dyeing, Custom Labels, and Custom Screen/Puff Prints active",
    "Tailored Cut & Sew sample runs starting at MOQ 50 units",
    "Real-time manufacturing tracking & automated logistics telemetry"
  ]);

  // Newsletter leads registry log
  const [newsletterLeads, setNewsletterLeads] = useState<{ email: string; timestamp: string }[]>([]);

  // Orders registry log
  const [checkoutOrders, setCheckoutOrders] = useState<{ id: string; name: string; email: string; total: number; date: string; itemsCount: number }[]>([]);

  // Sizing queries registry log
  const [sizingQueries, setSizingQueries] = useState<{ height: number; weight: number; preference: string; size: number; timestamp: string }[]>([]);

  // Promo codes registry
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);

  // Orders registry
  const [orders, setOrders] = useState<Order[]>([]);

  // Customers CRM
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Activity log
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);

  // Media assets
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  // Store settings
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('tca_store_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed) {
          if (!parsed.storefrontImages) {
            parsed.storefrontImages = DEFAULT_STOREFRONT_IMAGES;
          } else {
            // merge in any missing keys
            parsed.storefrontImages = { ...DEFAULT_STOREFRONT_IMAGES, ...parsed.storefrontImages };
          }
          // Proxy all images
          const proxied: Record<string, string> = {};
          Object.entries(parsed.storefrontImages).forEach(([k, v]) => {
            if ((k.startsWith('outfit_') || k.startsWith('featured_')) && (v as string).includes('unsplash.com')) {
              const fallbackVal = DEFAULT_STOREFRONT_IMAGES[k as keyof typeof DEFAULT_STOREFRONT_IMAGES];
              const isHeroOrLead = k.includes('hero') || k.includes('lead');
              const targetWidth = isHeroOrLead ? 1920 : 1200;
              proxied[k] = getProxyUrl(fallbackVal, targetWidth);
              return;
            }
            const isHeroOrLead = k.includes('hero') || k.includes('lead');
            const targetWidth = isHeroOrLead ? 1920 : 1200;
            proxied[k] = getProxyUrl(v as string, targetWidth);
          });
          parsed.storefrontImages = proxied;
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to load store settings from localStorage:", e);
    }
    
    const defaultProxied: Record<string, string> = {};
    Object.entries(DEFAULT_STOREFRONT_IMAGES).forEach(([k, v]) => {
      const isHeroOrLead = k.includes('hero') || k.includes('lead');
      const targetWidth = isHeroOrLead ? 1920 : 1200;
      defaultProxied[k] = getProxyUrl(v, targetWidth);
    });

    return {
      storeName: 'TCA — The Clothing Agency',
      storeLogo: '/logo.svg',
      currency: 'USD',
      socialLinks: [
        { platform: 'Instagram', url: 'https://instagram.com/tca.agency' },
        { platform: 'Telegram', url: 'https://t.me/tca_drops' },
      ],
      shippingZones: [
        { zone: 'North America', rate: 25, freeAbove: 500 },
        { zone: 'Europe', rate: 30, freeAbove: 500 },
        { zone: 'Asia Pacific', rate: 45, freeAbove: 750 },
        { zone: 'Rest of World', rate: 60, freeAbove: 1000 },
      ],
      taxRate: 0,
      paymentGateways: [
        { name: 'Stripe', enabled: true },
        { name: 'PayPal', enabled: true },
        { name: 'Crypto (USDC)', enabled: false },
      ],
      storefrontImages: defaultProxied,
      birthdayDiscount: 15,
      analyticsSettings: {
        ga4Id: "",
        metaPixelId: "",
        googleAdsId: "",
        clarityId: "",
        metaCapiToken: "",
        enabled: { ga4: false, metaPixel: false, googleAds: false, clarity: false, capi: false }
      }
    };
  });

  // Initialize Analytics on settings load
  useEffect(() => {
    if (storeSettings?.analyticsSettings) {
      initAnalytics(storeSettings.analyticsSettings);
    }
  }, [storeSettings.analyticsSettings]);

  // A/B Experiments
  const [experiments, setExperiments] = useState<ABExperiment[]>(() => {
    const defaultExps: ABExperiment[] = [
      {
        id: 'EXP-001',
        name: 'Bypass Cart Express Buy',
        description: 'Testing if introducing direct "Buy Now" checkout links bypasses cart barriers to increase conversions.',
        status: 'running',
        variantA: { label: 'Standard Checkout Flow', views: 2450, conversions: 98 },
        variantB: { label: 'Bypass Express Buy Now', views: 2510, conversions: 122 },
        startedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        winner: null,
        trafficSplit: 50
      },
      {
        id: 'EXP-002',
        name: 'Size Recommendation Interactive Questionnaire',
        description: 'Testing if promoting the sizing questionnaire on details pages boosts product engagement.',
        status: 'running',
        variantA: { label: 'Static Size Chart Link', views: 1800, conversions: 54 },
        variantB: { label: 'Interactive Size Guide Modal', views: 1840, conversions: 79 },
        startedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        winner: null,
        trafficSplit: 50
      }
    ];
    try {
      const saved = localStorage.getItem('tca_ab_experiments');
      return saved ? JSON.parse(saved) : defaultExps;
    } catch (e) {
      return defaultExps;
    }
  });

  // Memoized selector for the active detail product from the public list
  const publicDetailProduct = useMemo(() => {
    if (!activeDetailProduct) return null;
    // Try to find the published version first, fall back to the raw product
    // so products without publicData don't cause a white screen
    return publicProducts.find((p) => p.id === activeDetailProduct.id) || activeDetailProduct;
  }, [activeDetailProduct, publicProducts]);


  useEffect(() => {
    // 1. Fetch initial catalog products from Supabase database
    supabase.from('products').select('*').limit(2000).order('created_at', { ascending: false })
      .then(({ data, error }: any) => {
        if (error) {
          throw error;
        }
        if (data && data.length > 0) {
          setProducts(data.map(mapDbProductToCatalog));
        } else {
          console.log('Supabase catalog empty. Seeding defaults...');
          CATALOG_PRODUCTS.forEach(async (p) => {
            try {
              await supabase.from('products').insert(mapCatalogProductToDb(p));
            } catch (err: any) {
              console.warn('Failed to seed default product to Supabase:', p.name, err);
            }
          });
          setProducts(CATALOG_PRODUCTS);
        }
      })
      .catch((err: any) => {
        console.error('Failed to load products from Supabase:', err.message || err);
        setProducts(CATALOG_PRODUCTS);
      });

    // Fetch initial orders from Supabase database
    supabase.from('orders').select('*')
      .then(({ data, error }: any) => {
        if (!error && data && data.length > 0) {
          const mappedOrders: Order[] = data.map((o: any) => {
            let parsedItems: any[] = [];
            try {
              parsedItems = typeof o.items === 'string' ? JSON.parse(o.items) : (Array.isArray(o.items) ? o.items : []);
            } catch (err) {
              console.warn('Failed to parse order items:', err);
            }
            return {
              id: o.id,
              customerName: o.customer_name,
              customerEmail: o.customer_email,
              items: parsedItems,
              total: Number(o.total),
              subtotal: Number(o.subtotal !== undefined ? o.subtotal : o.total),
              discount: Number(o.discount || 0),
              shipping: Number(o.shipping || 0),
              tax: Number(o.tax || 0),
              status: o.tracking_number === 'CANCELLED' ? 'cancelled' : (o.status === 'pending_payment' ? 'pending' : o.status as any),
              trackingNumber: o.tracking_number,
              shippingAddress: o.shipping_address,
              customerPhone: o.customer_phone,
              invoiceUrl: o.invoice_url,
              createdAt: new Date(o.created_at).toLocaleDateString(),
              updatedAt: new Date(o.updated_at).toLocaleDateString()
            };
          });
          setOrders(mappedOrders);
        }
      })
      .catch((err: any) => console.warn('Failed to query orders:', err));

    // Fetch initial store settings
    supabase.from('store_settings').select('*').eq('id', 'global_config').single()
      .then(({ data, error }: any) => {
        if (!error && data) {
          // Read from localStorage to check if there are newer visual studio overrides
          let localSettings: any = {};
          try {
            const saved = localStorage.getItem('tca_store_settings');
            if (saved) {
              localSettings = JSON.parse(saved) || {};
            }
          } catch (e) {}

          const dbImages = { ...data.storefront_images };
          const localImgs = { ...(localSettings.storefrontImages || {}) };
          
          Object.keys(dbImages).forEach(k => {
            if ((k.startsWith('outfit_') || k.startsWith('featured_')) && dbImages[k]?.includes('unsplash.com')) {
              delete dbImages[k];
            }
          });
          
          Object.keys(localImgs).forEach(k => {
            if ((k.startsWith('outfit_') || k.startsWith('featured_')) && localImgs[k]?.includes('unsplash.com')) {
              delete localImgs[k];
            }
          });

          const rawImages = { 
            ...DEFAULT_STOREFRONT_IMAGES, 
            ...dbImages, 
            ...localImgs 
          };

          const wholesaleLimit = Number(data.wholesale_quantity_limit ?? localSettings.wholesaleQuantityLimit ?? 50);

          // Update state
          setStoreSettings({
            storeName: data.store_name,
            storeLogo: data.store_logo,
            currency: data.currency,
            socialLinks: data.social_links || [],
            shippingZones: data.shipping_zones || [],
            taxRate: Number(data.tax_rate || 0),
            paymentGateways: data.payment_gateways || [],
            storefrontImages: (() => {
              const proxied: Record<string, string> = {};
              Object.entries(rawImages).forEach(([k, v]) => {
                const isHeroOrLead = k.includes('hero') || k.includes('lead');
                const targetWidth = isHeroOrLead ? 1920 : 1200;
                proxied[k] = getProxyUrl(v as string, targetWidth);
              });
              return proxied;
            })(),
            wholesaleQuantityLimit: wholesaleLimit,
            birthdayDiscount: Number(data.birthday_discount ?? localSettings.birthdayDiscount ?? 15),
            notificationPreferences: data.notification_preferences || localSettings.notificationPreferences || {
              inApp: true,
              email: true,
              sms: true,
              discord: false,
              discordWebhookUrl: "",
              discordOrderWebhook: "",
              discordSizingWebhook: "",
              discordSupportWebhook: "",
              discordFulfillmentWebhook: ""
            },
            analyticsSettings: data.analytics_settings || localSettings.analyticsSettings || {
              ga4Id: "",
              metaPixelId: "",
              googleAdsId: "",
              clarityId: "",
              metaCapiToken: "",
              enabled: { ga4: false, metaPixel: false, googleAds: false, clarity: false, capi: false }
            }
          });

          // Sync into localStorage for instant synchronous loading on subsequent page reloads
          try {
            const updatedSettings = {
              storeName: data.store_name,
              storeLogo: data.store_logo,
              currency: data.currency,
              socialLinks: data.social_links || [],
              shippingZones: data.shipping_zones || [],
              taxRate: Number(data.tax_rate || 0),
              paymentGateways: data.payment_gateways || [],
              storefrontImages: rawImages,
              wholesaleQuantityLimit: wholesaleLimit,
              birthdayDiscount: Number(data.birthday_discount ?? localSettings.birthdayDiscount ?? 15),
              notificationPreferences: data.notification_preferences || localSettings.notificationPreferences || {},
              analyticsSettings: data.analytics_settings || localSettings.analyticsSettings || {}
            };
            localStorage.setItem('tca_store_settings', JSON.stringify(updatedSettings));
          } catch (e) {}
        }
      })
      .catch((err: any) => console.warn('Could not query store_settings:', err));

    // Fetch initial newsletter leads
    supabase.from('newsletter_leads').select('*').order('timestamp', { ascending: false })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setNewsletterLeads(data.map((l: any) => ({ email: l.email, timestamp: l.timestamp })));
        }
      })
      .catch((err: any) => console.warn('Could not query newsletter_leads:', err));

    // Fetch initial sizing queries
    supabase.from('sizing_queries').select('*').order('timestamp', { ascending: false })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setSizingQueries(data.map((q: any) => ({
            height: Number(q.height),
            weight: Number(q.weight),
            preference: q.preference,
            size: Number(q.size),
            timestamp: q.timestamp
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query sizing_queries:', err));

    // Fetch initial promos from Supabase database
    supabase.from('promos').select('*').order('created_at', { ascending: false })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setPromoCodes(data.map((p: any) => ({
            id: p.id,
            code: p.code,
            type: p.type as any,
            value: Number(p.value),
            minOrder: Number(p.min_order),
            maxUses: Number(p.max_uses),
            usedCount: Number(p.used_count || 0),
            expiresAt: p.expires_at,
            isActive: p.is_active,
            createdAt: new Date(p.created_at).toLocaleDateString()
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query promos:', err));

    // Fetch initial activity log from Supabase database
    supabase.from('activity_log').select('*').order('timestamp', { ascending: false }).limit(100)
      .then(({ data, error }: any) => {
        if (!error && data) {
          setActivityLog(data.map((l: any) => ({
            id: l.id,
            action: l.action,
            detail: l.detail,
            category: l.category as any,
            timestamp: new Date(l.timestamp).toLocaleString()
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query activity_log:', err));

    // Fetch initial media assets from Supabase database
    supabase.from('media_assets').select('*').order('uploaded_at', { ascending: false })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setMediaAssets(data.map((a: any) => ({
            id: a.id,
            name: a.name,
            url: a.url,
            size: Number(a.size),
            type: a.type as any,
            usedIn: a.used_in || [],
            uploadedAt: new Date(a.uploaded_at).toLocaleString()
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query media_assets:', err));

    // Fetch initial A/B experiments from Supabase database
    supabase.from('ab_experiments').select('*')
      .then(({ data, error }: any) => {
        if (error) {
          throw error;
        }
        if (data && data.length > 0) {
          setExperiments(data.map(mapDbExperimentToModel));
        } else {
          const defaultExps: ABExperiment[] = [
            {
              id: 'EXP-001',
              name: 'Bypass Cart Express Buy',
              description: 'Testing if introducing direct "Buy Now" checkout links bypasses cart barriers to increase conversions.',
              status: 'running',
              variantA: { label: 'Standard Checkout Flow', views: 2450, conversions: 98 },
              variantB: { label: 'Bypass Express Buy Now', views: 2510, conversions: 122 },
              startedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              winner: null,
              trafficSplit: 50
            },
            {
              id: 'EXP-002',
              name: 'Size Recommendation Interactive Questionnaire',
              description: 'Testing if promoting the sizing questionnaire on details pages boosts product engagement.',
              status: 'running',
              variantA: { label: 'Static Size Chart Link', views: 1800, conversions: 54 },
              variantB: { label: 'Interactive Size Guide Modal', views: 1840, conversions: 79 },
              startedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              winner: null,
              trafficSplit: 50
            }
          ];
          defaultExps.forEach(async (exp) => {
            try {
              await supabase.from('ab_experiments').insert(mapModelExperimentToDb(exp));
            } catch (err) {
              console.warn('Failed to seed default experiment:', exp.name, err);
            }
          });
          setExperiments(defaultExps);
        }
      })
      .catch((err: any) => {
        console.warn('Could not query ab_experiments from database. Falling back to local storage:', err.message || err);
        try {
          const saved = localStorage.getItem('tca_ab_experiments');
          if (saved) {
            setExperiments(JSON.parse(saved));
          }
        } catch (e) {}
      });

    // 2. Realtime listener for Postgres insertions, updates, and deletions
    const productSubscription = supabase
      .channel('products-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload: any) => {
        const eventType = payload.eventType;
        const newDbRecord = payload.new;
        const newRecord = newDbRecord ? mapDbProductToCatalog(newDbRecord) : null;
        const oldRecord = payload.old as { id: string };

        if (eventType === 'INSERT' && newRecord) {
          setProducts((prev) => {
            if (prev.some(p => p.id === newRecord.id)) return prev;
            return [newRecord, ...prev];
          });
        } else if (eventType === 'UPDATE' && newRecord) {
          setProducts((prev) => prev.map((p) => (p.id === newRecord.id ? newRecord : p)));
        } else if (eventType === 'DELETE') {
          setProducts((prev) => prev.filter((p) => p.id !== oldRecord.id));
        }
      })
      .subscribe();

    const orderSubscription = supabase
      .channel('orders-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload: any) => {
        const eventType = payload.eventType;
        const newRecord = payload.new as any;
        const oldRecord = payload.old as { id: string };

        let parsedItems: any[] = [];
        if (newRecord) {
          try {
            parsedItems = typeof newRecord.items === 'string' ? JSON.parse(newRecord.items) : (Array.isArray(newRecord.items) ? newRecord.items : []);
          } catch (err) {
            console.warn('Failed to parse realtime order items:', err);
          }
        }

        const mapped: Order = newRecord ? {
          id: newRecord.id,
          customerName: newRecord.customer_name,
          customerEmail: newRecord.customer_email,
          items: parsedItems,
          total: Number(newRecord.total),
          subtotal: Number(newRecord.subtotal !== undefined ? newRecord.subtotal : newRecord.total),
          discount: Number(newRecord.discount || 0),
          shipping: Number(newRecord.shipping || 0),
          tax: Number(newRecord.tax || 0),
          status: newRecord.tracking_number === 'CANCELLED' ? 'cancelled' : (newRecord.status === 'pending_payment' ? 'pending' : newRecord.status),
          trackingNumber: newRecord.tracking_number,
          shippingAddress: newRecord.shipping_address,
          customerPhone: newRecord.customer_phone,
          invoiceUrl: newRecord.invoice_url,
          createdAt: new Date(newRecord.created_at).toLocaleDateString(),
          updatedAt: new Date(newRecord.updated_at).toLocaleDateString()
        } : null as any;

        if (eventType === 'INSERT') {
          setOrders((prev) => {
            if (prev.some(o => o.id === mapped.id)) return prev;
            return [mapped, ...prev];
          });
        } else if (eventType === 'UPDATE') {
          setOrders((prev) => prev.map((o) => (o.id === mapped.id ? mapped : o)));
        } else if (eventType === 'DELETE') {
          setOrders((prev) => prev.filter((o) => o.id !== oldRecord.id));
        }
      })
      .subscribe();

    // Fetch initial customer profiles from database (useful for AdminPage customer grid)
    supabase.from('profiles').select('*')
      .then(({ data, error }: any) => {
        if (!error && data) {
          setCustomers(data.map((p: any) => ({
            id: p.id,
            name: p.name || 'Anonymous User',
            email: p.email || '',
            totalSpend: Number(p.total_spend || 0),
            ordersCount: Number(p.orders_count || 0),
            tier: p.tier || 'new',
            lastActiveAt: p.last_active_at || new Date().toISOString(),
            joinedAt: p.created_at ? new Date(p.created_at).toLocaleDateString() : new Date().toLocaleDateString(),
            location: p.location || '',
            companyName: p.company_name,
            companyNumber: p.company_number,
            vatNumber: p.vat_number,
            wholesaleLicenseUrl: p.wholesale_license_url,
            wholesaleStatus: p.wholesale_status || 'none',
            wholesaleDiscount: Number(p.wholesale_discount || 0),
            creditLimit: Number(p.credit_limit || 5000),
            creditBalance: Number(p.credit_balance || 0),
            birthday: p.birthday || undefined
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query profiles:', err));

    // Fetch initial notifications
    let notifQuery = supabase.from('notifications').select('*');
    if (activeUser) {
      notifQuery = notifQuery.or(`user_id.is.null,user_id.eq.${activeUser.id}`);
    } else {
      notifQuery = notifQuery.is('user_id', null);
    }
    
    notifQuery.order('created_at', { ascending: false })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setNotifications(data.map((n: any) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.type as any,
            userId: n.user_id,
            createdAt: new Date(n.created_at).toLocaleString(),
            read: n.read
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query notifications:', err));

    const notificationSubscription = supabase
      .channel('notifications-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, (payload: any) => {
        const eventType = payload.eventType;
        const newRecord = payload.new as any;
        const oldRecord = payload.old as { id: string };

        const mapped: Notification = newRecord ? {
          id: newRecord.id,
          title: newRecord.title,
          message: newRecord.message,
          type: newRecord.type as any,
          userId: newRecord.user_id,
          createdAt: new Date(newRecord.created_at).toLocaleString(),
          read: newRecord.read
        } : null as any;

        if (eventType === 'INSERT') {
          if (!mapped.userId || (activeUserRef.current && mapped.userId === activeUserRef.current.id)) {
            setNotifications((prev) => {
              if (prev.some(n => n.id === mapped.id)) return prev;
              toast.info(mapped.title, {
                description: mapped.message,
                style: { fontFamily: "'Inter', sans-serif" }
              });
              return [mapped, ...prev];
            });
          }
        } else if (eventType === 'UPDATE' && mapped) {
          setNotifications((prev) => prev.map((n) => (n.id === mapped.id ? mapped : n)));
        } else if (eventType === 'DELETE' && oldRecord) {
          setNotifications((prev) => prev.filter((n) => n.id !== oldRecord.id));
        }
      })
      .subscribe();

    const profileSubscription = supabase
      .channel('profiles-realtime-channel')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload: any) => {
        const updatedProfile = payload.new as any;
        if (activeUserRef.current && updatedProfile && updatedProfile.id === activeUserRef.current.id) {
          setActiveUser(prev => {
            if (!prev) return null;
            const next = {
              ...prev,
              name: updatedProfile.name || prev.name,
              email: updatedProfile.email || prev.email,
              location: updatedProfile.location || prev.location,
              tier: updatedProfile.tier || prev.tier,
              companyName: updatedProfile.company_name,
              companyNumber: updatedProfile.company_number,
              vatNumber: updatedProfile.vat_number,
              wholesaleLicenseUrl: updatedProfile.wholesale_license_url,
              wholesaleStatus: updatedProfile.wholesale_status,
              wholesaleDiscount: Number(updatedProfile.wholesale_discount || 0),
              creditLimit: Number(updatedProfile.credit_limit || 5000),
              creditBalance: Number(updatedProfile.credit_balance || 0)
            };
            
            if (prev.wholesaleStatus !== 'approved' && next.wholesaleStatus === 'approved') {
              toast.success('Wholesale Account Approved', {
                description: `Congrats! Your wholesale account is approved and your discount is ready to use.`,
                style: { fontFamily: "'Inter', sans-serif" }
              });
            } else if (prev.wholesaleStatus !== 'rejected' && next.wholesaleStatus === 'rejected') {
              toast.error('Application Declined', {
                description: `We couldn't verify your business details. Please check your details and try again.`,
                style: { fontFamily: "'Inter', sans-serif" }
              });
            }
            return next;
          });
        }

        if (updatedProfile) {
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === updatedProfile.id
                ? {
                    ...c,
                    name: updatedProfile.name || c.name,
                    email: updatedProfile.email || c.email,
                    location: updatedProfile.location || c.location,
                    tier: updatedProfile.tier || c.tier,
                    companyName: updatedProfile.company_name,
                    companyNumber: updatedProfile.company_number,
                    vatNumber: updatedProfile.vat_number,
                    wholesaleLicenseUrl: updatedProfile.wholesale_license_url,
                    wholesaleStatus: updatedProfile.wholesale_status,
                    wholesaleDiscount: Number(updatedProfile.wholesale_discount || 0),
                    creditLimit: Number(updatedProfile.credit_limit || 5000),
                    creditBalance: Number(updatedProfile.credit_balance || 0)
                  }
                : c
            )
          );
        }
      })
      .subscribe();
    // Fetch initial chat conversations
    let convQuery = supabase.from('conversations').select('*, profiles(name, email)');
    if (activeUser) {
      if (activeUser.tier !== 'admin') {
        convQuery = convQuery.eq('customer_id', activeUser.id);
      }
    } else {
      const guestConvId = localStorage.getItem('tca_guest_conv_id');
      if (guestConvId) {
        convQuery = convQuery.eq('id', guestConvId);
      } else {
        convQuery = convQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }
    }

    convQuery.then(({ data, error }: any) => {
      if (!error && data) {
        // Clear stale guest conversation data if it was deleted or dropped from the database
        const guestConvId = localStorage.getItem('tca_guest_conv_id');
        if (guestConvId && !data.some((c: any) => c.id === guestConvId)) {
          localStorage.removeItem('tca_guest_conv_id');
          localStorage.removeItem('tca_guest_name');
          localStorage.removeItem('tca_guest_email');
          localStorage.removeItem('tca_active_chat_mode');
          setChatMode('bot');
        }

        setConversations(data.map((c: any) => {
          const profile = (c.profiles as any) || {};
          return {
            id: c.id,
            customerId: c.customer_id,
            customerName: profile.name || c.guest_name || 'Brand Client',
            customerEmail: profile.email || c.guest_email || '',
            guestName: c.guest_name,
            guestEmail: c.guest_email,
            status: c.status as any,
            lastMessageAt: c.last_message_at,
            createdAt: c.created_at
          };
        }));
      }
    }).catch((err: any) => console.warn('Could not query conversations:', err));

    // Fetch initial messages for active conversations
    supabase.from('messages').select('*')
      .order('created_at', { ascending: true })
      .then(({ data, error }: any) => {
        if (!error && data) {
          setMessages(data.map((m: any) => ({
            id: m.id,
            conversationId: m.conversation_id,
            senderId: m.sender_id,
            messageText: m.message_text,
            channel: m.channel as any,
            isRead: m.is_read,
            isFromAdmin: m.is_from_admin,
            createdAt: m.created_at
          })));
        }
      })
      .catch((err: any) => console.warn('Could not query messages:', err));

    // Subscribe to Conversations Realtime
    const conversationSubscription = supabase
      .channel('conversations-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, async (payload: any) => {
        const eventType = payload.eventType;
        const newRecord = payload.new as any;
        const oldRecord = payload.old as { id: string };

        if (eventType === 'INSERT' && newRecord) {
          let customerName = newRecord.guest_name || 'Brand Client';
          let customerEmail = newRecord.guest_email || '';
          
          if (newRecord.customer_id) {
            try {
              const { data: prof } = await supabase.from('profiles').select('name, email').eq('id', newRecord.customer_id).single();
              if (prof) {
                customerName = prof.name || customerName;
                customerEmail = prof.email || customerEmail;
              }
            } catch (err) {}
          }
          const mapped: ChatConversation = {
            id: newRecord.id,
            customerId: newRecord.customer_id,
            customerName,
            customerEmail,
            guestName: newRecord.guest_name,
            guestEmail: newRecord.guest_email,
            status: newRecord.status,
            lastMessageAt: newRecord.last_message_at,
            createdAt: newRecord.created_at
          };
          setConversations(prev => {
            if (prev.some(c => c.id === mapped.id)) return prev;
            return [mapped, ...prev];
          });
        } else if (eventType === 'UPDATE' && newRecord) {
          setConversations(prev => prev.map(c => {
            if (c.id === newRecord.id) {
              return {
                ...c,
                status: newRecord.status,
                lastMessageAt: newRecord.last_message_at
              };
            }
            return c;
          }));
        } else if (eventType === 'DELETE' && oldRecord) {
          setConversations(prev => prev.filter(c => c.id !== oldRecord.id));
        }
      })
      .subscribe();

    // Subscribe to Messages Realtime
    const messageSubscription = supabase
      .channel('messages-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload: any) => {
        const eventType = payload.eventType;
        const newRecord = payload.new as any;
        const oldRecord = payload.old as { id: string };

        const mapped: ChatMessage = newRecord ? {
          id: newRecord.id,
          conversationId: newRecord.conversation_id,
          senderId: newRecord.sender_id,
          messageText: newRecord.message_text,
          channel: newRecord.channel as any,
          isRead: newRecord.is_read,
          isFromAdmin: newRecord.is_from_admin,
          createdAt: newRecord.created_at
        } : null as any;

        if (eventType === 'INSERT' && mapped) {
          setMessages(prev => {
            if (prev.some(m => m.id === mapped.id)) return prev;
            
            const currentActiveUser = activeUserRef.current;
            const currentConversations = conversationsRef.current;
            
            // Find current client conversation to see if this message belongs to the active customer's thread
            let currentClientConv = null;
            if (currentActiveUser) {
              currentClientConv = currentConversations.find(c => c.customerId === currentActiveUser.id);
            } else {
              const guestConvId = localStorage.getItem('tca_guest_conv_id');
              currentClientConv = guestConvId ? currentConversations.find(c => c.id === guestConvId) : null;
            }
            
            const isForCurrentClient = currentClientConv && mapped.conversationId === currentClientConv.id;
            const isIncomingForAdmin = currentActiveUser?.tier === 'admin' && !mapped.isFromAdmin;
            const isIncomingForCustomer = currentActiveUser?.tier !== 'admin' && mapped.isFromAdmin && isForCurrentClient;
            
            if (isIncomingForAdmin || isIncomingForCustomer) {
              toast.info('NEW INCOMING MESSAGE', {
                description: mapped.messageText,
                style: { fontFamily: "'Inter', sans-serif" }
              });
            }

            if (isIncomingForCustomer) {
              setIsChatOpen(true);
              setChatMode('agent');
              localStorage.setItem('tca_active_chat_mode', 'agent');
            }

            return [...prev, mapped];
          });

          setConversations(prev => prev.map(c => {
            if (c.id === mapped.conversationId) {
              return {
                ...c,
                status: 'active',
                lastMessageAt: mapped.createdAt
              };
            }
            return c;
          }));
        } else if (eventType === 'UPDATE' && mapped) {
          setMessages(prev => prev.map(m => m.id === mapped.id ? mapped : m));
        } else if (eventType === 'DELETE' && oldRecord) {
          setMessages(prev => prev.filter(m => m.id !== oldRecord.id));
        }
      })
      .subscribe();

    // Sync store settings across browser tabs automatically
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'tca_store_settings' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed) {
            if (parsed.storefrontImages) {
              const proxied: Record<string, string> = {};
              Object.entries(parsed.storefrontImages).forEach(([k, v]) => {
                const isHeroOrLead = k.includes('hero') || k.includes('lead');
                const targetWidth = isHeroOrLead ? 1920 : 1200;
                proxied[k] = getProxyUrl(v as string, targetWidth);
              });
              parsed.storefrontImages = proxied;
            }
            setStoreSettings(parsed);
          }
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      supabase.removeChannel(productSubscription);
      supabase.removeChannel(orderSubscription);
      supabase.removeChannel(notificationSubscription);
      supabase.removeChannel(profileSubscription);
      supabase.removeChannel(conversationSubscription);
      supabase.removeChannel(messageSubscription);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [activeUser?.id]);

  // Recovery session loader hook: check URL parameters to restore abandoned checkouts
  useEffect(() => {
    const checkRecoverySession = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const restoreSessionId = searchParams.get('restore_session');

      if (restoreSessionId) {
        // Clear search params to keep URL clean and prevent loop
        window.history.replaceState(null, '', window.location.pathname + window.location.hash);

        const toastId = toast.loading('RECOVERING CHECKOUT SESSION...', {
          description: 'Reconnecting to your abandoned cart capsule...'
        });

        try {
          const { data, error } = await supabase
            .from('abandoned_checkouts')
            .select('*')
            .eq('session_id', restoreSessionId)
            .maybeSingle();

          if (error) throw error;

          if (data) {
            let parsedItems: any[] = [];
            try {
              parsedItems = typeof data.items === 'string' ? JSON.parse(data.items) : (Array.isArray(data.items) ? data.items : []);
            } catch (err) {
              console.warn('Failed to parse restored items:', err);
            }

            if (parsedItems && parsedItems.length > 0) {
              // Convert to CartItem type
              const restoredCartItems: CartItem[] = parsedItems.map((item: any, idx: number) => ({
                id: `RESTORED-${idx}-${Math.floor(Math.random() * 1000)}`,
                productId: item.productId || item.id || '',
                name: item.name,
                price: Number(item.price),
                priceString: item.priceString || `$${Number(item.price)} USD`,
                quantity: Number(item.qty || item.quantity || 1),
                size: item.size,
                color: item.color,
                image: item.image || ''
              }));

              // Attempt to populate image from product catalog to ensure valid URL
              const catalogProducts = products;
              const normalizedItems = restoredCartItems.map(item => {
                const catalogProd = catalogProducts.find(p => p.name.toLowerCase() === item.name.toLowerCase() || p.id === item.productId);
                if (catalogProd) {
                  return {
                    ...item,
                    productId: catalogProd.id,
                    image: catalogProd.image
                  };
                }
                return item;
              });

              setCartItems(normalizedItems);
              localStorage.setItem('tca_funnel_session_id', restoreSessionId);
              setCurrentPage('checkout');

              toast.success('CHECKOUT SESSION RESTORED', {
                id: toastId,
                description: `Successfully loaded ${normalizedItems.length} custom blanks in your bag. Use code VOID-RECOVERY-15 for 15% off!`
              });
            } else {
              throw new Error('Restored session cart was empty.');
            }
          } else {
            throw new Error('Session reference not found in database ledger.');
          }
        } catch (err: any) {
          console.warn('Failed to restore checkout session:', err);
          toast.error('SESSION RESTORATION FAILED', {
            id: toastId,
            description: err.message || 'Cart recovery key expired or invalid.'
          });
        }
      }
    };

    if (products && products.length > 0) {
      checkRecoverySession();
    }
  }, [products]);

  // Self-heal: Seed recovery promo code if active user is an admin
  useEffect(() => {
    const seedRecoveryPromo = async () => {
      if (!activeUser || activeUser.tier !== 'admin' || promoCodes.length === 0) return;
      
      if (!promoCodes.some(p => p.code === 'VOID-RECOVERY-15')) {
        const recoveryPromo = {
          id: 'PROMO-RECOVERY',
          code: 'VOID-RECOVERY-15',
          type: 'percentage' as const,
          value: 15,
          min_order: 0,
          max_uses: 1000,
          used_count: 0,
          expires_at: '2030-12-31T23:59:59Z',
          is_active: true
        };

        try {
          const { error } = await supabase.from('promos').insert(recoveryPromo);
          if (!error) {
            console.log('Recovery promo code VOID-RECOVERY-15 registered in database by admin session.');
            setPromoCodes(prev => [
              {
                id: recoveryPromo.id,
                code: recoveryPromo.code,
                type: recoveryPromo.type,
                value: recoveryPromo.value,
                minOrder: recoveryPromo.min_order,
                maxUses: recoveryPromo.max_uses,
                usedCount: recoveryPromo.used_count,
                expiresAt: recoveryPromo.expires_at,
                isActive: recoveryPromo.is_active,
                createdAt: new Date().toLocaleDateString()
              },
              ...prev
            ]);
          }
        } catch (err) {
          console.warn('Failed to seed recovery promo:', err);
        }
      }
    };

    seedRecoveryPromo();
  }, [activeUser, promoCodes]);

  // Restore and synchronize active user session
  useEffect(() => {
    let activeSyncUserId: string | null = null;
    const syncProfile = async (user: any) => {
      if (!user) {
        setActiveUser(null);
        activeSyncUserId = null;
        return;
      }
      
      if (activeSyncUserId === user.id) return;
      activeSyncUserId = user.id;

      const fallbackName = user.user_metadata?.name || user.email?.split('@')[0] || 'User';
      let customerData: Customer = {
        id: user.id,
        name: fallbackName,
        email: user.email || '',
        totalSpend: 0,
        ordersCount: 0,
        tier: 'regular',
        lastActiveAt: new Date().toLocaleDateString(),
        joinedAt: new Date().toLocaleDateString(),
        location: 'Berlin, Germany',
        wholesaleStatus: 'none',
        wholesaleDiscount: 0,
      };

      let profile = null;
      try {
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        profile = existingProfile;
      } catch (profileErr) {
        console.warn('Failed to query profiles table:', profileErr);
      }

      const isTester = user.email && (
        user.email.toLowerCase() === 'teamaccelry@gmail.com' || 
        user.email.toLowerCase() === 'padala.rohit12@gmail.com' ||
        user.email.toLowerCase() === 'admin@tcablanks.com' ||
        user.email.toLowerCase() === 'admin@tcagarmentservices.com'
      );
      if (isTester) {
        if (!profile) {
          try {
            const { data: newProfile, error: insertErr } = await supabase
              .from('profiles')
              .insert({
                id: user.id,
                email: user.email,
                name: user.user_metadata?.name || (user.email.toLowerCase() === 'teamaccelry@gmail.com' ? 'TCA Operations' : 'Rohit Padala'),
                tier: 'admin',
                location: 'Berlin, Germany',
                wholesale_status: 'approved',
                wholesale_discount: 0
              })
              .select()
              .single();
            if (!insertErr && newProfile) {
              profile = newProfile;
              toast.success('ADMIN PRIVILEGES GRANTED', { 
                description: 'Profile created and elevated to admin tier.',
                style: { fontFamily: "'Inter', sans-serif" }
              });
            } else {
              console.warn('Failed to insert tester admin profile:', insertErr);
            }
          } catch (err) {
            console.warn('Failed to insert tester admin profile:', err);
          }
        } else if (profile.tier !== 'admin') {
          try {
            const { error: updateErr } = await supabase
              .from('profiles')
              .update({ tier: 'admin' })
              .eq('id', user.id);
            if (!updateErr) {
              profile.tier = 'admin';
              toast.success('ADMIN PRIVILEGES GRANTED', { 
                description: `Account ${user.email} elevated to admin tier.`,
                style: { fontFamily: "'Inter', sans-serif" }
              });
            } else {
              console.warn('Failed to elevate profile to admin:', updateErr);
            }
          } catch (err) {
            console.warn('Failed to update profile tier:', err);
          }
        }

        // Auto-demote all other profiles with admin tier to maintain strict single-admin integrity
        try {
          const { data: otherAdmins } = await supabase
            .from('profiles')
            .select('id, email')
            .eq('tier', 'admin');

          if (otherAdmins) {
            for (const other of otherAdmins) {
              const otherEmail = (other.email || '').toLowerCase();
              if (
                otherEmail !== 'teamaccelry@gmail.com' && 
                otherEmail !== 'padala.rohit12@gmail.com' &&
                otherEmail !== 'admin@tcablanks.com' &&
                otherEmail !== 'admin@tcagarmentservices.com'
              ) {
                await supabase
                  .from('profiles')
                  .update({ tier: 'regular' })
                  .eq('id', other.id);
                console.log(`Successfully demoted other admin account: ${other.email}`);
              }
            }
          }
        } catch (demoteErr) {
          console.warn('Failed to auto-demote other admin profiles:', demoteErr);
        }
      } else {
        // Enforce strict B2B client single-admin policy: auto-demote non-tester profiles claiming admin tier
        if (profile && profile.tier === 'admin') {
          try {
            await supabase
              .from('profiles')
              .update({ tier: 'regular' })
              .eq('id', user.id);
            profile.tier = 'regular';
            toast.info('PROFILE SYNCHRONIZED', { 
              description: 'Account tier updated to regular member.',
              style: { fontFamily: "'Inter', sans-serif" }
            });
            console.log(`Demoted unauthorized admin account during sync: ${user.email}`);
          } catch (err) {
            console.warn('Failed to demote unauthorized admin profile:', err);
          }
        }
      }

      if (profile) {
        try {
          // Fetch total spend and orders count
          const { data: orderList } = await supabase
            .from('orders')
            .select('total')
            .eq('customer_email', user.email);

          const totalSpend = orderList ? orderList.reduce((sum: number, o: any) => sum + Number(o.total), 0) : 0;
          const ordersCount = orderList ? orderList.length : 0;

          const resolvedRole: Customer['role'] =
            (profile.role === 'owner' || profile.role === 'manager' || profile.role === 'staff' || profile.role === 'customer')
              ? profile.role
              : (profile.tier === 'admin' ? 'owner' : 'customer');
          const isRoleAdmin = resolvedRole === 'owner' || resolvedRole === 'manager' || resolvedRole === 'staff' || profile.tier === 'admin';

          customerData = {
            id: profile.id,
            name: profile.name || fallbackName,
            email: profile.email || user.email || '',
            totalSpend,
            ordersCount,
            tier: isRoleAdmin ? 'admin' : 'regular',
            role: resolvedRole,
            lastActiveAt: new Date().toLocaleDateString(),
            joinedAt: profile.created_at ? new Date(profile.created_at).toLocaleDateString() : new Date().toLocaleDateString(),
            location: profile.location || 'Berlin, Germany',
            companyName: profile.company_name,
            companyNumber: profile.company_number,
            vatNumber: profile.vat_number,
            wholesaleLicenseUrl: profile.wholesale_license_url,
            wholesaleStatus: profile.wholesale_status || 'none',
            wholesaleDiscount: Number(profile.wholesale_discount || 0),
            creditLimit: Number(profile.credit_limit || 5000),
            creditBalance: Number(profile.credit_balance || 0),
            birthday: profile.birthday || undefined,
          };
        } catch (spendErr) {
          console.warn('Failed to query orders for profile spend:', spendErr);
        }
      }

      setActiveUser(customerData);
      logSessionEvent(`Active session synchronized for: ${customerData.name} (${customerData.email})`, {
        email: customerData.email
      });
    };

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }: any) => {
      if (session?.user) {
        syncProfile(session.user);
      }
    });

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      if (session?.user) {
        syncProfile(session.user);
      } else {
        setActiveUser(null);
        activeSyncUserId = null;
      }
    });

    return () => {
      if (subscription) subscription.unsubscribe();
    };
  }, []);
  
  // Drop Date: initialized to 14 days relative offset
  const [dropDate, setDropDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // State declarations moved to top of component

  // Activity log helper with database sync
  const pushActivityLog = async (action: string, detail: string, category: ActivityLogEntry['category']) => {
    const timestampStr = new Date().toISOString();
    setActivityLog(prev => [{
      id: `log-${Date.now()}`,
      action,
      detail,
      category,
      timestamp: new Date().toLocaleString()
    }, ...prev]);

    try {
      await supabase.from('activity_log').insert({
        action,
        detail,
        category,
        timestamp: timestampStr
      });
    } catch (err) {
      console.warn('Failed to insert activity log:', err);
    }
  };

  const handleUpdateProfile = async (name: string, location: string, birthday?: string): Promise<boolean> => {
    if (whitelistedGuest) {
      setActiveSession(prev => ({
        ...prev,
        userIdentifier: `Guest (${name})`,
        location: location || prev.location
      }));
      toast.success('GUEST PROFILE UPDATED', {
        description: 'Changes apply to the current active whitelist session.',
        style: { fontFamily: "'Inter', sans-serif" }
      });
      return true;
    }

    if (activeUser) {
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ name, location, birthday: birthday || null })
          .eq('id', activeUser.id);

        if (error) throw error;

        const updatedUser = {
          ...activeUser,
          name,
          location,
          birthday: birthday || undefined
        };
        setActiveUser(updatedUser);

        setCustomers(prev =>
          prev.map(c => (c.id === activeUser.id ? { ...c, name, location, birthday: birthday || undefined } : c))
        );

        setActiveSession(prev => ({
          ...prev,
          userIdentifier: activeUser.email,
          location: location || prev.location
        }));

        pushActivityLog('Customer Profile Updated', `${activeUser.email} changed details: ${name}, ${location}`, 'customer');

        toast.success('PROFILE SAVED', {
          description: 'Your profile changes have been synchronized.',
          style: { fontFamily: "'Inter', sans-serif" }
        });
        return true;
      } catch (err: any) {
        console.error('Profile update error:', err);
        toast.error('SAVE FAILED', {
          description: err.message || 'An error occurred while updating profile.',
          style: { fontFamily: "'Inter', sans-serif" }
        });
        return false;
      }
    }
    return false;
  };

  /* ─────────────────────── ADM BINDINGS & TRIGGERS ─────────────────────── */

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlShiftA = e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a';
      const isCtrlAltA = e.ctrlKey && e.altKey && e.key.toLowerCase() === 'a';
      if (isCtrlShiftA || isCtrlAltA) {
        e.preventDefault();
        setCurrentPage((prev) => {
          const next = prev === 'admin' ? 'home' : 'admin';
          window.location.hash = next === 'admin' ? 'owner-portal' : '';
          return next;
        });
        toast.info('Owner Portal Triggered', {
          description: 'Owner authentication gate active.',
          style: { fontFamily: "'Inter', sans-serif" }
        });
      }
    };

    const isOwnerPortalRoute = (h: string, p: string) => {
      const cleanH = (h || '').toLowerCase().replace(/^[#/]+/, '').trim();
      const cleanP = (p || '').toLowerCase().replace(/\/+$/, '').trim();
      const search = (window.location.search || '').toLowerCase();

      return (
        cleanH === 'owner-portal' || cleanH.startsWith('owner-portal') ||
        cleanH === 'owner' || cleanH.startsWith('owner') ||
        cleanH === 'admin' || cleanH.startsWith('admin') ||
        cleanP === '/owner-portal' || cleanP.endsWith('/owner-portal') ||
        cleanP === '/owner' || cleanP.endsWith('/owner') ||
        cleanP === '/admin' || cleanP.endsWith('/admin') ||
        search.includes('owner-portal') || search.includes('page=admin')
      );
    };

    const parseAdminUrlParams = () => {
      let tab: string | null = null;
      let conversationId: string | null = null;

      // 1. Try reading from window.location.search first
      if (window.location.search) {
        const searchParams = new URLSearchParams(window.location.search);
        tab = searchParams.get('tab');
        conversationId = searchParams.get('conversationId');
      }

      // 2. Fallback to parsing search params embedded in hash if any (e.g. #owner-portal?tab=inbox...)
      if (!tab || !conversationId) {
        const hash = window.location.hash;
        const qIndex = hash.indexOf('?');
        if (qIndex !== -1) {
          const searchParams = new URLSearchParams(hash.substring(qIndex + 1));
          if (!tab) tab = searchParams.get('tab');
          if (!conversationId) conversationId = searchParams.get('conversationId');
        }
      }

      return { tab, conversationId };
    };

    const handleHashChange = () => {
      const hash = window.location.hash;
      const path = window.location.pathname;

      if (isOwnerPortalRoute(hash, path)) {
        setCurrentPage('admin');
        const { tab, conversationId } = parseAdminUrlParams();
        if (tab) {
          setAdminActiveTab(tab as any);
        }
        if (conversationId) {
          setAdminSelectedConversationId(conversationId);
        }
        
        // Clean URL query parameters if they exist to keep address bar pristine
        if (window.location.search) {
          window.history.replaceState(null, '', window.location.pathname + window.location.hash);
        }
      } else {
        setAdminActiveTab(undefined);
        setAdminSelectedConversationId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);

    const initialHash = window.location.hash;
    const initialPath = window.location.pathname;

    if (isOwnerPortalRoute(initialHash, initialPath)) {
      setCurrentPage('admin');
      const { tab, conversationId } = parseAdminUrlParams();
      if (tab) {
        setAdminActiveTab(tab as any);
      }
      if (conversationId) {
        setAdminSelectedConversationId(conversationId);
      }
      
      // Clean URL query parameters if they exist to keep address bar pristine
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      }
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  /* ─────────────────────── HANDLERS ─────────────────────── */

  const handleAddProduct = async (newProduct: CatalogProduct) => {
    try {
      const dbProduct = mapCatalogProductToDb(newProduct);
      const { error } = await supabase.from('products').insert(dbProduct);
      if (error) throw error;
      pushActivityLog('Product Added', `${newProduct.name} enlisted to catalog`, 'product');
    } catch (err: any) {
      console.error(err);
      toast.error('DATABASE ERROR', { description: `Could not write product to Supabase: ${err.message}` });
    }
  };

  const handleEditProduct = async (updatedProduct: CatalogProduct) => {
    try {
      const dbProduct = mapCatalogProductToDb(updatedProduct);
      const { error } = await supabase.from('products').update(dbProduct).eq('id', dbProduct.id);
      if (error) throw error;
      if (activeDetailProduct && activeDetailProduct.id === updatedProduct.id) {
        setActiveDetailProduct(updatedProduct);
      }
      pushActivityLog('Product Updated', `${updatedProduct.name} specs modified`, 'product');
    } catch (err: any) {
      console.error(err);
      toast.error('DATABASE ERROR', { description: `Could not update product specs: ${err.message}` });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      if (activeDetailProduct && activeDetailProduct.id === id) {
        setActiveDetailProduct(null);
        setCurrentPage('home');
      }
      pushActivityLog('Product Purged', `SKU ${id} removed from catalog`, 'product');
    } catch (err: any) {
      console.error(err);
      toast.error('DATABASE ERROR', { description: `Could not delete SKU: ${err.message}` });
    }
  };

  const handleSubscribeEmail = async (email: string) => {
    const timestamp = new Date().toISOString();
    try {
      await supabase.from('newsletter_leads').insert({ email, timestamp });
    } catch (err) {
      console.warn('Failed to save lead to Supabase:', err);
    }
    setNewsletterLeads((prev) => [
      { email, timestamp },
      ...prev
    ]);
    logSessionEvent(`Subscribed newsletter bulletin with email ${email}`, { email });
    pushActivityLog('Newsletter Signup', `${email} joined capsule members`, 'customer');
  };

  const handleCheckoutSuccess = (order: { id: string; name: string; email: string; total: number; date: string; itemsCount: number }) => {
    setCheckoutOrders((prev) => [order, ...prev]);
    logFunnelStep('purchase_complete');
    logSessionEvent(`Completed order ${order.id} totaling $${order.total} (Customer: ${order.name})`, {
      funnelStage: 'purchased',
      email: order.email,
      cartItems: []
    });
    pushActivityLog('Order Received', `${order.id} placed by ${order.name} ($${order.total})`, 'order');

    // B2B Conversion & Purchase Attribution
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * (storeSettings.taxRate / 100);
    const hasFreeShipping = subtotal > (storeSettings.shippingZones?.[0]?.freeAbove || 1000);
    const shipping = hasFreeShipping ? 0 : (storeSettings.shippingZones?.[0]?.rate || 15);
    trackPurchase(order.id, cartItems, subtotal, shipping, tax);
  };

  /* ─────────────────────── NEW ADMIN FEATURE HANDLERS ─────────────────────── */

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status'], trackingNumber?: string | null): Promise<boolean> => {
    try {
      let dbStatus = status === 'pending' ? 'pending_payment' : status;
      let dbTrackingNumber = trackingNumber || null;
      if (status === 'cancelled') {
        dbStatus = 'pending_payment';
        dbTrackingNumber = 'CANCELLED';
      }
      const { data, error } = await supabase
        .from('orders')
        .update({
          status: dbStatus,
          tracking_number: dbTrackingNumber,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Update rejected by database security policy (RLS). You must be logged in as an authorized administrator.");
      }
      
      // Update local state immediately to avoid reliance on realtime subscription latency
      setOrders(prev => prev.map(o => o.id === orderId ? {
        ...o,
        status: status,
        trackingNumber: status === 'cancelled' ? 'CANCELLED' : (trackingNumber || null),
        updatedAt: new Date().toLocaleDateString()
      } : o));

      toast.success("ORDER UPDATED", {
        description: `Order ${orderId} status updated to ${status.toUpperCase()}.`,
        style: { fontFamily: "'Inter', sans-serif" }
      });
      
      pushActivityLog('Order Status Updated', `${orderId} status changed to ${status}${trackingNumber ? ` (Tracking: ${trackingNumber})` : ''}`, 'order');
      sendDiscordNotification(`⚙️ **TCA Admin: Order Status Updated** ⚙️\n**Order ID**: \`${orderId}\`\n**New Status**: \`${status.toUpperCase()}\`${trackingNumber ? `\n**Tracking Number**: \`${trackingNumber}\`` : ''}`, 'fulfillment');

      // Fetch the updated order details to dispatch the transactional email relay
      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (orderData) {
        // Find user profile by email to get user_id for customer-specific notifications
        try {
          const { data: userProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', orderData.customer_email)
            .maybeSingle();

          if (userProfile) {
            let title = '';
            let message = '';
            let notifType: 'general' | 'promo' | 'drop' | 'wholesale' = 'general';

            switch (status) {
              case 'pending':
                title = 'Order Payment Staged';
                message = `Order ${orderId} has been placed and is currently awaiting payment authorization. Please finalize transaction specs.`;
                notifType = 'wholesale';
                break;
              case 'confirmed':
                title = 'Thank You for Your Payment!';
                message = `We have received your payment for order ${orderId}. Your order is now confirmed and enters production status.`;
                notifType = 'drop';
                break;
              case 'shipped':
                title = 'Order Dispatched / In Transit';
                message = `Order ${orderId} has been successfully manufactured, packaged, and dispatched.${trackingNumber ? ` Tracking Number: ${trackingNumber}.` : ''}`;
                notifType = 'drop';
                break;
              case 'delivered':
                title = 'Order Delivered';
                message = `Order ${orderId} has been successfully routed and delivered. Thank you for choosing TCA.`;
                notifType = 'drop';
                break;
              case 'cancelled':
                title = 'Order Cancelled / Voided';
                message = `Order ${orderId} has been cancelled. If this is in error, please contact TCA support.`;
                notifType = 'wholesale';
                break;
            }

            if (title && message) {
              await supabase.from('notifications').insert({
                user_id: userProfile.id,
                title,
                message,
                type: notifType
              });
            }
          }
        } catch (notifErr) {
          console.warn('Failed to insert order status notification:', notifErr);
        }
      }

      if (orderData) {
        if (dbStatus === 'confirmed' || dbStatus === 'processing') {
          try {
            const itemsCount = orderData.items ? orderData.items.reduce((sum: number, item: any) => sum + (item.qty || item.quantity || 0), 0) : 0;
            await supabase.functions.invoke('send-invoice', {
              body: {
                type: 'order_paid',
                orderId: orderData.id,
                email: orderData.customer_email,
                name: orderData.customer_name,
                customerPhone: orderData.customer_phone || undefined,
                total: Number(orderData.total),
                itemsCount,
                date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
              }
            });
          } catch (mailErr) {
            console.warn('Failed to dispatch Order Paid email:', mailErr);
          }
        } else if (dbStatus === 'shipped') {
          try {
            await supabase.functions.invoke('send-invoice', {
              body: {
                type: 'order_shipped',
                orderId: orderData.id,
                email: orderData.customer_email,
                name: orderData.customer_name,
                customerPhone: orderData.customer_phone || undefined,
                trackingNumber: trackingNumber || orderData.tracking_number || 'N/A',
                shippingAddress: orderData.shipping_address || 'N/A'
              }
            });
          } catch (mailErr) {
            console.warn('Failed to dispatch Order Shipped email:', mailErr);
          }
        }
      }
      return true;
    } catch (err: any) {
      console.error('handleUpdateOrderStatus error:', err);
      const errorDetail = err?.code ? `[${err.code}] ${err.message}` : (err?.message || 'Unknown error');
      toast.error('DATABASE ERROR', { description: `Could not update order status: ${errorDetail}` });
      return false;
    }
  };

  const handleUpdateOrderFields = (orderId: string, fields: Partial<Order>) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...fields } : o));
  };

  const handleAddPromo = async (promo: PromoCode) => {
    setPromoCodes(prev => [promo, ...prev]);
    pushActivityLog('Promo Created', `${promo.code} activated (${promo.type === 'percentage' ? promo.value + '%' : promo.type === 'flat' ? '$' + promo.value : 'Free Shipping'})`, 'campaign');

    try {
      await supabase.from('promos').insert({
        id: promo.id,
        code: promo.code,
        type: promo.type,
        value: promo.value,
        min_order: promo.minOrder,
        max_uses: promo.maxUses,
        used_count: promo.usedCount,
        expires_at: promo.expiresAt,
        is_active: promo.isActive
      });
    } catch (err) {
      console.warn('Failed to insert promo into database:', err);
    }
  };

  const handleTogglePromo = async (promoId: string) => {
    let toggledState = false;
    setPromoCodes(prev => prev.map(p => {
      if (p.id === promoId) {
        toggledState = !p.isActive;
        pushActivityLog('Promo Toggled', `${p.code} ${toggledState ? 'activated' : 'deactivated'}`, 'campaign');
        return { ...p, isActive: toggledState };
      }
      return p;
    }));

    try {
      await supabase.from('promos').update({ is_active: toggledState }).eq('id', promoId);
    } catch (err) {
      console.warn('Failed to update promo toggle in database:', err);
    }
  };

  const handleDeletePromo = async (promoId: string) => {
    const promo = promoCodes.find(p => p.id === promoId);
    setPromoCodes(prev => prev.filter(p => p.id !== promoId));
    pushActivityLog('Promo Deleted', `${promo?.code || promoId} permanently removed`, 'campaign');

    try {
      await supabase.from('promos').delete().eq('id', promoId);
    } catch (err) {
      console.warn('Failed to delete promo from database:', err);
    }
  };

  const handleAddMediaAsset = async (asset: MediaAsset) => {
    setMediaAssets(prev => [asset, ...prev]);
    pushActivityLog('Media Uploaded', `${asset.name} added to library`, 'settings');

    try {
      await supabase.from('media_assets').insert({
        id: asset.id,
        name: asset.name,
        url: asset.url,
        size: asset.size,
        type: asset.type,
        used_in: asset.usedIn
      });
    } catch (err) {
      console.warn('Failed to insert media asset in database:', err);
    }
  };

  const handleDeleteMediaAsset = async (assetId: string) => {
    const asset = mediaAssets.find(a => a.id === assetId);
    setMediaAssets(prev => prev.filter(a => a.id !== assetId));
    pushActivityLog('Media Deleted', `${asset?.name || assetId} removed from library`, 'settings');

    try {
      await supabase.from('media_assets').delete().eq('id', assetId);
    } catch (err) {
      console.warn('Failed to delete media asset from database:', err);
    }
  };

  const handleUpdateStoreSettings = async (settings: StoreSettings) => {
    setStoreSettings(settings);
    try {
      localStorage.setItem('tca_store_settings', JSON.stringify(settings));
    } catch (e) {
      console.warn("Failed to save store settings to localStorage:", e);
    }

    try {
      const payload: any = {
        id: 'global_config',
        store_name: settings.storeName,
        store_logo: settings.storeLogo,
        currency: settings.currency,
        shipping_zones: settings.shippingZones || [],
        tax_rate: settings.taxRate,
        payment_gateways: settings.paymentGateways || [],
        storefront_images: settings.storefrontImages || {},
        birthday_discount: settings.birthdayDiscount || 15,
        analytics_settings: settings.analyticsSettings || {},
      };

      const { error } = await supabase.from('store_settings').upsert({
        ...payload,
        social_links: settings.socialLinks || [],
        wholesale_quantity_limit: settings.wholesaleQuantityLimit || 50,
        notification_preferences: settings.notificationPreferences || {}
      });

      if (error) {
        if (
          error.message?.includes('social_links') || 
          error.message?.includes('wholesale_quantity_limit') || 
          error.message?.includes('birthday_discount') || 
          error.message?.includes('analytics_settings') || 
          error.code === 'PGRST204'
        ) {
          console.warn('Supabase store_settings table missing schema columns. Retrying with compatible fallback payload.');
          const fallbackPayload = { ...payload };
          delete fallbackPayload.birthday_discount;
          delete fallbackPayload.analytics_settings;
          const { error: fallbackError } = await supabase.from('store_settings').upsert(fallbackPayload);
          if (fallbackError) throw fallbackError;
        } else {
          throw error;
        }
      }
    } catch (err) {
      console.warn('Failed to upsert store settings to Supabase:', err);
    }

    pushActivityLog('Settings Updated', 'Store configuration saved', 'settings');
  };

  const handleSubmitWholesaleLicense = async (details: {
    companyName: string;
    companyNumber: string;
    vatNumber?: string;
    licenseUrl: string;
    draftItems?: CartItem[];
    shippingAddress?: string;
  }): Promise<boolean> => {
    if (!activeUser) {
      toast.error('AUTH ERROR', { description: 'Please sign in to submit credentials.' });
      return false;
    }

    try {
      let wholesaleStatus: 'pending' | 'approved' = 'pending';
      let wholesaleDiscount = 0;
      let isAutoApproved = false;

      // Real-time VAT / Business Tax ID check
      if (details.vatNumber) {
        const checkToast = toast.loading('VALIDATING TAX ID WITH HMRC/VIES REGISTRIES...');
        try {
          const vatResult = await validateVatNumber(details.vatNumber);
          toast.dismiss(checkToast);
          if (vatResult.valid) {
            wholesaleStatus = 'approved';
            wholesaleDiscount = 25; // Standard 25% VIP B2B trade discount
            isAutoApproved = true;
            toast.success('BUSINESS REGISTRATION VERIFIED', {
              description: `VAT validated successfully. Wholesale account auto-approved at 25% trade discount!`,
              style: { fontFamily: "'Inter', sans-serif" }
            });
          } else {
            toast.warning('INVALID BUSINESS TAX RECORD', {
              description: `HMRC/VIES lookup failed. Submitting trade profile for manual compliance audit.`,
              style: { fontFamily: "'Inter', sans-serif" }
            });
          }
        } catch (vatErr) {
          toast.dismiss(checkToast);
          console.warn('[B2B COMPLIANCE ERROR] Real-time VAT lookup API failed:', vatErr);
        }
      }

      // 1. Update the customer's B2B profile status
      const { error } = await supabase
        .from('profiles')
        .update({
          company_name: details.companyName,
          company_number: details.companyNumber,
          vat_number: details.vatNumber || null,
          wholesale_license_url: details.licenseUrl,
          wholesale_status: wholesaleStatus,
          wholesale_discount: wholesaleDiscount
        })
        .eq('id', activeUser.id);

      if (error) throw error;

      const updatedUser = {
        ...activeUser,
        companyName: details.companyName,
        companyNumber: details.companyNumber,
        vatNumber: details.vatNumber,
        wholesaleLicenseUrl: details.licenseUrl,
        wholesaleStatus: wholesaleStatus,
        wholesaleDiscount: wholesaleDiscount
      };
      setActiveUser(updatedUser);

      setCustomers(prev =>
        prev.map(c => c.id === activeUser.id ? { ...c, ...updatedUser } : c)
      );

      pushActivityLog(
        isAutoApproved ? 'Wholesale Approved' : 'Wholesale Applied',
        isAutoApproved
          ? `${activeUser.email} verified VAT ${details.vatNumber} and auto-approved`
          : `${activeUser.email} submitted CRN ${details.companyNumber}`,
        'customer'
      );

      // 2. If bulk draft items are staged, insert B2B pending draft order
      if (details.draftItems && details.draftItems.length > 0) {
        const subtotal = details.draftItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const tax = 0; // B2B pending orders exempt by default
        const shipping = 0;
        const total = subtotal;
        const orderId = `B2B-DRAFT-${Math.floor(100000 + Math.random() * 900000)}`;

        const { error: dbError } = await supabase.from('orders').insert({
          id: orderId,
          user_id: activeUser.id,
          customer_name: activeUser.name,
          customer_email: activeUser.email,
          items: details.draftItems.map(item => ({
            name: item.name,
            size: item.size,
            color: item.color,
            qty: item.quantity,
            price: item.price
          })),
          subtotal,
          discount: 0,
          shipping,
          tax,
          total,
          status: 'pending_b2b_approval',
          shipping_address: details.shippingAddress || activeUser.location || 'B2B Trade Address'
        });

        if (dbError) throw dbError;

        // Push order into state immediately so the admin & profile screen can see it
        const mappedNewOrder = {
          id: orderId,
          customerName: activeUser.name,
          customerEmail: activeUser.email,
          items: details.draftItems.map(item => ({
            name: item.name,
            size: item.size,
            color: item.color,
            qty: item.quantity,
            price: item.price
          })),
          subtotal,
          discount: 0,
          shipping,
          tax,
          total,
          status: 'pending_b2b_approval' as const,
          trackingNumber: null,
          shippingAddress: details.shippingAddress || activeUser.location || 'B2B Trade Address',
          createdAt: new Date().toLocaleDateString(),
          updatedAt: new Date().toLocaleDateString()
        };

        setOrders(prev => [mappedNewOrder, ...prev]);

        // Empty cart since draft order has been successfully routed
        setCartItems([]);
        try {
          localStorage.removeItem('tca_cart');
        } catch (e) {}

        toast.success("B2B DRAFT ORDER ROUTED", {
          description: `Draft order ${orderId} successfully logged for administrator review.`,
          style: { fontFamily: "'Inter', sans-serif" },
          duration: 6000
        });

        pushActivityLog('B2B Order Staged', `${activeUser.email} staged draft order ${orderId}`, 'order');

        // Insert notification alert for B2B draft order
        await supabase.from('notifications').insert({
          title: 'Bulk Draft Staged',
          message: `Staged order draft ${orderId} has been successfully logged and is awaiting B2B credit approval.`,
          type: 'wholesale',
          user_id: activeUser.id
        });
      }

      await supabase.from('notifications').insert({
        title: isAutoApproved ? 'Wholesale Account Approved' : 'Wholesale Application Received',
        message: isAutoApproved
          ? `Your trade credentials for ${details.companyName} have been verified. Welcome to our B2B program! 25% trade discount is active.`
          : `Your trade credentials for ${details.companyName} (CRN: ${details.companyNumber}) have been received and are pending verification.`,
        type: 'wholesale',
        user_id: activeUser.id
      });

      // Trigger wholesale status change transactional email relay
      try {
        await supabase.functions.invoke('send-invoice', {
          body: {
            type: wholesaleStatus === 'approved' ? 'wholesale_approved' : 'wholesale_applied',
            email: activeUser.email,
            name: activeUser.name,
            companyName: details.companyName,
            discount: wholesaleDiscount
          }
        });
      } catch (mailErr) {
        console.warn('Failed to dispatch wholesale status update email:', mailErr);
      }

      return true;
    } catch (err: any) {
      console.error(err);
      toast.error('SUBMISSION FAILED', { description: err.message || 'Could not save credentials.' });
      return false;
    }
  };

  const handleUpdateWholesaleStatus = async (
    userId: string,
    status: Customer['wholesaleStatus'],
    discount: number,
    creditLimit: number = 5000
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          wholesale_status: status,
          wholesale_discount: discount,
          credit_limit: creditLimit
        })
        .eq('id', userId);

      if (error) throw error;

      if (activeUser && activeUser.id === userId) {
        setActiveUser(prev => prev ? {
          ...prev,
          wholesaleStatus: status,
          wholesaleDiscount: discount,
          creditLimit: creditLimit
        } : null);
      }

      setCustomers(prev =>
        prev.map(c => c.id === userId ? { ...c, wholesaleStatus: status, wholesaleDiscount: discount, creditLimit: creditLimit } : c)
      );

      const targetCustomer = customers.find(c => c.id === userId);
      const emailStr = targetCustomer ? targetCustomer.email : userId;

      pushActivityLog(
        status === 'approved' ? 'Wholesale Approved' : 'Wholesale Declined',
        `Set B2B status of ${emailStr} to ${status} (Discount: ${discount}%)`,
        'customer'
      );

      const title = status === 'approved' ? 'Wholesale Account Approved' : 'Wholesale Application Declined';
      const msg = status === 'approved'
        ? `Congrats! Your business is approved for a wholesale account. You have a ${discount}% discount active at checkout.`
        : `We couldn't verify your business details. Please check your details and try resubmitting.`;

      await supabase.from('notifications').insert({
        title,
        message: msg,
        type: 'wholesale',
        user_id: userId
      });

      toast.success('Status Updated', {
        description: `Customer ${emailStr} is now set to ${status}.`
      });

      // Trigger wholesale status change transactional email relay
      let recipientEmail = targetCustomer?.email;
      let recipientName = targetCustomer?.name;

      if (!recipientEmail) {
        try {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('email, name')
            .eq('id', userId)
            .single();
          if (profileData) {
            recipientEmail = profileData.email;
            recipientName = profileData.name;
          }
        } catch (dbErr) {
          console.warn('Failed to resolve profile details for wholesale email update:', dbErr);
        }
      }

      if (recipientEmail) {
        try {
          await supabase.functions.invoke('send-invoice', {
            body: {
              type: status === 'approved' ? 'wholesale_approved' : 'wholesale_declined',
              email: recipientEmail,
              name: recipientName || recipientEmail.split('@')[0],
              discount: discount
            }
          });
        } catch (mailErr) {
          console.warn('Failed to dispatch wholesale status update email:', mailErr);
        }
      }

      return true;
    } catch (err: any) {
      console.error(err);
      toast.error('Update Failed', { description: err.message || 'Could not update status.' });
      return false;
    }
  };

  const handleBroadcastNotification = async (
    title: string,
    message: string,
    type: 'general' | 'promo' | 'drop' | 'wholesale'
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          title,
          message,
          type,
          user_id: null
        });

      if (error) throw error;

      pushActivityLog('Broadcast Sent', `Global alert: ${title}`, 'campaign');
      toast.success('Announcement Sent', { description: `Your announcement "${title}" was sent to everyone.` });
      return true;
    } catch (err: any) {
      console.error(err);
      toast.error('Send Failed', { description: err.message || 'Could not send broadcast.' });
      return false;
    }
  };

  const handleMarkNotificationAsRead = async (id: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);

      if (error) throw error;

      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.warn('Failed to update notification status in DB:', err);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    }
  };

  const handleClearNotifications = async () => {
    try {
      if (activeUser) {
        const { error } = await supabase
          .from('notifications')
          .delete()
          .eq('user_id', activeUser.id);
        if (error) throw error;
      }
      setNotifications([]);
      toast.info('NOTIFICATIONS CLEARED', { description: 'All notifications cleared from your list.' });
    } catch (err) {
      console.warn('Failed to clear notifications in DB:', err);
      setNotifications([]);
    }
  };

  const handleUpdateExperiment = async (experiment: ABExperiment) => {
    setExperiments(prev => {
      const next = prev.map(e => e.id === experiment.id ? experiment : e);
      localStorage.setItem('tca_ab_experiments', JSON.stringify(next));
      return next;
    });

    try {
      const dbPayload = mapModelExperimentToDb(experiment);
      await supabase
        .from('ab_experiments')
        .upsert(dbPayload);
    } catch (err) {
      console.warn('Failed to sync updated experiment to Supabase:', err);
    }

    pushActivityLog('Experiment Updated', `${experiment.id} status set to ${experiment.status}`, 'campaign');
  };

  const handleSizingQuery = async (query: { height: number; weight: number; preference: string; size: number }) => {
    const timestamp = new Date().toISOString();
    try {
      await supabase.from('sizing_queries').insert({
        height: query.height,
        weight: query.weight,
        preference: query.preference,
        size: query.size,
        timestamp
      });
      sendDiscordNotification(`📏 **TCA Alert: New Sizing Recommendation Query** 📏\n**Dimensions**: Height ${query.height}cm | Weight ${query.weight}kg\n**Recommended Size**: EU ${query.size} (${query.preference} fit)`, 'sizing');
    } catch (err) {
      console.warn('Failed to log sizing query in cloud:', err);
    }

    setSizingQueries((prev) => [
      { ...query, timestamp },
      ...prev
    ]);
    logSessionEvent(`Queried size recommendations: height ${query.height}cm, weight ${query.weight}kg, preferred size EU ${query.size} (${query.preference} drape)`);
    toast.info('Size Recommendation Saved', {
      description: `We've saved your size recommendation: EU ${query.size} (${query.preference} fit).`,
      style: { fontFamily: "'Inter', sans-serif" }
    });
  };

  const handleAddToCart = (newItem: Omit<CartItem, 'id'>) => {
    let updatedItems: CartItem[] = [];
    const existingItemIndex = cartItems.findIndex(
      (item) =>
        item.productId === newItem.productId &&
        item.color === newItem.color &&
        item.size === newItem.size
    );

    if (existingItemIndex > -1) {
      updatedItems = [...cartItems];
      updatedItems[existingItemIndex].quantity += newItem.quantity;
    } else {
      const id = `${newItem.productId}-${newItem.color.replace(/\s+/g, '-').toLowerCase()}-${newItem.size}`;
      updatedItems = [...cartItems, { ...newItem, id }];
    }

    setCartItems(updatedItems);
    logFunnelStep('add_to_cart');
    logSessionEvent(`Added ${newItem.name} (${newItem.color}, Size ${newItem.size}, Qty: ${newItem.quantity}) to cart`, {
      funnelStage: 'cart',
      cartItems: updatedItems
    });
    trackAddToCart(newItem.productId, newItem.name, newItem.price, newItem.quantity);

    // Auto-open checkout bag drawer after a tactile delay
    setTimeout(() => {
      setIsCartOpen(true);
    }, 450);
  };

  const handleExpressBuy = (newItem: Omit<CartItem, 'id'>) => {
    let updatedItems: CartItem[] = [];
    const existingItemIndex = cartItems.findIndex(
      (item) =>
        item.productId === newItem.productId &&
        item.color === newItem.color &&
        item.size === newItem.size
    );

    if (existingItemIndex > -1) {
      updatedItems = [...cartItems];
      updatedItems[existingItemIndex].quantity = Math.max(updatedItems[existingItemIndex].quantity, newItem.quantity);
    } else {
      const id = `${newItem.productId}-${newItem.color.replace(/\s+/g, '-').toLowerCase()}-${newItem.size}`;
      updatedItems = [...cartItems, { ...newItem, id }];
    }

    setCartItems(updatedItems);
    logSessionEvent(`Express bought ${newItem.name} (${newItem.color}, Size ${newItem.size}, Qty: ${newItem.quantity})`, {
      funnelStage: 'checkout',
      cartItems: updatedItems
    });
    trackAddToCart(newItem.productId, newItem.name, newItem.price, newItem.quantity);
    trackInitiateCheckout(updatedItems, newItem.price * newItem.quantity);

    // Immediately direct to checkout page
    setCurrentPage('checkout');
  };

  const handleUpdateQuantity = (id: string, quantity: number) => {
    setCartItems((prevItems) =>
      prevItems.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistItems((prev) => {
      const exists = prev.some((item) => item.id === productId);
      if (exists) {
        toast('Removed from saved archives', {
          description: 'Item removed from your personal saved selection.',
        });
        return prev.filter((item) => item.id !== productId);
      } else {
        const product = products.find((p) => p.id === productId);
        if (product) {
          toast.success('Saved to archives', {
            description: `${product.name} saved to your personal archives.`,
          });
          return [
            ...prev,
            {
              id: product.id,
              name: product.name,
              price: product.price,
              priceString: product.priceString,
              image: product.image,
              category: product.category,
            },
          ];
        }
        return prev;
      }
    });
  };

  const handleRemoveWishlistItem = (id: string) => {
    setWishlistItems((prev) => prev.filter((item) => item.id !== id));
    toast('Removed from saved archives', {
      description: 'Item removed from your personal saved selection.',
    });
  };

  const handleMoveToCart = (item: WishlistItem) => {
    setWishlistItems((prev) => prev.filter((i) => i.id !== item.id));
    handleAddToCart({
      productId: item.id,
      name: item.name,
      price: item.price,
      priceString: item.priceString,
      color: item.category === 'outerwear' ? 'Onyx Black' : 'Core Grey',
      size: '48',
      quantity: 1,
      image: item.image,
    });
  };

  const handleOpenProductDetails = (product: CatalogProduct) => {
    setActiveDetailProduct(product);
    setCurrentPage('product-detail');
    setIsSearchOpen(false);
    setIsCartOpen(false);
    setIsWishlistOpen(false);
    logSessionEvent(`Viewed details for ${product.name}`, { currentPage: `Product Detail: ${product.name}`, funnelStage: 'detail' });
    window.scrollTo({ top: 0, behavior: 'instant' as any });

    // Track recently viewed (max 10, unique, most-recent-first)
    setRecentlyViewedIds(prev => {
      const filtered = prev.filter(id => id !== product.id);
      return [product.id, ...filtered].slice(0, 10);
    });
  };

  /* ─────────────────────── SUPPORT CHAT WIDGET HANDLERS ─────────────────────── */
  const parseAgentCommand = (input: string): string => {
    const text = input.toLowerCase();

    // 0. Check for human agent connection requests or serious issues
    if (
      text.includes('agent') || 
      text.includes('support') || 
      text.includes('human') || 
      text.includes('speak to') || 
      text.includes('live chat') || 
      text.includes('talk to') || 
      text.includes('ticket') || 
      text.includes('representative') || 
      text.includes('complain') || 
      text.includes('issue') || 
      text.includes('problem')
    ) {
      setTimeout(() => {
        handleInitiateAgentConnect();
      }, 1200);
      return "I'm routing you to our live support channel. Please complete the details verification in the chat card to connect with an agent.";
    }
    
    // 1. Check for sizing query (e.g., "180cm", "80kg" or "height 175 weight 65")
    const heightMatch = text.match(/(\d{3})\s*(cm|height|tall)/) || text.match(/(height|tall|am)\s*(\d{3})/);
    const weightMatch = text.match(/(\d{2,3})\s*(kg|lbs|weight|weigh)/) || text.match(/(weight|weigh|at)\s*(\d{2,3})/);
    
    if (heightMatch || weightMatch) {
      const height = heightMatch ? parseInt(heightMatch[1] || heightMatch[2]) : 180;
      const weight = weightMatch ? parseInt(weightMatch[1] || weightMatch[2]) : 75;
      
      // Calculate sizing recommendation
      let recommendedSize = 48; // Medium
      if (height > 185 || weight > 85) {
        recommendedSize = 52; // XL
      } else if (height > 178 || weight > 75) {
        recommendedSize = 50; // L
      } else if (height < 170 || weight < 62) {
        recommendedSize = 46; // S
      }
      
      handleSizingQuery({
        height,
        weight,
        preference: 'intended',
        size: recommendedSize
      });
      
      return `Based on your height of ${height}cm and weight of ${weight}kg, I recommend our size EU ${recommendedSize} for that intended boxy streetwear fit. I've registered this sizing query in your session!`;
    }

    // 2. Swatches Request (e.g. "request fabric samples", "send me french terry samples", "get swatches")
    if (text.includes('sample') || text.includes('swatch') || text.includes('binder') || text.includes('fabric')) {
      setCurrentPage('wholesale');
      setIsSwatchModalOpen(true);
      
      // Pre-fill fields if we can find something:
      const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/);
      if (emailMatch) {
        setEmailAddress(emailMatch[1]);
        setChatEmail(emailMatch[1]);
      }
      
      // Select base matching swatch if specified
      return "I've navigated to our Wholesale section and opened the physical Swatch Request form for you. You can review fabric specifications and let me know where to dispatch the binder package!";
    }

    // 3. Add to Cart (e.g., "Add a heavyweight hoodie to cart", "buy oversized tee")
    let targetStyle = '';
    let productName = '';
    let price = 0;
    let productId = '';
    let category = '';
    let image = '';
    
    if (text.includes('hoodie')) {
      productId = 'h-04';
      productName = 'H-04 Boxy Hoodie';
      price = 145;
      category = 'outerwear';
      image = '/images/catalog/hoodie-black.png';
      targetStyle = 'hoodie';
    } else if (text.includes('box tee') || text.includes('oversized tee') || text.includes('oversized box')) {
      productId = 't-09';
      productName = 'T-09 Oversized Box Tee';
      price = 75;
      category = 'tops';
      image = '/images/catalog/tee-white.png';
      targetStyle = 'oversized tee';
    } else if (text.includes('classic tee') || text.includes('jersey tee') || text.includes('standard tee')) {
      productId = 't-07';
      productName = 'T-07 Classic Tee';
      price = 65;
      category = 'tops';
      image = '/images/catalog/tee-core.png';
      targetStyle = 'classic tee';
    } else if (text.includes('sweatpants') || text.includes('sweats') || text.includes('pants')) {
      productId = 'p-02';
      productName = 'P-02 Sweatpants';
      price = 110;
      category = 'bottoms';
      image = '/images/catalog/sweats-black.png';
      targetStyle = 'sweatpants';
    }
    
    if (targetStyle && (text.includes('add') || text.includes('cart') || text.includes('buy') || text.includes('get'))) {
      handleAddToCart({
        productId,
        name: productName,
        price,
        priceString: `$${price}`,
        color: 'Onyx Black',
        size: '48',
        quantity: 1,
        image
      });
      setIsCartOpen(true);
      return `Done! I've added a ${productName} (Size 48, Onyx Black) to your cart and opened your bag drawer. Let me know if you want to change sizes.`;
    }

    // 4. Wholesale Estimate Configurator (e.g. "quote 250 hoodies", "estimate 500 tees with custom dye and printing")
    const isWholesaleEstimate = text.includes('estimate') || text.includes('quote') || text.includes('calculator') || text.includes('wholesale') || text.includes('price for') || text.includes('cost of') || text.match(/\b\d{2,4}\b/);
    
    if (isWholesaleEstimate && (text.includes('hoodie') || text.includes('tee') || text.includes('sweat') || text.includes('pant') || text.includes('blank') || text.includes('piece') || text.includes('item'))) {
      setCurrentPage('wholesale');

      // Parse quantity
      const qtyMatch = text.match(/\b(\d{2,4})\b/);
      let parsedQty = calcQuantity;
      if (qtyMatch) {
        const parsedVal = parseInt(qtyMatch[1]);
        if (parsedVal >= 10 && parsedVal <= 10000) {
          parsedQty = parsedVal;
          setCalcQuantity(parsedVal);
        }
      }

      // Parse garment base
      let baseName = '';
      if (text.includes('hoodie')) {
        setSelectedBaseId('hoodie');
        baseName = 'HEAVYWEIGHT HOODIE';
      } else if (text.includes('oversized tee') || text.includes('box tee') || text.includes('oversized box') || text.includes('box')) {
        setSelectedBaseId('tee-oversized');
        baseName = 'OVERSIZED BOX TEE';
      } else if (text.includes('classic tee') || text.includes('jersey tee') || text.includes('tee')) {
        setSelectedBaseId('tee-classic');
        baseName = 'CLASSIC JERSEY TEE';
      } else if (text.includes('sweatpants') || text.includes('sweats') || text.includes('pants')) {
        setSelectedBaseId('sweats');
        baseName = 'TERRY FLEECE SWEATPANTS';
      }

      // Parse custom services
      const servicesToAdd: string[] = [];
      if (text.includes('dye') || text.includes('dyeing') || text.includes('wash') || text.includes('distressed')) {
        servicesToAdd.push('dyeing');
      }
      if (text.includes('print') || text.includes('printing') || text.includes('screen') || text.includes('puff')) {
        servicesToAdd.push('printing');
      }
      if (text.includes('embroidery') || text.includes('embroidered') || text.includes('stitch')) {
        servicesToAdd.push('embroidery');
      }
      if (text.includes('tag') || text.includes('label')) {
        servicesToAdd.push('tags');
      }
      if (text.includes('distressing') || text.includes('stone') || text.includes('wash')) {
        servicesToAdd.push('distressing');
      }

      if (servicesToAdd.length > 0) {
        setSelectedServices(servicesToAdd);
      }

      const servicesString = servicesToAdd.map(s => {
        if (s === 'dyeing') return 'Custom Dyeing';
        if (s === 'printing') return 'Screen/Puff Printing';
        if (s === 'embroidery') return 'Embroidery';
        if (s === 'tags') return 'Custom Tags';
        if (s === 'distressing') return 'Vintage Stone Washing';
        return s;
      }).join(' and ');

      let responseText = `I have navigated to our Wholesale page and set your estimator tool for you. I've updated the run size to ${parsedQty} pieces`;
      if (baseName) {
        responseText += ` of ${baseName}`;
      }
      if (servicesString) {
        responseText += ` with ${servicesString}`;
      }
      responseText += `. The price breakdown, including volume discounts, is updated in real-time on your screen!`;
      
      return responseText;
    }

    // 5. Page Navigation (e.g., "go to about", "take me to contact")
    if (text.includes('about')) {
      setCurrentPage('about');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Navigating to our About page. Here is our studio manifesto and sourcing philosophy.";
    } else if (text.includes('service')) {
      setCurrentPage('services');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Routing you to our Services page, detailing custom production capabilities, dyeing techniques, and logistics.";
    } else if (text.includes('product') || text.includes('shop') || text.includes('catalog')) {
      setCurrentPage('products');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Loading our complete retail and sample catalog. Let me know if you need help selecting a weight or drape.";
    } else if (text.includes('contact') || text.includes('write to') || text.includes('message')) {
      setCurrentPage('contact');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Taking you to our custom orders and contact gateway. You can drop us your brand files here.";
    } else if (text.includes('shipping') || text.includes('delivery')) {
      setCurrentPage('shipping');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Taking you to our logistics and shipping terms sheet.";
    } else if (text.includes('faq') || text.includes('help')) {
      setCurrentPage('faqs');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Opening our FAQ directory for quick answers on minimums, templates, and shipping.";
    } else if (text.includes('home') || text.includes('welcome')) {
      setCurrentPage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Returning to the TCA homepage.";
    }

    // Default responses
    if (text.includes('hi') || text.includes('hello') || text.includes('hey')) {
      return "Hi there! I am your TCA production co-pilot. I can help navigate the store, find garments from our catalog, calculate wholesale quotes, recommend sizing, or request fabric swatches. What are we building today?";
    }

    if (text.includes('moq') || text.includes('minimum')) {
      return "Our wholesale minimum is 50 pieces per style. This tier matches our volume manufacturing scale, which keeps pricing sustainable for custom runs.";
    }

    // Catalog product search & recommendations from 550+ live database items
    const searchClean = text.replace(/^(do you have|show me|find|look for|search for|what is|tell me about|recommend)\s*/i, '').trim();
    if (searchClean.length >= 3) {
      const matched = publicProducts.filter(p => 
        p.name.toLowerCase().includes(searchClean) ||
        p.category.toLowerCase() === searchClean ||
        (p.specs && p.specs.some((s: string) => s.toLowerCase().includes(searchClean))) ||
        (p.description && p.description.toLowerCase().includes(searchClean))
      );
      if (matched.length > 0) {
        const top3 = matched.slice(0, 3).map(p => `• ${p.name} (${p.priceString || `$${p.price} USD`})`).join('\n');
        return `I found ${matched.length} specimen(s) in our catalog matching "${searchClean}":\n\n${top3}\n\nType 'shop' to view all items, or tell me your height and weight for sizing!`;
      }
    }

    return "I'm on it! Feel free to ask me to set up a B2B quote (e.g. 'estimate 300 hoodies'), search products (e.g. 'find contrast crewneck'), check sizing (e.g. 'I am 180cm, what size?'), or request custom swatches.";
  };

  const handleSendChatOption = (option: string, botResponse: string) => {
    setChatMessages(prev => [...prev, { sender: 'user', text: option }]);
    setIsTyping(true);
    setTimeout(() => {
      const response = parseAgentCommand(option);
      // If the NLP parser did something active, use its custom response, otherwise fall back to suggestions response
      const didActiveAction = response !== "I'm on it! Feel free to ask me to set up a B2B quote (e.g. 'estimate 300 hoodies'), add samples to your cart, check sizing (e.g. 'I am 180cm, what size?'), or request custom swatches.";
      setChatMessages(prev => [...prev, { sender: 'bot', text: didActiveAction ? response : botResponse }]);
      setIsTyping(false);
    }, 1000);
  };

  const handleCustomChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setIsTyping(true);

    setTimeout(() => {
      const botResponse = parseAgentCommand(userText);
      setChatMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
      setIsTyping(false);
    }, 1200);
  };

  const handleInitiateAgentConnect = async () => {
    if (activeUser) {
      let existingConv = conversations.find(c => c.customerId === activeUser.id);
      if (!existingConv) {
        try {
          const { data: newConv, error } = await supabase
            .from('conversations')
            .insert({ customer_id: activeUser.id, status: 'active' })
            .select()
            .single();
          if (error) throw error;
          
          existingConv = {
            id: newConv.id,
            customerId: newConv.customer_id,
            customerName: activeUser.name,
            customerEmail: activeUser.email,
            status: newConv.status as any,
            lastMessageAt: newConv.last_message_at,
            createdAt: newConv.created_at
          };
          setConversations(prev => [existingConv!, ...prev]);
        } catch (err: any) {
          console.error('Failed to create user conversation:', err);
          toast.error('CONNECTION ERROR', { description: err.message || 'Could not connect to support agent.' });
          return;
        }
      }
      setChatMode('agent');
      localStorage.setItem('tca_active_chat_mode', 'agent');
      toast.success('Connected to Live Agent support queue.');
    } else {
      setShowGuestConnectForm(true);
    }
  };

  const handleRegisterGuestChat = async () => {
    if (!guestNameInput.trim() || !guestEmailInput.trim()) {
      toast.error('DETAILS REQUIRED', { description: 'Please complete both fields.' });
      return;
    }
    try {
      // 1. Sign in anonymously to establish an authenticated guest session
      const { data: authData, error: authErr } = await supabase.auth.signInAnonymously();
      if (authErr) throw authErr;
      if (!authData.user) throw new Error('Could not establish secure guest session.');

      // 2. Update their profile details
      await supabase
        .from('profiles')
        .update({
          name: guestNameInput.trim(),
          email: guestEmailInput.trim()
        })
        .eq('id', authData.user.id);

      // 3. Create the conversation row under their anonymous auth ID
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({
          customer_id: authData.user.id,
          guest_name: guestNameInput.trim(),
          guest_email: guestEmailInput.trim(),
          status: 'active'
        })
        .select()
        .single();
      
      if (error) throw error;
      
      localStorage.setItem('tca_guest_conv_id', newConv.id);
      localStorage.setItem('tca_guest_name', guestNameInput.trim());
      localStorage.setItem('tca_guest_email', guestEmailInput.trim());
      localStorage.setItem('tca_active_chat_mode', 'agent');
      
      const mappedConv: ChatConversation = {
        id: newConv.id,
        customerId: authData.user.id,
        customerName: guestNameInput.trim(),
        customerEmail: guestEmailInput.trim(),
        guestName: guestNameInput.trim(),
        guestEmail: guestEmailInput.trim(),
        status: newConv.status as any,
        lastMessageAt: newConv.last_message_at,
        createdAt: newConv.created_at
      };
      
      setConversations(prev => [mappedConv, ...prev]);
      setChatMode('agent');
      setShowGuestConnectForm(false);
      
      const { data: initMsg, error: initMsgErr } = await supabase
        .from('messages')
        .insert({
          conversation_id: newConv.id,
          sender_id: authData.user.id,
          message_text: `Customer initiated human support. Name: ${guestNameInput.trim()}, Email: ${guestEmailInput.trim()}`,
          is_from_admin: false
        })
        .select()
        .single();
      
      if (!initMsgErr && initMsg) {
        const mappedInitMsg: ChatMessage = {
          id: initMsg.id,
          conversationId: initMsg.conversation_id,
          senderId: initMsg.sender_id,
          messageText: initMsg.message_text,
          channel: initMsg.channel as any,
          isRead: initMsg.is_read,
          isFromAdmin: initMsg.is_from_admin,
          createdAt: initMsg.created_at
        };
        setMessages(prev => {
          if (prev.some(m => m.id === mappedInitMsg.id)) return prev;
          return [...prev, mappedInitMsg];
        });
      }
      
      toast.success('Connected to Live Agent support queue.');
    } catch (err: any) {
      console.error('Failed to register guest chat:', err);
      toast.error('CONNECTION ERROR', { description: err.message || 'Could not initialize guest session.' });
    }
  };

  const handleClientChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    setChatInput('');

    if (chatMode === 'agent') {
      setIsTyping(true);
      try {
        let activeConvId = clientConversation?.id;
        if (!activeConvId) {
          if (activeUser) {
            const { data: newConv, error: convErr } = await supabase
              .from('conversations')
              .insert({ customer_id: activeUser.id, status: 'active' })
              .select()
              .single();
            if (convErr) throw convErr;
            activeConvId = newConv.id;
          } else {
            // Sign in anonymously first to establish a session for the guest
            const { data: authData, error: authErr } = await supabase.auth.signInAnonymously();
            if (authErr) throw authErr;
            if (!authData.user) throw new Error('Could not establish secure guest session.');

            const guestName = localStorage.getItem('tca_guest_name') || 'Guest Client';
            const guestEmail = localStorage.getItem('tca_guest_email') || '';

            // Sync the guest name & email to their profile row
            await supabase
              .from('profiles')
              .update({
                name: guestName,
                email: guestEmail
              })
              .eq('id', authData.user.id);

            const { data: newConv, error: convErr } = await supabase
              .from('conversations')
              .insert({
                customer_id: authData.user.id,
                guest_name: guestName,
                guest_email: guestEmail,
                status: 'active'
              })
              .select()
              .single();
            if (convErr) throw convErr;
            activeConvId = newConv.id;
            localStorage.setItem('tca_guest_conv_id', newConv.id);
          }
        }

        const { data, error: msgErr } = await supabase
          .from('messages')
          .insert({
            conversation_id: activeConvId,
            sender_id: activeUser ? activeUser.id : (supabase.auth.getUser() ? (await supabase.auth.getUser()).data.user?.id : null),
            message_text: userText,
            channel: 'web',
            is_from_admin: false
          })
          .select()
          .single();
        if (msgErr) throw msgErr;

        // Reset the conversation status back to active in local state upon new user message
        setConversations(prev => prev.map(c => c.id === activeConvId ? {
          ...c,
          status: 'active',
          lastMessageAt: new Date().toISOString()
        } : c));

        if (data) {
          const mappedMsg: ChatMessage = {
            id: data.id,
            conversationId: data.conversation_id,
            senderId: data.sender_id,
            messageText: data.message_text,
            channel: data.channel as any,
            isRead: data.is_read,
            isFromAdmin: data.is_from_admin,
            createdAt: data.created_at
          };
          setMessages(prev => {
            if (prev.some(m => m.id === mappedMsg.id)) return prev;
            return [...prev, mappedMsg];
          });
          const guestName = localStorage.getItem('tca_guest_name') || 'Guest Client';
          const guestEmail = localStorage.getItem('tca_guest_email') || 'No Email';
          sendDiscordNotification(
            `💬 **TCA Support: Inbound Message from Client** 💬\n` +
            `**Sender**: ${activeUser ? activeUser.name : guestName} (${activeUser ? activeUser.email : guestEmail})\n` +
            `**Message**: "${userText}"\n` +
            `👉 *Open Admin dashboard Inbox tab to reply.*`,
            'support'
          );
        }



      } catch (err) {
        console.error('Failed to send customer message:', err);
        toast.error('CHAT ERROR', { description: 'Could not send message.' });
      } finally {
        setIsTyping(false);
      }
    } else {
      setChatMessages(prev => [...prev, { sender: 'user', text: userText }]);
      setIsTyping(true);
      setTimeout(() => {
        const botResponse = parseAgentCommand(userText);
        setChatMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
        setIsTyping(false);
      }, 1200);
    }
  };

  const handleSendChatMessage = async (conversationId: string, text: string, channel: 'web' | 'sms' | 'email') => {
    try {
      // Since handleSendChatMessage is exclusively called by the AdminPage outbound composer,
      // it is always an administrative message from the support team.
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: null, // Admin outbound replies have no customer profile sender_id
          message_text: text,
          channel: channel,
          is_read: false,
          is_from_admin: true
        })
        .select()
        .single();
      
      if (error) throw error;

      if (data) {
        const mappedMsg: ChatMessage = {
          id: data.id,
          conversationId: data.conversation_id,
          senderId: data.sender_id,
          messageText: data.message_text,
          channel: data.channel as any,
          isRead: data.is_read,
          isFromAdmin: data.is_from_admin,
          createdAt: data.created_at
        };
        setMessages(prev => {
          if (prev.some(m => m.id === mappedMsg.id)) return prev;
          return [...prev, mappedMsg];
        });

        // Reactivate conversation and update latest message timestamp in local state
        setConversations(prev => prev.map(c => c.id === conversationId ? {
          ...c,
          status: 'active',
          lastMessageAt: data.created_at
        } : c));
      }
      


      return true;
    } catch (err) {
      console.error('Failed to send chat message:', err);
      toast.error('MESSAGE DISPATCH ERROR', { description: 'The message packet could not be sent.' });
      return false;
    }
  };


  const handleUpdateConversationStatus = async (conversationId: string, status: 'active' | 'resolved' | 'archived') => {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({ status })
        .eq('id', conversationId);
      
      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Failed to update conversation status:', err);
      toast.error('STATUS UPDATE ERROR', { description: 'Could not sync conversation status.' });
      return false;
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    try {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);
      
      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('Failed to delete conversation:', err);
      toast.error('DELETE ERROR', { description: err.message || 'Could not delete conversation.' });
      return false;
    }
  };

  const handleSelectOrder = (orderId: string) => {
    setJustPlacedOrderId(null);
    setTimeout(() => {
      setJustPlacedOrderId(orderId);
      setCurrentPage('profile');
    }, 10);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const recentlyViewedProducts = useMemo(() => {
    return publicProducts.filter(p => recentlyViewedIds.includes(p.id));
  }, [publicProducts, recentlyViewedIds]);

  const customersWithCalculatedStats = useMemo(() => {
    return customers.map(c => {
      const customerOrders = orders.filter(o => o.customerEmail.toLowerCase() === c.email.toLowerCase());
      return {
        ...c,
        ordersCount: customerOrders.length,
        totalSpend: customerOrders.reduce((sum, o) => sum + o.total, 0)
      };
    });
  }, [customers, orders]);

  return (
    <div className="w-full bg-[#0a0a0a] min-h-screen font-sans overflow-x-clip">
      
      {currentPage === 'admin' ? (
        <React.Suspense fallback={
          <div className="w-full min-h-screen flex flex-col items-center justify-center bg-[#0a0a0a] text-[#fcf9f8] font-mono text-[10px] tracking-[0.25em] uppercase">
            <div className="w-8 h-8 border-2 border-white/10 border-t-white rounded-full animate-spin mb-4" />
            Initializing Operational Matrix...
          </div>
        }>
          <AdminPage
            activeUser={activeUser}
            onBackToHome={() => {
              setCurrentPage('home');
              if (window.location.hash) {
                window.location.hash = '';
              }
              const p = window.location.pathname.toLowerCase();
              if (p.includes('owner') || p.includes('admin')) {
                window.history.pushState(null, '', '/');
              }
              setAdminActiveTab(undefined);
              setAdminSelectedConversationId(null);
            }}
            initialTab={adminActiveTab}
            initialConversationId={adminSelectedConversationId}
            products={products}
            onAddProduct={handleAddProduct}
            onEditProduct={handleEditProduct}
            onDeleteProduct={handleDeleteProduct}
            dropDate={dropDate}
            onUpdateDropDate={setDropDate}
            marqueeMessages={marqueeMessages}
            onUpdateMarqueeMessages={setMarqueeMessages}
            newsletterLeads={newsletterLeads}
            checkoutOrders={checkoutOrders}
            sizingQueries={sizingQueries}
            activeSession={activeSession}
            historicalSessions={historicalSessions}
            onSendRecoveryEmail={handleSendRecoveryEmail}
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateOrderFields={handleUpdateOrderFields}
            customers={customersWithCalculatedStats}
            promoCodes={promoCodes}
            onAddPromo={handleAddPromo}
            onTogglePromo={handleTogglePromo}
            onDeletePromo={handleDeletePromo}
            activityLog={activityLog}
            mediaAssets={mediaAssets}
            onAddMediaAsset={handleAddMediaAsset}
            onDeleteMediaAsset={handleDeleteMediaAsset}
            storeSettings={storeSettings}
            onUpdateStoreSettings={handleUpdateStoreSettings}
            experiments={experiments}
            onUpdateExperiment={handleUpdateExperiment}
            onUpdateWholesaleStatus={handleUpdateWholesaleStatus}
            onBroadcastNotification={handleBroadcastNotification}
            conversations={conversations}
            messages={messages}
            onSendChatMessage={handleSendChatMessage}
            onUpdateConversationStatus={handleUpdateConversationStatus}
            onDeleteConversation={handleDeleteConversation}
          />
        </React.Suspense>
      ) : (
        <>
          <Header
            cartCount={cartCount}
            onOpenCart={() => setIsCartOpen(true)}
            wishlistCount={wishlistItems.length}
            onOpenWishlist={() => setIsWishlistOpen(true)}
            onOpenSearch={() => setIsSearchOpen(true)}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            activeUser={activeUser}
            whitelistedGuest={whitelistedGuest}
            onOpenAuth={() => setIsAuthOpen(true)}
            notifications={notifications}
            onMarkAsRead={handleMarkNotificationAsRead}
            onClearNotifications={handleClearNotifications}
            onSelectOrder={handleSelectOrder}
          />

          <AnimatePresence mode="wait">
            <div
              key={currentPage}
              className="w-full flex-grow flex flex-col transition-opacity duration-300"
            >
              <React.Suspense fallback={
                <div className="w-full min-h-[60vh] flex flex-col items-center justify-center bg-[#0a0a0a] text-[#fcf9f8] font-mono text-[10px] tracking-[0.25em] uppercase">
                  <div className="w-8 h-8 border-2 border-white/10 border-t-white rounded-full animate-spin mb-4" />
                  Staging Segment...
                </div>
              }>
                {currentPage === 'home' && (
                <>
                  <Hero 
                    cartCount={cartCount} 
                    onOpenCart={() => setIsCartOpen(true)} 
                    wishlistCount={wishlistItems.length}
                    onOpenWishlist={() => setIsWishlistOpen(true)}
                    onOpenSearch={() => setIsSearchOpen(true)}
                    onNavigateToProducts={() => setCurrentPage('products')}
                    onNavigateToHome={() => setCurrentPage('home')}
                    onNavigateToPage={(page) => {
                      setCurrentPage(page);
                      window.scrollTo({ top: 0, behavior: 'instant' as any });
                    }}
                    marqueeMessages={marqueeMessages}
                    storefrontImages={storeSettings.storefrontImages}
                  />
                  <Manifesto onPlayVideo={() => setIsVideoOpen(true)} />
                  <Lookbook 
                    onNavigateToProducts={() => {
                      setCurrentPage('products');
                      window.scrollTo({ top: 0, behavior: 'instant' as any });
                    }} 
                    storefrontImages={storeSettings.storefrontImages}
                  />
                  <CollectionCatalog 
                    onAddToCart={handleAddToCart} 
                    onViewDetails={handleOpenProductDetails} 
                    wishlistItems={wishlistItems}
                    onToggleWishlist={handleToggleWishlist}
                    onViewAllProducts={() => setCurrentPage('products')}
                    products={publicProducts}
                    onExpressBuy={handleExpressBuy}
                  />

                  {/* RECENTLY VIEWED PRODUCTS GRID */}
                  {recentlyViewedProducts.length > 0 && (
                    <section className="border-t border-black bg-[#fafafa] py-16 px-4 md:px-8 text-black text-left">
                      <div className="max-w-8xl mx-auto space-y-12">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-black pb-6 gap-4">
                          <div>
                            <span className="text-[10px] tracking-[0.25em] font-mono font-bold block mb-1.5 uppercase opacity-60">// RETROSPECTIVE RADAR</span>
                            <h2 className="text-3xl uppercase font-black tracking-tight leading-none">Pick up where you left off</h2>
                          </div>
                          <span className="text-xs font-mono font-bold uppercase tracking-widest border border-black px-3 py-1 bg-white">
                            {recentlyViewedProducts.length} GARMENTS RECORDED
                          </span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-black border border-black">
                          {recentlyViewedProducts.map((product) => (
                            <div key={product.id} className="bg-white p-6 flex flex-col justify-between group relative overflow-hidden transition-all duration-300">
                              <div 
                                className="aspect-[3/4] w-full bg-[#f4f4f4] border border-black/5 overflow-hidden mb-6 relative cursor-pointer"
                                onClick={() => handleOpenProductDetails(product)}
                              >
                                <img 
                                  src={product.image} 
                                  alt={product.name} 
                                  className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700" 
                                />
                              </div>

                              <div className="space-y-4">
                                <div className="flex justify-between items-start gap-4">
                                  <h3 
                                    className="font-black uppercase tracking-wider text-sm leading-tight hover:underline cursor-pointer"
                                    onClick={() => handleOpenProductDetails(product)}
                                  >
                                    {product.name}
                                  </h3>
                                  <span className="font-mono text-xs font-bold whitespace-nowrap bg-black text-white px-2 py-0.5">
                                    {product.priceString.replace(' USD', '')}
                                  </span>
                                </div>
                                <p className="text-[11px] leading-relaxed text-black/50 line-clamp-2">
                                  {product.description}
                                </p>
                                
                                <button
                                  onClick={() => handleOpenProductDetails(product)}
                                  className="w-full border border-black bg-black text-white hover:bg-transparent hover:text-black py-2 text-[10px] uppercase font-bold tracking-widest transition-all font-mono"
                                >
                                  INSPECT SPECIFICATIONS
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  <OutfitBuilder 
                    onAddToCart={handleAddToCart} 
                    onNavigateToContact={() => setCurrentPage('contact')} 
                    wishlistItems={wishlistItems}
                    onToggleWishlist={handleToggleWishlist}
                    storefrontImages={storeSettings.storefrontImages}
                  />
                  <ManufacturingPipeline
                    onNavigateToWholesale={() => {
                      setCurrentPage('wholesale');
                      window.scrollTo({ top: 0, behavior: 'instant' as any });
                    }}
                  />
                  <LeadCapture 
                    dropDate={dropDate} 
                    storefrontImages={storeSettings.storefrontImages}
                  />
                  <FinalCTA />
                </>
              )}

              {currentPage === 'products' && (
                <ProductsPage
                  onBackToHome={() => setCurrentPage('home')}
                  onAddToCart={handleAddToCart}
                  onViewDetails={handleOpenProductDetails}
                  wishlistItems={wishlistItems}
                  onToggleWishlist={handleToggleWishlist}
                  cartCount={cartCount}
                  onOpenCart={() => setIsCartOpen(true)}
                  wishlistCount={wishlistItems.length}
                  onOpenWishlist={() => setIsWishlistOpen(true)}
                  onOpenSearch={() => setIsSearchOpen(true)}
                  products={publicProducts}
                  onExpressBuy={handleExpressBuy}
                />

              )}

              {currentPage === 'about' && (
                <AboutPage 
                  onNavigateToContact={() => setCurrentPage('contact')} 
                  storefrontImages={storeSettings.storefrontImages}
                />
              )}

              {currentPage === 'services' && (
                <ServicesPage 
                  onNavigateToContact={() => setCurrentPage('contact')} 
                  onNavigateToShipping={() => setCurrentPage('shipping')} 
                  storefrontImages={storeSettings.storefrontImages}
                />
              )}

              {currentPage === 'wholesale' && (
                <WholesalePage 
                  onNavigateToContact={() => setCurrentPage('contact')} 
                  onNavigateToProducts={() => setCurrentPage('products')} 
                  selectedBaseId={selectedBaseId}
                  setSelectedBaseId={setSelectedBaseId}
                  calcQuantity={calcQuantity}
                  setCalcQuantity={setCalcQuantity}
                  selectedServices={selectedServices}
                  setSelectedServices={setSelectedServices}
                  isSwatchModalOpen={isSwatchModalOpen}
                  setIsSwatchModalOpen={setIsSwatchModalOpen}
                  studioName={studioName}
                  setStudioName={setStudioName}
                  shippingAddress={shippingAddress}
                  setShippingAddress={setShippingAddress}
                  emailAddress={emailAddress}
                  setEmailAddress={setEmailAddress}
                  storefrontImages={storeSettings.storefrontImages}
                  activeUser={activeUser}
                  onSubmitWholesaleLicense={handleSubmitWholesaleLicense}
                  onOpenAuth={() => setIsAuthOpen(true)}
                  cartItems={cartItems}
                  storeSettings={storeSettings}
                />
              )}

              {currentPage === 'faqs' && (
                <FaqsPage />
              )}

              {currentPage === 'contact' && (
                <ContactPage />
              )}

              {currentPage === 'buying-guide' && (
                <BuyingGuidePage
                  onNavigateToProducts={() => setCurrentPage('products')}
                  onNavigateToWholesale={() => setCurrentPage('wholesale')}
                  storefrontImages={storeSettings.storefrontImages}
                />
              )}

              {currentPage === 'shipping' && (
                <ShippingPage onBackToServices={() => setCurrentPage('services')} />
              )}

              {(currentPage === 'privacy' || currentPage === 'terms' || currentPage === 'refund' || currentPage === 'cookie' || currentPage === 'gdpr' || currentPage === 'disclaimer') && (
                <LegalPages 
                  policyType={currentPage} 
                  onBack={() => setCurrentPage('home')} 
                  onNavigateToPolicy={(policy) => {
                    setCurrentPage(policy);
                    window.scrollTo({ top: 0, behavior: 'instant' as any });
                  }} 
                />
              )}

              {currentPage === 'product-detail' && publicDetailProduct && (
                <ProductDetailPage
                  product={publicDetailProduct}
                  onBack={() => setCurrentPage('products')}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  wishlistItems={wishlistItems}
                  cartCount={cartCount}
                  onOpenCart={() => setIsCartOpen(true)}
                  wishlistCount={wishlistItems.length}
                  onOpenWishlist={() => setIsWishlistOpen(true)}
                  onOpenSearch={() => setIsSearchOpen(true)}
                  onViewDetails={handleOpenProductDetails}
                  products={publicProducts}
                  onNavigateToContact={() => setCurrentPage('contact')}
                  onExpressBuy={handleExpressBuy}
                />
              )}

              {currentPage === 'profile' && (
                <ProfilePage
                  activeUser={activeUser}
                  whitelistedGuest={whitelistedGuest}
                  orders={orders}
                  setCartItems={setCartItems}
                  products={publicProducts}
                  wishlistItems={wishlistItems}
                  recentlyViewedIds={recentlyViewedIds}
                  activityLog={activityLog}
                  onLogout={async () => {
                    try {
                      await supabase.auth.signOut();
                    } catch (err) {
                      console.warn('Failed to sign out from Supabase:', err);
                    }
                    setActiveUser(null);
                    setWhitelistedGuest(false);
                    setCurrentPage('home');
                    toast.info('Logged Out', {
                      description: 'You have successfully logged out.',
                      style: { fontFamily: "'Inter', sans-serif" }
                    });
                  }}
                  onNavigateToProducts={() => setCurrentPage('products')}
                  onOpenCart={() => setIsCartOpen(true)}
                  onViewProduct={handleOpenProductDetails}
                  onAddToCart={handleAddToCart}
                  onUpdateProfile={handleUpdateProfile}
                  justPlacedOrderId={justPlacedOrderId}
                  onClearJustPlacedOrderId={() => setJustPlacedOrderId(null)}
                  onNavigateToWholesale={() => setCurrentPage('wholesale')}
                  onConnectToAgent={() => {
                    setIsChatOpen(true);
                    handleInitiateAgentConnect();
                  }}
                />
              )}

               {currentPage === 'cart' && (
                <CartPage
                  items={cartItems}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemoveItem={handleRemoveCartItem}
                  onAddToCart={handleAddToCart}
                  onBackToShopping={() => setCurrentPage('products')}
                  activeUser={activeUser}
                  storeSettings={storeSettings}
                  onCheckout={() => {
                    const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
                    const limit = storeSettings.wholesaleQuantityLimit || 50;

                    if (totalQty > limit && activeUser?.wholesaleStatus !== 'approved') {
                      setCurrentPage('wholesale');
                      toast.warning("B2B TRADE THRESHOLD DETECTED", {
                        description: `Your order of ${totalQty} items exceeds the retail gate limit of ${limit} items. Please verify your business license to route this order for wholesale approval.`,
                        duration: 8000,
                        style: { fontFamily: "'Inter', sans-serif" }
                      });
                      logSessionEvent(`Intercepted checkout: ${totalQty} items exceeds limit of ${limit}. Routed to B2B.`, {
                        funnelStage: 'cart'
                      });
                      return;
                    }

                    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                    trackInitiateCheckout(cartItems, total);
                    setCurrentPage('checkout');
                    logSessionEvent(`Initiated checkout flow with ${totalQty} items totaling $${total}`, {
                      funnelStage: 'checkout'
                    });
                  }}
                />
              )}

              {currentPage === 'checkout' && (
                <CheckoutModal
                  isOpen={true}
                  onClose={() => setCurrentPage('products')}
                  items={cartItems}
                  promoCodes={promoCodes}
                  storeSettings={storeSettings}
                  onSuccess={(orderId) => {
                    setCartItems([]);
                    if (orderId) {
                      setJustPlacedOrderId(orderId);
                      setCurrentPage('profile');
                    } else {
                      setCurrentPage('products');
                    }
                  }}
                  onCheckoutSuccess={handleCheckoutSuccess}
                  activeUser={activeUser}
                />
              )}
              </React.Suspense>
            </div>
          </AnimatePresence>
          
          <Footer 
            onPlayVideo={() => setIsVideoOpen(true)} 
            onSubscribeEmail={handleSubscribeEmail}
            onNavigate={(page) => {
              setCurrentPage(page);
              window.scrollTo({ top: 0, behavior: 'instant' as any });
            }}
            onAdminToggle={() => {
              setCurrentPage((prev) => {
                const next = prev === 'admin' ? 'home' : 'admin';
                window.location.hash = next === 'admin' ? 'owner-portal' : '';
                return next;
              });
            }}
          />
        </>
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onAddToCart={handleAddToCart}
        onViewCartPage={() => setCurrentPage('cart')}
        onCheckout={() => {
          const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
          const limit = storeSettings.wholesaleQuantityLimit || 50;

          if (totalQty > limit && activeUser?.wholesaleStatus !== 'approved') {
            setIsCartOpen(false);
            setCurrentPage('wholesale');
            toast.warning("B2B TRADE THRESHOLD DETECTED", {
              description: `Your order of ${totalQty} items exceeds the retail gate limit of ${limit} items. Please verify your business license to route this order for wholesale approval.`,
              duration: 8000,
              style: { fontFamily: "'Inter', sans-serif" }
            });
            logSessionEvent(`Intercepted checkout: ${totalQty} items exceeds limit of ${limit}. Routed to B2B.`, {
              funnelStage: 'cart'
            });
            return;
          }

          setIsCartOpen(false);
          const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          trackInitiateCheckout(cartItems, total);
          setCurrentPage('checkout');
          logSessionEvent(`Initiated checkout flow with ${totalQty} items totaling $${total}`, {
            funnelStage: 'checkout'
          });
        }}
        activeUser={activeUser}
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        items={wishlistItems}
        onRemoveItem={handleRemoveWishlistItem}
        onMoveToCart={handleMoveToCart}
      />

      {/* Product Detail Drawer */}
      <ProductDetailDrawer
        product={publicDetailProduct}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        isFavorited={wishlistItems.some((item) => item.id === publicDetailProduct?.id)}
        onExpressBuy={handleExpressBuy}
        onSizingQuery={handleSizingQuery}
      />

      {/* Product Detail Drawer */}

      {/* Video Interstitial */}
      <VideoInterstitial
        isOpen={isVideoOpen}
        onClose={() => setIsVideoOpen(false)}
      />

      {/* Search Overlay */}
      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={publicProducts}
        onViewDetails={handleOpenProductDetails}
        onAddToCart={handleAddToCart}
      />


      {/* Authentication Modal */}
      <React.Suspense fallback={null}>
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          customers={customers}
          onLoginSuccess={(user) => {
            setActiveUser(user);
            setWhitelistedGuest(false);
            setIsAuthOpen(false);
            logSessionEvent(`Authorized corporate brand account session: ${user.name} (${user.email})`, {
              email: user.email
            });
          }}
          onWhitelistSuccess={() => {
            setWhitelistedGuest(true);
            setActiveUser(null);
            setIsAuthOpen(false);
            logSessionEvent('Unlocked guest whitelist capsule pass via VIP key');
          }}
          onRegisterCustomer={(newCustomer) => {
            setCustomers(prev => [...prev, newCustomer]);
            pushActivityLog('Customer Joined', `${newCustomer.name} (${newCustomer.email}) registered a brand account`, 'customer');
          }}
        />
      </React.Suspense>

      {/* FLOATING LIVE SUPPORT WIDGET */}
      {currentPage !== 'admin' && (
        <div className="fixed bottom-6 right-6 z-50 font-sans select-none">
          <AnimatePresence>
            {/* Chat Bubble Button */}
            {!isChatOpen && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => setIsChatOpen(true)}
                className="w-14 h-14 bg-black text-white hover:bg-zinc-900 border-2 border-black flex items-center justify-center cursor-pointer shadow-md rounded-full"
              >
                <MessageSquare className="w-6 h-6" />
              </motion.button>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {/* Chat Panel */}
            {isChatOpen && (
              <motion.div 
                initial={{ opacity: 0, y: 50, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="w-80 sm:w-96 bg-white border-2 border-black shadow-lg text-black flex flex-col h-[480px] overflow-hidden"
              >
                {/* Header */}
                <div className="bg-black text-white px-4 py-3 flex justify-between items-center border-b-2 border-black">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold tracking-wider">
                      {chatMode === 'agent' ? 'TCA Live Support (Online)' : 'TCA Assistant (Online)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {chatMode === 'agent' && (
                      <button
                        onClick={() => {
                          setChatMode('bot');
                          localStorage.removeItem('tca_active_chat_mode');
                          toast.info('Returned to Automated Assistant mode.');
                        }}
                        className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 border border-white/20 hover:bg-white/10"
                      >
                        Exit Chat
                      </button>
                    )}
                    <button onClick={() => setIsChatOpen(false)} className="p-0.5 hover:opacity-75 transition-opacity">
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>

                {/* Chat Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50 border-b border-black/10">
                  {showGuestConnectForm ? (
                    <div className="p-4 bg-white border border-black/10 space-y-3 mt-4 text-left">
                      <span className="text-[8px] font-extrabold uppercase tracking-wider block text-emerald-600">// Connect to Live Support</span>
                      <h5 className="text-xs font-bold uppercase tracking-wider">Verify Identity</h5>
                      <p className="text-[10px] leading-relaxed text-zinc-500">Please provide your details so a TCA agent can review your support channel.</p>
                      
                      <div className="space-y-2">
                        <label className="text-[8px] uppercase font-bold text-zinc-400 block">Name / Studio</label>
                        <input
                          type="text"
                          required
                          value={guestNameInput}
                          onChange={(e) => setGuestNameInput(e.target.value)}
                          placeholder="e.g. John Doe"
                          className="w-full bg-[#f4f4f4] border-0 text-[11px] p-2.5 focus:outline-none focus:ring-1 focus:ring-black text-black"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[8px] uppercase font-bold text-zinc-400 block">Email Address</label>
                        <input
                          type="email"
                          required
                          value={guestEmailInput}
                          onChange={(e) => setGuestEmailInput(e.target.value)}
                          placeholder="e.g. john@studio.com"
                          className="w-full bg-[#f4f4f4] border-0 text-[11px] p-2.5 focus:outline-none focus:ring-1 focus:ring-black text-black"
                        />
                      </div>

                      <div className="flex gap-2 justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => setShowGuestConnectForm(false)}
                          className="px-3 py-1.5 border border-zinc-300 hover:bg-zinc-100 text-[9px] uppercase tracking-wider font-extrabold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleRegisterGuestChat}
                          className="px-3 py-1.5 bg-black text-white hover:bg-zinc-800 text-[9px] uppercase tracking-wider font-extrabold"
                        >
                          Connect
                        </button>
                      </div>
                    </div>
                  ) : chatMode === 'agent' ? (
                    <>
                      {clientMessages.length === 0 && (
                        <div className="flex flex-col max-w-[85%] mr-auto items-start">
                          <span className="text-[8px] uppercase font-bold text-zinc-400 mb-1">Assistant</span>
                          <div className="p-3 text-[11px] leading-relaxed border bg-white text-black border-zinc-200">
                            Hi! Your live support channel is active. Send a message below to chat with a TCA agent in real-time.
                          </div>
                        </div>
                      )}
                      {clientMessages.map((msg) => {
                        const isClient = !msg.isFromAdmin;
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col max-w-[85%] ${isClient ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                          >
                            <span className="text-[8px] uppercase font-bold text-zinc-400 mb-1">
                              {isClient ? 'You' : 'Assistant'}
                            </span>
                            <div
                              className={`p-3 text-[11px] leading-relaxed border ${
                                isClient ? 'bg-black text-white border-black' : 'bg-white text-black border-zinc-200'
                              }`}
                            >
                              {msg.messageText}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col max-w-[85%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                      >
                        <span className="text-[8px] uppercase font-bold text-zinc-400 mb-1">
                          {msg.sender === 'bot' ? 'Assistant' : 'You'}
                        </span>
                        <div
                          className={`p-3 text-[11px] leading-relaxed border ${msg.sender === 'user' ? 'bg-black text-white border-black' : 'bg-white text-black border-zinc-200'}`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}

                  {/* Typing Dots Animation */}
                  {isTyping && (
                    <div className="flex flex-col max-w-[85%] mr-auto items-start">
                      <span className="text-[8px] uppercase font-bold text-zinc-400 mb-1">Assistant</span>
                      <div className="p-3 border bg-white border-zinc-200 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  )}
                  <div ref={chatMessagesEndRef} />
                </div>

                {/* Bot Pathway Suggestions */}
                {chatMode === 'bot' && !showGuestConnectForm && (
                  <div className="p-3 bg-white border-b border-black/10 flex flex-wrap gap-1.5 justify-start">
                    <button
                      onClick={() =>
                        handleSendChatOption(
                          'Tell me about order minimums (MOQ)',
                          'Our minimum order size is 50 pieces per style. This helps us maintain high-quality setups and volume pricing discounts for clothing brands.'
                        )
                      }
                      className="px-2.5 py-1.5 bg-zinc-150 hover:bg-black hover:text-white transition-colors border border-zinc-300 text-[9px] uppercase tracking-wider font-extrabold"
                    >
                      MOQ & Pricing
                    </button>
                    <button
                      onClick={() =>
                        handleSendChatOption(
                          'What are your shipping timelines?',
                          'We support air courier shipping (takes 5-7 business days, great for samples) and sea freight cargo (takes 25-30 days, recommended for bulk manufacturing runs).'
                        )
                      }
                      className="px-2.5 py-1.5 bg-zinc-150 hover:bg-black hover:text-white transition-colors border border-zinc-300 text-[9px] uppercase tracking-wider font-extrabold"
                    >
                      Shipping Options
                    </button>
                    <button
                      onClick={() =>
                        handleSendChatOption(
                          'Can I start a custom order?',
                          'Absolutely. Head over to our Contact tab where you can configure your garments, select weights, and upload your design packs directly!'
                        )
                      }
                      className="px-2.5 py-1.5 bg-zinc-150 hover:bg-black hover:text-white transition-colors border border-zinc-300 text-[9px] uppercase tracking-wider font-extrabold"
                    >
                      Custom Production
                    </button>
                    <button
                      onClick={handleInitiateAgentConnect}
                      className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors border border-emerald-300 text-[9px] uppercase tracking-wider font-extrabold"
                    >
                      Speak with Agent
                    </button>
                  </div>
                )}

                {/* Chat Input */}
                {!showGuestConnectForm && (
                  <form onSubmit={handleClientChatSubmit} className="p-3 bg-white">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={chatMode === 'agent' ? "Type message to live agent..." : "Ask us a question..."}
                        className="flex-1 bg-[#f4f4f4] border-0 text-[11px] p-2.5 focus:outline-none focus:ring-1 focus:ring-black text-black"
                      />
                      <button
                        type="submit"
                        className="bg-black text-white hover:bg-zinc-800 transition-colors px-3.5 flex items-center justify-center border border-black"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Exit Intent Popup */}
      <AnimatePresence>
        {showExitIntent && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowExitIntent(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-[#0a0a0a] border border-white/15 p-8 z-10 font-mono text-left shadow-2xl"
            >
              <button
                onClick={() => setShowExitIntent(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="space-y-5">
                <div>
                  <span className="text-[9px] uppercase tracking-[0.25em] text-emerald-400 font-bold block">// Exclusive Agency Incentive</span>
                  <h3 className="text-2xl uppercase font-extrabold text-white mt-1">Wait! Don't leave empty handed.</h3>
                  <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                    Authorize archival code <span className="text-white font-bold underline">VOID10</span> at checkout to instantly save 10% on your premium sample selections.
                  </p>
                </div>

                <div className="border border-white/10 p-4 bg-white/5 space-y-2">
                  <span className="text-[9px] uppercase tracking-wider text-white/30 block">Join VIP Intake Registry</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Enter email to get priority slot notifications for our active dye labs and 100 free Loyalty Points.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const email = (e.target as any).email.value;
                      if (!email) return;
                      toast.success('VIP Intake Registration complete!', {
                        description: '100 Loyalty Points credited to session.'
                      });
                      setShowExitIntent(false);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      name="email"
                      type="email"
                      required
                      placeholder="your brand email..."
                      className="flex-1 bg-zinc-950 border border-zinc-800 text-[11px] p-2 focus:outline-none focus:border-white text-white"
                    />
                    <button
                      type="submit"
                      className="bg-white text-black hover:bg-zinc-200 text-[10px] uppercase font-bold px-4 border border-white transition-colors"
                    >
                      SECURE CODE
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compare Products Dock */}
      {compareProductIds.length > 0 && (
        <div className="fixed bottom-14 left-6 z-[150] font-mono select-none">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-black border border-white/15 px-4 py-3 shadow-2xl flex items-center gap-4 rounded"
          >
            <span className="text-[10px] text-white uppercase tracking-wider">
              Compare Sheets: <span className="font-extrabold text-emerald-400">{compareProductIds.length} / 3</span>
            </span>
            <button
              onClick={() => setIsCompareOpen(true)}
              className="bg-white text-black hover:bg-zinc-200 px-3 py-1 text-[9px] uppercase font-bold border border-white transition-colors"
            >
              compare now
            </button>
            <button
              onClick={() => {
                localStorage.removeItem('tca_compare_products');
                window.dispatchEvent(new Event('tcaCompareProductsUpdated'));
                toast.info('Compare list cleared');
              }}
              className="text-red-400 hover:text-red-300 text-[9px] uppercase font-bold transition-colors"
            >
              clear
            </button>
          </motion.div>
        </div>
      )}

      {/* Comparison Sheet Modal */}
      <AnimatePresence>
        {isCompareOpen && (
          <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCompareOpen(false)}
              className="fixed inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="relative w-full max-w-4xl bg-[#0a0a0a] border border-white/10 p-6 md:p-8 z-10 font-mono text-left shadow-2xl overflow-x-auto max-h-[90vh]"
            >
              <button
                onClick={() => setIsCompareOpen(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="space-y-6">
                <div>
                  <span className="text-[9px] uppercase tracking-[0.25em] text-white/40 block">// Technical Blueprint Comparison</span>
                  <h3 className="text-2xl uppercase font-extrabold text-white mt-1">Side-by-Side Specifications</h3>
                </div>

                <div className="grid grid-cols-4 gap-4 border border-white/10 p-4 bg-black/45 min-w-[700px]">
                  {/* Category Headers / Left Legend */}
                  <div className="space-y-4 pt-[100px] text-zinc-500 text-[10px] uppercase font-bold border-r border-white/5 pr-4 leading-normal">
                    <div className="h-[40px] flex items-center">Product Name</div>
                    <div className="h-[30px] flex items-center">Unit Price</div>
                    <div className="h-[30px] flex items-center">Fabric category</div>
                    <div className="h-[120px] flex items-center">Specifications</div>
                  </div>

                  {/* Compared products details */}
                  {[0, 1, 2].map((idx) => {
                    const prodId = compareProductIds[idx];
                    const prod = CATALOG_PRODUCTS.find(p => p.id === prodId);
                    
                    if (!prod) {
                      return (
                        <div key={idx} className="border border-dashed border-white/10 flex flex-col items-center justify-center p-8 text-center text-zinc-600 text-[9px] uppercase min-h-[300px]">
                          <span>Slot Empty</span>
                        </div>
                      );
                    }

                    return (
                      <div key={prod.id} className="space-y-4 text-left border-r border-white/5 pr-4 last:border-0">
                        <div className="h-[100px] flex flex-col justify-end">
                          <img src={prod.image} alt={prod.name} className="w-12 h-16 object-cover border border-white/10 mb-2" />
                          <span className="text-white font-extrabold text-xs uppercase truncate block">{prod.name}</span>
                        </div>
                        <div className="h-[30px] flex items-center text-emerald-400 font-bold text-xs">{prod.priceString}</div>
                        <div className="h-[30px] flex items-center text-white/60 text-xs uppercase">{prod.category}</div>
                        <div className="h-[120px] overflow-y-auto text-[9px] text-zinc-400 space-y-1 pr-1 font-sans leading-relaxed pt-2">
                          {(prod.specs || []).map((spec, sIdx) => (
                            <div key={sIdx} className="flex items-start gap-1">
                              <span>•</span>
                              <span>{spec}</span>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => {
                            const nextList = compareProductIds.filter(id => id !== prod.id);
                            localStorage.setItem('tca_compare_products', JSON.stringify(nextList));
                            window.dispatchEvent(new Event('tcaCompareProductsUpdated'));
                          }}
                          className="w-full bg-red-950/20 text-red-400 border border-red-900/40 py-1.5 text-[9px] uppercase font-bold hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CookieConsent 
        onAccept={handleAcceptCookies} 
        onDecline={handleDeclineCookies} 
      />

      <Toaster theme="dark" position="bottom-right" closeButton />
    </div>
  );
}
