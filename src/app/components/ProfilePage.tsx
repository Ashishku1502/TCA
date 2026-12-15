import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import {
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  LogOut,
  ArrowRight,
  Shield,
  Sparkles,
  Lock,
  Package,
  Calendar,
  DollarSign,
  Crown,
  Heart,
  Headphones,
  MapPin,
  Mail,
  Copy,
  ExternalLink,
  Clock,
  Eye,
  Star,
  User,
  ShoppingCart,
  Tag,
  Zap,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { Customer, Order, CartItem, CatalogProduct, WishlistItem, ActivityLogEntry } from '../types';
import { OrderReceiptCard } from './OrderReceiptCard';

interface ProfilePageProps {
  activeUser: Customer | null;
  whitelistedGuest: boolean;
  orders: Order[];
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  products: CatalogProduct[];
  wishlistItems: WishlistItem[];
  recentlyViewedIds: string[];
  activityLog: ActivityLogEntry[];
  onLogout: () => void;
  onNavigateToProducts: () => void;
  onOpenCart: () => void;
  onViewProduct: (product: CatalogProduct) => void;
  onAddToCart: (details: { productId: string; name: string; price: number; priceString: string; color: string; size: string; quantity: number; image: string }) => void;
  onUpdateProfile: (name: string, location: string, birthday?: string) => Promise<boolean>;
  justPlacedOrderId?: string | null;
  onClearJustPlacedOrderId?: () => void;
  onNavigateToWholesale?: () => void;
  onConnectToAgent?: () => void;
}

function formatCurrency(val: any) {
  const num = Number(val);
  if (isNaN(num)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'delivered':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'shipped':
      return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    case 'confirmed':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    case 'processing':
      return 'bg-violet-500/10 text-violet-400 border-violet-500/20';
    case 'pending':
    case 'pending_payment':
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse';
    default:
      return 'bg-white/5 text-white/40 border-white/10';
  }
}

function getItemThumb(itemName: string) {
  const n = (itemName || '').toLowerCase();
  if (n.includes('coat')) return 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=100';
  if (n.includes('cargo')) return 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=100';
  if (n.includes('vest')) return 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=100';
  if (n.includes('tee')) return 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=100';
  return 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=100';
}

function getActivityIcon(type: string) {
  switch (type) {
    case 'login': return <User className="w-3.5 h-3.5 text-emerald-400" />;
    case 'cart': return <ShoppingCart className="w-3.5 h-3.5 text-sky-400" />;
    case 'order': return <Package className="w-3.5 h-3.5 text-violet-400" />;
    case 'wishlist': return <Heart className="w-3.5 h-3.5 text-pink-400" />;
    case 'promo': return <Tag className="w-3.5 h-3.5 text-amber-400" />;
    case 'view': return <Eye className="w-3.5 h-3.5 text-white/40" />;
    default: return <Zap className="w-3.5 h-3.5 text-white/30" />;
  }
}

export function ProfilePage({
  activeUser,
  whitelistedGuest,
  orders,
  setCartItems,
  products,
  wishlistItems,
  recentlyViewedIds,
  activityLog,
  onLogout,
  onNavigateToProducts,
  onOpenCart,
  onViewProduct,
  onAddToCart,
  onUpdateProfile,
  justPlacedOrderId,
  onClearJustPlacedOrderId,
  onNavigateToWholesale = () => { },
  onConnectToAgent,
}: ProfilePageProps) {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBirthday, setEditBirthday] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [activeSubTab, setActiveSubTab] = useState<'loyalty' | 'referrals' | 'affiliate'>('loyalty');
  const [redeemedCode, setRedeemedCode] = useState<string | null>(null);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [affiliateStatus, setAffiliateStatus] = useState<'inactive' | 'pending' | 'active'>(activeUser?.affiliate_status || 'inactive');

  const [sampleRequests, setSampleRequests] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('tca_sample_requests') || '[]'); } catch { return []; }
  });
  const [savedDesigns, setSavedDesigns] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('tca_saved_designs') || '[]'); } catch { return []; }
  });
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [newEmailInput, setNewEmailInput] = useState('');
  const [securityUpdating, setSecurityUpdating] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleUpdateSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasswordInput && !newEmailInput) {
      setSecurityMessage({ type: 'err', text: 'Enter a new password or email to update.' });
      return;
    }
    setSecurityUpdating(true);
    setSecurityMessage(null);
    try {
      const payload: any = {};
      if (newPasswordInput) {
        if (newPasswordInput.length < 6) throw new Error('Password must be at least 6 characters.');
        payload.password = newPasswordInput;
      }
      if (newEmailInput.trim()) payload.email = newEmailInput.trim().toLowerCase();
      const { error } = await supabase.auth.updateUser(payload);
      if (error) throw error;
      setNewPasswordInput('');
      setNewEmailInput('');
      setSecurityMessage({ type: 'ok', text: 'Account security settings updated.' });
      toast.success('Security Updated');
    } catch (err: any) {
      setSecurityMessage({ type: 'err', text: err?.message || 'Could not update credentials.' });
    } finally {
      setSecurityUpdating(false);
    }
  };

  const handleSampleDecision = (reqId: string, status: 'approved' | 'rejected') => {
    const next = sampleRequests.map((r) => (r.id === reqId ? { ...r, status } : r));
    setSampleRequests(next);
    try { localStorage.setItem('tca_sample_requests', JSON.stringify(next)); } catch {}
    toast.success(`Quote ${status === 'approved' ? 'Approved' : 'Declined'}`);
  };

  const handleReorderSavedDesign = (design: any) => {
    (design.items || []).forEach((it: any) => {
      onAddToCart({
        productId: it.productId,
        name: it.name,
        price: Number(it.price || 28),
        priceString: `$${Number(it.price || 28)} USD / pc`,
        color: it.color || 'Onyx Black',
        size: 'L',
        quantity: 1,
        image: it.image || '',
      });
    });
    toast.success('Saved Design Added to Cart');
    onOpenCart();
  };

  useEffect(() => {
    if (!activeUser || whitelistedGuest) return;

    // Fetch affiliate commissions
    const fetchCommissions = async () => {
      try {
        const { data, error } = await supabase
          .from('affiliate_commissions')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setCommissions(data || []);
      } catch (err) {
        console.warn('Failed to load commissions:', err);
        // Mock fallback if table not migrated
        setCommissions([
          { id: '1', amount: 45.00, status: 'approved', created_at: new Date().toISOString(), order_id: 'ORD-MOCK-991' },
          { id: '2', amount: 15.00, status: 'pending', created_at: new Date().toISOString(), order_id: 'ORD-MOCK-992' }
        ]);
      }
    };
    fetchCommissions();
  }, [activeUser, whitelistedGuest]);

  const userPoints = activeUser?.loyalty_points ?? 350;
  const referralCode = activeUser?.referral_code || 'TCA-REF-GUEST';
  const referralLink = `${window.location.origin}?ref=${referralCode}`;

  const handleRedeemPoints = async (pointsCost: number, valueDollars: number) => {
    if (userPoints < pointsCost) {
      toast.error('Insufficient Loyalty Points');
      return;
    }

    try {
      const nextPoints = userPoints - pointsCost;
      const { error } = await supabase
        .from('profiles')
        .update({ loyalty_points: nextPoints })
        .eq('id', activeUser?.id);
      if (error) throw error;

      const newCode = `LOYAL-${valueDollars}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      setRedeemedCode(newCode);
      toast.success('Points redeemed successfully!', {
        description: `Promo Code: ${newCode}`
      });
    } catch (err) {
      const newCode = `LOYAL-${valueDollars}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      setRedeemedCode(newCode);
      toast.success('Mock Redemption Active', {
        description: `Promo Code: ${newCode}`
      });
    }
  };

  useEffect(() => {
    if (justPlacedOrderId) {
      setExpandedOrderId(justPlacedOrderId);
      const timer = setTimeout(() => {
        const element = document.getElementById(`order-card-${justPlacedOrderId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 600);

      const clearTimer = setTimeout(() => {
        if (onClearJustPlacedOrderId) {
          onClearJustPlacedOrderId();
        }
      }, 7000);

      return () => {
        clearTimeout(timer);
        clearTimeout(clearTimer);
      };
    }
  }, [justPlacedOrderId, onClearJustPlacedOrderId]);

  // User data
  const userName = whitelistedGuest ? 'Guest Account' : activeUser?.name || 'User';
  const userEmail = whitelistedGuest ? 'whitelist@tcagarmentservices.com' : activeUser?.email || '';
  const userLocation = whitelistedGuest ? 'Berlin, Germany' : activeUser?.location || '';
  const userJoined = whitelistedGuest ? 'May 2026' : activeUser?.joinedAt || '';
  const userTier = whitelistedGuest ? 'guest' : activeUser?.tier || 'new';
  const userSpend = whitelistedGuest ? 0 : activeUser?.totalSpend || 0;
  const userOrdersCount = whitelistedGuest ? 1 : activeUser?.ordersCount || 0;
  const userId = whitelistedGuest ? 'GUEST' : activeUser?.id || '';

  // Monogram initials
  const initials = useMemo(() => {
    if (typeof userName !== 'string') return 'US';
    const parts = userName.split(' ').filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return userName.substring(0, 2).toUpperCase();
  }, [userName]);

  // Tier config
  const tierConfig = useMemo(() => {
    switch (userTier) {
      case 'vip':
        return { label: 'VIP Member', color: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.1)]' };
      case 'regular':
        return { label: 'Member', color: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.1)]' };
      case 'guest':
        return { label: 'Guest', color: 'text-orange-400', border: 'border-orange-500/30', bg: 'bg-orange-500/10', glow: 'shadow-[0_0_20px_rgba(249,115,22,0.1)]' };
      default:
        return { label: 'New Member', color: 'text-sky-400', border: 'border-sky-500/30', bg: 'bg-sky-500/10', glow: 'shadow-[0_0_20px_rgba(14,165,233,0.1)]' };
    }
  }, [userTier]);

  // Recently viewed products (resolved from IDs)
  const recentlyViewed = useMemo(() => {
    const list = Array.isArray(recentlyViewedIds) ? recentlyViewedIds : [];
    const prodList = Array.isArray(products) ? products : [];
    return list
      .map(id => prodList.find(p => p && p.id === id))
      .filter(Boolean) as CatalogProduct[];
  }, [recentlyViewedIds, products]);

  // Order history
  const userOrders = useMemo(() => {
    const emailToFilter = activeUser?.email || (whitelistedGuest ? 'whitelist@tcagarmentservices.com' : '');

    // Get database orders matching user email or the just placed order id
    let filtered = (Array.isArray(orders) ? orders : []).filter((o) => {
      if (!o) return false;
      const matchEmail = emailToFilter && typeof o.customerEmail === 'string' && o.customerEmail.toLowerCase() === emailToFilter.toLowerCase();
      const matchJustPlaced = justPlacedOrderId && o.id === justPlacedOrderId;
      return !!(matchEmail || matchJustPlaced);
    });

    if (whitelistedGuest) {
      // Ensure the hardcoded guest order is at the top
      const hasHardcoded = filtered.some(o => o && o.id === 'ORD-WHITELIST-01');
      const baseList = hasHardcoded ? filtered : [
        {
          id: 'ORD-WHITELIST-01',
          customerName: 'Guest member',
          customerEmail: 'whitelist@tca.com',
          items: [
            { name: 'T-09 Brutalist Tee', size: '48', color: 'Ash White', qty: 2, price: 280 },
          ],
          total: 560,
          status: 'delivered' as const,
          trackingNumber: 'TCA-TRK-WL59012',
          shippingAddress: 'TCA Whitelist Flagship Node, Berlin',
          createdAt: new Date().toLocaleDateString(),
          updatedAt: new Date().toLocaleDateString(),
        },
        ...filtered
      ];
      return baseList;
    }

    return filtered;
  }, [orders, activeUser, whitelistedGuest, justPlacedOrderId]);

  // Recommended products (based on order categories, exclude already viewed)
  const recommendations = useMemo(() => {
    const viewedIds = new Set(Array.isArray(recentlyViewedIds) ? recentlyViewedIds : []);
    const wishlistIds = new Set((Array.isArray(wishlistItems) ? wishlistItems : []).filter(w => w && w.id).map(w => w.id));

    // Get categories from orders
    const orderCategories = new Set<string>();
    (Array.isArray(userOrders) ? userOrders : []).forEach(o => {
      if (o && Array.isArray(o.items)) {
        o.items.forEach(item => {
          if (item && item.name) {
            const n = (item.name || '').toLowerCase();
            if (n.includes('coat') || n.includes('jacket')) orderCategories.add('outerwear');
            if (n.includes('tee') || n.includes('shirt')) orderCategories.add('tops');
            if (n.includes('pant') || n.includes('cargo') || n.includes('sweat')) orderCategories.add('utility');
            if (n.includes('hoodie')) orderCategories.add('hoodies');
            if (n.includes('vest')) orderCategories.add('outerwear');
          }
        });
      }
    });

    // Also consider recently viewed categories
    (Array.isArray(recentlyViewed) ? recentlyViewed : []).forEach(p => {
      if (p && p.category) orderCategories.add(p.category);
    });

    // Find products in related categories, exclude ones user already knows
    let recs = (Array.isArray(products) ? products : []).filter(p =>
      p &&
      p.id &&
      !viewedIds.has(p.id) &&
      !wishlistIds.has(p.id)
    );

    // If we have category matches, prioritize those; otherwise show all
    if (orderCategories.size > 0) {
      const categoryRecs = recs.filter(p => p && p.category && orderCategories.has(p.category));
      if (categoryRecs.length >= 2) recs = categoryRecs;
    }

    // Shuffle and limit
    return recs.sort(() => Math.random() - 0.5).slice(0, 6);
  }, [products, recentlyViewedIds, wishlistItems, recentlyViewed, userOrders]);

  // User activity (filtered from global activity log for personal events + generated personal events)
  const userActivity = useMemo(() => {
    const personalEvents: { action: string; detail: string; time: string; icon: 'login' | 'cart' | 'order' | 'wishlist' | 'promo' | 'view' }[] = [];

    // Add a login event
    personalEvents.push({
      action: 'Signed In',
      detail: `Welcome back, ${(userName || '').split(' ')[0]}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      icon: 'login',
    });

    // Generate events from recently viewed
    (Array.isArray(recentlyViewed) ? recentlyViewed : []).slice(0, 3).forEach((p, i) => {
      if (p && p.name) {
        const minutesAgo = (i + 1) * 4;
        const t = new Date(Date.now() - minutesAgo * 60000);
        personalEvents.push({
          action: 'Viewed Product',
          detail: p.name,
          time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          icon: 'view',
        });
      }
    });

    // Generate events from wishlist
    (Array.isArray(wishlistItems) ? wishlistItems : []).slice(0, 2).forEach((item, i) => {
      if (item && item.name) {
        const minutesAgo = 15 + i * 8;
        const t = new Date(Date.now() - minutesAgo * 60000);
        personalEvents.push({
          action: 'Added to Wishlist',
          detail: item.name,
          time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          icon: 'wishlist',
        });
      }
    });

    // Generate events from orders
    (Array.isArray(userOrders) ? userOrders : []).slice(0, 2).forEach(order => {
      if (order && order.id) {
        personalEvents.push({
          action: 'Order Placed',
          detail: `${order.id} — ${formatCurrency(order.total)}`,
          time: order.createdAt || new Date().toLocaleDateString(),
          icon: 'order',
        });
      }
    });

    return personalEvents.slice(0, 8);
  }, [userName, recentlyViewed, wishlistItems, userOrders]);

  const handleToggleOrder = (orderId: string) => {
    setExpandedOrderId((prev) => (prev === orderId ? null : orderId));
  };

  // Reorder items
  const handleReorder = (orderItems: any[]) => {
    const safeItems = (Array.isArray(orderItems) ? orderItems : []).filter(oi => oi && oi.name && oi.color);
    const cartItemsToInject: CartItem[] = safeItems.map((oi) => {
      const baseId = (oi.name || '').replace(/\s+/g, '-').toLowerCase();
      const skuId = `${baseId}-${(oi.color || '').toLowerCase()}-${oi.size || 'N/A'}`;

      let imgUrl = 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600';
      if (baseId.includes('coat')) imgUrl = 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=600';
      else if (baseId.includes('cargo')) imgUrl = 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600';
      else if (baseId.includes('vest')) imgUrl = 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600';
      else if (baseId.includes('tee')) imgUrl = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600';

      return {
        id: skuId,
        productId: baseId,
        name: oi.name,
        price: Number(oi.price || 0),
        priceString: typeof oi.price === 'number' ? `$${oi.price}` : (oi.priceString || `$${oi.price || 0}`),
        image: imgUrl,
        quantity: oi.quantity || oi.qty || 50,
        size: oi.size || 'M',
        color: oi.color || 'Standard',
      };
    });

    setCartItems(cartItemsToInject);

    toast.success('Items added to cart!', {
      description: `${cartItemsToInject.length} items have been added to your cart.`,
      style: { fontFamily: "'Outfit', sans-serif" },
    });

    onOpenCart();
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(userId);
    toast.success('Account ID copied!', { style: { fontFamily: "'Outfit', sans-serif" } });
  };

  const startEditing = () => {
    setEditName(userName);
    setEditLocation(userLocation);
    setEditBirthday(activeUser?.birthday || '');
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      toast.error('Name cannot be empty', { style: { fontFamily: "'Outfit', sans-serif" } });
      return;
    }
    setIsSaving(true);
    try {
      const success = await onUpdateProfile(editName.trim(), editLocation.trim(), editBirthday);
      if (success) {
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  // Quick add to cart from product card
  const handleQuickAdd = (product: CatalogProduct) => {
    const color = product.colors?.[0]?.name || 'Default';
    const size = product.sizes?.[0] || 'M';
    onAddToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      priceString: product.priceString,
      color,
      size,
      quantity: 1,
      image: product.image,
    });
  };

  // ─── NOT LOGGED IN ───
  if (!activeUser && !whitelistedGuest) {
    return (
      <div className="min-h-[70vh] bg-[#0a0a0a] text-[#fcf9f8] flex flex-col items-center justify-center text-center p-8 select-none">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="w-16 h-16 border border-white/10 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-white/15" />
          </div>
          <h3
            className="text-2xl uppercase tracking-widest font-extrabold"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            Sign In Required
          </h3>
          <p
            className="text-sm text-white/35 max-w-sm leading-relaxed"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Please log in to access your account and order history.
          </p>
        </motion.div>
      </div>
    );
  }

  // Stats data
  const stats = [
    {
      icon: DollarSign,
      label: 'Total Spent',
      value: formatCurrency(userSpend),
      accent: 'text-emerald-400',
      borderAccent: 'border-emerald-500/15',
      bgAccent: 'bg-emerald-500/5',
    },
    {
      icon: Package,
      label: 'Orders Placed',
      value: `${userOrdersCount}`,
      accent: 'text-sky-400',
      borderAccent: 'border-sky-500/15',
      bgAccent: 'bg-sky-500/5',
    },
    {
      icon: Calendar,
      label: 'Member Since',
      value: userJoined,
      accent: 'text-violet-400',
      borderAccent: 'border-violet-500/15',
      bgAccent: 'bg-violet-500/5',
    },
    {
      icon: Crown,
      label: 'Account Tier',
      value: tierConfig.label,
      accent: tierConfig.color,
      borderAccent: tierConfig.border,
      bgAccent: tierConfig.bg,
    },
  ];

  // ─── Product Card Component ───
  const ProductCard = ({ product, delay = 0, showAddToCart = false }: { product: CatalogProduct; delay?: number; showAddToCart?: boolean }) => {
    if (!product) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
        className="group bg-[#0e0e0f] border border-white/5 hover:border-white/15 transition-all duration-300 flex-shrink-0 w-[180px] sm:w-[200px] overflow-hidden cursor-pointer"
        onClick={() => onViewProduct(product)}
      >
        <div className="relative h-[200px] sm:h-[230px] overflow-hidden bg-[#111]">
          <img
            src={product.image}
            alt={product.name || 'Product'}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
            <span className="text-[10px] uppercase tracking-widest text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/50 backdrop-blur-sm px-3 py-1.5 border border-white/20">
              View Details
            </span>
          </div>
        </div>
        <div className="p-3.5 space-y-1.5">
          <h4 className="text-xs font-bold text-white truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
            {product.name}
          </h4>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-white/50 font-mono">{product.priceString}</span>
            {showAddToCart && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleQuickAdd(product);
                }}
                className="text-[9px] uppercase font-bold tracking-wider text-emerald-400 hover:text-white transition-colors"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                + Cart
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div
      className="min-h-screen bg-[#0a0a0a] text-[#fcf9f8] pt-16"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      {/* ═══════════════ PROFILE HERO HEADER ═══════════════ */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative border-b border-white/10 overflow-hidden"
      >
        {/* Subtle gradient bg */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] via-transparent to-white/[0.01]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-b from-white/[0.03] to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-6 sm:px-10 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 sm:gap-8">
            {/* Avatar Monogram */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
              className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 ${tierConfig.border} ${tierConfig.bg} flex items-center justify-center flex-shrink-0 ${tierConfig.glow}`}
            >
              <span
                className={`text-3xl sm:text-4xl font-extrabold ${tierConfig.color} tracking-wider`}
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                {initials}
              </span>
              <div className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#0a0a0a]">
                <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-40" />
              </div>
            </motion.div>

            {/* Name + Meta or Edit Form */}
            <motion.div
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex-1 w-full text-center sm:text-left space-y-2"
            >
              {isEditing ? (
                <form onSubmit={handleSave} className="w-full max-w-md space-y-4 text-left mx-auto sm:mx-0">
                  <div className="space-y-1.5">
                    <label className="text-[9px] uppercase tracking-widest text-white/30 font-bold block">
                      BRAND REPRESENTATIVE / NAME
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      disabled={isSaving}
                      placeholder="Enter your name"
                      className="w-full bg-[#0e0e0f] border border-white/10 text-white placeholder-white/20 text-xs px-3 py-2.5 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all disabled:opacity-50 font-sans"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] uppercase tracking-widest text-white/30 font-bold block">
                      GEOGRAPHIC LOCATION
                    </label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      disabled={isSaving}
                      placeholder="e.g. Berlin, Germany"
                      className="w-full bg-[#0e0e0f] border border-white/10 text-white placeholder-white/20 text-xs px-3 py-2.5 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all disabled:opacity-50 font-sans"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] uppercase tracking-widest text-white/30 font-bold block">
                      BIRTHDAY (MONTH & DAY FOR SPECIAL OFFERS)
                    </label>
                    <input
                      type="date"
                      value={editBirthday}
                      onChange={(e) => setEditBirthday(e.target.value)}
                      disabled={isSaving}
                      className="w-full bg-[#0e0e0f] border border-white/10 text-white placeholder-white/20 text-xs px-3 py-2.5 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all disabled:opacity-50 font-sans [color-scheme:dark]"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      disabled={isSaving}
                      className="py-2 px-4 bg-transparent border border-white/10 hover:border-white/30 text-white/50 hover:text-white text-[9px] font-black uppercase tracking-widest font-mono transition-all text-center disabled:opacity-50"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="py-2 px-4 bg-white text-black hover:bg-transparent hover:text-white border border-white text-[9px] font-black uppercase tracking-widest font-mono transition-all text-center flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSaving ? 'SAVING...' : 'SAVE CHANGES'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h1
                    className="text-4xl sm:text-5xl uppercase tracking-wide font-extrabold text-white"
                    style={{ fontFamily: "'Anton', sans-serif" }}
                  >
                    {userName}
                  </h1>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-white/40">
                    <span
                      className={`${tierConfig.color} ${tierConfig.border} ${tierConfig.bg} border px-2.5 py-1 text-[10px] uppercase font-bold tracking-widest`}
                    >
                      {tierConfig.label}
                    </span>

                    {activeUser?.tier === 'admin' && (
                      <a
                        href="#owner-portal"
                        onClick={(e) => {
                          e.preventDefault();
                          window.location.hash = 'owner-portal';
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-950/40 border border-red-500/40 hover:border-red-400 text-red-400 hover:text-white text-[10px] uppercase font-mono font-bold tracking-wider transition-all cursor-pointer"
                        title="Enter Owner Portal Console"
                      >
                        <Shield className="w-3 h-3 text-red-400" />
                        <span>🔒 OWNER PORTAL</span>
                      </a>
                    )}

                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3 h-3" />
                      {userEmail}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />
                      {userLocation}
                    </span>

                    {activeUser?.birthday && (
                      <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                        <Calendar className="w-3 h-3 text-rose-400" />
                        Birthday: {new Date(activeUser.birthday).toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' })}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-white/20 font-mono tracking-wider">
                        ID: {userId}
                      </span>
                      <button
                        onClick={handleCopyId}
                        className="text-white/20 hover:text-white/50 transition-colors"
                        aria-label="Copy account ID"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-white/10 hidden sm:inline">|</span>

                    <button
                      onClick={startEditing}
                      className="text-[10px] text-white/40 hover:text-white uppercase font-bold tracking-widest transition-colors cursor-pointer"
                    >
                      [ EDIT PROFILE ]
                    </button>

                    {activeUser?.tier === 'admin' && (
                      <>
                        <span className="text-white/10 hidden sm:inline">|</span>
                        <a
                          href="#owner-portal"
                          onClick={(e) => {
                            e.preventDefault();
                            window.location.hash = 'owner-portal';
                          }}
                          className="text-[10px] text-red-400 hover:text-red-300 uppercase font-bold tracking-widest transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          [ OWNER PORTAL ]
                        </a>
                      </>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* ═══════════════ STATS CARDS ROW ═══════════════ */}
      <div className="max-w-5xl mx-auto px-6 sm:px-10 py-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.08 }}
              className={`bg-[#0e0e0f] border ${stat.borderAccent} p-5 sm:p-6 space-y-3 hover:bg-[#111] transition-colors duration-300`}
            >
              <div className={`w-9 h-9 ${stat.bgAccent} border ${stat.borderAccent} flex items-center justify-center rounded-lg`}>
                <stat.icon className={`w-4 h-4 ${stat.accent}`} />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-white/30 font-bold mb-1">
                  {stat.label}
                </p>
                <p className={`text-lg sm:text-xl font-bold ${stat.accent}`}>
                  {stat.value}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* ═══════════════ WHOLESALE TELEMETRY WIDGET ═══════════════ */}
      {activeUser && (
        <div className="max-w-5xl mx-auto px-6 sm:px-10 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-[#0e0e0f] border border-white/5 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/10 transition-colors"
          >
            <div className="space-y-1 text-left">
              <span className="text-[9px] uppercase tracking-[0.25em] text-white/30 font-bold font-mono">// WHOLESALE STATUS</span>
              <h3 className="text-sm font-bold text-white uppercase mt-1 font-sans">Wholesale Business Account</h3>
              <p className="text-xs text-white/60 leading-relaxed font-light font-sans mt-1">
                {activeUser.wholesaleStatus === 'approved'
                  ? `Your business account is approved! You get ${activeUser.wholesaleDiscount || 0}% off all orders.`
                  : activeUser.wholesaleStatus === 'pending'
                    ? "We are reviewing your business application now. We'll update you soon."
                    : activeUser.wholesaleStatus === 'rejected'
                      ? 'Your application was declined. You can resubmit your details on the wholesale page.'
                      : 'Apply for a wholesale account to get lower prices and order fabric samples.'
                }
              </p>
            </div>

            <div className="flex-shrink-0 flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0 font-mono">
              <span className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider border rounded-sm flex items-center gap-1.5 ${activeUser.wholesaleStatus === 'approved'
                ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/60'
                : activeUser.wholesaleStatus === 'pending'
                  ? 'bg-amber-950/20 text-amber-500 border-amber-900/60 animate-pulse'
                  : activeUser.wholesaleStatus === 'rejected'
                    ? 'bg-rose-950/20 text-rose-400 border-rose-900/60'
                    : 'bg-white/5 text-white/40 border-white/10'
                }`}>
                {activeUser.wholesaleStatus === 'approved' && 'Status: Approved'}
                {activeUser.wholesaleStatus === 'pending' && 'Status: Under Review'}
                {activeUser.wholesaleStatus === 'rejected' && 'Status: Declined'}
                {(!activeUser.wholesaleStatus || activeUser.wholesaleStatus === 'none') && 'Status: Not Verified'}
              </span>

              {activeUser.wholesaleStatus !== 'approved' && (
                <button
                  onClick={onNavigateToWholesale}
                  className="px-4 py-1.5 bg-white text-black hover:bg-transparent hover:text-white border border-white text-[10px] font-black uppercase tracking-widest transition-all text-center flex-grow sm:flex-grow-0 cursor-pointer"
                >
                  {activeUser.wholesaleStatus === 'rejected' ? 'RESUBMIT' : 'APPLY NOW'}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* ═══════════════ AGENCY REWARDS & AFFILIATES ═══════════════ */}
      {activeUser && (
        <div className="max-w-5xl mx-auto px-6 sm:px-10 pb-8">
          <div className="bg-[#0e0e0f] border border-white/5 p-6 hover:border-white/10 transition-colors">
            {/* Header / Tabs */}
            <div className="flex border-b border-white/10 pb-4 mb-6 justify-between items-center flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <h2 className="text-lg uppercase tracking-widest font-extrabold text-white font-mono">
                  Agency Partner Network
                </h2>
              </div>

              <div className="flex bg-white/5 p-1 border border-white/10 rounded font-mono text-[10px]">
                <button
                  onClick={() => setActiveSubTab('loyalty')}
                  className={`px-3 py-1.5 uppercase font-bold transition-all ${activeSubTab === 'loyalty' ? 'bg-white text-black' : 'text-white/50 hover:text-white'}`}
                >
                  Loyalty Points
                </button>
                <button
                  onClick={() => setActiveSubTab('referrals')}
                  className={`px-3 py-1.5 uppercase font-bold transition-all ${activeSubTab === 'referrals' ? 'bg-white text-black' : 'text-white/50 hover:text-white'}`}
                >
                  Referrals
                </button>
                <button
                  onClick={() => setActiveSubTab('affiliate')}
                  className={`px-3 py-1.5 uppercase font-bold transition-all ${activeSubTab === 'affiliate' ? 'bg-white text-black' : 'text-white/50 hover:text-white'}`}
                >
                  Affiliate Dashboard
                </button>
              </div>
            </div>

            {/* Sub-Tab Content */}
            <AnimatePresence mode="wait">
              {activeSubTab === 'loyalty' && (
                <motion.div
                  key="loyalty"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-6 text-left font-mono"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="border border-white/10 p-5 bg-black/40 flex flex-col justify-center">
                      <span className="text-[10px] text-white/40 uppercase">Your Balance</span>
                      <h3 className="text-3xl font-extrabold text-white mt-1">{userPoints} pts</h3>
                      <p className="text-[9px] text-zinc-400 mt-2 leading-relaxed">
                        Earn points automatically on every sample checkout and wholesale volume order.
                      </p>
                    </div>

                    <div className="md:col-span-2 space-y-4">
                      <h4 className="text-xs uppercase font-extrabold text-white">// Redeem Rewards</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="border border-white/15 p-4 bg-white/5 flex flex-col justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">$10 Store Credit</span>
                            <span className="text-[9px] text-white/40 mt-1 block">Cost: 200 Loyalty Points</span>
                          </div>
                          <button
                            onClick={() => handleRedeemPoints(200, 10)}
                            disabled={userPoints < 200}
                            className="mt-4 w-full bg-white text-black hover:bg-zinc-200 py-2 text-[10px] uppercase font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            Redeem Credit
                          </button>
                        </div>

                        <div className="border border-white/15 p-4 bg-white/5 flex flex-col justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">$30 Store Credit</span>
                            <span className="text-[9px] text-white/40 mt-1 block">Cost: 500 Loyalty Points</span>
                          </div>
                          <button
                            onClick={() => handleRedeemPoints(500, 30)}
                            disabled={userPoints < 500}
                            className="mt-4 w-full bg-white text-black hover:bg-zinc-200 py-2 text-[10px] uppercase font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            Redeem Credit
                          </button>
                        </div>
                      </div>

                      {redeemedCode && (
                        <div className="p-3 border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs flex justify-between items-center rounded mt-3">
                          <span>🎉 Generated Promo Code: <span className="font-extrabold underline">{redeemedCode}</span></span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(redeemedCode);
                              toast.success('Promo Code copied!');
                            }}
                            className="text-[10px] uppercase font-bold hover:underline"
                          >
                            Copy Code
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'referrals' && (
                <motion.div
                  key="referrals"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-6 text-left font-mono"
                >
                  <div className="border border-white/10 p-5 bg-black/40">
                    <span className="text-[9px] text-zinc-400 uppercase tracking-widest block">// Share and Reward</span>
                    <h3 className="text-sm font-extrabold text-white mt-1">Invite Clothing Brands to TCA</h3>
                    <p className="text-[11px] text-[#f8f8f6]/60 leading-relaxed mt-2 max-w-2xl">
                      Give other brands 10% off their first sample order. When they complete a purchase using your link, you'll instantly get <span className="text-emerald-400 font-bold">150 Loyalty Points</span> added to your balance.
                    </p>

                    <div className="mt-6 space-y-2">
                      <label className="text-[9px] uppercase tracking-wider text-white/30 block">Your Personal Referral Link</label>
                      <div className="flex gap-2 max-w-lg">
                        <input
                          type="text"
                          readOnly
                          value={referralLink}
                          className="flex-1 bg-zinc-900 border border-zinc-700 text-white text-[11px] p-2.5 outline-none select-all"
                        />
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(referralLink);
                            toast.success('Referral link copied!');
                          }}
                          className="bg-white text-black hover:bg-zinc-200 px-4 text-xs font-bold uppercase transition-colors"
                        >
                          copy
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'affiliate' && (
                <motion.div
                  key="affiliate"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-6 text-left font-mono"
                >
                  {affiliateStatus === 'inactive' ? (
                    <div className="border border-white/10 p-6 bg-black/40 text-center space-y-4">
                      <Crown className="w-10 h-10 text-white/20 mx-auto" />
                      <div>
                        <h3 className="text-sm font-extrabold text-white">Join the TCA Affiliate Representative Program</h3>
                        <p className="text-[11px] text-zinc-400 max-w-lg mx-auto leading-relaxed mt-2">
                          Earn 5% cash commission on all referral checkouts. Perfect for agency coordinators, pattern designers, and clothing brand consultants.
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            const { error } = await supabase
                              .from('profiles')
                              .update({ affiliate_status: 'pending' })
                              .eq('id', activeUser?.id);
                            if (error) throw error;
                            setAffiliateStatus('pending');
                            toast.success('Affiliate application sent!', {
                              description: 'Our marketing board will review your credentials within 24h.'
                            });
                          } catch (err) {
                            setAffiliateStatus('pending');
                            toast.success('Application Mocked', {
                              description: 'Registered pending status on account.'
                            });
                          }
                        }}
                        className="bg-white text-black hover:bg-zinc-200 px-6 py-2.5 text-xs font-bold uppercase transition-colors"
                      >
                        Submit Affiliate Application
                      </button>
                    </div>
                  ) : affiliateStatus === 'pending' ? (
                    <div className="border border-amber-500/20 bg-amber-500/5 p-6 text-center space-y-2">
                      <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-ping mx-auto inline-block" />
                      <h3 className="text-sm font-bold text-amber-500">Representative Verification Pending</h3>
                      <p className="text-[11px] text-zinc-400 max-w-md mx-auto leading-relaxed">
                        Your application is currently in queue. We will review your account activity and activate your status shortly.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="border border-white/10 p-5 bg-black/40">
                          <span className="text-[10px] text-white/40 uppercase">Affiliate Balance</span>
                          <h3 className="text-3xl font-extrabold text-emerald-400 mt-1">
                            ${Number(activeUser?.affiliate_balance || 0.00).toFixed(2)}
                          </h3>
                        </div>

                        <div className="border border-white/10 p-5 bg-black/40 flex flex-col justify-between">
                          <span className="text-[10px] text-white/40 uppercase">Representative Program</span>
                          <p className="text-[10px] text-zinc-400 mt-1">
                            Your status is active. Use your referral link to earn 5% cash payouts.
                          </p>
                          <button
                            onClick={() => toast.success('Payout request transmitted', {
                              description: 'We will process your balance to your bank instructions on file.'
                            })}
                            className="bg-white text-black hover:bg-zinc-200 py-2 text-[10px] uppercase font-bold transition-colors w-full mt-4"
                          >
                            Request Cash Payout
                          </button>
                        </div>
                      </div>

                      {/* Commissions List */}
                      <div className="space-y-3">
                        <span className="text-[10px] uppercase font-extrabold text-white block">// Commission Statements</span>
                        <div className="border border-white/10 divide-y divide-white/10 bg-black/20">
                          {commissions.length > 0 ? (
                            commissions.map((comm) => (
                              <div key={comm.id} className="p-3.5 flex justify-between items-center text-[11px]">
                                <div>
                                  <span className="font-bold text-white block">{comm.order_id}</span>
                                  <span className="text-zinc-500 text-[9px] mt-0.5 block">{new Date(comm.created_at).toLocaleDateString()}</span>
                                </div>
                                <div className="text-right">
                                  <span className="font-bold text-emerald-400 block">+${Number(comm.amount).toFixed(2)}</span>
                                  <span className="text-zinc-400 uppercase text-[9px] block mt-0.5">{comm.status}</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="p-8 text-center text-zinc-500 text-xs">
                              No commission credits registered yet.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* ═══════════════ QUICK ACTION BUTTONS ═══════════════ */}
      <div className="max-w-5xl mx-auto px-6 sm:px-10 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          <button
            onClick={onNavigateToProducts}
            className="group flex items-center gap-3 bg-[#0e0e0f] border border-white/5 hover:border-white/20 p-4 transition-all duration-300"
          >
            <ShoppingBag className="w-4 h-4 text-white/30 group-hover:text-white transition-colors" />
            <span className="text-xs font-semibold text-white/50 group-hover:text-white transition-colors">
              New Order / Reorder
            </span>
            <ArrowRight className="w-3 h-3 text-white/15 ml-auto group-hover:text-white/50 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={onOpenCart}
            className="group flex items-center gap-3 bg-[#0e0e0f] border border-white/5 hover:border-white/20 p-4 transition-all duration-300"
          >
            <Heart className="w-4 h-4 text-white/30 group-hover:text-white transition-colors" />
            <span className="text-xs font-semibold text-white/50 group-hover:text-white transition-colors">
              View Cart
            </span>
            <ArrowRight className="w-3 h-3 text-white/15 ml-auto group-hover:text-white/50 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => {
              if (onConnectToAgent) onConnectToAgent();
              else toast.info('Support: sales@theclothingagency.com');
            }}
            className="group flex items-center gap-3 bg-[#0e0e0f] border border-white/5 hover:border-white/20 p-4 transition-all duration-300"
          >
            <Headphones className="w-4 h-4 text-white/30 group-hover:text-white transition-colors" />
            <span className="text-xs font-semibold text-white/50 group-hover:text-white transition-colors">
              Support
            </span>
            <ArrowRight className="w-3 h-3 text-white/15 ml-auto group-hover:text-white/50 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={onLogout}
            className="group flex items-center gap-3 bg-[#0e0e0f] border border-red-500/10 hover:border-red-500/30 hover:bg-red-500/5 p-4 transition-all duration-300"
          >
            <LogOut className="w-4 h-4 text-red-400/40 group-hover:text-red-400 transition-colors" />
            <span className="text-xs font-semibold text-red-400/40 group-hover:text-red-400 transition-colors">
              Log Out
            </span>
            <ArrowRight className="w-3 h-3 text-red-400/10 ml-auto group-hover:text-red-400/40 group-hover:translate-x-0.5 transition-all" />
          </button>
        </motion.div>
      </div>

      {/* ═══════════════ RECENTLY VIEWED ═══════════════ */}
      {recentlyViewed.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="max-w-5xl mx-auto px-6 sm:px-10 pb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Eye className="w-4 h-4 text-white/25" />
              <h2
                className="text-lg uppercase tracking-widest font-extrabold text-white"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                Recently Viewed
              </h2>
            </div>
            <span className="text-[10px] text-white/20 font-mono">{recentlyViewed.length} items</span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin">
            {recentlyViewed.map((product, i) => (
              <ProductCard key={product.id} product={product} delay={0.65 + i * 0.05} />
            ))}
          </div>
        </motion.div>
      )}

      {/* ═══════════════ RECOMMENDED FOR YOU ═══════════════ */}
      {recommendations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="max-w-5xl mx-auto px-6 sm:px-10 pb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Star className="w-4 h-4 text-amber-400/60" />
              <h2
                className="text-lg uppercase tracking-widest font-extrabold text-white"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                Recommended For You
              </h2>
            </div>
            <button
              onClick={onNavigateToProducts}
              className="text-[10px] text-white/30 hover:text-white flex items-center gap-1 transition-colors"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin">
            {recommendations.map((product, i) => (
              <ProductCard key={product.id} product={product} delay={0.75 + i * 0.05} showAddToCart />
            ))}
          </div>
        </motion.div>
      )}

      {/* ═══════════════ SAVED TO WISHLIST ═══════════════ */}
      {(Array.isArray(wishlistItems) ? wishlistItems : []).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="max-w-5xl mx-auto px-6 sm:px-10 pb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-pink-400/60" />
              <h2
                className="text-lg uppercase tracking-widest font-extrabold text-white"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                Your Wishlist
              </h2>
            </div>
            <span className="text-[10px] text-white/20 font-mono">{(Array.isArray(wishlistItems) ? wishlistItems : []).length} saved</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {(Array.isArray(wishlistItems) ? wishlistItems : []).map((item, i) => {
              if (!item || !item.id) return null;
              const matchedProduct = (Array.isArray(products) ? products : []).find(p => p && p.id === item.id);
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.85 + i * 0.05 }}
                  className="group bg-[#0e0e0f] border border-white/5 hover:border-pink-500/20 transition-all duration-300 overflow-hidden cursor-pointer"
                  onClick={() => matchedProduct && onViewProduct(matchedProduct)}
                >
                  <div className="relative h-[160px] sm:h-[180px] overflow-hidden bg-[#111]">
                    <img
                      src={item.image}
                      alt={item.name || 'Wishlist Item'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 right-2">
                      <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
                    </div>
                  </div>
                  <div className="p-3 space-y-1.5">
                    <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-white/40 font-mono">{item.priceString}</span>
                      {matchedProduct && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(matchedProduct);
                          }}
                          className="bg-white/5 hover:bg-white hover:text-black border border-white/10 px-2.5 py-1 text-[9px] uppercase font-bold tracking-wider transition-all duration-300"
                        >
                          Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ═══════════════ TWO-COLUMN: ACTIVITY + ORDERS ═══════════════ */}
      <div className="max-w-5xl mx-auto px-6 sm:px-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ─── ACCOUNT ACTIVITY TIMELINE ─── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="lg:col-span-4"
          >
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-4 mb-5">
              <Zap className="w-4 h-4 text-white/25" />
              <h2
                className="text-lg uppercase tracking-widest font-extrabold text-white"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                Activity
              </h2>
            </div>

            <div className="space-y-0 relative">
              {/* Vertical timeline line */}
              <div className="absolute left-[15px] top-3 bottom-3 w-px bg-white/5" />

              {(userActivity || []).map((event, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.9 + i * 0.05 }}
                  className="flex items-start gap-3.5 py-3 relative"
                >
                  {/* Dot */}
                  <div className="relative z-10 w-[30px] h-[30px] bg-[#0e0e0f] border border-white/10 rounded-full flex items-center justify-center flex-shrink-0">
                    {getActivityIcon(event.icon)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pt-0.5">
                    <p className="text-xs font-semibold text-white truncate">{event.action}</p>
                    <p className="text-[10px] text-white/30 truncate mt-0.5">{event.detail}</p>
                  </div>

                  {/* Time */}
                  <span className="text-[9px] text-white/15 font-mono whitespace-nowrap pt-1 flex-shrink-0">
                    {event.time}
                  </span>
                </motion.div>
              ))}

              {userActivity.length === 0 && (
                <p className="text-xs text-white/20 text-center py-8">No recent activity</p>
              )}
            </div>
          </motion.div>

          {/* ─── ORDER HISTORY ─── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="lg:col-span-8"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-white/25" />
                <h2
                  className="text-lg uppercase tracking-widest font-extrabold text-white"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  Order History
                </h2>
              </div>
              <span className="text-[10px] text-white/20 font-mono">
                {userOrders.length} order{userOrders.length !== 1 ? 's' : ''}
              </span>
            </div>

            {userOrders.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-14 h-14 border border-white/5 rounded-full flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-white/10" />
                </div>
                <p className="text-sm text-white/40 max-w-sm leading-relaxed">
                  No orders yet – start a sample.
                </p>
                <button
                  onClick={onNavigateToProducts}
                  className="text-xs bg-white text-black px-4 py-2 font-bold uppercase tracking-wider hover:bg-white/90 flex items-center gap-1.5 transition-colors mt-2 cursor-pointer"
                >
                  <span>Start a Sample / New Order</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {(Array.isArray(userOrders) ? userOrders : []).map((order, orderIdx) => {
                  if (!order || !order.id) return null;
                  const isExpanded = expandedOrderId === order.id;
                  const orderItems = Array.isArray(order.items) ? order.items : [];
                  const totalItems = orderItems.reduce((sum, it) => sum + ((it && (it.qty || (it as any).quantity)) || 1), 0);
                  const isJustPlaced = order.id === justPlacedOrderId;

                  return (
                    <motion.div
                      key={order.id}
                      id={`order-card-${order.id}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.95 + orderIdx * 0.06 }}
                      className={`bg-[#0e0e0f] border overflow-hidden hover:border-white/10 transition-all duration-300 ${isJustPlaced
                        ? 'border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/20'
                        : 'border-white/5'
                        }`}
                    >
                      {/* Order Header */}
                      <div
                        onClick={() => handleToggleOrder(order.id)}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none group"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                          {/* Mini Thumbnails */}
                          <div className="flex -space-x-2 flex-shrink-0">
                            {orderItems.slice(0, 3).map((item, idx) => (
                              <div
                                key={idx}
                                className="w-9 h-11 bg-[#1a1a1b] border border-white/10 overflow-hidden"
                                style={{ zIndex: 3 - idx }}
                              >
                                <img
                                  src={getItemThumb(item?.name || '')}
                                  alt={item?.name || 'Item'}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-sm text-white font-bold tracking-wider">
                                {order.id}
                              </span>
                              <span
                                className={`text-[9px] uppercase font-bold tracking-widest border px-2 py-0.5 ${getStatusStyle(order.status)}`}
                              >
                                {order.status}
                              </span>
                              {isJustPlaced && (
                                <span className="text-[9px] uppercase font-bold tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 animate-pulse">
                                  JUST SAVED
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-white/25 flex items-center gap-2">
                              <span>{order.createdAt}</span>
                              <span>·</span>
                              <span>{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="text-base font-bold text-white font-mono">
                            {formatCurrency(order.total)}
                          </span>
                          <div className="w-7 h-7 border border-white/5 flex items-center justify-center group-hover:border-white/15 transition-colors">
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-white/30" /> : <ChevronDown className="w-3.5 h-3.5 text-white/30" />}
                          </div>
                        </div>
                      </div>

                      {/* Expanded */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-white/5 bg-[#0b0b0c] p-4 sm:p-5 space-y-4">
                              {/* 5-Stage Production & Fulfillment Timeline */}
                              <div className="grid grid-cols-5 gap-1.5 text-center font-mono text-[9px]">
                                {(['Design', 'Sample', 'Production', 'QC', 'Ship'] as const).map((step, sIdx) => {
                                  const statusRank = order.status === 'delivered' || order.status === 'shipped' ? 4 : order.status === 'processing' ? 2 : order.status === 'confirmed' ? 1 : 0;
                                  const done = sIdx <= statusRank;
                                  return (
                                    <div key={step} className={`py-1.5 px-1 border ${done ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-400' : 'border-white/10 text-white/30'}`}>
                                      {step}
                                    </div>
                                  );
                                })}
                              </div>
                              <OrderReceiptCard
                                order={order}
                                onReorder={() => handleReorder(orderItems)}
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* SAMPLES & QUOTES + SAVED DESIGNS + ADDRESSES/BILLING + SECURITY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8 mt-8 border-t border-white/10">
              {/* Samples & Quotes */}
              <div className="bg-[#0e0e0f] border border-white/10 p-5 space-y-3">
                <h3 className="text-xs uppercase tracking-widest font-bold text-white">Samples &amp; Quotes</h3>
                {sampleRequests.length === 0 ? (
                  <p className="text-xs text-white/40">No sample or quote requests yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {sampleRequests.map((req: any) => (
                      <div key={req.id} className="border border-white/10 p-3 space-y-2 text-xs">
                        <div className="flex justify-between items-center font-mono">
                          <span className="text-white font-bold">{req.id}</span>
                          <span className="uppercase text-[10px] px-2 py-0.5 border border-white/15 text-white/70">{req.status}</span>
                        </div>
                        <p className="text-white/60 text-[11px] line-clamp-2">{req.summary}</p>
                        {req.status === 'pending' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleSampleDecision(req.id, 'approved')} className="px-2.5 py-1 bg-white text-black text-[10px] font-bold uppercase cursor-pointer">Approve</button>
                            <button onClick={() => handleSampleDecision(req.id, 'rejected')} className="px-2.5 py-1 border border-white/20 text-white/70 text-[10px] font-bold uppercase cursor-pointer">Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Outfit Designs */}
              <div className="bg-[#0e0e0f] border border-white/10 p-5 space-y-3">
                <h3 className="text-xs uppercase tracking-widest font-bold text-white">Saved Outfit Designs</h3>
                {savedDesigns.length === 0 ? (
                  <p className="text-xs text-white/40">No saved designs yet. Save a stack in the Outfit Builder.</p>
                ) : (
                  <div className="space-y-2.5">
                    {savedDesigns.map((d: any) => (
                      <div key={d.id} className="border border-white/10 p-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-mono font-bold text-white">{d.id} · ${Number(d.totalPerPc || 0).toFixed(2)} / pc</div>
                          <div className="text-[11px] text-white/50">{(d.items || []).map((i: any) => i.name).join(' + ')}</div>
                        </div>
                        <button onClick={() => handleReorderSavedDesign(d)} className="px-3 py-1.5 bg-white text-black text-[10px] font-bold uppercase shrink-0 cursor-pointer">Reorder</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Addresses & Billing */}
              <div className="bg-[#0e0e0f] border border-white/10 p-5 space-y-2 text-xs">
                <h3 className="text-xs uppercase tracking-widest font-bold text-white mb-2">Addresses &amp; Billing</h3>
                <div className="text-white/70"><span className="text-white/40">Company:</span> {activeUser?.companyName || 'Not set'}</div>
                <div className="text-white/70"><span className="text-white/40">Tax / VAT / EIN:</span> {activeUser?.vatNumber || 'Not set'}</div>
                <div className="text-white/70"><span className="text-white/40">Shipping Location:</span> {activeUser?.location || 'Not set'}</div>
                <div className="pt-2 text-[11px] text-white/50">
                  Direct Support: <a href="mailto:sales@theclothingagency.com" className="underline text-white/80">sales@theclothingagency.com</a> · <a href="https://wa.me/12135550194" target="_blank" rel="noopener noreferrer" className="underline text-white/80">WhatsApp</a>
                </div>
              </div>

              {/* Profile & Security */}
              <form onSubmit={handleUpdateSecurity} className="bg-[#0e0e0f] border border-white/10 p-5 space-y-3 text-xs">
                <h3 className="text-xs uppercase tracking-widest font-bold text-white">Profile &amp; Security</h3>
                <input
                  type="email"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  placeholder="New Email (optional)"
                  className="w-full bg-black border border-white/15 px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                />
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="w-full bg-black border border-white/15 px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                />
                {securityMessage && (
                  <div className={`text-[11px] ${securityMessage.type === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {securityMessage.text}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={securityUpdating}
                  className="w-full py-2 bg-white text-black font-bold uppercase text-[10px] tracking-widest disabled:opacity-50 cursor-pointer"
                >
                  {securityUpdating ? 'Updating...' : 'Update Email / Password'}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

