import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, ArrowRight, Info, Check, Plus, Minus, ArrowUpRight, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { SizingGuideModal } from './SizingGuideModal';
import { CatalogProduct } from '../types';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { CATALOG_PRODUCTS } from '../data/products';

interface Hotspot {
  id: number;
  x: string;
  y: string;
  title: string;
  description: string;
}

interface ProductColor {
  id: 'onyx' | 'chalk' | 'olive';
  name: string;
  image: string;
  detailImage: string;
  bgHex: string;
}

const COLORS: ProductColor[] = [
  {
    id: 'onyx',
    name: 'Onyx Black',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    detailImage: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500', // Fleece closeup
    bgHex: '#0f0f10',
  },
  {
    id: 'chalk',
    name: 'Chalk White',
    image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    detailImage: 'https://images.unsplash.com/photo-1620799139587-2159d7296275?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500', // chalk loopback detail
    bgHex: '#e5e5e0',
  },
  {
    id: 'olive',
    name: 'Brutalist Olive',
    image: 'https://images.unsplash.com/photo-1548883354-7622d03aca27?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
    detailImage: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500', // green seam detail
    bgHex: '#4d5149',
  },
];

const HOTSPOTS: Hotspot[] = [
  {
    id: 1,
    x: '50%',
    y: '15%',
    title: 'Crossover Structured Hood',
    description: 'Clean drawcord-free streetwear design. Double-layered hood engineered to stay upright and preserve modern boxy shapes.',
  },
  {
    id: 2,
    x: '45%',
    y: '45%',
    title: '450 GSM Loopback Fleece',
    description: 'Super heavyweight organic French Terry cotton, brushed and enzyme washed for extreme comfort and premium vintage finish.',
  },
  {
    id: 3,
    x: '55%',
    y: '85%',
    title: 'Industrial Flatlock Seams',
    description: 'Heavy-duty reinforced flatlock seams running along shoulders, cuffs, and hem. Built for supreme structural durability under brand custom treatments.',
  },
];

const SIZES = ['S', 'M', 'L', 'XL'];

interface FeaturedProductProps {
  onAddToCart: (item: {
    productId: string;
    name: string;
    price: number;
    priceString: string;
    color: string;
    size: string;
    quantity: number;
    image: string;
  }) => void;
  onViewDetails: (product: CatalogProduct) => void;
  products?: CatalogProduct[];
  onSizingQuery?: (query: { height: number; weight: number; preference: string; size: number }) => void;
  storefrontImages?: Record<string, string>;
}

