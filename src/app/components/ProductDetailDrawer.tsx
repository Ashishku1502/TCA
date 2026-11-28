import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Minus, Heart, ArrowRight, Zap, ShieldCheck, RotateCcw, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { CatalogProduct, CartItem } from '../types';
import { Magnetic } from './Magnetic';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { SizingGuideModal } from './SizingGuideModal';

interface ProductDetailDrawerProps {
  product: CatalogProduct | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onToggleWishlist: (productId: string) => void;
  isFavorited: boolean;
  onExpressBuy?: (item: Omit<CartItem, 'id'>) => void;
  onSizingQuery?: (query: { height: number; weight: number; preference: string; size: number }) => void;
}

export function ProductDetailDrawer({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onToggleWishlist,
  isFavorited,
  onExpressBuy,
  onSizingQuery,
}: ProductDetailDrawerProps) {
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('48');
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isSizingOpen, setIsSizingOpen] = useState(false);

  const [recommendedSize, setRecommendedSize] = useState<string | null>(() => {
    return localStorage.getItem('tca_recommended_size');
  });

  useEffect(() => {
    const handleSizeUpdate = () => {
      setRecommendedSize(localStorage.getItem('tca_recommended_size'));
    };
    window.addEventListener('tcaSizeUpdated', handleSizeUpdate);
    return () => window.removeEventListener('tcaSizeUpdated', handleSizeUpdate);
  }, []);

  // Initialize selected color and size when product changes
  useEffect(() => {
    if (product) {
      const defaultColor = product.colors?.[0]?.name || 'Standard';
      setSelectedColor(defaultColor);
      setSelectedSize(recommendedSize || '48');
      setQuantity(1);
    }
  }, [product, recommendedSize]);

  if (!product) return null;

  const colors = product.colors || [
    { name: 'Core Black', hex: '#0f0f10', image: product.image },
    { name: 'Distressed Grey', hex: '#374151', image: product.altImage },
  ];
  const sizes = product.sizes || ['46', '48', '50', '52'];
  const specs = product.specs || [
    'Handcrafted construction details',
    'Heavyweight premium fabric selection',
    'Custom tailored relaxed fit geometry',
  ];

  const activeColorObject = colors.find((c) => c.name === selectedColor) || colors[0];

  const handleAdd = () => {
    setIsAdding(true);
    setTimeout(() => {
      setIsAdding(false);
      onAddToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        priceString: product.priceString,
        color: selectedColor,
        size: selectedSize,
        quantity,
        image: activeColorObject.image || product.image,
      });
      toast.success(`Added ${quantity} x ${product.name} to bag.`, {
        description: `Shade: ${selectedColor} / Size: ${selectedSize}`,
      });
      onClose();
    }, 1200);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* BACKDROP */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150]"
          />

          {/* DETAIL PANEL */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[500px] bg-[#0a0a0a] border-l border-white/10 text-[#fcf9f8] z-[151] flex flex-col justify-between"
          >

            {/* HEADER */}
            <div className="relative z-10 p-6 md:p-8 border-b border-white/10 flex justify-between items-center bg-[#0d0d0e]">
              <div className="flex flex-col gap-1">
                <span 
                  className="text-[9px] uppercase tracking-[0.3em] font-bold text-white/50"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  GARMENT SPECIFICATIONS
                </span>
                <h2 
                  className="text-lg uppercase tracking-wider font-extrabold"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  {product.name}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* PANEL CONTENT */}
            <div className="relative z-10 flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
              
              {/* Product Image Stage */}
              <div className="relative w-full aspect-[4/5] bg-[#121212] overflow-hidden border border-white/10">
                <img 
                  src={optimizeImageUrl(activeColorObject.image, 800)} 
                  alt={product.name} 
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-1000 hover:scale-105"
                />
              </div>
              {/* Title, Description & Pricing */}
              <div className="space-y-4">
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-2xl font-bold tracking-tight text-white">{product.priceString}</span>
                  <span className="text-[9px] uppercase tracking-widest text-[#a3a39e]">{product.category} archive</span>
                </div>
                <p className="text-xs text-white/60 font-light leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Dynamic specs details list */}
              <div className="space-y-3 pt-2">
                <span className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                  Material Construction
                </span>
                <ul className="text-xs text-white/70 space-y-2 list-disc list-inside font-light">
                  {specs.map((spec, i) => (
                    <li key={i}>{spec}</li>
                  ))}
                </ul>
              </div>

              {/* Color swatches */}
              <div className="space-y-3">
                <span className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                  Select shade: <span className="text-white ml-1 font-bold">{selectedColor}</span>
                </span>
                <div className="flex gap-3">
                  {colors.map((color) => (
                    <button
                      key={color.name}
                      onClick={() => setSelectedColor(color.name)}
                      className={`relative w-8 h-8 rounded-none border transition-all duration-300 ${selectedColor === color.name ? 'border-white scale-110' : 'border-white/20 hover:border-white/60'}`}
                    >
                      <span className="absolute inset-[3px]" style={{ backgroundColor: color.hex }} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Sizes Grid */}
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                    Select dimension size
                  </span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setIsSizingOpen(true)}
                      className="text-[8px] uppercase tracking-widest text-white/40 hover:text-white border-b border-white/20 hover:border-white transition-all py-0.5"
                      id="drawer-size-guide-trigger"
                    >
                      Size Guide
                    </button>
                    {recommendedSize && (
                      <span className="text-[8px] uppercase tracking-[0.15em] text-emerald-400 font-extrabold" style={{ fontFamily: "'Inter', sans-serif" }}>
                        [ REC: {recommendedSize} ]
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {sizes.map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(sz)}
                      className={`py-3 text-xs tracking-widest font-semibold transition-all duration-300 border uppercase rounded-none ${selectedSize === sz ? 'bg-white text-black border-white' : 'bg-transparent text-white/70 border-white/10 hover:border-white/40 hover:text-white'}`}
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Size Chart spec sheet matrix */}
              {product.sizeChart && product.sizeChart.headers && product.sizeChart.headers.length > 0 && (
                <div className="space-y-3 pt-2 font-mono">
                  <span className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                    Size Spec Sheet Matrix
                  </span>
                  <div className="overflow-x-auto max-w-full border border-white/10 bg-black/40">
                    <table className="w-full text-left border-collapse text-[10px]">
                      <thead>
                        <tr className="border-b border-white/20 bg-white/5 text-white font-bold">
                          {product.sizeChart.headers.map((h, idx) => (
                            <th key={idx} className="p-2 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {product.sizeChart.rows.map((row, rIdx) => {
                          const headers = product.sizeChart!.headers.map(hdr => hdr.toUpperCase());
                          let sizeColIdx = headers.findIndex(hdr => hdr.includes('SIZE') || hdr.includes('EU') || hdr.includes('US'));
                          if (sizeColIdx === -1) sizeColIdx = 0;
                          
                          const isActiveRow = row[sizeColIdx] === selectedSize;
                          
                          return (
                            <tr 
                              key={rIdx} 
                              className={`border-b border-white/5 transition-colors ${
                                isActiveRow ? 'bg-white text-black font-bold' : 'text-white/70 hover:bg-white/5'
                              }`}
                            >
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-2">{cell}</td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="space-y-3">
                <span className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold block" style={{ fontFamily: "'Inter', sans-serif" }}>
                  Quantity
                </span>
                <div className="flex w-32 border border-white/10 bg-transparent">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="flex-grow py-2 flex items-center justify-center text-white/40 hover:text-white border-r border-white/10"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 flex items-center justify-center text-xs font-semibold select-none">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="flex-grow py-2 flex items-center justify-center text-white/40 hover:text-white border-l border-white/10"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>

            {/* ACTION PANEL */}
            <div className="relative z-10 p-6 md:p-8 bg-[#0d0d0e] border-t border-white/10 flex flex-col gap-3">
              <div className="flex gap-4">
                {/* Add button */}
                <Magnetic range={50} strength={0.3}>
                  <button
                    onClick={handleAdd}
                    disabled={isAdding}
                    className="w-full bg-white text-black py-4 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-500 group select-none disabled:opacity-80"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                    id="drawer-add-to-bag-btn"
                  >
                    {isAdding ? (
                      <span className="text-xs uppercase">RESERVING...</span>
                    ) : (
                      <>
                        <span className="text-xs">ADD TO BAG</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </Magnetic>

                {/* Wishlist toggle */}
                <button
                  onClick={() => {
                    onToggleWishlist(product.id);
                  }}
                  className={`w-[60px] flex-shrink-0 border flex justify-center items-center transition-all duration-300 ${isFavorited ? 'bg-red-950/20 border-red-500 text-red-500' : 'border-white/10 hover:border-white hover:text-white text-white/50'}`}
                  aria-label="Add to wishlist"
                >
                  <Heart size={18} fill={isFavorited ? 'currentColor' : 'transparent'} className={isFavorited ? 'animate-pulse' : ''} />
                </button>
              </div>

              {onExpressBuy && (
                <button
                  onClick={() => {
                    onExpressBuy({
                      productId: product.id,
                      name: product.name,
                      price: product.price,
                      priceString: product.priceString,
                      color: selectedColor,
                      size: selectedSize,
                      quantity: quantity,
                      image: activeColorObject.image || product.image,
                    });
                    onClose();
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-[#fcf9f8] border border-emerald-600 py-3.5 px-6 flex justify-between items-center group/express-btn text-xs font-extrabold tracking-widest transition-all duration-300 select-none cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <span className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 fill-current animate-pulse" />
                    <span>EXPRESS BUY NOW</span>
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              )}

              {/* Trust Strip */}
              <div className="flex items-center justify-center gap-4 text-[7px] text-white/40 uppercase tracking-wider font-semibold pt-2 border-t border-white/5">
                <span className="flex items-center gap-1"><ShieldCheck size={10} className="text-emerald-400" /> 30-day guarantee</span>
                <span className="flex items-center gap-1"><RotateCcw size={10} className="text-blue-400" /> Free returns</span>
                <span className="flex items-center gap-1"><Truck size={10} className="text-indigo-400" /> Tracked shipping</span>
              </div>
            </div>

            {/* Sizing Guide Modal inside Drawer */}
            <SizingGuideModal
              isOpen={isSizingOpen}
              onClose={() => setIsSizingOpen(false)}
              onSizingQuery={onSizingQuery}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
