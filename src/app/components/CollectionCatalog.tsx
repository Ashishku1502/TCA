import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Plus, Heart, ArrowUpRight, Sparkles, X, Zap, Star } from 'lucide-react';
import { toast } from 'sonner';
import { CatalogProduct, CartItem, WishlistItem } from '../types';
import { CATALOG_PRODUCTS } from '../data/products';
import { optimizeImageUrl } from '../utils/imageOptimizer';

interface CollectionCatalogProps {
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onViewDetails: (product: CatalogProduct) => void;
  wishlistItems: WishlistItem[];
  onToggleWishlist: (productId: string) => void;
  onViewAllProducts: () => void;
  products?: CatalogProduct[];
  onExpressBuy?: (item: Omit<CartItem, 'id'>) => void;
}

const getB2BSpecPills = (id: string) => {
  switch (id) {
    case 'h-04-hoodie':
      return ['480 GSM', 'Loopback Cotton', 'MOQ: 50 Pcs'];
    case 't-09-tee':
      return ['280 GSM', 'Combed Cotton', 'MOQ: 50 Pcs'];
    case 'p-08-pant':
      return ['420 GSM', 'Brushed Fleece', 'MOQ: 50 Pcs'];
    case 's-06-shorts':
      return ['360 GSM', 'French Terry', 'MOQ: 50 Pcs'];
    case 'u-02-jacket':
      return ['10oz Twill', 'Gabardine Cotton', 'MOQ: 50 Pcs'];
    case 'u-03-coverall':
      return ['14oz Canvas', 'Double Knees', 'MOQ: 50 Pcs'];
    default:
      return ['Premium Blank', 'MOQ: 50 Pcs'];
  }
};

