import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ArrowRight, Plus } from 'lucide-react';
import { CatalogProduct } from '../types';
import { optimizeImageUrl } from '../utils/imageOptimizer';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  products: CatalogProduct[];
  onViewDetails: (product: CatalogProduct) => void;
  onAddToCart: (item: any) => void;
}

const POPULAR_SEARCHES = ['Coat', 'Shell', 'Hoodie', 'Vest', 'Blazer'];

export function SearchOverlay({
  isOpen,
  onClose,
  products,
  onViewDetails,
  onAddToCart,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');

  // Reset query when overlay opens/closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
    }
  }, [isOpen]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [query, products]);

  const handleQuickAdd = (product: CatalogProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      priceString: product.priceString,
      color: product.colors?.[0]?.name || 'Standard',
      size: '48',
      quantity: 1,
      image: product.image,
    });
    onClose();
  };

  const handleSelectResult = (product: CatalogProduct) => {
    onViewDetails(product);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-lg flex flex-col p-6 sm:p-12 text-[#fcf9f8]"
        >


          {/* TOP BAR */}
          <div className="relative z-10 w-full flex justify-between items-center pb-6 border-b border-white/10">
            <span 
              className="text-[9px] uppercase tracking-[0.3em] font-bold opacity-45"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              ARCHIVE INDEX QUERY
            </span>
            <button
              onClick={onClose}
              className="w-12 h-12 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300"
              id="search-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* MAIN SEARCH WRAPPER */}
          <div className="relative z-10 flex-1 w-full max-w-[900px] mx-auto flex flex-col justify-center py-16">
            
            {/* LARGE INPUT AREA */}
            <div className="relative flex items-center border-b-2 border-white/20 focus-within:border-white transition-colors duration-500 py-6 mb-8">
              <Search className="w-8 h-8 text-white/30 mr-6 flex-shrink-0" />
              <input
                type="text"
                placeholder="ENTER SEARCH QUERY"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="bg-transparent flex-1 text-2xl sm:text-4xl lg:text-5xl uppercase tracking-widest placeholder:text-white/10 focus:outline-none font-bold"
                style={{ fontFamily: "'Anton', sans-serif" }}
                id="search-overlay-input"
                autoFocus
              />
            </div>

            {/* POPULAR SEARCHES (IF QUERY IS EMPTY) */}
            <AnimatePresence mode="wait">
              {!query ? (
                <motion.div
                  key="popular"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 text-left"
                >
                  <span 
                    className="text-[9px] uppercase tracking-[0.25em] text-white/30 font-bold block"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Active Registries
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {POPULAR_SEARCHES.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => setQuery(tag)}
                        className="text-xs uppercase tracking-widest border border-white/15 hover:border-white hover:bg-white hover:text-black py-2.5 px-5 transition-all duration-300 font-bold"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* LIVE RESULTS GRID */
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex-1 overflow-y-auto space-y-6 max-h-[45vh] pr-2 text-left"
                >
                  <span 
                    className="text-[9px] uppercase tracking-[0.25em] text-white/30 font-bold block border-b border-white/5 pb-2"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Query output: {results.length} matches
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {results.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleSelectResult(product)}
                        className="flex gap-4 p-3 border border-white/10 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04] transition-all duration-300 cursor-pointer group"
                      >
                        {/* Thumbnail */}
                        <div className="w-16 h-20 bg-[#121212] overflow-hidden flex-shrink-0 border border-white/10">
                          <img 
                            src={optimizeImageUrl(product.image, 300)} 
                            alt={product.name} 
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {/* Details */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                          <div>
                            <h4 className="text-xs uppercase font-extrabold truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
                              {product.name}
                            </h4>
                            <p className="text-[10px] text-white/40 font-light truncate mt-1">
                              {product.description}
                            </p>
                          </div>

                          <div className="flex justify-between items-center mt-2">
                            <span className="text-xs font-semibold">{product.priceString}</span>
                            <button
                              onClick={(e) => handleQuickAdd(product, e)}
                              className="text-[9px] uppercase tracking-widest font-bold text-white opacity-0 group-hover:opacity-100 hover:text-[#a3a39e] transition-all flex items-center gap-1 focus:outline-none"
                              style={{ fontFamily: "'Outfit', sans-serif" }}
                            >
                              QUICK ADD <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {results.length === 0 && (
                    <div className="py-12 text-center opacity-30">
                      <span 
                        className="text-xs uppercase tracking-widest font-bold"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        No entries matching your query
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* SYSTEM INFO FOOTER */}
          <div className="relative z-10 w-full flex justify-between items-center text-[8px] uppercase tracking-[0.2em] opacity-35 font-semibold" style={{ fontFamily: "'Outfit', sans-serif" }}>
            <span>©2026 The Collaborative Archive</span>
            <span>Query Engine v1.0.2</span>
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
}
