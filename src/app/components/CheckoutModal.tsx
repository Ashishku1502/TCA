import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, CreditCard, Sparkles, CheckCircle, Percent, AlertCircle, Package, MapPin, Mail, User, Copy, ArrowRight, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { CartItem, PromoCode, StoreSettings, Customer } from '../types';
import { supabase } from '../lib/supabase';
import { generateInvoicePDF } from '../utils/pdf';
import { OrderReceiptCard } from './OrderReceiptCard';
import confetti from 'canvas-confetti';
import { CATALOG_PRODUCTS } from '../data/products';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  promoCodes: PromoCode[];
  storeSettings: StoreSettings;
  onSuccess: (orderId?: string) => void;
  onCheckoutSuccess?: (order: { id: string; name: string; email: string; total: number; date: string; itemsCount: number }) => void;
  activeUser?: Customer | null;
}

interface OrderDetails {
  id: string;
  name: string;
  email: string;
  address: string;
  total: number;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  date: string;
  time: string;
  items: CartItem[];
  itemsCount: number;
  promoCode?: string;
  poNumber?: string;
}

const MOCK_ADDRESSES = [
  '742 Evergreens Dr, Los Angeles, CA 90012, USA',
  '18 Brutalist Way, London, EC1A 1BB, UK',
  'Level 40, 1 Bligh St, Sydney, NSW 2000, Australia',
  '4-1-1 Omotesando, Shibuya-ku, Tokyo 150-0001, Japan',
  '12 Rue de la Mode, 75001 Paris, France',
  'Hauptstrasse 45, 10115 Berlin, Germany',
  'Corso di Porta Romana 12, 20122 Milan, Italy',
];