export function CollectionCatalog({ 
  onAddToCart, 
  onViewDetails,
  wishlistItems,
  onToggleWishlist,
  onViewAllProducts,
  products = CATALOG_PRODUCTS
}: CollectionCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | 'fleece' | 'tees' | 'uniforms'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);

  // Quick Add UI states
  const [quickAddProductId, setQuickAddProductId] = useState<string | null>(null);
  const [quickAddSelectedColor, setQuickAddSelectedColor] = useState<string>('');
  const [quickAddSelectedSize, setQuickAddSelectedSize] = useState<string>('');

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
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      let matchesCategory = true;
      if (activeCategory === 'fleece') {
        matchesCategory = product.category === 'outerwear';
      } else if (activeCategory === 'tees') {
        matchesCategory = product.category === 'tops';
      } else if (activeCategory === 'uniforms') {
        matchesCategory = product.category === 'utility';
      }
      
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch = (product.name || '').toLowerCase().includes(q) ||
                            (product.description || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery, products]);

  const visibleProducts = useMemo(() => {
    return filteredProducts.slice(0, 12);
  }, [filteredProducts]);

  const handleQuickAddClick = (product: CatalogProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (product.stock === 0) {
      toast.error('Out of Stock', { description: `${product.name} is currently sold out.` });
      return;
    }

    setQuickAddProductId(product.id);
    setQuickAddSelectedColor(product.colors?.[0]?.name || 'Standard');
    setQuickAddSelectedSize(recommendedSize || product.sizes?.[0] || 'M');
  };

  const handleConfirmQuickAdd = (product: CatalogProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const activeColorObject = product.colors?.find(c => c.name === quickAddSelectedColor) || product.colors?.[0];
    const imageToUse = activeColorObject?.image || product.image;
    const finalPrice = product.salePrice !== undefined && product.salePrice !== null ? product.salePrice : product.price;
    
    const qty = 50; // B2B MOQ standard quick-add quantity
    const totalCost = finalPrice * qty;
    const finalPriceString = `$${finalPrice.toFixed(2)} USD`;

    onAddToCart({
      productId: product.id,
      name: product.name,
      price: finalPrice,
      priceString: finalPriceString,
      color: quickAddSelectedColor,
      size: quickAddSelectedSize,
      quantity: qty,
      image: imageToUse,
    });

    toast.success(`Quick Added MOQ: 50 x ${product.name}`, {
      description: `Wholesale batch size 50 added to bag (Est: $${totalCost.toFixed(2)} USD).`,
    });

    setQuickAddProductId(null);
  };

  return (
    <section 
      id="collection-catalog" 
      className="relative w-full bg-[#0a0a0a] text-[#fcf9f8] px-6 md:px-12 py-24 md:py-32 border-t border-white/10"
    >
      {/* SECTION TITLE & META */}
      <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center border-b border-white/10 z-10 bg-[#0a0a0a]/80 backdrop-blur-md">
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          03.5 / COLLECTION REGISTER
        </span>
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Active Series
        </span>
      </div>

      <div className="w-full max-w-[1440px] mx-auto mt-8">
        
        {/* HEADER & FILTERS BAR */}
        <div className="flex flex-col gap-8 mb-16 md:mb-24 border-b border-white/10 pb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <p className="text-white/50 text-sm max-w-sm font-light order-2 md:order-1">
              Explore deconstructed technical wear engineered for premium architectural wardrobes.
            </p>
            {/* FILTER CONTROLS & SEARCH */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto order-1 md:order-2 relative z-20">
              {/* Search */}
              <div className="relative flex items-center border border-white/15 focus-within:border-white transition-colors duration-300 py-2.5 px-4 bg-transparent max-w-xs">
                <Search className="w-4 h-4 text-white/40 mr-3" />
                <input
                  type="text"
                  placeholder="SEARCH CATALOG"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-xs uppercase tracking-widest placeholder:text-white/20 focus:outline-none w-full font-medium"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                  id="catalog-search"
                />
              </div>

              {/* Filter Tabs */}
              <div className="flex border border-white/15 overflow-x-auto scrollbar-none select-none">
                {[
                  { id: 'all', label: 'ALL BLANKS' },
                  { id: 'fleece', label: 'FLEECE & SWEATS' },
                  { id: 'tees', label: 'TEE MATRIX' },
                  { id: 'uniforms', label: 'UNIFORMS & SHORTS' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id as any)}
                    className={`shrink-0 py-3 px-3.5 sm:px-4 text-[9px] uppercase tracking-widest font-bold border-r last:border-r-0 border-white/15 transition-all duration-300 cursor-pointer whitespace-nowrap ${
                      activeCategory === cat.id ? 'bg-white text-black' : 'hover:bg-white/5 text-white/50'
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <h2 
            className="text-4xl xs:text-5xl sm:text-[6.5rem] md:text-[8.5rem] lg:text-[12rem] leading-[0.9] tracking-[0.02em] uppercase text-white font-black pointer-events-none relative z-10"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            WHOLESALE CATALOG
          </h2>
        </div>

        {/* CATALOG GRID */}
        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16 items-start"
        >
          <AnimatePresence mode="popLayout">
            {visibleProducts.map((product) => {
              const isFavorited = wishlistItems.some((item) => item.id === product.id);
              const isQuickAddOpen = quickAddProductId === product.id;
              const specPills = getB2BSpecPills(product.id);

              return (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col gap-6 relative group"
                >
                  {/* Image Container with Hover reveal */}
                  <div 
                    className="relative w-full aspect-[4/5] bg-[#121212] overflow-hidden border border-white/10 cursor-pointer"
                    onMouseEnter={() => setHoveredProductId(product.id)}
                    onMouseLeave={() => setHoveredProductId(null)}
                    onClick={() => onViewDetails(product)}
                  >
                    {/* Normal view */}
                    <img 
                      src={optimizeImageUrl(product.image, 800)} 
                      alt={product.name} 
                      loading="lazy"
                      decoding="async"
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1200ms] ${hoveredProductId === product.id ? 'opacity-0' : 'opacity-100'}`}
                    />
                    {/* Hover detail view (deferred source load to optimize initial page loading) */}
                    <img 
                      src={hoveredProductId === product.id ? optimizeImageUrl(product.altImage, 800) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'} 
                      alt={`${product.name} detail`} 
                      loading="lazy"
                      decoding="async"
                      className={`absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-[2000ms] group-hover:scale-100 ${hoveredProductId === product.id ? 'opacity-100' : 'opacity-0'}`}
                    />

                    {/* Sold Out Blur Overlay */}
                    {product.stock === 0 && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-[1.5px] flex items-center justify-center z-10">
                        <span className="bg-[#fcf9f8] text-black text-[9px] font-extrabold tracking-[0.25em] uppercase px-3 py-1.5">
                          SOLD OUT
                        </span>
                      </div>
                    )}

                    {/* Gradient scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

                    {/* Quick Add Overlay Trigger */}
                    {product.stock !== 0 && (
                      <button
                        onClick={(e) => handleQuickAddClick(product, e)}
                        className="absolute bottom-6 right-6 w-12 h-12 bg-white text-black border border-white flex items-center justify-center translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 hover:bg-transparent hover:text-white rounded-none z-10 cursor-pointer"
                        aria-label={`Quick add MOQ ${product.name} to bag`}
                        id={`quick-add-${product.id}`}
                      >
                        <Plus className="w-5 h-5 animate-pulse" />
                      </button>
                    )}

                    {/* Quick Save Heart Toggle */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product.id);
                      }}
                      className={`absolute top-4 right-4 w-10 h-10 border flex justify-center items-center transition-all duration-300 z-10 rounded-none cursor-pointer ${
                        isFavorited
                          ? 'bg-red-950/40 border-red-500 text-red-500'
                          : 'bg-black/60 border-white/10 text-white/50 hover:text-white hover:border-white'
                      }`}
                      aria-label={`Save ${product.name} to archives`}
                    >
                      <Heart size={14} fill={isFavorited ? 'currentColor' : 'transparent'} className={isFavorited ? 'animate-pulse' : ''} />
                    </button>

                    {/* Left Side Tag strip (Discount & Recommended Sizing) */}
                    <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start z-10">
                      {product.salePrice !== undefined && product.salePrice !== null && (
                        <div className="bg-[#dc2626] text-white px-3 py-1 text-[8px] uppercase tracking-widest font-extrabold opacity-95" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          -{Math.round(((product.price - product.salePrice) / product.price) * 100)}% OFF
                        </div>
                      )}
                      <div className="bg-black/60 backdrop-blur-sm border border-white/10 px-3 py-1 text-[8px] uppercase tracking-widest font-bold opacity-80" style={{ fontFamily: "'Outfit', sans-serif" }}>
                        {product.category}
                      </div>
                      {recommendedSize && (
                        <div className="bg-white text-black px-3 py-0.5 text-[8px] uppercase tracking-widest font-extrabold opacity-95" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          REC. SIZE: {recommendedSize}
                        </div>
                      )}
                    </div>

                    {/* Low Stock Ticker */}
                    {product.stock !== undefined && product.stock > 0 && product.stock <= 5 && (
                      <div className="absolute bottom-6 left-6 z-10 bg-[#ea580c] text-white px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-wider font-mono">
                        ONLY {product.stock} SAMPLES LEFT
                      </div>
                    )}

                    {/* Dark Theme B2B MOQ Quick Add Overlay */}
                    {isQuickAddOpen && (
                      <div 
                        className="absolute inset-0 bg-[#0d0d0d]/98 backdrop-blur-sm z-20 flex flex-col justify-between p-5 border border-white/10 text-white"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-between items-center pb-2.5 border-b border-white/10">
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/90">
                            B2B Quick MOQ Selector
                          </span>
                          <button 
                            onClick={() => setQuickAddProductId(null)}
                            className="w-6 h-6 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors"
                          >
                            <X size={10} />
                          </button>
                        </div>

                        {/* Color choice */}
                        <div className="space-y-1.5 text-left my-1.5">
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-white/40 block">
                            1. Select Shade: <span className="text-white font-bold">{quickAddSelectedColor}</span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(product.colors || [
                              { name: 'Core Black', hex: '#0f0f10', image: product.image },
                              { name: 'Distressed Grey', hex: '#374151', image: product.altImage }
                            ]).map((c) => (
                              <button
                                key={c.name}
                                onClick={() => setQuickAddSelectedColor(c.name)}
                                className={`w-5.5 h-5.5 border flex items-center justify-center p-0.5 transition-all ${
                                  quickAddSelectedColor === c.name ? 'border-white scale-110' : 'border-white/10'
                                }`}
                                title={c.name}
                              >
                                <span className="w-full h-full" style={{ backgroundColor: c.hex }} />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Size choice */}
                        <div className="space-y-1.5 text-left mb-3">
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-white/40 block">
                            2. Select Size: <span className="text-white font-bold">{quickAddSelectedSize}</span>
                          </span>
                          <div className="grid grid-cols-5 gap-1.5">
                            {(product.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map((sz) => (
                              <button
                                key={sz}
                                onClick={() => setQuickAddSelectedSize(sz)}
                                className={`py-1 text-[9px] font-bold border transition-all ${
                                  quickAddSelectedSize === sz 
                                    ? 'bg-white border-white text-black' 
                                    : 'border-white/15 text-white/60 hover:border-white'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Confirm */}
                        <button
                          onClick={(e) => handleConfirmQuickAdd(product, e)}
                          className="w-full py-2.5 bg-white text-black text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-1.5 hover:bg-white/90 transition-colors cursor-pointer"
                        >
                          <Zap size={10} className="fill-black" />
                          <span>Quick Add 50 Units</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Text details card */}
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex flex-col gap-2 max-w-[65%]">
                      <h3 
                        className="text-base uppercase tracking-wider font-extrabold text-white group-hover:text-[#a3a39e] transition-colors duration-300"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        {product.name}
                      </h3>
                      
                      {/* Ratings stars display */}
                      {product.rating && (
                        <div className="flex items-center gap-1 text-xs text-white/50 select-none">
                          <div className="flex items-center text-[#eab308]">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star 
                                key={idx} 
                                size={10} 
                                className={idx < Math.floor(product.rating?.average || 0) ? "fill-[#eab308] text-[#eab308]" : "text-white/10"} 
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[9px] font-bold ml-1 text-white">{product.rating.average}</span>
                          <span className="text-[9px] text-white/30">({product.rating.count})</span>
                        </div>
                      )}

                      <p className="text-[11px] text-white/50 font-light leading-relaxed mb-1.5 mt-0.5">
                        {product.description}
                      </p>
                      
                      {/* B2B TECHNICAL SPEC PILLS */}
                      <div className="flex flex-wrap gap-1.5">
                        {specPills.map((pill, idx) => (
                          <span 
                            key={idx}
                            className="bg-white/5 border border-white/10 text-white/40 text-[7.5px] uppercase tracking-widest font-bold px-2 py-0.5"
                            style={{ fontFamily: "'Outfit', sans-serif" }}
                          >
                            {pill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end gap-2.5">
                      <div className="text-base font-semibold block text-white font-mono flex items-center gap-1.5">
                        {product.salePrice !== undefined && product.salePrice !== null ? (
                          <>
                            <span className="line-through text-white/30 text-xs font-normal">${product.price}</span>
                            <span className="text-[#dc2626] font-bold">${product.salePrice}</span>
                          </>
                        ) : (
                          <span>{product.priceString.replace(' / Unit', '')}</span>
                        )}
                      </div>
                      
                      <div className="flex gap-3.5 mt-0.5">
                        {/* Customize studio shortcut */}
                        {['h-04-hoodie', 't-09-tee', 'p-08-pant', 's-06-shorts'].includes(product.id) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              let canvasId = product.id;
                              if (product.id === 'p-08-pant') canvasId = 'p-02-pant';
                              if (product.id === 's-06-shorts') canvasId = 's-11-shorts';
                              
                              localStorage.setItem('tca_selected_canvas_id', canvasId);
                              window.dispatchEvent(new Event('tca_sync_customizer'));
                              
                              const element = document.getElementById('outfit-customizer');
                              if (element) {
                                element.scrollIntoView({ behavior: 'smooth' });
                              }
                              toast.success(`${product.name} template loaded in Design Lab`);
                            }}
                            className="text-[8px] uppercase tracking-[0.2em] font-extrabold text-[#a3a39e] hover:text-white flex items-center gap-1 focus:outline-none cursor-pointer"
                            style={{ fontFamily: "'Outfit', sans-serif" }}
                          >
                            <span>Design</span>
                            <Sparkles size={8} className="text-[#a3a39e] group-hover:text-white" />
                          </button>
                        )}
                        
                        <button 
                          onClick={() => onViewDetails(product)}
                          className="text-[8px] uppercase tracking-[0.2em] font-extrabold text-white/40 hover:text-white flex items-center gap-1 focus:outline-none cursor-pointer"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          <span>Spec</span>
                          <ArrowUpRight className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Empty Search Results */}
        {filteredProducts.length === 0 && (
          <div className="text-center opacity-40 py-32 flex flex-col items-center justify-center">
            <span 
              className="text-xs uppercase tracking-[0.3em] font-bold mb-4"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              No matching archive register entries
            </span>
            <p className="text-sm font-light">
              Clear your query or active category filter to view full Series.
            </p>
          </div>
        )}

        {/* VIEW ALL PRODUCTS LINK */}
        <div className="mt-20 flex justify-center">
          <button
            onClick={onViewAllProducts}
            className="group relative px-10 py-5 bg-transparent text-white border border-white/20 font-bold tracking-[0.25em] text-xs uppercase overflow-hidden rounded-full transition-all duration-500 cursor-pointer"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            {/* Sliding/growing white background layer */}
            <span className="absolute inset-0 bg-white scale-x-0 origin-left transition-transform duration-500 ease-out group-hover:scale-x-100 z-0" />
            
            {/* Content wrapper to float above sliding layer and handle text color transition */}
            <span className="relative z-10 flex items-center gap-3 text-white group-hover:text-black transition-colors duration-500">
              <span>View All Products</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </span>
          </button>
        </div>

      </div>
    </section>
  );
}
