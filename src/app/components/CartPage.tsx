import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trash2, 
  Plus, 
  Minus, 
  X, 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  ShoppingBag, 
  Check, 
  Truck, 
  Gift, 
  ArrowLeft, 
  Zap, 
  Star 
} from 'lucide-react';
// @ts-ignore
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { CartItem, Customer, CatalogProduct } from '../types';
import { CATALOG_PRODUCTS } from '../data/products';
import { optimizeImageUrl } from '../utils/imageOptimizer';

function AnimatedPrice({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 400; // ms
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

interface CartPageProps {
  items: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onCheckout: () => void;
  onBackToShopping: () => void;
  activeUser?: Customer | null;
  storeSettings?: any;
}

export function CartPage({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onAddToCart,
  onCheckout,
  onBackToShopping,
  activeUser,
  storeSettings = {}
}: CartPageProps) {
  const [promoInput, setPromoInput] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedCode, setAppliedCode] = useState('');
  const [promoError, setPromoError] = useState('');

  // Sizing recommendations from localstorage
  const [recommendedSize] = useState<string | null>(() => {
    return localStorage.getItem('tca_recommended_size');
  });

  // Calculate pricing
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
      particleCount: 75,
      spread: 60,
      origin: { y: 0.75 },
      colors: ['#0f0f10', '#ffffff', '#eab308', '#e5e5e0'],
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

  // Dynamic Bundle Suggestions System ("Complete the Look")
  const bundleSuggestion = useMemo(() => {
    if (items.length === 0) return null;

    // Detect if we have outerwear hoodies but no pants
    const hasHoodie = items.some(item => (item.name || '').toLowerCase().includes('hoodie') || (item.productId || '').includes('hoodie'));
    const hasPants = items.some(item => (item.name || '').toLowerCase().includes('pant') || (item.name || '').toLowerCase().includes('sweatpant') || (item.productId || '').includes('pant'));
    
    // Detect if we have tees but no shorts
    const hasTee = items.some(item => (item.name || '').toLowerCase().includes('tee') || (item.productId || '').includes('tee') || (item.name || '').toLowerCase().includes('shirt'));
    const hasShorts = items.some(item => (item.name || '').toLowerCase().includes('shorts') || (item.productId || '').includes('shorts'));

    if (hasHoodie && !hasPants) {
      // Recommend Sweatpants
      const pantsProduct = CATALOG_PRODUCTS.find(p => p.id === 'p-08-pant');
      if (pantsProduct) {
        return {
          type: 'pants',
          triggerItemName: 'Hoodie',
          targetProduct: pantsProduct,
          discountPhrase: 'PAIR & SAVE 15%',
          explanation: 'Complete the fleece coordinates bundle'
        };
      }
    }

    if (hasTee && !hasShorts) {
      // Recommend Shorts
      const shortsProduct = CATALOG_PRODUCTS.find(p => p.id === 's-06-shorts');
      if (shortsProduct) {
        return {
          type: 'shorts',
          triggerItemName: 'Blank Tee',
          targetProduct: shortsProduct,
          discountPhrase: 'PAIR & SAVE 15%',
          explanation: 'Pair with heavyweight terry shorts'
        };
      }
    }

    // Default recommendation if no active matches
    const defaultProduct = CATALOG_PRODUCTS.find(p => p.id === 'h-04-hoodie');
    if (defaultProduct && !items.some(item => item.productId === 'h-04-hoodie')) {
      return {
        type: 'hoodie',
        triggerItemName: 'Selection',
        targetProduct: defaultProduct,
        discountPhrase: 'ESSENTIAL CORE BLANK',
        explanation: 'Add our signature 480GSM loopback cotton hoodie'
      };
    }

    return null;
  }, [items]);

  // Bundle Size/Color state selection
  const [bundleColor, setBundleColor] = useState('');
  const [bundleSize, setBundleSize] = useState('');

  useEffect(() => {
    if (bundleSuggestion) {
      setBundleColor(bundleSuggestion.targetProduct.colors?.[0]?.name || 'Standard');
      setBundleSize(recommendedSize || bundleSuggestion.targetProduct.sizes?.[0] || 'M');
    }
  }, [bundleSuggestion, recommendedSize]);

  // Cross sell sample products
  const crossSellProducts = useMemo(() => {
    return [
      {
        id: 'a-01-swatch',
        name: 'A-01 Fabric Swatch Ring',
        price: 5,
        priceString: '$5.00 USD',
        description: 'Physical loopback and jersey shade ring.',
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      },
      {
        id: 'a-02-tote',
        name: 'A-02 Heavyweight Utility Tote',
        price: 15,
        priceString: '$15.00 USD',
        description: '16oz raw organic cotton utility bag.',
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      },
      {
        id: 'a-03-hanger',
        name: 'A-03 Matte Wire Hangers (5x)',
        price: 20,
        priceString: '$20.00 USD',
        description: 'Technical anti-slip custom shape wire hooks.',
        image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      }
    ].filter(acc => !items.some(item => item.productId === acc.id));
  }, [items]);

  const handleAddBundle = () => {
    if (!bundleSuggestion) return;
    const prod = bundleSuggestion.targetProduct;
    const activeColorObj = prod.colors?.find(c => c.name === bundleColor) || prod.colors?.[0];
    
    // Auto-calculate bundle discount price (15% off target item)
    const bundleDiscountedPrice = Math.round(prod.price * 0.85);

    onAddToCart({
      productId: prod.id,
      name: `${prod.name} (Bundle Deal)`,
      price: bundleDiscountedPrice,
      priceString: `$${bundleDiscountedPrice}.00 USD`,
      color: bundleColor,
      size: bundleSize,
      quantity: 1,
      image: activeColorObj?.image || prod.image
    });

    toast.success(`Bundle Added: ${prod.name}`, {
      description: `Saved 15% on coordinate pairing.`
    });
  };

  return (
    <div className="w-full min-h-screen bg-[#f8f8f6] text-[#0f0f10] pb-24 font-['Inter'] relative selection:bg-[#0f0f10] selection:text-[#f8f8f6]">
      {/* HEADER HERO */}
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 pt-8 pb-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 pb-6 border-b border-[#0f0f10]/15">
          <div className="space-y-2 text-left">
            <button 
              onClick={onBackToShopping}
              className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-extrabold text-[#0f0f10]/50 hover:text-black transition-colors focus:outline-none mb-3 cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span>Back to specimens</span>
            </button>
            <h1 
              className="text-4xl sm:text-6xl font-black uppercase tracking-tight"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              CART OVERVIEW
            </h1>
          </div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f0f10]/40">
            REGISTER STAGE // SUMMARY
          </span>
        </div>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 mt-4">
        {items.length === 0 ? (
          <div className="text-center py-32 border border-dashed border-[#0f0f10]/15 bg-white flex flex-col items-center justify-center">
            <ShoppingBag size={32} className="text-[#0f0f10]/30 mb-4 animate-bounce" />
            <h2 className="text-sm font-black uppercase tracking-widest text-[#0f0f10] mb-2">
              YOUR ARCHIVE BAG IS EMPTY
            </h2>
            <p className="text-xs text-[#0f0f10]/50 max-w-xs font-light mb-8">
              There are currently no blanks staged in your active collection queue.
            </p>
            <button
              onClick={onBackToShopping}
              className="border border-[#0f0f10] px-8 py-3 text-xs font-bold uppercase tracking-widest hover:bg-[#0f0f10] hover:text-[#f8f8f6] transition-all"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              BROWSE REGISTER
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* LEFT COLUMN: ITEMS & INCENTIVES */}
            <div className="lg:col-span-8 space-y-10">
              
              {/* worldwide Shipping tracker */}
              <div className="border border-[#0f0f10]/10 p-5 bg-white space-y-3.5">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-extrabold font-mono">
                  <span className="flex items-center gap-1.5">
                    <Truck size={14} className="text-[#0f0f10]" />
                    Worldwide Shipping Tracker
                  </span>
                  <span className={subtotal >= 500 ? "text-emerald-600 font-extrabold animate-pulse" : "text-[#0f0f10]/60"}>
                    {subtotal >= 500 ? "Free Cargo Shipping Unlocked" : `$${subtotal} / $500`}
                  </span>
                </div>
                
                {/* Progress bar */}
                <div className="w-full h-2.5 bg-zinc-100 overflow-hidden relative border border-[#0f0f10]/5 rounded-sm">
                  <div 
                    className={`h-full transition-all duration-500 rounded-sm ${subtotal >= 500 ? 'bg-emerald-500' : 'bg-black'}`}
                    style={{ width: `${Math.min(100, (subtotal / 500) * 100)}%` }}
                  />
                </div>
                
                <p className="text-xs text-[#0f0f10]/60 font-light leading-relaxed text-left">
                  {subtotal < 500 ? (
                    <>Add <span className="font-bold text-[#0f0f10]">${500 - subtotal} USD</span> more to unlock <span className="text-[#0f0f10] font-semibold">Free Worldwide Cargo Shipping</span> and customs clearance fees.</>
                  ) : (
                    <span className="text-emerald-600 font-bold">✓ Congratulations! Your order qualifies for free shipping & customs duty coverage.</span>
                  )}
                </p>
              </div>

              {/* B2B Wholesale MOQ Tracker */}
              <div className="border border-[#0f0f10]/10 p-5 bg-white space-y-3.5">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-extrabold font-mono">
                  <span className="flex items-center gap-1.5">
                    <Zap size={13} className="text-[#0f0f10]" />
                    Wholesale Threshold (MOQ 50)
                  </span>
                  <span className={totalQty >= 50 ? "text-emerald-600 font-extrabold" : "text-[#0f0f10]/60"}>
                    {totalQty >= 50 ? `Wholesale Tier Unlocked (${bulkDiscountPercent}% OFF)` : `${totalQty} / 50 Units`}
                  </span>
                </div>
                
                {/* Progress bar */}
                <div className="w-full h-2.5 bg-zinc-100 overflow-hidden relative border border-[#0f0f10]/5 rounded-sm">
                  <div 
                    className={`h-full transition-all duration-500 rounded-sm ${totalQty >= 50 ? 'bg-emerald-500' : 'bg-black'}`}
                    style={{ width: `${Math.min(100, (totalQty / 50) * 100)}%` }}
                  />
                </div>
                
                <p className="text-xs text-[#0f0f10]/60 font-light leading-relaxed text-left">
                  {totalQty < 50 ? (
                    <>Add <span className="font-bold text-[#0f0f10]">{50 - totalQty}</span> more blanks to unlock wholesale pricing starting at <span className="font-bold">30% off</span> the subtotal.</>
                  ) : (
                    <span className="text-emerald-600 font-bold">✓ B2B Wholesale Tier active! Saved <span className="font-mono">${bulkDiscountAmount} USD</span> on volume order.</span>
                  )}
                </p>
              </div>

              {/* ITEMS TABLE */}
              <div className="bg-white border border-[#0f0f10]/10 overflow-hidden">
                <div className="hidden sm:grid grid-cols-12 gap-4 p-4 border-b border-[#0f0f10]/10 bg-zinc-50 text-[9px] uppercase tracking-wider font-extrabold text-[#0f0f10]/40 font-mono text-left">
                  <div className="col-span-6">Specimen Details</div>
                  <div className="col-span-2 text-center">Unit Price</div>
                  <div className="col-span-3 text-center">Quantity</div>
                  <div className="col-span-1 text-right">Delete</div>
                </div>

                <div className="divide-y divide-[#0f0f10]/10">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
                        className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-center text-left"
                      >
                        {/* Details (Img + Text) */}
                        <div className="col-span-1 sm:col-span-6 flex gap-4 sm:gap-6 items-start">
                          <div className="w-16 h-20 bg-zinc-100 border border-[#0f0f10]/10 flex-shrink-0 overflow-hidden">
                            <img 
                              src={optimizeImageUrl(item.image, 300)} 
                              alt={item.name} 
                              className="w-full h-full object-cover grayscale"
                              loading="lazy"
                            />
                          </div>
                          <div className="space-y-1 sm:space-y-2">
                            <h3 
                              className="text-xs sm:text-sm uppercase font-bold tracking-wider text-[#0f0f10]"
                              style={{ fontFamily: "'Inter', sans-serif" }}
                            >
                              {item.name}
                            </h3>
                            <div className="text-[10px] uppercase tracking-widest text-[#0f0f10]/40 font-bold flex flex-wrap gap-x-3 gap-y-1 font-mono">
                              <span>Shade: {item.color}</span>
                              <span className="hidden sm:inline">|</span>
                              <span>Size: {item.size}</span>
                            </div>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="col-span-1 sm:col-span-2 text-left sm:text-center">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-[#0f0f10]/30 sm:hidden block font-mono">Unit Price</span>
                          <span className="text-xs sm:text-sm font-semibold font-mono text-[#0f0f10]/80">
                            {item.priceString}
                          </span>
                        </div>

                        {/* Quantity controls */}
                        <div className="col-span-1 sm:col-span-3 flex justify-start sm:justify-center items-center">
                          <div>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-[#0f0f10]/30 sm:hidden block font-mono mb-1">Quantity</span>
                            <div className="flex border border-[#0f0f10]/20 bg-white rounded-none">
                              <button
                                onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                                className="px-3 py-2 flex items-center justify-center text-[#0f0f10]/40 hover:text-black border-r border-[#0f0f10]/10 cursor-pointer"
                              >
                                <Minus size={11} />
                              </button>
                              
                              {/* Typeable Input */}
                              <input 
                                type="number" 
                                min="1"
                                value={item.quantity}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value);
                                  if (!isNaN(val) && val > 0) {
                                    onUpdateQuantity(item.id, val);
                                  } else if (e.target.value === '') {
                                    onUpdateQuantity(item.id, 1);
                                  }
                                }}
                                className="w-12 text-center text-xs font-bold font-mono focus:outline-none border-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />

                              <button
                                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                                className="px-3 py-2 flex items-center justify-center text-[#0f0f10]/40 hover:text-black border-l border-[#0f0f10]/10 cursor-pointer"
                              >
                                <Plus size={11} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Delete button */}
                        <div className="col-span-1 sm:col-span-1 text-right sm:text-center mt-2 sm:mt-0">
                          <button
                            onClick={() => onRemoveItem(item.id)}
                            className="text-[#0f0f10]/30 hover:text-red-500 transition-colors p-2 cursor-pointer"
                            title="Remove specimen"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              {/* BUNDLE SUGGESTION ("Complete the Look") */}
              {bundleSuggestion && (
                <div className="border border-[#0f0f10]/10 bg-white p-6 relative overflow-hidden text-left">
                  <div className="absolute top-0 right-0 bg-[#eab308] text-[#0f0f10] text-[8px] uppercase tracking-widest font-black px-4 py-1.5 font-mono">
                    {bundleSuggestion.discountPhrase}
                  </div>
                  
                  <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                    <div className="space-y-2">
                      <span className="text-[9px] uppercase tracking-[0.25em] font-extrabold text-[#0f0f10]/40 block font-mono">
                        // COMPLETE THE LOOK COORDINATES
                      </span>
                      <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#0f0f10]">
                        Bundle suggestion: Pair with {bundleSuggestion.targetProduct.name}
                      </h3>
                      <p className="text-xs text-[#0f0f10]/50 font-light max-w-lg">
                        {bundleSuggestion.explanation}. Get a special 15% discount on the {bundleSuggestion.targetProduct.name} coordinate when you add it from this panel!
                      </p>
                    </div>

                    <div className="flex items-center gap-4 border border-[#0f0f10]/5 p-3 bg-zinc-50/50 w-full md:w-auto flex-shrink-0">
                      <div className="w-12 h-14 bg-zinc-100 border border-[#0f0f10]/10 flex-shrink-0 overflow-hidden">
                        <img 
                          src={optimizeImageUrl(bundleSuggestion.targetProduct.image, 200)} 
                          alt={bundleSuggestion.targetProduct.name} 
                          className="w-full h-full object-cover grayscale"
                        />
                      </div>
                      <div className="text-left font-mono">
                        <span className="line-through text-[10px] text-[#0f0f10]/30 block">${bundleSuggestion.targetProduct.price}</span>
                        <span className="text-sm font-extrabold text-emerald-600 block">${Math.round(bundleSuggestion.targetProduct.price * 0.85)} USD</span>
                      </div>
                    </div>
                  </div>

                  {/* Attribute selectors & Addition Trigger */}
                  <div className="mt-6 pt-5 border-t border-[#0f0f10]/5 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4">
                    <div className="flex flex-wrap gap-4 text-left">
                      {/* Shade selection */}
                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-wider font-extrabold text-[#0f0f10]/40 block">Shade</label>
                        <div className="flex flex-wrap gap-1">
                          {(bundleSuggestion.targetProduct.colors || [
                            { name: 'Core Black', hex: '#0f0f10', image: bundleSuggestion.targetProduct.image },
                            { name: 'Distressed Grey', hex: '#374151', image: bundleSuggestion.targetProduct.altImage }
                          ]).map((colorObj) => (
                            <button
                              key={colorObj.name}
                              onClick={() => setBundleColor(colorObj.name)}
                              className={`w-5.5 h-5.5 border flex items-center justify-center p-0.5 transition-all ${
                                bundleColor === colorObj.name ? 'border-[#0f0f10] scale-110' : 'border-[#0f0f10]/15'
                              }`}
                              title={colorObj.name}
                            >
                              <span className="w-full h-full" style={{ backgroundColor: colorObj.hex }} />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Size selection */}
                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-wider font-extrabold text-[#0f0f10]/40 block">Size</label>
                        <div className="flex gap-1">
                          {(bundleSuggestion.targetProduct.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map((sz) => (
                            <button
                              key={sz}
                              onClick={() => setBundleSize(sz)}
                              className={`w-7 h-6 border text-[9px] font-bold font-mono transition-all flex items-center justify-center cursor-pointer ${
                                bundleSize === sz 
                                  ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]' 
                                  : 'border-[#0f0f10]/15 text-[#0f0f10]/50 hover:border-[#0f0f10]'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleAddBundle}
                      className="px-6 py-2.5 bg-[#0f0f10] text-white text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-1.5 hover:bg-[#0f0f10]/85 transition-colors cursor-pointer"
                    >
                      <Gift size={11} className="fill-white" />
                      <span>Unlock Coordinate Deal</span>
                    </button>
                  </div>
                </div>
              )}

              {/* CROSS-SELLS ("Sample Boosters") */}
              {crossSellProducts.length > 0 && (
                <div className="space-y-4 text-left">
                  <h3 className="text-[10px] uppercase tracking-[0.25em] font-extrabold text-[#0f0f10]/40 font-mono">
                    // RECOMMENDED ARCHIVAL ACCESSORIES
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {crossSellProducts.map((accessory) => (
                      <div 
                        key={accessory.id}
                        className="bg-white border border-[#0f0f10]/10 p-4 flex flex-col justify-between hover:border-[#0f0f10]/35 transition-colors"
                      >
                        <div className="flex gap-3 items-start">
                          <div className="w-12 h-14 bg-zinc-100 border border-[#0f0f10]/10 overflow-hidden flex-shrink-0">
                            <img 
                              src={accessory.image} 
                              alt={accessory.name} 
                              className="w-full h-full object-cover grayscale"
                              loading="lazy"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <h4 className="text-[11px] uppercase font-bold tracking-wider text-[#0f0f10] truncate w-[130px]">{accessory.name}</h4>
                            <p className="text-[8px] text-[#0f0f10]/40 font-mono leading-tight">{accessory.description}</p>
                          </div>
                        </div>

                        <div className="flex justify-between items-center mt-4 pt-3 border-t border-[#0f0f10]/5">
                          <span className="text-xs font-mono font-bold text-[#0f0f10]/80">{accessory.priceString}</span>
                          <button
                            onClick={() => {
                              onAddToCart({
                                productId: accessory.id,
                                name: accessory.name,
                                price: accessory.price,
                                priceString: accessory.priceString,
                                color: 'Onyx Black',
                                size: 'O/S',
                                quantity: 1,
                                image: accessory.image
                              });
                              toast.success(`Added ${accessory.name} to collection list.`);
                            }}
                            className="border border-[#0f0f10] px-3.5 py-1 text-[9px] uppercase font-extrabold tracking-widest hover:bg-[#0f0f10] hover:text-[#f8f8f6] transition-all cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* RIGHT COLUMN: SUMMARY & CHECKOUT SIDEBAR */}
            <div className="lg:col-span-4 lg:sticky lg:top-32 space-y-6">
              
              {/* Promo Validation */}
              <div className="border border-[#0f0f10]/10 bg-white p-5 space-y-3.5 text-left">
                <span className="text-[9px] uppercase tracking-[0.25em] text-[#0f0f10]/40 font-extrabold block font-mono">
                  // CODE VALIDATION KEY
                </span>

                {appliedCode ? (
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-emerald-600 font-extrabold tracking-widest uppercase">{appliedCode} ({discountPercent}% OFF)</span>
                    <button 
                      onClick={handleRemovePromo}
                      className="text-[9px] uppercase tracking-widest font-black text-red-500 hover:text-red-400 transition-colors cursor-pointer"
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
                      className="flex-1 bg-white border border-[#0f0f10]/20 py-2 px-3 text-xs uppercase tracking-widest placeholder:text-[#0f0f10]/30 focus:outline-none focus:border-black font-semibold rounded-none"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    />
                    <button
                      onClick={handleApplyPromo}
                      className="px-4 py-2 bg-[#0f0f10] text-[#f8f8f6] text-xs font-bold tracking-widest hover:bg-[#0f0f10]/80 transition-colors cursor-pointer"
                    >
                      APPLY
                    </button>
                  </div>
                )}
                {promoError && (
                  <p className="text-[9px] text-red-500 tracking-wider font-semibold uppercase">{promoError}</p>
                )}
              </div>

              {/* TOTALS DISPLAY */}
              <div className="border border-[#0f0f10]/10 bg-white p-6 md:p-8 space-y-6 text-left">
                <h3 className="text-xs uppercase font-extrabold tracking-[0.25em] pb-3 border-b border-[#0f0f10]/10">
                  ORDER SUMMARY
                </h3>

                <div className="space-y-3 font-mono text-xs text-[#0f0f10]/50 font-semibold">
                  <div className="flex justify-between">
                    <span>ITEMS SUBTOTAL</span>
                    <span className="text-[#0f0f10] font-bold">
                      <AnimatedPrice value={subtotal} />
                    </span>
                  </div>

                  {bulkDiscountPercent > 0 && (
                    <div className="flex justify-between text-emerald-600 font-extrabold">
                      <span>B2B BULK DISCOUNT ({bulkDiscountPercent}%)</span>
                      <span>
                        -<AnimatedPrice value={bulkDiscountAmount} />
                      </span>
                    </div>
                  )}

                  {wholesaleDiscountPercent > 0 && (
                    <div className="flex justify-between text-indigo-600 font-extrabold">
                      <span>WHOLESALE CODE ({wholesaleDiscountPercent}%)</span>
                      <span>
                        -<AnimatedPrice value={wholesaleDiscountAmount} />
                      </span>
                    </div>
                  )}

                  {discountPercent > 0 && (
                    <div className="flex justify-between text-emerald-600 font-extrabold">
                      <span>PROMO REDUCTION ({discountPercent}%)</span>
                      <span>
                        -<AnimatedPrice value={promoDiscountAmount} />
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>CARGO SHIPPING & DUTY</span>
                    <span className="text-emerald-600 font-extrabold">INCLUDED</span>
                  </div>
                  
                  <div className="w-full h-px bg-[#0f0f10]/10 my-3" />
                  
                  <div className="flex justify-between text-sm tracking-wider font-extrabold text-[#0f0f10] pt-1">
                    <span>TOTAL ESTIMATED</span>
                    <span className="text-black">
                      <AnimatedPrice value={finalTotal} />
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-3">
                  <button
                    onClick={onCheckout}
                    className="w-full bg-[#0f0f10] text-white py-4 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-[#0f0f10]/85 transition-all duration-300 group cursor-pointer"
                    id="cart-checkout-btn"
                  >
                    <span className="text-xs uppercase">SECURE PROCEED TO CHECKOUT</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                  
                  <button
                    onClick={onBackToShopping}
                    className="w-full border border-[#0f0f10]/20 text-[#0f0f10] py-3.5 px-6 font-bold tracking-widest hover:border-[#0f0f10] hover:bg-zinc-50 transition-colors text-center text-xs uppercase cursor-pointer"
                  >
                    CONTINUE SHOPPING
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.2em] text-[#0f0f10]/30 pt-4 border-t border-[#0f0f10]/5">
                  <ShieldCheck size={14} />
                  <span>Stripe Authorized Gateway</span>
                </div>
              </div>

            </div>

          </div>
        )}
      </div>
    </div>
  );
}