export function FeaturedProduct({ onAddToCart, onViewDetails, products = CATALOG_PRODUCTS, onSizingQuery, storefrontImages }: FeaturedProductProps) {
  const [selectedColorId, setSelectedColorId] = useState<'onyx' | 'chalk' | 'olive'>('onyx');
  const [selectedSize, setSelectedSize] = useState('M');
  const [isFavorited, setIsFavorited] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [purchaseMode, setPurchaseMode] = useState<'sample' | 'bulk'>('sample');
  const [quantity, setQuantity] = useState(1); // Default to 1 for samples
  const [isSizingOpen, setIsSizingOpen] = useState(false);

  useEffect(() => {
    if (purchaseMode === 'sample') {
      setQuantity(1);
    } else {
      setQuantity(50);
    }
  }, [purchaseMode]);

  const colors = COLORS.map((color) => {
    const imgOverride = storefrontImages?.[`featured_${color.id}`];
    const detailOverride = storefrontImages?.[`featured_${color.id}_detail`];
    return {
      ...color,
      image: imgOverride || color.image,
      detailImage: detailOverride || color.detailImage,
    };
  });

  const currentColor = colors.find((c) => c.id === selectedColorId) || colors[0];

  // Dynamic B2B Wholesale Pricing Tiers
  const unitPrice = useMemo(() => {
    if (purchaseMode === 'sample') return 28.00;
    if (quantity >= 500) return 22.00;
    if (quantity >= 200) return 25.50;
    return 28.00; // Base B2B price
  }, [purchaseMode, quantity]);

  const totalCost = useMemo(() => {
    return Number((quantity * unitPrice).toFixed(2));
  }, [quantity, unitPrice]);

  const handleQuantityChange = (val: number) => {
    if (purchaseMode === 'sample') {
      if (val < 1) {
        setQuantity(1);
      } else if (val > 10) {
        toast.error('Sample orders are limited to 10 units', {
          description: 'To evaluate collection fits, sample orders are restricted to a maximum of 10 items. Switch to Bulk mode for larger runs.'
        });
        setQuantity(10);
      } else {
        setQuantity(val);
      }
    } else {
      if (val < 50) {
        toast.error('Minimum Order Quantity (MOQ) is 50 units', {
          description: 'Wholesale B2B blank production rates require a minimum run of 50 units per colorway.',
        });
        setQuantity(50);
      } else {
        setQuantity(val);
      }
    }
  };

  const handleViewDetails = () => {
    const product = products.find((p) => p.id === 'h-04-hoodie');
    if (product) {
      onViewDetails(product);
    }
  };

  const handleAddToBag = () => {
    setIsAdding(true);
    setTimeout(() => {
      setIsAdding(false);
      
      const suffix = purchaseMode === 'sample' ? ' (Sample)' : '';
      onAddToCart({
        productId: 'h-04-hoodie',
        name: `H-04 Boxy Hoodie${suffix}`,
        price: unitPrice,
        priceString: `$${unitPrice.toFixed(2)} USD`,
        color: currentColor.name,
        size: selectedSize,
        quantity,
        image: currentColor.image,
      });

      toast.success(`Added ${quantity} x H-04 Boxy Hoodie${suffix} (${currentColor.name}, Size ${selectedSize}) to bag.`, {
        description: purchaseMode === 'sample' 
          ? 'Your sample blank request has been reserved.'
          : 'Your premium B2B wholesale order has been reserved.',
      });
    }, 1200);
  };

  const toggleFavorite = () => {
    setIsFavorited(!isFavorited);
    if (!isFavorited) {
      toast('Added to wishlist', {
        description: 'H-04 Boxy Hoodie template added to your editorial archives.',
      });
    }
  };

  return (
    <section className="relative w-full min-h-screen bg-[#e8e8e3] text-[#0a0a0a] py-24 md:py-32 border-t border-black/10 overflow-hidden">
      {/* SECTION INDICATOR */}
      <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center border-b border-black/10 z-30 bg-[#e8e8e3]/80 backdrop-blur-md">
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-black/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          03 / Interactive Showcase
        </span>
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-black/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Wholesale Spotlight
        </span>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* LEFT: IMAGE & HOTSPOTS & SPECS (8 Cols) */}
          <div className="lg:col-span-8 flex flex-col relative group">
            
            {/* Interactive Image Frame */}
            <div 
              className="relative w-full aspect-[4/5] lg:h-[70vh] bg-white overflow-hidden border border-black/10 cursor-pointer"
              onClick={handleViewDetails}
            >
              
              {/* Main Product Image (crossfade animation on color change) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedColorId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: 'easeInOut' }}
                  className="absolute inset-0 w-full h-full"
                >
                  <img
                    alt={`VAULT H-04 Boxy Hoodie in ${currentColor.name}`}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-[1.02]"
                    src={optimizeImageUrl(currentColor.image, 1600)}
                    decoding="async"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Scrim Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10 pointer-events-none" />

              {/* Interactive Hotspots */}
              {HOTSPOTS.map((hotspot) => {
                const isActive = activeHotspot === hotspot.id;
                return (
                  <div
                    key={hotspot.id}
                    className="absolute"
                    style={{ top: hotspot.y, left: hotspot.x }}
                  >
                    {/* Hotspot Pulse Trigger */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveHotspot(isActive ? null : hotspot.id);
                      }}
                      onMouseEnter={() => setActiveHotspot(hotspot.id)}
                      onMouseLeave={() => setActiveHotspot(null)}
                      className="relative flex items-center justify-center w-8 h-8 focus:outline-none z-20 group/hotspot"
                      aria-label={`View details about ${hotspot.title}`}
                    >
                      <span className="absolute w-6 h-6 bg-black/20 rounded-full animate-ping duration-1000" />
                      <span className="absolute w-3 h-3 bg-black rounded-full group-hover/hotspot:scale-125 transition-transform border border-white shadow-[0_0_8px_rgba(0,0,0,0.3)]" />
                    </button>

                    {/* Hotspot Tooltip Card */}
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 10 }}
                          transition={{ duration: 0.25, ease: 'easeOut' }}
                          className="absolute bottom-10 left-1/2 -translate-x-1/2 w-64 p-5 bg-white/95 backdrop-blur-md border border-black/20 z-30 shadow-2xl pointer-events-none text-left"
                        >
                          <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-black/20 rotate-45" />
                          <h4 
                            className="text-xs uppercase tracking-[0.2em] font-bold text-black mb-2"
                            style={{ fontFamily: "'Outfit', sans-serif" }}
                          >
                            {hotspot.title}
                          </h4>
                          <p className="text-xs text-black/70 font-light leading-relaxed">
                            {hotspot.description}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              {/* Instructions Overlay */}
              <div className="absolute bottom-6 left-6 pointer-events-none z-10 bg-white/60 backdrop-blur-sm border border-black/10 px-4 py-2 flex items-center gap-2">
                <Info size={12} className="text-black/60" />
                <span className="text-[9px] uppercase tracking-widest text-black/80 font-semibold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Hover over hotspots to inspect construction
                </span>
              </div>
            </div>

            {/* Row under the main image: B2B Wholesale specs & Texture zoom */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              
              {/* CELL 1: TECHNICAL SPECIFICATION TABLE */}
              <div className="bg-black/5 p-5 border border-black/10 flex flex-col justify-between rounded-none">
                <div className="flex flex-col gap-3">
                  <span className="text-[9px] uppercase tracking-widest font-mono text-black/50">// MANUFACTURING SPECS</span>
                  <div className="flex flex-col gap-2.5 text-xs font-mono">
                    <div className="flex justify-between border-b border-black/5 pb-1.5">
                      <span className="text-black/40">WEIGHT:</span>
                      <span className="text-black font-extrabold">450 GSM Heavyweight</span>
                    </div>
                    <div className="flex justify-between border-b border-black/5 pb-1.5">
                      <span className="text-black/40">COMPOSITION:</span>
                      <span className="text-black font-extrabold">100% Organic Cotton</span>
                    </div>
                    <div className="flex justify-between border-b border-black/5 pb-1.5">
                      <span className="text-black/40">STRUCTURE:</span>
                      <span className="text-black font-extrabold">French Terry Loopback</span>
                    </div>
                    <div className="flex justify-between pb-0.5">
                      <span className="text-black/40">DYE CAPABILITY:</span>
                      <span className="text-black font-extrabold">Garment Dye/Pigment Ready</span>
                    </div>
                  </div>
                </div>
                
                {/* Delivery and turnaround */}
                <div className="text-[8px] uppercase tracking-wider text-black/40 flex items-center gap-1.5 font-extrabold border-t border-black/10 pt-3 mt-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                  <span>Turnaround: 14-21 Days | Crating Freight Available</span>
                </div>
              </div>

              {/* CELL 2: FABRIC ZOOM & WHOLESALE TIERS */}
              <div className="flex flex-col gap-4">
                
                {/* Texture zoom */}
                <div className="border border-black/10 bg-white p-3.5 flex flex-col gap-2 rounded-none">
                  <span className="text-[8px] uppercase tracking-widest font-mono text-black/50">FABRIC TEXTURE ZOOM</span>
                  <div className="relative w-full h-[84px] overflow-hidden bg-white group/lens cursor-zoom-in border border-black/5">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={selectedColorId}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        alt="Fabric detail closeup"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover/lens:scale-[1.4] origin-center"
                        src={optimizeImageUrl(currentColor.detailImage, 800)}
                        decoding="async"
                      />
                    </AnimatePresence>
                    <div className="absolute inset-0 border-[3px] border-white pointer-events-none" />
                  </div>
                </div>

                {/* Wholesale tiers bar */}
                <div className="bg-black/5 p-3.5 border border-black/10 flex flex-col gap-2 rounded-none">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] uppercase tracking-widest font-mono text-black/50">WHOLESALE PRICING</span>
                    <span className="text-[8px] uppercase tracking-wide text-black/40 font-extrabold">MOQ: 50 Pcs</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="bg-white py-1 border border-black/5 flex flex-col">
                      <span className="text-[7.5px] text-black/40 uppercase">50-199</span>
                      <span className="font-extrabold text-black">$28.00</span>
                    </div>
                    <div className="bg-white py-1 border border-black/5 flex flex-col">
                      <span className="text-[7.5px] text-black/40 uppercase">200-499</span>
                      <span className="font-extrabold text-black">$25.50</span>
                    </div>
                    <div className="bg-white py-1 border border-black/5 flex flex-col">
                      <span className="text-[7.5px] text-black/40 uppercase">500+</span>
                      <span className="font-extrabold text-black">$22.00</span>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>

          {/* RIGHT: PRODUCT INFO & SELECTION (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between py-2">
            
            {/* Upper Portion: Header, Title, Desc, Detail Lens */}
            <div className="flex flex-col gap-6">
              
              {/* Product Heading */}
              <div>
                <span 
                  className="text-[10px] uppercase tracking-[0.25em] text-black/40 font-bold block mb-2"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  WHOLESALE / FLAGSHIP BLANK
                </span>
                
                <h1 
                  onClick={handleViewDetails}
                  className="text-4xl sm:text-5xl md:text-6xl uppercase tracking-[0.02em] text-black leading-[1.05] mb-4 cursor-pointer hover:text-black/60 transition-colors duration-300 flex items-center gap-2 group/title"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  <span>H-04 BOXY HOODIE</span>
                  <ArrowUpRight className="w-7 h-7 opacity-0 group-hover/title:opacity-100 transition-opacity duration-300 stroke-[2.5]" />
                </h1>
                
                <p 
                  className="text-black/60 text-lg italic tracking-wide"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  The heavyweight loopback standard. Built for B2B streetwear drops.
                </p>
                
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-2xl font-bold tracking-tight text-black">${unitPrice.toFixed(2)} USD</span>
                  <span className="text-[10px] uppercase tracking-widest text-black/40">
                    {purchaseMode === 'sample' ? 'per sample unit' : 'per bulk unit'}
                  </span>
                </div>
              </div>

              {/* Purchase Mode Segment Control Tabs */}
              <div className="space-y-3">
                <span className="text-[9px] uppercase tracking-[0.25em] text-black/50 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Purchase intent
                </span>
                <div className="flex border border-black/10 bg-white/50 p-1 w-full">
                  <button
                    onClick={() => setPurchaseMode('sample')}
                    className={`w-1/2 py-2.5 text-center text-[10px] font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                      purchaseMode === 'sample' 
                        ? 'bg-black text-[#f8f8f6] shadow-sm' 
                        : 'text-black/55 hover:text-black'
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Order Sample
                  </button>
                  <button
                    onClick={() => setPurchaseMode('bulk')}
                    className={`w-1/2 py-2.5 text-center text-[10px] font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                      purchaseMode === 'bulk' 
                        ? 'bg-black text-[#f8f8f6] shadow-sm' 
                        : 'text-black/55 hover:text-black'
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Bulk Production (50+ MOQ)
                  </button>
                </div>
                <p className="text-[10px] text-black/60 font-light leading-relaxed">
                  {purchaseMode === 'sample' 
                    ? 'Order individual sample blanks to inspect weight, fit drape, and print capability. Sample blanks ship immediately.'
                    : 'Initiate custom B2B manufacturing run with volume price breaks, custom dyeing, and neck labelling.'}
                </p>
              </div>

              {/* Retail Margin Visual Anchor */}
              <div className="bg-white border border-black/10 p-4 space-y-2 font-mono text-[11px] rounded-none">
                <div className="flex justify-between items-baseline">
                  <span className="text-black/45 uppercase tracking-wider">Suggested Retail Price:</span>
                  <span className="text-black font-extrabold">$110.00 - $140.00 USD</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-black/45 uppercase tracking-wider">Estimated Profit Margin:</span>
                  <span className="text-emerald-600 font-extrabold">4x - 5x Markup Potential</span>
                </div>
              </div>

              {/* Divider */}
              <div className="w-full h-[1px] bg-black/10" />

              {/* Selection Options */}
              <div className="flex flex-col gap-5">
                
                {/* Color Swatches */}
                <div>
                  <span 
                    className="text-[10px] uppercase tracking-[0.2em] text-black/40 font-bold block mb-3"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Shade: <span className="text-black ml-1 font-bold">{currentColor.name}</span>
                  </span>
                  
                  <div className="flex gap-4">
                    {colors.map((color) => (
                      <button
                        key={color.id}
                        onClick={() => setSelectedColorId(color.id)}
                        className={`relative w-8 h-8 rounded-none border transition-all duration-300 ${selectedColorId === color.id ? 'border-black scale-110' : 'border-black/20 hover:border-black/60'}`}
                        aria-label={`Select color ${color.name}`}
                      >
                        <span 
                          className="absolute inset-[3px]" 
                          style={{ backgroundColor: color.bgHex }}
                        />
                        {selectedColorId === color.id && (
                          <span className="absolute inset-0 flex items-center justify-center text-white mix-blend-difference">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span 
                      className="text-[10px] uppercase tracking-[0.2em] text-black/40 font-bold"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      Size: <span className="text-black font-bold">{selectedSize}</span>
                    </span>
                    <button 
                      onClick={() => setIsSizingOpen(true)}
                      className="text-[10px] uppercase tracking-widest text-black/50 hover:text-black border-b border-black/20 hover:border-black transition-all py-0.5"
                      id="size-guide-trigger"
                    >
                      Size Guide
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    {SIZES.map((size) => {
                      const isSelected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`py-3 text-xs tracking-widest font-semibold transition-all duration-300 border uppercase rounded-none ${isSelected ? 'bg-black text-white border-black' : 'bg-transparent text-black/70 border-black/10 hover:border-black/40 hover:text-black'}`}
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Selector */}
                <div>
                  <span 
                    className="text-[10px] uppercase tracking-[0.2em] text-black/40 font-bold block mb-3"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {purchaseMode === 'sample' ? 'Quantity (Sample Limit: 10)' : 'Quantity (MOQ: 50 | Steps of 10)'}
                  </span>
                  <div className="flex w-36 border border-black/10 bg-transparent">
                    <button
                      onClick={() => handleQuantityChange(quantity - (purchaseMode === 'sample' ? 1 : 10))}
                      className="flex-1 py-2.5 flex items-center justify-center text-black/50 hover:text-black hover:bg-black/5 transition-colors border-r border-black/10 cursor-pointer"
                      aria-label={purchaseMode === 'sample' ? "Decrease quantity by 1" : "Decrease quantity by 10"}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="flex-grow flex items-center justify-center text-xs font-mono font-bold select-none">
                      {quantity}
                    </span>
                    <button
                      onClick={() => handleQuantityChange(quantity + (purchaseMode === 'sample' ? 1 : 10))}
                      className="flex-1 py-2.5 flex items-center justify-center text-black/50 hover:text-black hover:bg-black/5 transition-colors border-l border-black/10 cursor-pointer"
                      aria-label={purchaseMode === 'sample' ? "Increase quantity by 1" : "Increase quantity by 10"}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

              </div>

              {/* Dynamic B2B order summary before adding to bag */}
              <div className="mt-4 border-t border-black/10 pt-4 flex flex-col gap-1 text-[11px] font-mono text-black/60 bg-black/[0.02] p-3.5 border">
                <div className="flex justify-between">
                  <span>PIECE UNIT PRICE:</span>
                  <span className="text-black font-bold">${unitPrice.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between">
                  <span>TOTAL BATCH QUANTITY:</span>
                  <span className="text-black font-bold">{quantity} Pcs</span>
                </div>
                <div className="flex justify-between text-xs text-black font-extrabold border-t border-black/10 pt-2">
                  <span>ESTIMATED TOTAL:</span>
                  <span>${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</span>
                </div>
              </div>

            </div>

            {/* Bottom Portion: Add to Bag, Design in Lab, & Wishlist Buttons */}
            <div className="flex flex-col gap-4 mt-8">
              <div className="flex gap-4">
                
                {/* Add To Bag Button */}
                <button
                  disabled={isAdding}
                  onClick={handleAddToBag}
                  className="flex-1 bg-black text-white border border-black py-5 px-4 flex justify-between items-center group/btn font-bold tracking-widest hover:bg-transparent hover:text-black transition-all duration-500 rounded-none disabled:opacity-75 disabled:cursor-not-allowed select-none cursor-pointer"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  <div className="flex items-center gap-3">
                    {isAdding ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white group-hover/btn:text-black" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span className="text-[10px]">RESERVING BATCH...</span>
                      </>
                    ) : (
                      <span className="text-[10px]">ADD BATCH TO BAG</span>
                    )}
                  </div>
                  {!isAdding && (
                    <motion.div
                      animate={{ x: [0, 4, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                    >
                      <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                    </motion.div>
                  )}
                </button>

                {/* Design in Customizer Studio Button */}
                <button
                  onClick={() => {
                    // Sync selected canvas ID in localStorage
                    localStorage.setItem('tca_selected_canvas_id', 'h-04-hoodie');
                    // Dispatch sync customizer event
                    window.dispatchEvent(new Event('tca_sync_customizer'));
                    // Scroll to Customizer
                    const element = document.getElementById('outfit-customizer');
                    if (element) {
                      element.scrollIntoView({ behavior: 'smooth' });
                    }
                    toast.success('H-04 Hoodie base loaded in Design Lab');
                  }}
                  className="flex-1 border border-black py-5 px-4 flex justify-between items-center group/customizer font-bold tracking-widest bg-transparent text-black hover:bg-black hover:text-white transition-all duration-500 rounded-none select-none cursor-pointer"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  <span className="text-[10px] uppercase">Design in Lab</span>
                  <Sparkles size={13} className="group-hover/customizer:rotate-12 transition-transform animate-pulse" />
                </button>

              </div>

              {/* Wishlist/Favorite Button */}
              <button
                onClick={toggleFavorite}
                className={`w-full py-4 border flex justify-center items-center gap-3 transition-all duration-300 rounded-none cursor-pointer ${isFavorited ? 'bg-red-950/20 border-red-500 text-red-500' : 'border-black/20 hover:border-black hover:text-black text-black/50'}`}
                aria-label="Add to wishlist"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                <Heart size={16} fill={isFavorited ? 'currentColor' : 'transparent'} className={isFavorited ? 'animate-pulse' : ''} />
                <span className="text-[10px] uppercase tracking-widest font-bold">
                  {isFavorited ? 'Saved in Editorial Archives' : 'Save to Editorial Archives'}
                </span>
              </button>

            </div>

          </div>

        </div>
      </div>
      {/* Sizing Guide Modal */}
      <SizingGuideModal
        isOpen={isSizingOpen}
        onClose={() => setIsSizingOpen(false)}
        onSizingQuery={onSizingQuery}
      />
    </section>
  );
}
