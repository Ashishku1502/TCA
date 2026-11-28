import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Minus, Trash2, ShieldCheck, ArrowRight } from 'lucide-react';
// @ts-ignore
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { CartItem, Customer } from '../types';
import { Magnetic } from './Magnetic';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { CATALOG_PRODUCTS } from '../data/products';

function AnimatedPrice({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 500; // ms
    const startTime = performance.now();

    const updateValue = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress * (2 - progress); // easeOutQuad
      const current = Math.round(start + (end - start) * ease);
      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(updateValue);
      }
    };

    requestAnimationFrame(updateValue);
  }, [value]);

  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(displayValue);

  return <span>{formatted}</span>;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  activeUser?: Customer | null;
  onAddToCart?: (item: Omit<CartItem, 'id'>) => void;
  onViewCartPage?: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  activeUser,
  onAddToCart,
  onViewCartPage,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedCode, setAppliedCode] = useState('');
  const [promoError, setPromoError] = useState('');

  const completeTheLookRecs = React.useMemo(() => {
    const cartProductIds = new Set(items.map(item => item.productId));
    return CATALOG_PRODUCTS.filter(p => !cartProductIds.has(p.id)).slice(0, 3);
  }, [items]);

  // Stock Reservation timer state
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 900));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  
  // Tiered B2B Wholesale Pricing Break Rules
  const bulkDiscountPercent = totalQty >= 200 ? 50 : totalQty >= 100 ? 40 : totalQty >= 50 ? 30 : 0;
  const bulkDiscountAmount = Math.round(subtotal * (bulkDiscountPercent / 100));
  
  // Apply additional discounts on the remaining subtotal balance
  const remainingSubtotal = subtotal - bulkDiscountAmount;
  const wholesaleDiscountPercent = activeUser?.wholesaleStatus === 'approved' ? Number(activeUser.wholesaleDiscount || 0) : 0;
  const wholesaleDiscountAmount = Math.round(remainingSubtotal * (wholesaleDiscountPercent / 100));
  const promoDiscountAmount = Math.round(remainingSubtotal * (discountPercent / 100));
  
  const discountAmount = Math.min(subtotal, bulkDiscountAmount + promoDiscountAmount + wholesaleDiscountAmount);
  const finalTotal = subtotal - discountAmount;

  const triggerPromoConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 45,
      origin: { x: 0.8, y: 0.7 }, // Explode from the right where the cart totals reside
      colors: ['#0f0f10', '#ffffff', '#a3a39e', '#e5e5e0'],
    });
  };

  const handleApplyPromo = () => {
    const code = promoInput.toUpperCase().trim();
    if (code === 'VOID10') {
      setDiscountPercent(10);
      setAppliedCode('VOID10');
      setPromoError('');
      triggerPromoConfetti();
      toast.success('Archival Code Authorized: VOID10', {
        description: '10% savings applied to your current selection.',
      });
    } else if (code === 'ARCHIVE20') {
      setDiscountPercent(20);
      setAppliedCode('ARCHIVE20');
      setPromoError('');
      triggerPromoConfetti();
      toast.success('Archival Code Authorized: ARCHIVE20', {
        description: '20% premium savings applied.',
      });
    } else if (code === 'BRUTALIST') {
      setDiscountPercent(15);
      setAppliedCode('BRUTALIST');
      setPromoError('');
      triggerPromoConfetti();
      toast.success('Archival Code Authorized: BRUTALIST', {
        description: '15% savings applied to technical pieces.',
      });
    } else {
      setPromoError('INVALID VALIDATION KEY');
    }
  };

  const handleRemovePromo = () => {
    setDiscountPercent(0);
    setAppliedCode('');
    setPromoInput('');
    setPromoError('');
    toast('Savings code revoked', {
      description: 'The checkout total has been restored to default.',
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* BACKDROP with dense blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[100]"
          />

          {/* DRAWER PANEL */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 180 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[450px] bg-[#0a0a0a] border-l border-white/10 text-[#fcf9f8] z-[101] flex flex-col justify-between"
          >
            {/* PANEL GRAIN EFFECT */}
            

            {/* DRAWER HEADER */}
            <div className="relative z-10 p-6 md:p-8 border-b border-white/10 flex justify-between items-center bg-[#0d0d0e]">
              <div className="flex flex-col gap-1">
                <span 
                  className="text-[9px] uppercase tracking-[0.3em] font-bold text-white/50"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  YOUR SELECTION
                </span>
                <h2 
                  className="text-xl uppercase tracking-widest font-extrabold"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  BAG ({items.reduce((sum, item) => sum + item.quantity, 0)})
                </h2>
              </div>

              {/* Magnetic close button */}
              <Magnetic range={40} strength={0.3}>
                <button 
                  onClick={onClose}
                  className="w-10 h-10 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300 rounded-full"
                  aria-label="Close checkout bag"
                >
                  <X className="w-5 h-5" />
                </button>
              </Magnetic>
            </div>

            {/* CART ITEMS CONTAINER */}
            <div className="relative z-10 flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 py-24">
                  <span 
                    className="text-[10px] uppercase tracking-[0.3em] font-bold mb-4"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    THE ARCHIVE IS EMPTY
                  </span>
                  <p className="text-xs max-w-xs font-light">
                    Add selected pieces from the collection list to populate your bag.
                  </p>
                </div>
              ) : (
                <>
                  {/* B2B Wholesale Progress Indicator */}
                  <div className="border border-white/10 p-4 bg-white/5 space-y-3 rounded-xl">
                    <div className="flex justify-between items-center text-[9px] uppercase tracking-widest font-bold font-mono">
                      <span>Wholesale MOQ Status</span>
                      <span className={totalQty >= 50 ? "text-emerald-400 animate-pulse font-extrabold" : "text-zinc-400"}>
                        {totalQty >= 50 ? `Moq Reached: ${bulkDiscountPercent}% off` : `${totalQty} / 50 units`}
                      </span>
                    </div>
                    
                    {/* Progress Track */}
                    <div className="w-full h-1.5 bg-white/10 overflow-hidden relative rounded-full">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (totalQty / 50) * 100)}%` }}
                        transition={{ duration: 0.5 }}
                        className={`h-full rounded-full ${totalQty >= 50 ? 'bg-emerald-400' : 'bg-white/40'}`}
                      />
                    </div>
                    
                    <p className="text-[10px] text-zinc-400 font-light leading-normal">
                      {totalQty < 50 ? (
                        <>
                          Add <span className="font-bold text-white">{50 - totalQty}</span> more item(s) to unlock B2B Wholesale rates (Save 30%).
                        </>
                      ) : (
                        <>
                          Wholesale tier active! Saving <span className="font-bold text-emerald-400">${bulkDiscountAmount.toLocaleString()} USD</span> on custom B2B manufacturing.
                        </>
                      )}
                    </p>
                  </div>

                  {/* Worldwide Shipping Tracker */}
                  <div className="border border-white/10 p-4 bg-white/5 space-y-2.5 rounded-xl">
                    <div className="flex justify-between items-center text-[9px] uppercase tracking-widest font-bold font-mono">
                      <span>Worldwide Shipping Tracker</span>
                      <span className={subtotal >= 500 ? "text-emerald-400 font-extrabold animate-pulse" : "text-zinc-400"}>
                        {subtotal >= 500 ? "Free Shipping Unlocked" : `$${subtotal} / $500`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 overflow-hidden relative rounded-full">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${subtotal >= 500 ? 'bg-emerald-400' : 'bg-white/40'}`}
                        style={{ width: `${Math.min(100, (subtotal / 500) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-zinc-400 font-light leading-normal">
                      {subtotal < 500 ? (
                        <>Add <span className="font-bold text-white">${500 - subtotal} USD</span> more to unlock <span className="text-white font-semibold">Free Worldwide Cargo Shipping</span>.</>
                      ) : (
                        <span className="text-emerald-400 font-bold">Your order qualifies for free shipping & export customs clearance.</span>
                      )}
                    </p>
                  </div>

                  {/* Reservation Timer Alert */}
                  <div className="bg-amber-500/10 border border-amber-500/15 p-3.5 flex items-center gap-2.5 rounded-xl text-amber-400 font-mono text-[9px] uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                    <span>⚠️ Stock Reservation active: items locked in queue for {formatTime(timeLeft)} minutes.</span>
                  </div>

                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: 50, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, y: 15, transition: { duration: 0.25 } }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden border-b border-white/5 pb-6"
                      >
                        <div className="flex gap-4 items-start">
                          {/* Image Thumbnail */}
                          <div className="w-20 h-24 bg-[#121212] border border-white/10 flex-shrink-0 overflow-hidden group/thumb">
                            <img 
                              src={optimizeImageUrl(item.image, 300)} 
                              alt={item.name} 
                              decoding="async"
                              className="w-full h-full object-cover transition-transform duration-750 group-hover/thumb:scale-105"
                            />
                          </div>
                          {/* Item Details */}
                          <div className="flex-1 flex flex-col gap-2">
                            <div className="flex justify-between items-start gap-2">
                              <h4 
                                className="text-sm uppercase font-bold tracking-wider text-white"
                                style={{ fontFamily: "'Inter', sans-serif" }}
                              >
                                {item.name}
                              </h4>
                              <span className="text-sm font-semibold whitespace-nowrap">
                                {item.priceString}
                              </span>
                            </div>

                            <div 
                              className="text-[9px] uppercase tracking-widest text-white/40 flex flex-wrap gap-x-3 gap-y-1 font-bold"
                              style={{ fontFamily: "'Inter', sans-serif" }}
                            >
                              <span>Shade: {item.color}</span>
                              <span>|</span>
                              <span>Size: {item.size}</span>
                            </div>

                            {/* Quantity Controls & Delete */}
                            <div className="flex justify-between items-center mt-2">
                              <div className="flex border border-white/10 bg-transparent">
                                <button
                                  onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                                  className="px-3 py-2 flex items-center justify-center text-white/40 hover:text-white border-r border-white/10"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-10 flex items-center justify-center text-xs font-semibold select-none">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                                  className="px-3 py-2 flex items-center justify-center text-white/40 hover:text-white border-l border-white/10"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              
                              <button
                                onClick={() => onRemoveItem(item.id)}
                                className="text-white/40 hover:text-red-500 transition-colors py-1 px-2"
                                aria-label="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Complete the Look Upsell Carousel */}
                  {onAddToCart && completeTheLookRecs.length > 0 && (
                    <div className="border-t border-white/10 pt-6 mt-6 space-y-3.5 text-left pb-4">
                      <span className="text-[9px] uppercase tracking-[0.25em] text-emerald-400 font-bold block font-mono">
                        ✨ Complete the Look (Upsell)
                      </span>
                      <div className="flex flex-col gap-3">
                        {completeTheLookRecs.map((recProd) => (
                          <div key={recProd.id} className="flex gap-4 p-3 border border-white/5 bg-white/[0.02] items-center rounded-xl hover:bg-white/[0.04] transition-colors">
                            <div className="w-12 h-14 bg-zinc-900 border border-white/10 flex-shrink-0 overflow-hidden rounded">
                              <img 
                                src={optimizeImageUrl(recProd.image, 300)} 
                                alt={recProd.name} 
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="text-[11px] uppercase font-bold tracking-wider truncate text-white">{recProd.name}</h5>
                              <p className="text-[8px] text-white/40 uppercase mt-0.5 font-mono">{recProd.category} / {recProd.priceString}</p>
                            </div>
                            <button
                              onClick={() => {
                                onAddToCart({
                                  productId: recProd.id,
                                  name: recProd.name,
                                  price: recProd.price,
                                  priceString: recProd.priceString,
                                  color: recProd.colors?.[0]?.name || 'Standard',
                                  size: 'M',
                                  quantity: 1,
                                  image: recProd.image,
                                });
                                toast.success(`Added ${recProd.name} to bag.`);
                              }}
                              className="px-3.5 py-2 bg-white text-black text-[10px] font-bold uppercase tracking-wider hover:bg-zinc-200 transition-colors cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* FOOTER TOTALS & CHECKOUT PANEL */}
            {items.length > 0 && (
              <div className="relative z-10 p-6 md:p-8 bg-[#0d0d0e] border-t border-white/10 flex flex-col gap-6">
                
                {/* Promo Code Authorization Form */}
                <div className="border border-white/15 p-4 bg-black/45 space-y-3">
                  <span className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                    Archival Code Authorization
                  </span>
                  
                  {appliedCode ? (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-emerald-400 font-extrabold tracking-widest uppercase">{appliedCode} ({discountPercent}% OFF)</span>
                      <button 
                        onClick={handleRemovePromo}
                        className="text-[9px] uppercase tracking-widest font-bold text-red-500 hover:text-red-400 transition-colors"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        [ REVOKE ]
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="ENTER AUTH CODE"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value);
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleApplyPromo();
                        }}
                        className="flex-1 bg-transparent border border-white/15 py-2.5 px-3.5 text-xs uppercase tracking-widest placeholder:text-white/20 focus:outline-none focus:border-white font-medium"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      />
                      <button
                        onClick={handleApplyPromo}
                        className="px-4 py-2 bg-white text-black text-xs font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-colors duration-300 rounded-none"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        APPLY
                      </button>
                    </div>
                  )}
                  {promoError && (
                    <p className="text-[9px] text-red-500 tracking-wider font-semibold uppercase">{promoError}</p>
                  )}
                </div>

                {/* Totals */}
                <div className="space-y-3">
                  <div className="flex justify-between text-xs tracking-widest font-semibold text-white/50" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <span>SUBTOTAL</span>
                    <span className="text-white font-bold">
                      <AnimatedPrice value={subtotal} />
                    </span>
                  </div>

                  {bulkDiscountPercent > 0 && (
                    <div className="flex justify-between text-xs tracking-widest font-extrabold text-emerald-400" style={{ fontFamily: "'Inter', sans-serif" }}>
                      <span>B2B BULK SAVINGS ({bulkDiscountPercent}%)</span>
                      <span className="font-bold">
                        -<AnimatedPrice value={bulkDiscountAmount} />
                      </span>
                    </div>
                  )}

                  {wholesaleDiscountPercent > 0 && (
                    <div className="flex justify-between text-xs tracking-widest font-semibold text-indigo-400" style={{ fontFamily: "'Inter', sans-serif" }}>
                      <span>WHOLESALE DISCOUNT ({wholesaleDiscountPercent}%)</span>
                      <span className="font-bold">
                        -<AnimatedPrice value={wholesaleDiscountAmount} />
                      </span>
                    </div>
                  )}

                  {discountPercent > 0 && (
                    <div className="flex justify-between text-xs tracking-widest font-semibold text-emerald-400" style={{ fontFamily: "'Inter', sans-serif" }}>
                      <span>SAVINGS ({discountPercent}%)</span>
                      <span className="font-bold">
                        -<AnimatedPrice value={promoDiscountAmount} />
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-xs tracking-widest font-semibold text-white/50" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <span>SHIPPING & DUTY</span>
                    <span className="text-emerald-500 font-bold">INCLUDED</span>
                  </div>
                  
                  <div className="w-full h-px bg-white/10 my-2" />
                  
                  <div className="flex justify-between text-sm tracking-widest font-bold" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <span>TOTAL ESTIMATED</span>
                    <span className="text-white">
                      <AnimatedPrice value={finalTotal} />
                    </span>
                  </div>
                </div>

                {/* Checkout Trigger button */}
                <Magnetic range={40} strength={0.25}>
                  <button
                    onClick={onCheckout}
                    className="w-full bg-white text-black py-4 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-500 group rounded-none"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                    id="checkout-trigger-btn"
                  >
                    <span className="text-xs">PROCEED TO SECURE CHECKOUT</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </Magnetic>

                {onViewCartPage && (
                  <button
                    onClick={() => {
                      onClose();
                      onViewCartPage();
                    }}
                    className="w-full border border-white/20 text-white py-3.5 px-6 font-bold tracking-widest hover:border-white hover:bg-white/5 transition-all text-center text-xs uppercase cursor-pointer rounded-none"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    VIEW / EDIT FULL CART
                  </button>
                )}

                <div className="flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.25em] text-white/30" style={{ fontFamily: "'Inter', sans-serif" }}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Secure checkout powered by stripe</span>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