export function CheckoutModal({ isOpen, onClose, items, promoCodes, storeSettings, onSuccess, onCheckoutSuccess, activeUser }: CheckoutModalProps) {
  // Form fields
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [checkoutStep, setCheckoutStep] = useState<'form' | 'gateway_info'>('form');

  // Address suggestions
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleAddressChange = (val: string) => {
    setAddress(val);
    if (val.trim().length >= 2) {
      const filtered = MOCK_ADDRESSES.filter(addr => 
        addr.toLowerCase().includes(val.toLowerCase())
      );
      setAddressSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (addr: string) => {
    setAddress(addr);
    setShowSuggestions(false);
  };

  // Credit Card fields (Stripe split-flow for samples)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const totalQty = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const isSampleOrder = false; // B2B manual payment forced for all orders.

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState('');

  // Flow states
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [pendingOrderDetails, setPendingOrderDetails] = useState<OrderDetails | null>(null);
  const [showPostPurchaseUpsell, setShowPostPurchaseUpsell] = useState(false);

  const upsellProduct = useMemo(() => {
    const cartIds = new Set(items.map(item => item.productId));
    return CATALOG_PRODUCTS.find(p => !cartIds.has(p.id)) || CATALOG_PRODUCTS[0];
  }, [items]);

  // Sync user details on modal load
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setEmail(data.user.email || '');
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (profile) {
          setName(profile.name || '');
          setAddress(profile.shipping_address || '');
        }
      }
    };
    if (isOpen) {
      fetchUser();
    }
  }, [isOpen]);

  // Telemetry: track/upsert session cart state to abandoned_checkouts
  useEffect(() => {
    const trackCheckoutTelemetry = async () => {
      if (!isOpen || !email.trim() || !items || items.length === 0) return;

      let sessionId = localStorage.getItem('tca_funnel_session_id');
      if (!sessionId) {
        sessionId = `sess-${Math.floor(100000 + Math.random() * 900000)}`;
        localStorage.setItem('tca_funnel_session_id', sessionId);
      }

      try {
        const cartTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const cartItemsJson = items.map(item => ({
          productId: item.productId || item.id || '',
          name: item.name,
          qty: item.quantity,
          price: item.price,
          size: item.size,
          color: item.color,
          image: item.image || ''
        }));

        await supabase
          .from('abandoned_checkouts')
          .upsert({
            session_id: sessionId,
            email: email.trim(),
            cart_total: cartTotal,
            items: cartItemsJson,
            status: 'pending',
            updated_at: new Date().toISOString()
          }, { onConflict: 'session_id' });
      } catch (err) {
        console.warn('Failed to record checkout telemetry to database:', err);
      }
    };

    const timer = setTimeout(() => {
      trackCheckoutTelemetry();
    }, 1500);

    return () => clearTimeout(timer);
  }, [isOpen, email, items]);

  // --- Calculations ---
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [items]);

  const promoDiscount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.type === 'percentage') {
      return Math.round(subtotal * (appliedPromo.value / 100));
    }
    if (appliedPromo.type === 'flat') {
      return Math.min(subtotal, appliedPromo.value);
    }
    return 0;
  }, [appliedPromo, subtotal]);

  const wholesaleDiscountAmount = useMemo(() => {
    if (activeUser?.wholesaleStatus === 'approved' && activeUser?.wholesaleDiscount) {
      return Math.round(subtotal * (activeUser.wholesaleDiscount / 100));
    }
    return 0;
  }, [activeUser, subtotal]);

  const discount = useMemo(() => {
    if (wholesaleDiscountAmount > 0) {
      return wholesaleDiscountAmount; // Wholesale trade discount does not stack with promo coupons
    }
    return Math.min(subtotal, promoDiscount);
  }, [promoDiscount, wholesaleDiscountAmount, subtotal]);

  const shippingCost = useMemo(() => {
    if (!address) return 0;
    const addr = address.toLowerCase();
    let matchedZone = storeSettings.shippingZones?.[3] || { rate: 60, freeAbove: 1000 }; // Default: Rest of World
    
    if (addr.includes('united states') || addr.includes('usa') || addr.includes('canada') || addr.includes('america') || addr.includes('us')) {
      matchedZone = storeSettings.shippingZones?.[0] || { rate: 25, freeAbove: 500 };
    } else if (addr.includes('europe') || addr.includes('uk') || addr.includes('germany') || addr.includes('france') || addr.includes('italy')) {
      matchedZone = storeSettings.shippingZones?.[1] || { rate: 30, freeAbove: 500 };
    } else if (addr.includes('asia') || addr.includes('japan') || addr.includes('china') || addr.includes('pacific') || addr.includes('australia')) {
      matchedZone = storeSettings.shippingZones?.[2] || { rate: 45, freeAbove: 750 };
    }
    
    if (appliedPromo?.type === 'free_shipping') return 0;
    if (subtotal >= matchedZone.freeAbove) return 0;
    return matchedZone.rate;
  }, [address, subtotal, storeSettings, appliedPromo]);

  const taxAmount = useMemo(() => {
    const taxableBase = Math.max(0, subtotal - discount);
    return Math.round(taxableBase * ((storeSettings.taxRate || 0) / 100));
  }, [subtotal, discount, storeSettings]);

  const total = useMemo(() => {
    return Math.max(0, subtotal - discount + taxAmount + shippingCost);
  }, [subtotal, discount, taxAmount, shippingCost]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // --- Promo Handlers ---
  const handleApplyPromo = () => {
    const code = promoInput.toUpperCase().trim();
    if (!code) return;

    if (activeUser?.wholesaleStatus === 'approved') {
      setPromoError('Promo codes cannot be combined with B2B wholesale trade discounts.');
      setAppliedPromo(null);
      return;
    }

    const matched = promoCodes.find(p => p.code === code && p.isActive);
    if (!matched) {
      setPromoError('This code is not valid');
      setAppliedPromo(null);
      return;
    }

    if (subtotal < matched.minOrder) {
      setPromoError(`Minimum order of ${formatCurrency(matched.minOrder)} required`);
      setAppliedPromo(null);
      return;
    }

    setPromoError('');
    setAppliedPromo(matched);

    confetti({
      particleCount: 50,
      spread: 40,
      colors: ['#ffffff', '#a3a39e'],
    });

    toast.success('Promo Applied!', {
      description: matched.type === 'percentage'
        ? `${matched.value}% discount applied`
        : `$${matched.value} off applied`,
      style: { fontFamily: "'Outfit', sans-serif" }
    });
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  };



  // --- Order Dispatch & Brevo Email Hooks ---
  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !name || !address || !phone) {
      toast.error('Please fill in all fields', {
        description: 'We need your name, email, phone number and shipping address to process the checkout.',
        style: { fontFamily: "'Outfit', sans-serif" },
      });
      return;
    }

    if (isSampleOrder) {
      if (!cardNumber || !cardExpiry || !cardCvc) {
        toast.error('Payment Details Incomplete', {
          description: 'Please enter your credit card number, expiration date, and CVC security code to checkout sample.',
          style: { fontFamily: "'Outfit', sans-serif" }
        });
        return;
      }
      // Bypasses manual wire timeline, places order instantly
      await executeOrderPlacement();
    } else {
      if (activeUser?.wholesaleStatus === 'approved') {
        const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
        const limit = storeSettings.wholesaleQuantityLimit || 50;
        if (totalQty < limit) {
          toast.error('MINIMUM ORDER QUANTITY NOT MET', {
            description: `B2B wholesale accounts require a minimum checkout volume of ${limit} items (Current cart total: ${totalQty}).`,
            style: { fontFamily: "'Outfit', sans-serif" }
          });
          return;
        }
      }
      setCheckoutStep('gateway_info');
    }
  };

  const executeOrderPlacement = async () => {
    setIsProcessing(true);

    try {
      const orderId = `TCA-${Math.floor(100000 + Math.random() * 900000)}`;
      const now = new Date();
      const itemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

      // 1. Live database inventory checks & atomic reservations via database stored procedure (RPC)
      for (const item of items) {
        const { data: isReserved, error: rpcError } = await supabase.rpc('place_order_decrement_stock', {
          product_id: item.productId,
          qty: item.quantity
        });

        if (rpcError) {
          throw new Error(`Inventory reservation failed for "${item.name}": ${rpcError.message}`);
        } else if (!isReserved) {
          throw new Error(`ALLOCATION SCHEDULER BLOCK: Insufficient inventory for "${item.name}". Please review your cart volumes.`);
        }
      }

      // 2. Retrieve session to check if authenticated and extract user_id
      const { data: { session } } = await supabase.auth.getSession();
      const currentUserId = session?.user?.id || null;

      const order: OrderDetails & { customerPhone: string } = {
        id: orderId,
        name,
        email,
        address,
        total,
        subtotal,
        discount,
        shipping: shippingCost,
        tax: taxAmount,
        date: now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        items,
        itemsCount,
        promoCode: appliedPromo?.code,
        poNumber: poNumber.trim() || undefined,
        customerPhone: phone
      };

      // 3. Log order to Supabase (includes customer_phone and user_id)
      const { error: dbError } = await supabase.from('orders').insert({
        id: orderId,
        user_id: currentUserId,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        items: items.map(item => ({
          name: item.name,
          size: item.size,
          color: item.color,
          qty: item.quantity,
          price: item.price
        })),
        subtotal,
        discount,
        shipping: shippingCost,
        tax: taxAmount,
        total,
        status: isSampleOrder ? 'confirmed' : 'pending_payment',
        shipping_address: address
      });

      if (dbError) {
        throw new Error(`Database transaction error: ${dbError.message}`);
      }

      // Telemetry: mark checkout session as completed
      try {
        let sessionId = localStorage.getItem('tca_funnel_session_id');
        if (sessionId) {
          await supabase
            .from('abandoned_checkouts')
            .update({ status: 'completed', updated_at: new Date().toISOString() })
            .eq('session_id', sessionId);
        }
      } catch (e) {
        console.warn('Failed to update abandoned checkout status to completed:', e);
      }

      // Update shipping address on profile if authenticated
      if (session?.user) {
        await supabase
          .from('profiles')
          .update({ shipping_address: address })
          .eq('id', session.user.id);
      }

      // Update promo code usage count if applicable using secure database RPC
      if (appliedPromo) {
        await supabase.rpc('increment_promo_uses', { promo_code: appliedPromo.code });
      }

      // 2. Fetch QR code image as base64 and generate PDF Invoice client-side
      const qrData = `Order ID: ${orderId}\nTotal: $${total}\nBeneficiary: TCA Blanks Operations\nBank: BRUTALIST GLOBAL BANK AG\nIBAN: DE89 5003 0400 9982 1209 88\nBIC/SWIFT Code: BRUTDEFFXXX\nWire Reference Memo: ${orderId}`;
      let qrCodeBase64 = '';
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const qrResponse = await fetch(
          `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`,
          { signal: controller.signal }
        );
        clearTimeout(timeoutId);
        if (qrResponse.ok) {
          const blob = await qrResponse.blob();
          qrCodeBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        }
      } catch (qrErr) {
        console.warn("Failed to retrieve QR code image for invoice PDF:", qrErr);
      }

      const pdfDoc = generateInvoicePDF(order, qrCodeBase64);
      pdfDoc.save(`${orderId}_invoice.pdf`);
      
      const pdfBase64 = pdfDoc.output('datauristring').split(',')[1];

      // 3. Dispatch Transactional Email via secure server-side Supabase Edge Function
      try {
        const payload = {
          orderId,
          email: order.email,
          name: order.name,
          customerPhone: phone,
          total: order.total,
          subtotal: order.subtotal,
          discount: order.discount,
          shipping: order.shipping,
          tax: order.tax,
          itemsCount: order.itemsCount,
          date: order.date,
          pdfBase64
        };

        const { data: edgeData, error: edgeError } = await supabase.functions.invoke('send-invoice', {
          body: payload
        });

        if (edgeError) {
          throw edgeError; // Route to catch block
        } else {
          console.log('Secure serverless email relay dispatch successful:', edgeData);
        }
      } catch (edgeErr: any) {
        console.warn('[TCA SMTP RELAY WARNING] Secure serverless email function failed:', edgeErr.message || edgeErr);
      }

      // Dispatch Post-Purchase Thank You Email
      try {
        const { error: postErr } = await supabase.functions.invoke('send-invoice', {
          body: {
            type: 'post_purchase_thanks',
            orderId,
            email: order.email,
            name: order.name
          }
        });
        if (postErr) {
          console.warn('Post-purchase thank you email trigger error:', postErr);
        } else {
          console.log('post_purchase_thanks email dispatched securely.');
        }
      } catch (postErr) {
        console.warn('Failed to dispatch post-purchase thank you email:', postErr);
      }

      if (isSampleOrder) {
        try {
          const { data: stripeData, error: stripeErr } = await supabase.functions.invoke('create-checkout-session', {
            body: {
              orderId,
              items,
              customerEmail: order.email,
              successUrl: `${window.location.origin}/profile?payment=success&order=${encodeURIComponent(orderId)}`,
              cancelUrl: `${window.location.origin}/cart?payment=cancelled`
            }
          });
          if (!stripeErr && stripeData?.url) {
            setIsProcessing(false);
            window.location.href = stripeData.url;
            return;
          }
        } catch (stripeInvokeErr) {
          console.warn('Stripe Checkout Session Edge Function unavailable, using direct confirmation:', stripeInvokeErr);
        }
      }

      setIsProcessing(false);
      setPendingOrderDetails(order);
      setShowPostPurchaseUpsell(true);

      confetti({
        particleCount: 200,
        spread: 100,
        origin: { y: 0.55 },
        colors: ['#ffffff', '#10b981', '#a3a39e', '#000000'],
      });

      toast.success('Order placed successfully!', {
        description: `B2B invoice generated and downloaded.`,
        style: { fontFamily: "'Outfit', sans-serif" },
      });

      if (onCheckoutSuccess) {
        onCheckoutSuccess({
          id: orderId,
          name,
          email,
          total,
          date: now.toLocaleDateString(),
          itemsCount,
        });
      }
    } catch (err: any) {
      setIsProcessing(false);
      toast.error('DATABASE TRANSACTION ERROR', {
        description: err.message || 'Verification of checkouts ledger failed.',
        style: { fontFamily: "'Outfit', sans-serif" }
      });
    }
  };

  const handleDone = () => {
    const savedOrderId = orderDetails?.id;
    setOrderDetails(null);
    setEmail('');
    setName('');
    setPhone('');
    setAddress('');
    setPromoInput('');
    setAppliedPromo(null);
    setPromoError('');
    setCheckoutStep('form');
    onSuccess(savedOrderId);
  };

  const handleCopyOrderId = () => {
    if (orderDetails) {
      navigator.clipboard.writeText(orderDetails.id);
      toast.success('Order ID copied!', { style: { fontFamily: "'Outfit', sans-serif" } });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!isProcessing && !orderDetails ? onClose : undefined}
            className="fixed inset-0 bg-black/80 backdrop-blur-lg z-0"
          />

          {/* ─────────────────── PROCESSING OVERLAY ─────────────────── */}
          <AnimatePresence>
            {isProcessing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[300] flex flex-col items-center justify-center bg-black/95 backdrop-blur-xl"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="flex flex-col items-center text-center space-y-8 max-w-sm px-6"
                >
                  {/* Animated Spinner */}
                  <div className="relative w-20 h-20">
                    <div className="absolute inset-0 border-2 border-white/5 rounded-full" />
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                      className="absolute inset-0 border-2 border-t-white border-r-transparent border-b-transparent border-l-transparent rounded-full"
                    />
                    <motion.div
                      animate={{ rotate: -360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                      className="absolute inset-[6px] border border-t-transparent border-r-white/30 border-b-transparent border-l-transparent rounded-full"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-white/40" />
                    </div>
                  </div>

                  {/* Processing Text */}
                  <div className="space-y-3">
                    <h4
                      className="text-xl uppercase tracking-[0.2em] font-bold text-white"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      Generating Invoice
                    </h4>
                    <p
                      className="text-sm text-white/40 leading-relaxed"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      Compiling tax documents and generating B2B invoice records...
                    </p>
                  </div>

                  {/* Progress Dots */}
                  <div className="flex items-center gap-2">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.1, 0.8] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
                        className="w-2 h-2 bg-white rounded-full"
                      />
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ─────────────────── ONE-CLICK POST-PURCHASE UPSELL MODAL ─────────────────── */}
          <AnimatePresence>
            {showPostPurchaseUpsell && pendingOrderDetails && upsellProduct && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="w-full max-w-md bg-[#0a0a0a] border border-white/10 p-6 z-[250] shadow-2xl relative text-left font-mono"
              >
                <div className="absolute top-4 right-4 bg-emerald-500 text-black px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider rounded">
                  one-time offer
                </div>
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] uppercase tracking-[0.25em] text-emerald-400 font-bold block">// Order Confirmed!</span>
                    <h3 className="text-xl uppercase font-extrabold text-white mt-1">Wait! Complete the Look?</h3>
                    <p className="text-[10px] text-zinc-400 mt-2 leading-relaxed">
                      Add a premium heavyweight bestseller to your order with a single click at an exclusive <span className="text-emerald-400 font-bold">20% discount</span>. No extra shipping fees.
                    </p>
                  </div>

                  <div className="border border-white/15 p-4 bg-white/5 flex gap-4 items-center rounded-xl">
                    <div className="w-16 h-20 bg-zinc-900 border border-white/10 overflow-hidden flex-shrink-0 rounded">
                      <img src={upsellProduct.image} alt={upsellProduct.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs uppercase font-extrabold truncate text-white">{upsellProduct.name}</h4>
                      <p className="text-[9px] text-zinc-400 mt-0.5 uppercase">Shade: Standard / Size: M</p>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-[10px] line-through text-zinc-500">{upsellProduct.priceString}</span>
                        <span className="text-xs font-extrabold text-emerald-400">
                          ${Math.round(upsellProduct.price * 0.8)} USD
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      onClick={async () => {
                        const discountedPrice = Math.round(upsellProduct.price * 0.8);
                        const newItem: CartItem = {
                          id: `${upsellProduct.id}-standard-m`,
                          productId: upsellProduct.id,
                          name: `${upsellProduct.name} (Exclusive Add-on)`,
                          price: discountedPrice,
                          priceString: `$${discountedPrice}.00 USD`,
                          color: 'Standard',
                          size: 'M',
                          quantity: 1,
                          image: upsellProduct.image,
                        };

                        const updatedItems = [...pendingOrderDetails.items, newItem];
                        const updatedSubtotal = pendingOrderDetails.subtotal + discountedPrice;
                        const updatedTotal = pendingOrderDetails.total + discountedPrice;
                        const updatedItemsCount = pendingOrderDetails.itemsCount + 1;

                        const updatedOrder: OrderDetails = {
                          ...pendingOrderDetails,
                          items: updatedItems,
                          subtotal: updatedSubtotal,
                          total: updatedTotal,
                          itemsCount: updatedItemsCount,
                        };

                        try {
                          await supabase
                            .from('orders')
                            .update({
                              items: updatedItems.map(item => ({
                                name: item.name,
                                size: item.size,
                                color: item.color,
                                qty: item.quantity,
                                price: item.price
                              })),
                              subtotal: updatedSubtotal,
                              total: updatedTotal,
                            })
                            .eq('id', pendingOrderDetails.id);
                        } catch (err) {
                          console.warn('Failed to update order with upsell item on database:', err);
                        }

                        toast.success('Upsell added successfully!', {
                          description: `${upsellProduct.name} has been added to your order.`
                        });

                        setOrderDetails(updatedOrder);
                        setShowPostPurchaseUpsell(false);
                      }}
                      className="w-full bg-[#34c759] text-white border border-[#34c759] py-3 text-xs font-extrabold uppercase tracking-widest hover:bg-[#39d763] transition-colors text-center cursor-pointer"
                    >
                      Add to order (one-click)
                    </button>
                    <button
                      onClick={() => {
                        setOrderDetails(pendingOrderDetails);
                        setShowPostPurchaseUpsell(false);
                        toast.info('Order processed without add-ons.');
                      }}
                      className="w-full bg-transparent border border-white/10 hover:border-white/30 text-zinc-400 hover:text-white py-3 text-[10px] uppercase font-bold tracking-widest transition-colors text-center cursor-pointer"
                    >
                      no thanks, show my invoice
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ─────────────────── THANK YOU / ORDER DETAILS ─────────────────── */}
          <AnimatePresence>
            {orderDetails && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="w-full max-w-[960px]"
              >
                <OrderReceiptCard 
                  order={orderDetails} 
                  showActions={true} 
                  isSuccessHeader={true} 
                  onDone={handleDone} 
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ─────────────────── CHECKOUT FORM ─────────────────── */}
          {!orderDetails && !isProcessing && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-[960px] bg-[#0a0a0a] border border-white/10 text-[#fcf9f8] z-10 grid grid-cols-1 md:grid-cols-12 overflow-hidden shadow-2xl"
            >
              {/* Grain overlay */}
              <div
                className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-overlay z-10"
                style={{
                  backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/7/76/1k_Dissolve_Noise_Texture.png')",
                  backgroundRepeat: 'repeat'
                }}
              />

              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-10 h-10 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300 z-40"
                aria-label="Close checkout"
              >
                <X className="w-4 h-4" />
              </button>

              {/* ── LEFT: Form / Gateway Info ── */}
              <div className="col-span-1 md:col-span-7 p-6 sm:p-10 border-b md:border-b-0 md:border-r border-white/10 max-h-[90vh] md:max-h-[800px] overflow-y-auto">
                {checkoutStep === 'form' ? (
                  <>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-[#10b981]" />
                        <span
                          className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#10b981]"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          SSL Encryption Active // SECURE GATEWAY
                        </span>
                      </div>
                      <span className="text-[8px] font-mono text-white/30 uppercase">[ 256-BIT SECURED ]</span>
                    </div>

                    <h3
                      className="text-2xl sm:text-3xl uppercase tracking-[0.02em] mb-4"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      Your Details
                    </h3>

                    {/* Guest Checkout & Fast Fill Banner */}
                    <div className="flex justify-between items-center bg-white/5 border border-white/10 p-4 mb-6 text-xs rounded-sm text-left">
                      <div className="space-y-1">
                        <span className="font-bold text-white block uppercase tracking-wider text-[9px] font-mono">// GUEST CHECKOUT ACTIVE</span>
                        <span className="text-white/45 text-[9px] block">No registration required. Address auto-fills supported.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setName("ROHIT DEV");
                          setEmail("rohit.dev@collaborativearchive.com");
                          setPhone("+1 (706) 306-0778");
                          setAddress("18 Brutalist Way, London, EC1A 1BB, UK");
                          toast.success("Tactile Autofill Success", { description: "Verified test credentials loaded." });
                        }}
                        className="px-3.5 py-2 bg-white text-black hover:bg-zinc-200 text-[9px] uppercase font-black tracking-widest transition-all cursor-pointer rounded-none"
                      >
                        ⚡ Fast Fill
                      </button>
                    </div>

                    <form onSubmit={handlePay} className="space-y-5">
                      {/* Name & Email */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            name="name"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your full name"
                            className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20"
                            id="checkout-name"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                            Email Address
                          </label>
                          <input
                            type="email"
                            required
                            name="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@email.com"
                            className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20"
                            id="checkout-email"
                          />
                        </div>
                      </div>

                      {/* Phone Number */}
                      <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          required
                          name="phone"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. +1 (555) 019-2834"
                          className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20"
                          id="checkout-phone"
                        />
                      </div>

                      {/* Address */}
                      <div className="flex flex-col gap-1.5 relative text-left" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                          Shipping Address
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            name="address"
                            autoComplete="street-address"
                            value={address}
                            onChange={(e) => handleAddressChange(e.target.value)}
                            onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
                            placeholder="Street address, city, postal code, country"
                            className="w-full bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20"
                            id="checkout-address"
                          />
                          <AnimatePresence>
                            {showSuggestions && addressSuggestions.length > 0 && (
                              <motion.ul
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                className="absolute left-0 right-0 mt-1 bg-[#0c0c0d] border border-white/10 max-h-[160px] overflow-y-auto z-50 divide-y divide-white/5 shadow-2xl rounded-sm"
                              >
                                {addressSuggestions.map((addr) => (
                                  <li 
                                    key={addr}
                                    onMouseDown={() => handleSelectSuggestion(addr)}
                                    className="px-3.5 py-2.5 text-xs text-white/70 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                                  >
                                    {addr}
                                  </li>
                                ))}
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      {isSampleOrder ? (
                        /* Sample Credit Card Form */
                        <div className="pt-5 border-t border-white/10 space-y-4 text-left">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-[#0071e3]" />
                            <span
                              className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40"
                              style={{ fontFamily: "'Outfit', sans-serif" }}
                            >
                              Payment Option: Credit / Debit Card (Stripe Secure)
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                              Card Number
                            </label>
                            <input
                              type="text"
                              required
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').substring(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '))}
                              placeholder="4242 4242 4242 4242"
                              className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20 font-mono text-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                              <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                                Expiration Date
                              </label>
                              <input
                                type="text"
                                required
                                value={cardExpiry}
                                onChange={(e) => {
                                  let val = e.target.value.replace(/\D/g, '').substring(0, 4);
                                  if (val.length >= 2) {
                                    val = val.substring(0, 2) + '/' + val.substring(2);
                                  }
                                  setCardExpiry(val);
                                }}
                                placeholder="MM/YY"
                                className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20 font-mono text-white"
                              />
                            </div>
                            <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                              <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                                CVC Security Code
                              </label>
                              <input
                                type="text"
                                required
                                value={cardCvc}
                                onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').substring(0, 3))}
                                placeholder="321"
                                className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20 font-mono text-white"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* B2B Invoicing Information */
                        <div className="pt-5 border-t border-white/10 space-y-4 text-left">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-emerald-500" />
                            <span
                              className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40"
                              style={{ fontFamily: "'Outfit', sans-serif" }}
                            >
                              Payment Option: B2B Invoice
                            </span>
                          </div>

                          <div className="bg-[#0e0e0f] border border-white/5 p-4 rounded space-y-3">
                            <p className="text-xs text-white/50 leading-relaxed font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
                              Your order will be processed under **B2B Billing terms** (Pending Payment). A PDF invoice containing payment reference codes and local wire transfer instructions will be:
                            </p>
                            <ul className="text-xs text-white/60 space-y-1 list-disc pl-4 font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>
                              <li>Emailed to your address via Brevo</li>
                              <li>Downloaded automatically to your computer</li>
                              <li>Logged under your profile for tax purposes</li>
                            </ul>
                          </div>

                          <div className="flex flex-col gap-1.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            <label className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">
                              Corporate Purchase Order (PO) Number <span className="text-white/20">(Optional)</span>
                            </label>
                            <input
                              type="text"
                              value={poNumber}
                              onChange={(e) => setPoNumber(e.target.value)}
                              placeholder="E.G. PO-984218"
                              className="bg-transparent border border-white/15 focus:border-white transition-colors py-3 px-3.5 text-sm focus:outline-none placeholder:text-white/20 uppercase tracking-widest font-mono text-white"
                              id="checkout-po"
                            />
                          </div>
                        </div>
                      )}

                      {/* Submit Button */}
                      <button
                        type="submit"
                        id="checkout-form-submit"
                        className="w-full bg-white text-black py-4 px-6 flex justify-between items-center font-bold tracking-[0.12em] uppercase text-xs hover:bg-transparent hover:text-white border border-white transition-all duration-500 mt-4 select-none cursor-pointer"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        <span>{isSampleOrder ? 'Authorize Sample Checkout' : 'Review Payment Terms'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>

                    {/* Trust seals row */}
                    <div className="mt-6 pt-5 border-t border-white/5 space-y-3">
                      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[9px] uppercase font-mono text-white/30 tracking-wider select-none">
                        <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-emerald-500" /> SSL 256-BIT ENCRYPTED</span>
                        <span>•</span>
                        <span>🏦 Bank Wire Transfer Settlement</span>
                        <span>•</span>
                        <span>📋 Pre-cleared Invoice</span>
                      </div>
                      <div className="flex items-center justify-center gap-4 text-[8px] text-white/20 font-mono uppercase tracking-widest select-none">
                        <span className="flex items-center gap-1"><CheckCircle className="w-2.5 h-2.5 text-emerald-600" /> SECURE CHECKOUT</span>
                        <span className="flex items-center gap-1"><Lock className="w-2.5 h-2.5 text-emerald-600" /> DATA PROTECTED</span>
                        <span className="flex items-center gap-1"><CreditCard className="w-2.5 h-2.5 text-emerald-600" /> PCI COMPLIANT</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('form')}
                        className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-white/40 hover:text-white transition-colors cursor-pointer"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                        <span>Back</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-white/30" />
                        <span
                          className="text-[10px] uppercase tracking-[0.25em] font-bold text-white/40"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          Manual Settlement
                        </span>
                      </div>
                    </div>

                    <h3
                      className="text-2xl sm:text-3xl uppercase tracking-[0.02em] mb-4 text-[#fcf9f8]"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      B2B Settlement Protocol
                    </h3>
                    <p 
                      className="text-xs text-white/50 leading-relaxed mb-6 font-sans"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      TCA Blanks operates as a premium wholesale supplier. To preserve our sharp product margins and bypass heavy card transaction fees, all transactions are settled manually.
                    </p>

                    {/* Step timeline flow */}
                    <div className="space-y-6 mb-8 font-sans text-left">
                      <div className="flex gap-4 items-start">
                        <div className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">1</div>
                        <div className="space-y-1">
                          <h5 className="text-xs uppercase tracking-wider text-white font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>Reserve Inventory & Log PO</h5>
                          <p className="text-xs text-white/45 leading-normal" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            Your blanks will be atomically locked in our catalog. An official invoice PDF with Swift/IBAN details is instantly generated and emailed.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-4 items-start">
                        <div className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">2</div>
                        <div className="space-y-1">
                          <h5 className="text-xs uppercase tracking-wider text-white font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>Representative Assigned</h5>
                          <p className="text-xs text-white/45 leading-normal" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            A member of our operations desk will review your details and contact you via email or phone within **2 to 4 hours** to assist with settlement.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-4 items-start">
                        <div className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">3</div>
                        <div className="space-y-1">
                          <h5 className="text-xs uppercase tracking-wider text-white font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>Wire & Manufacture Release</h5>
                          <p className="text-xs text-white/45 leading-normal" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            Execute the wire transfer. As soon as the wire receipt is verified, your order status is marked as Paid (Confirmed) and custom blanks release to our manufacturing line.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Wire transfer details preview card */}
                    <div className="bg-[#0e0e0f] border border-white/5 p-4 rounded mb-6 font-mono text-[10px] space-y-2.5 text-white/60 text-left">
                      <span className="text-[8px] uppercase tracking-widest text-emerald-400 block font-bold font-sans">// WIRE DEPOSIT COORDINATES</span>
                      <div>
                        <span className="text-white/30 block text-[8px] uppercase font-sans">Beneficiary</span>
                        <span className="text-white font-bold">{storeSettings.storeName || "TCA Blanks Operations"}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-white/30 block text-[8px] uppercase font-sans">IBAN Coordinates</span>
                          <span className="text-white font-bold select-all">DE89 5003 0400 9982 1209 88</span>
                        </div>
                        <div>
                          <span className="text-white/30 block text-[8px] uppercase font-sans">BIC/SWIFT Code</span>
                          <span className="text-white font-bold select-all">BRUTDEFFXXX</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={executeOrderPlacement}
                      disabled={isProcessing}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-950/40 text-black py-4 px-6 flex justify-between items-center font-bold tracking-[0.12em] uppercase text-xs transition-all duration-500 disabled:opacity-60 disabled:cursor-wait mt-4 select-none cursor-pointer"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                      id="checkout-payment-submit"
                    >
                      <span>Agree & Place Order ({formatCurrency(total)})</span>
                      <Sparkles className="w-4 h-4" />
                    </button>

                    {/* Trust seals row */}
                    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6 pt-5 border-t border-white/5 text-[9px] uppercase font-mono text-white/30 tracking-wider select-none">
                      <span>🛡️ SSL Secured Connection</span>
                      <span>•</span>
                      <span>🏦 Bank Wire Transfer Settlement</span>
                      <span>•</span>
                      <span>📋 Pre-cleared Invoice</span>
                    </div>
                  </>
                )}
              </div>

              {/* ── RIGHT: Order Summary ── */}
              <div className="col-span-1 md:col-span-5 bg-[#0d0d0e] p-6 sm:p-10 flex flex-col justify-between max-h-[90vh] md:max-h-[800px] overflow-y-auto">
                <div className="space-y-6">
                  <span
                    className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40 block border-b border-white/10 pb-3"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Your Order
                  </span>

                  {/* Items */}
                  <div className="space-y-4 max-h-[240px] overflow-y-auto pr-2">
                    {items.map((item) => (
                      <div key={item.id} className="flex gap-3 items-center">
                        <div className="w-11 h-14 bg-[#121212] border border-white/5 flex-shrink-0 overflow-hidden">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4
                            className="text-xs font-bold truncate text-white"
                            style={{ fontFamily: "'Outfit', sans-serif" }}
                          >
                            {item.name}
                          </h4>
                          <p
                            className="text-[10px] text-white/40 mt-0.5"
                            style={{ fontFamily: "'Outfit', sans-serif" }}
                          >
                            Size {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-white/70 font-mono">{item.priceString}</span>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code */}
                  <div className="pt-4 border-t border-white/5 space-y-3">
                    <div className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-white/30" />
                      <span
                        className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        Promo Code
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        disabled={!!appliedPromo}
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value);
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        placeholder={appliedPromo ? appliedPromo.code : "Enter code"}
                        className="flex-1 bg-transparent border border-white/10 focus:border-white transition-colors py-2.5 px-3 text-xs tracking-wider focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed font-mono text-white uppercase placeholder:text-white/20"
                      />
                      {appliedPromo ? (
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          className="px-3 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white text-[10px] uppercase font-bold tracking-wider transition-colors duration-300"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="px-3 border border-white/10 hover:border-white text-white text-[10px] uppercase font-bold tracking-wider transition-colors duration-300"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          Apply
                        </button>
                      )}
                    </div>

                    {promoError && (
                      <div className="flex items-center gap-1.5 text-[10px] text-red-400 font-medium" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        <AlertCircle className="w-3 h-3" />
                        <span>{promoError}</span>
                      </div>
                    )}

                    {appliedPromo && (
                      <div className="bg-emerald-950/20 border border-emerald-500/20 py-2 px-3 flex items-center justify-between text-[10px] text-emerald-400">
                        <span className="font-semibold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          {appliedPromo.type === 'percentage' ? `${appliedPromo.value}% off` : `$${appliedPromo.value} off`} applied
                        </span>
                        <CheckCircle className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Totals */}
                <div className="mt-6 border-t border-white/10 pt-5 space-y-2.5" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  <div className="flex justify-between text-xs text-white/50">
                    <span>Subtotal</span>
                    <span className="text-white font-mono">{formatCurrency(subtotal)}</span>
                  </div>

                  {wholesaleDiscountAmount > 0 && (
                    <div className="flex justify-between text-xs text-indigo-400">
                      <span>Wholesale Discount ({activeUser?.wholesaleDiscount}%)</span>
                      <span className="font-mono">-{formatCurrency(wholesaleDiscountAmount)}</span>
                    </div>
                  )}

                  {appliedPromo && (
                    <div className="flex justify-between text-xs text-emerald-400">
                      <span>Promo Discount</span>
                      <span className="font-mono">-{formatCurrency(promoDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-xs text-white/50">
                    <span>Shipping</span>
                    <span className="text-emerald-500 font-semibold">Free</span>
                  </div>

                  <div className="w-full h-px bg-white/10 my-1" />

                  <div className="flex justify-between text-sm font-bold text-white tracking-wider uppercase">
                    <span>Total</span>
                    <span className="font-mono">{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
