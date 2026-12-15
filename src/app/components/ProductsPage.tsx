import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Search, Heart, Plus, ArrowUpRight, X, ChevronDown, SlidersHorizontal, Check, Zap, Star } from 'lucide-react';
import { toast } from 'sonner';
import { CatalogProduct, CartItem, WishlistItem } from '../types';
import { CATALOG_PRODUCTS } from '../data/products';
import { optimizeImageUrl } from '../utils/imageOptimizer';

interface ProductsPageProps {
  onBackToHome: () => void;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onViewDetails: (product: CatalogProduct) => void;
  wishlistItems: WishlistItem[];
  onToggleWishlist: (productId: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  products?: CatalogProduct[];
  onExpressBuy?: (item: Omit<CartItem, 'id'>) => void;
}

type SortOption = 'featured' | 'best-selling' | 'newest' | 'price-asc' | 'price-desc';

export function ProductsPage({
  onBackToHome,
  onAddToCart,
  onViewDetails,
  wishlistItems,
  onToggleWishlist,
  cartCount,
  onOpenCart,
  wishlistCount,
  onOpenWishlist,
  onOpenSearch,
  products = CATALOG_PRODUCTS,
  onExpressBuy,
}: ProductsPageProps) {
  // State for filters
  const [typedQuery, setTypedQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'outerwear' | 'tops' | 'bottoms' | 'accessories' | 'utility'>('all');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'in-stock' | 'low-stock' | 'out-of-stock'>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1500]);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  // Quick Add UI State
  const [quickAddProductId, setQuickAddProductId] = useState<string | null>(null);
  const [quickAddSelectedColor, setQuickAddSelectedColor] = useState<string>('');
  const [quickAddSelectedSize, setQuickAddSelectedSize] = useState<string>('');

  // Recommended size state
  const [recommendedSize, setRecommendedSize] = useState<string | null>(() => {
    return localStorage.getItem('tca_recommended_size');
  });

  // Debounce search query updates
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(typedQuery);
    }, 150);
    return () => clearTimeout(timer);
  }, [typedQuery]);

  useEffect(() => {
    const handleSizeUpdate = () => {
      setRecommendedSize(localStorage.getItem('tca_recommended_size'));
    };
    window.addEventListener('tcaSizeUpdated', handleSizeUpdate);
    return () => window.removeEventListener('tcaSizeUpdated', handleSizeUpdate);
  }, []);

  // Available colors list
  const availableColors = [
    { name: 'Black', hex: '#0f0f10' },
    { name: 'White', hex: '#e5e5e0' },
    { name: 'Grey', hex: '#71717a' },
    { name: 'Olive', hex: '#3f423b' },
    { name: 'Sand', hex: '#d1b899' },
    { name: 'Blue', hex: '#1e3a8a' },
  ];

  // Check if a product matches the selected color filters
  const matchesColors = (product: CatalogProduct, selected: string[]) => {
    if (selected.length === 0) return true;
    if (!product.colors) return false;

    return product.colors.some((col) => {
      const colorName = (col?.name || '').toLowerCase();
      return selected.some((selColor) => {
        const sel = (selColor || '').toLowerCase();
        if (sel === 'black') return colorName.includes('black') || colorName.includes('onyx') || colorName.includes('dark');
        if (sel === 'white') return colorName.includes('white') || colorName.includes('cream') || colorName.includes('chalk') || colorName.includes('sand') || colorName.includes('apricot');
        if (sel === 'grey') return colorName.includes('grey') || colorName.includes('gray') || colorName.includes('cement') || colorName.includes('ash') || colorName.includes('asphalt') || colorName.includes('charcoal');
        if (sel === 'olive') return colorName.includes('olive') || colorName.includes('green') || colorName.includes('camo');
        if (sel === 'sand') return colorName.includes('sand') || colorName.includes('khaki') || colorName.includes('brown') || colorName.includes('tan') || colorName.includes('camel');
        if (sel === 'blue') return colorName.includes('blue') || colorName.includes('navy') || colorName.includes('indigo') || colorName.includes('sport');
        return false;
      });
    });
  };

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      // Category filter
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;

      // Search query filter
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch =
        (product.name || '').toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q);

      // Price filter (based on active price: salePrice ?? price)
      const activePrice = product.salePrice !== undefined && product.salePrice !== null ? product.salePrice : product.price;
      const matchesPrice = activePrice >= priceRange[0] && activePrice <= priceRange[1];

      // Color filter
      const matchesColor = matchesColors(product, selectedColors);

      // Size filter
      const matchesSize = selectedSizes.length === 0 || (product.sizes && product.sizes.some(size => selectedSizes.includes(size)));

      // Availability filter
      const stockCount = product.stock !== undefined ? product.stock : 10;
      let matchesAvailability = true;
      if (availabilityFilter === 'in-stock') {
        matchesAvailability = stockCount > 5;
      } else if (availabilityFilter === 'low-stock') {
        matchesAvailability = stockCount > 0 && stockCount <= 5;
      } else if (availabilityFilter === 'out-of-stock') {
        matchesAvailability = stockCount === 0;
      }

      return matchesCategory && matchesSearch && matchesPrice && matchesColor && matchesSize && matchesAvailability;
    });

    // Sorting
    if (sortBy === 'best-selling') {
      result.sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
    } else if (sortBy === 'newest') {
      result.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
    } else if (sortBy === 'price-asc') {
      result.sort((a, b) => {
        const pA = a.salePrice !== undefined && a.salePrice !== null ? a.salePrice : a.price;
        const pB = b.salePrice !== undefined && b.salePrice !== null ? b.salePrice : b.price;
        return pA - pB;
      });
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => {
        const pA = a.salePrice !== undefined && a.salePrice !== null ? a.salePrice : a.price;
        const pB = b.salePrice !== undefined && b.salePrice !== null ? b.salePrice : b.price;
        return pB - pA;
      });
    }

    return result;
  }, [searchQuery, selectedCategory, selectedColors, selectedSizes, availabilityFilter, priceRange, sortBy, products]);

  // Paginated visible products slice
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length, outerwear: 0, tops: 0, bottoms: 0, accessories: 0, utility: 0 };
    products.forEach(p => {
      const cat = (p.category || '').toLowerCase();
      if (cat in counts && cat !== 'all') {
        counts[cat as keyof typeof counts]++;
      }
    });
    return counts;
  }, [products]);

  // Reset pagination when filters or searches change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedColors, selectedSizes, availabilityFilter, priceRange, sortBy]);

  const handleToggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    );
  };

  const handleToggleSize = (sizeName: string) => {
    setSelectedSizes((prev) =>
      prev.includes(sizeName) ? prev.filter((s) => s !== sizeName) : [...prev, sizeName]
    );
  };

  const handleResetFilters = () => {
    setTypedQuery('');
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedColors([]);
    setSelectedSizes([]);
    setAvailabilityFilter('all');
    setPriceRange([0, 1500]);
    setSortBy('featured');
    toast.success('Filters Reset', {
      description: 'The product register has been restored to default.',
    });
  };

  const handleQuickAddClick = (product: CatalogProduct, e: React.MouseEvent) => {
    e.stopPropagation();

    // Check if product is sold out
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
    const finalPriceString = product.salePrice !== undefined && product.salePrice !== null ? `$${product.salePrice.toFixed(2)} USD` : product.priceString;

    onAddToCart({
      productId: product.id,
      name: product.name,
      price: finalPrice,
      priceString: finalPriceString,
      color: quickAddSelectedColor,
      size: quickAddSelectedSize,
      quantity: 1,
      image: imageToUse,
    });

    toast.success(`Added: ${product.name} to bag`, {
      description: `Color: ${quickAddSelectedColor} / Size: ${quickAddSelectedSize}`,
    });

    // Close the quick add panel
    setQuickAddProductId(null);
  };

  return (
    <div className="w-full min-h-screen bg-[#f8f8f6] text-[#0f0f10] font-['Inter'] relative selection:bg-[#0f0f10] selection:text-[#f8f8f6] pb-24">
      {/* FILM GRAIN EFFECT */}


      <div className="h-6" />

      {/* SUB-HEADER HERO BANNER */}
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 pt-8 pb-12">
        <div className="relative w-full aspect-[21/9] sm:aspect-[21/6] lg:min-h-[450px] overflow-hidden bg-zinc-900 flex flex-col justify-end p-8 md:p-12 text-[#fcf9f8] rounded-none">
          <img
            src="/images/streetwear/streetwear-hero.webp"
            alt="TCA Collection Banner"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

          <div className="relative z-10 max-w-4xl">
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/50 block mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
              - Collections
            </span>
            <h2
              className="text-5xl sm:text-7xl md:text-[8.5rem] lg:text-[12rem] leading-[0.9] tracking-[0.02em] uppercase text-white drop-shadow-2xl font-black mb-3"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              TCA BLANKS
            </h2>
            <p className="text-white/60 text-xs md:text-sm font-light leading-relaxed max-w-xl">
              Explore our database of {products.length} premium blank apparel specimens. Every silhouette is B2B production-ready and optimized for custom dyeing, high-density screen printing, custom brand labels, or vintage wash processes.
            </p>
          </div>
        </div>
      </div>

      {/* FILTER & PRODUCT REGISTER LAYOUT */}
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 flex flex-col lg:flex-row gap-12 items-start relative">

        {/* LEFT COLUMN: FILTERS (DESKTOP) */}
        <aside className="hidden lg:block w-[260px] flex-shrink-0 sticky top-32 space-y-12">

          {/* Typographic Search Box */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold pb-2 border-b border-[#0f0f10]/10" style={{ fontFamily: "'Inter', sans-serif" }}>
              Search Catalog
            </h3>
            <div className="relative">
              <input
                type="text"
                placeholder="ENTER QUERY..."
                value={typedQuery}
                onChange={(e) => setTypedQuery(e.target.value)}
                className="w-full bg-white border border-[#0f0f10]/20 py-2.5 px-3 pl-8 text-xs font-semibold tracking-wider placeholder:text-[#0f0f10]/30 focus:outline-none focus:border-[#0f0f10] rounded-none uppercase"
                style={{ fontFamily: "'Inter', sans-serif" }}
              />
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0f0f10]/40" />
              {typedQuery && (
                <button
                  onClick={() => setTypedQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0f0f10]/50 hover:text-black"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Active Category */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold pb-2 border-b border-[#0f0f10]/10" style={{ fontFamily: "'Inter', sans-serif" }}>
              Categories
            </h3>
            <div className="flex flex-col gap-3">
              {(['all', 'outerwear', 'tops', 'bottoms', 'accessories', 'utility'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-left text-xs uppercase tracking-widest font-semibold flex items-center justify-between group transition-colors ${selectedCategory === cat ? 'text-[#0f0f10]' : 'text-[#0f0f10]/40 hover:text-[#0f0f10]'}`}
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <span className="group-hover:translate-x-1 transition-transform">
                    {cat} <span className="text-[10px] opacity-50 font-normal font-mono">({categoryCounts[cat]})</span>
                  </span>
                  {selectedCategory === cat && <span className="w-1.5 h-1.5 bg-[#0f0f10] rounded-full" />}
                </button>
              ))}
            </div>
          </div>

          {/* Size filter */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold pb-2 border-b border-[#0f0f10]/10" style={{ fontFamily: "'Inter', sans-serif" }}>
              Sizes
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((size) => {
                const isSelected = selectedSizes.includes(size);
                return (
                  <button
                    key={size}
                    onClick={() => handleToggleSize(size)}
                    className={`h-9 border text-xs font-bold font-mono transition-all flex items-center justify-center cursor-pointer ${isSelected
                      ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]'
                      : 'border-[#0f0f10]/20 text-[#0f0f10]/60 hover:border-[#0f0f10] hover:text-[#0f0f10]'
                      }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color filter */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold pb-2 border-b border-[#0f0f10]/10" style={{ fontFamily: "'Inter', sans-serif" }}>
              Tones
            </h3>
            <div className="flex flex-col gap-3">
              {availableColors.map((color) => {
                const isSelected = selectedColors.includes(color.name);
                return (
                  <button
                    key={color.name}
                    onClick={() => handleToggleColor(color.name)}
                    className="flex items-center gap-3 text-xs uppercase tracking-widest font-semibold text-[#0f0f10]/60 hover:text-[#0f0f10] transition-colors"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    <span
                      className={`w-3.5 h-3.5 border transition-all ${isSelected ? 'border-[#0f0f10] scale-110' : 'border-[#0f0f10]/20'}`}
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className={isSelected ? 'text-[#0f0f10] font-bold' : ''}>{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Availability filter */}
          <div className="space-y-4 text-left">
            <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold pb-2 border-b border-[#0f0f10]/10" style={{ fontFamily: "'Inter', sans-serif" }}>
              Availability
            </h3>
            <div className="flex flex-col gap-2.5">
              {[
                { id: 'all', label: 'All Items' },
                { id: 'in-stock', label: 'In Stock' },
                { id: 'low-stock', label: 'Low Stock (< 5)' },
                { id: 'out-of-stock', label: 'Sold Out' }
              ].map((option) => (
                <button
                  key={option.id}
                  onClick={() => setAvailabilityFilter(option.id as any)}
                  className="flex items-center gap-3 text-xs uppercase tracking-widest font-semibold text-[#0f0f10]/60 hover:text-[#0f0f10] transition-colors text-left"
                >
                  <span className={`w-3.5 h-3.5 border flex items-center justify-center transition-all ${availabilityFilter === option.id ? 'border-[#0f0f10] bg-[#0f0f10]' : 'border-[#0f0f10]/20 bg-white'}`}>
                    {availabilityFilter === option.id && <span className="w-1.5 h-1.5 bg-[#f8f8f6] rounded-full" />}
                  </span>
                  <span className={availabilityFilter === option.id ? 'text-[#0f0f10] font-bold' : ''}>{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Price filter */}
          <div className="space-y-4 text-left">
            <div className="flex justify-between items-baseline pb-2 border-b border-[#0f0f10]/10">
              <h3 className="text-xs uppercase tracking-[0.25em] font-extrabold" style={{ fontFamily: "'Inter', sans-serif" }}>
                Price Filter
              </h3>
              <span className="text-[10px] font-bold font-mono text-[#0f0f10]/50">${priceRange[0]} - ${priceRange[1]}</span>
            </div>

            {/* Range presets */}
            <div className="flex flex-wrap gap-1.5 pt-2">
              {[
                { label: 'All', range: [0, 1500] },
                { label: 'Under $150', range: [0, 150] },
                { label: '$150 - $250', range: [150, 250] },
                { label: '$250 - $350', range: [250, 350] },
                { label: 'Over $350', range: [350, 1500] }
              ].map((preset) => {
                const isSelected = priceRange[0] === preset.range[0] && priceRange[1] === preset.range[1];
                return (
                  <button
                    key={preset.label}
                    onClick={() => setPriceRange(preset.range as [number, number])}
                    className={`px-2 py-1 text-[9px] uppercase font-bold border transition-all cursor-pointer ${isSelected
                      ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]'
                      : 'border-[#0f0f10]/10 text-[#0f0f10]/50 hover:border-[#0f0f10]/40'
                      }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Manual range inputs */}
            <div className="flex items-center gap-2 pt-2">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0f0f10]/30">$</span>
                <input
                  type="number"
                  placeholder="MIN"
                  value={priceRange[0] === 0 ? '' : priceRange[0]}
                  onChange={(e) => setPriceRange([e.target.value === '' ? 0 : Number(e.target.value), priceRange[1]])}
                  className="w-full bg-white border border-[#0f0f10]/15 py-1.5 pl-5 pr-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#0f0f10]"
                />
              </div>
              <span className="text-[#0f0f10]/30 font-bold text-xs">-</span>
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0f0f10]/30">$</span>
                <input
                  type="number"
                  placeholder="MAX"
                  value={priceRange[1] === 1500 ? '' : priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], e.target.value === '' ? 1500 : Number(e.target.value)])}
                  className="w-full bg-white border border-[#0f0f10]/15 py-1.5 pl-5 pr-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#0f0f10]"
                />
              </div>
            </div>

            {/* Range slider */}
            <div className="space-y-2 pt-2">
              <input
                type="range"
                min="0"
                max="1500"
                step="50"
                value={priceRange[1]}
                onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                className="w-full accent-[#0f0f10] bg-[#0f0f10]/10 cursor-pointer h-1 rounded-full appearance-none"
              />
            </div>
          </div>

          {/* Reset Filters */}
          {(typedQuery || selectedCategory !== 'all' || selectedColors.length > 0 || selectedSizes.length > 0 || availabilityFilter !== 'all' || priceRange[0] > 0 || priceRange[1] < 1500) && (
            <button
              onClick={handleResetFilters}
              className="w-full py-3 border border-[#0f0f10] text-xs uppercase tracking-widest font-bold hover:bg-[#0f0f10] hover:text-[#f8f8f6] transition-all"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Reset Filters
            </button>
          )}
        </aside>

        {/* ── HIGH DENSITY GRID REGISTER CONTAINER ── */}
        <div className="flex-1 w-full space-y-8">

          {/* CONTROL HEADER */}
          <div className="flex justify-between items-center pb-4 border-b border-[#0f0f10]/10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsMobileFiltersOpen(true)}
                className="lg:hidden flex items-center gap-2 border border-[#0f0f10]/20 px-4 py-2 text-xs font-semibold uppercase tracking-widest hover:border-[#0f0f10]"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <SlidersHorizontal size={14} />
                Filters
              </button>

              <span className="text-xs uppercase tracking-wider text-[#0f0f10]/50 font-semibold" style={{ fontFamily: "'Inter', sans-serif" }}>
                Showing {filteredProducts.length} items
              </span>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#0f0f10]/40 hidden sm:inline" style={{ fontFamily: "'Inter', sans-serif" }}>Sort:</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="appearance-none bg-transparent border-0 py-1.5 pl-2 pr-8 text-xs font-semibold uppercase tracking-widest focus:outline-none cursor-pointer hover:text-[#0f0f10]/60"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="featured">Featured</option>
                  <option value="best-selling">Best Selling</option>
                  <option value="newest">Newest Arrivals</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
                <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-[#0f0f10]" strokeWidth={1.5} />
              </div>
            </div>
          </div>
          {/* DYNAMIC RESPONSIVE BLUEPRINT GRID (1 col on narrow mobile, 2 cols on mobile, 3 cols on tablet, 4 cols on desktop) */}
          <motion.div
            layout
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 sm:gap-x-5 gap-y-6 sm:gap-y-10 items-start"
          >
            <AnimatePresence mode="popLayout">
              {paginatedProducts.map((product) => {
                const isFavorited = wishlistItems.some((item) => item.id === product.id);
                const isHovered = hoveredProductId === product.id;
                const isQuickAddOpen = quickAddProductId === product.id;

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1.0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col gap-4 relative group"
                  >
                    {/* Image container */}
                    <div
                      className="relative w-full aspect-[4/5] bg-zinc-200/60 overflow-hidden cursor-pointer border border-[#0f0f10]/5"
                      onMouseEnter={() => setHoveredProductId(product.id)}
                      onMouseLeave={() => setHoveredProductId(null)}
                      onClick={() => onViewDetails(product)}
                    >
                      {/* Normal image */}
                      <img
                        src={optimizeImageUrl(product.image, 800)}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[800ms] ${isHovered ? 'opacity-0' : 'opacity-100'}`}
                      />

                      {/* Hover image (deferred source load to optimize initial page loading) */}
                      <img
                        src={isHovered ? optimizeImageUrl(product.altImage, 800) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}
                        alt={`${product.name} alternate view`}
                        loading="lazy"
                        decoding="async"
                        className={`absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-[1000ms] group-hover:scale-100 ${isHovered ? 'opacity-100' : 'opacity-0'}`}
                      />

                      {/* Sold Out Blur Overlay */}
                      {product.stock === 0 && (
                        <div className="absolute inset-0 bg-[#f8f8f6]/50 backdrop-blur-[1px] flex items-center justify-center z-10">
                          <span className="bg-black text-[#fcf9f8] text-[9px] font-extrabold tracking-[0.25em] uppercase px-3 py-1.5">
                            SOLD OUT
                          </span>
                        </div>
                      )}

                      {/* Wishlist heart */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(product.id);
                        }}
                        className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 flex justify-center items-center transition-all duration-300 z-10 rounded-full bg-white/90 backdrop-blur-sm border ${isFavorited
                          ? 'border-red-500 text-red-500'
                          : 'border-[#0f0f10]/5 text-[#0f0f10]/40 hover:text-[#0f0f10]'
                          }`}
                        aria-label={`Save ${product.name} to archives`}
                      >
                        <Heart size={12} fill={isFavorited ? 'currentColor' : 'transparent'} className={`sm:w-3.5 sm:h-3.5 ${isFavorited ? 'animate-pulse' : ''}`} />
                      </button>

                      {/* Express Buy */}
                      {onExpressBuy && product.stock !== 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const size = recommendedSize || '48';
                            const selectedColor = product.colors?.[0]?.name || 'Onyx Black';
                            const finalPrice = product.salePrice !== undefined && product.salePrice !== null ? product.salePrice : product.price;
                            const finalPriceString = product.salePrice !== undefined && product.salePrice !== null ? `$${product.salePrice.toFixed(2)} USD` : product.priceString;
                            onExpressBuy({
                              productId: product.id,
                              name: product.name,
                              price: finalPrice,
                              priceString: finalPriceString,
                              color: selectedColor,
                              size: size,
                              quantity: 1,
                              image: product.image,
                            });
                          }}
                          className="absolute bottom-2 right-10 w-7 h-7 sm:w-8 sm:h-8 flex justify-center items-center transition-all duration-300 z-10 rounded-full bg-[#0071e3] text-white hover:bg-[#0071e3]/85 border border-[#0071e3] translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                          aria-label={`Express Buy ${product.name}`}
                          title="Express Buy Now"
                        >
                          <Zap size={11} className="sm:w-3 sm:h-3 fill-white" />
                        </button>
                      )}

                      {/* Quick Add Toggle Button */}
                      {product.stock !== 0 && (
                        <button
                          onClick={(e) => handleQuickAddClick(product, e)}
                          className="absolute bottom-2 right-2 w-7 h-7 sm:w-8 sm:h-8 flex justify-center items-center transition-all duration-300 z-10 rounded-full bg-white/90 backdrop-blur-sm border border-[#0f0f10]/5 text-[#0f0f10]/40 hover:text-[#0f0f10] translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                          aria-label={`Quick Add ${product.name}`}
                        >
                          <Plus size={12} className="sm:w-3.5 sm:h-3.5" />
                        </button>
                      )}

                      {/* Left Side Badges Column (Discount, Size Recommendation) */}
                      <div className="absolute top-2 left-2 flex flex-col gap-1 z-10 items-start">
                        {product.salePrice !== undefined && product.salePrice !== null && (
                          <div className="bg-[#dc2626] text-white px-2 py-0.5 text-[7px] sm:text-[8px] font-extrabold uppercase tracking-widest w-fit">
                            -{Math.round(((product.price - product.salePrice) / product.price) * 100)}% OFF
                          </div>
                        )}
                        {recommendedSize && (
                          <div className="bg-black text-white px-2 py-0.5 text-[7px] sm:text-[8px] font-extrabold uppercase tracking-widest font-mono w-fit">
                            <span className="hidden sm:inline">REC: </span>{recommendedSize}
                          </div>
                        )}
                      </div>

                      {/* Bottom Left Badges Column (Low Stock Alert, Technical Stage Badge) */}
                      <div className="absolute bottom-2 left-2 z-10 flex flex-col gap-1 items-start">
                        {product.stock !== undefined && product.stock > 0 && product.stock <= 5 && (
                          <div className="bg-[#ea580c] text-white px-2 py-0.5 text-[7px] font-extrabold uppercase tracking-wider w-fit font-mono">
                            ONLY {product.stock} LEFT
                          </div>
                        )}
                        <div className="bg-white/90 px-2 py-0.5 border border-[#0f0f10]/5 text-[7px] sm:text-[8px] font-bold tracking-widest font-mono text-[#0f0f10]/60 hidden sm:block w-fit">
                          STAGE // {product.id.toUpperCase()}
                        </div>
                      </div>

                      {/* Interactive Card-Level Quick Add Overlay */}
                      {isQuickAddOpen && (
                        <div
                          className="absolute inset-0 bg-[#f8f8f6]/95 backdrop-blur-sm z-20 flex flex-col justify-between p-4 border border-[#0f0f10]/15"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex justify-between items-center pb-2 border-b border-[#0f0f10]/10">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#0f0f10]">
                              Quick Selector
                            </span>
                            <button
                              onClick={() => setQuickAddProductId(null)}
                              className="w-5 h-5 border border-[#0f0f10]/10 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
                            >
                              <X size={10} />
                            </button>
                          </div>

                          {/* Color choice */}
                          <div className="space-y-1.5 text-left my-1">
                            <span className="text-[8px] uppercase tracking-wider font-extrabold text-[#0f0f10]/40 block">
                              1. Shade: <span className="text-[#0f0f10]">{quickAddSelectedColor}</span>
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {(product.colors || [
                                { name: 'Core Black', hex: '#0f0f10', image: product.image },
                                { name: 'Distressed Grey', hex: '#374151', image: product.altImage }
                              ]).map((c) => (
                                <button
                                  key={c.name}
                                  onClick={() => setQuickAddSelectedColor(c.name)}
                                  className={`w-5 h-5 border flex items-center justify-center p-0.5 transition-all ${quickAddSelectedColor === c.name ? 'border-[#0f0f10] scale-110' : 'border-[#0f0f10]/10'
                                    }`}
                                  title={c.name}
                                >
                                  <span className="w-full h-full" style={{ backgroundColor: c.hex }} />
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Size choice */}
                          <div className="space-y-1.5 text-left mb-2">
                            <span className="text-[8px] uppercase tracking-wider font-extrabold text-[#0f0f10]/40 block">
                              2. Size: <span className="text-[#0f0f10]">{quickAddSelectedSize}</span>
                            </span>
                            <div className="grid grid-cols-5 gap-1">
                              {(product.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map((sz) => (
                                <button
                                  key={sz}
                                  onClick={() => setQuickAddSelectedSize(sz)}
                                  className={`py-1 text-[9px] font-bold border transition-all ${quickAddSelectedSize === sz
                                    ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]'
                                    : 'border-[#0f0f10]/15 text-[#0f0f10]/60 hover:border-[#0f0f10]'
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
                            className="w-full py-2 bg-[#0f0f10] text-white text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-1.5 hover:bg-[#0f0f10]/85 transition-colors cursor-pointer"
                          >
                            <Zap size={10} className="fill-white" />
                            <span>Confirm Add</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Details specs card */}
                    <div className="flex flex-col gap-1 items-start text-left">
                      <div className="flex justify-between items-baseline w-full gap-2">
                        <h3
                          onClick={() => onViewDetails(product)}
                          className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0f0f10] hover:text-[#0f0f10]/60 transition-colors cursor-pointer"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        >
                          {product.name}
                        </h3>
                        <div className="text-[11px] sm:text-xs font-semibold font-mono text-[#0f0f10]/80 whitespace-nowrap flex items-center gap-1.5">
                          {product.salePrice !== undefined && product.salePrice !== null ? (
                            <>
                              <span className="line-through text-[#0f0f10]/30">${product.price}</span>
                              <span className="text-[#dc2626] font-bold">${product.salePrice}</span>
                            </>
                          ) : (
                            <span>{product.priceString.replace(' / Unit', '')}</span>
                          )}
                        </div>
                      </div>

                      {/* Ratings stars display */}
                      {product.rating && (
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-[#0f0f10]/60 select-none">
                          <div className="flex items-center text-[#eab308]">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                size={10}
                                className={idx < Math.floor(product.rating?.average || 0) ? "fill-[#eab308] text-[#eab308]" : "text-zinc-300"}
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[9px] font-bold ml-1">{product.rating.average}</span>
                          <span className="text-[9px] text-[#0f0f10]/30 font-medium">({product.rating.count})</span>
                        </div>
                      )}

                      <p className="hidden sm:block text-[11px] text-[#0f0f10]/55 font-light leading-relaxed truncate w-full font-body mt-1">
                        {product.description}
                      </p>

                      {/* B2B Customization Badges */}
                      <div className="hidden xs:flex flex-wrap gap-1 mt-1.5">
                        <span className="inline-block px-1.5 py-[1px] text-[7px] sm:text-[8px] font-bold uppercase tracking-wider bg-[#0f0f10]/[0.06] text-[#0f0f10]/50 border border-[#0f0f10]/[0.06]">
                          Custom Labels
                        </span>
                        <span className="inline-block px-1.5 py-[1px] text-[7px] sm:text-[8px] font-bold uppercase tracking-wider bg-[#0f0f10]/[0.06] text-[#0f0f10]/50 border border-[#0f0f10]/[0.06]">
                          450+ GSM
                        </span>
                        <span className="hidden sm:inline-block px-1.5 py-[1px] text-[7px] sm:text-[8px] font-bold uppercase tracking-wider bg-[#0f0f10]/[0.06] text-[#0f0f10]/50 border border-[#0f0f10]/[0.06]">
                          MOQ 50
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
          {filteredProducts.length > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-6 border-t border-[#0f0f10]/10 pt-8 mt-12 font-mono text-xs w-full">
              <span className="text-[#0f0f10]/40 font-bold uppercase tracking-wider">
                Showing {Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, filteredProducts.length)}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)} of {filteredProducts.length} specimens
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage(prev => Math.max(prev - 1, 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 border border-[#0f0f10]/20 hover:border-[#0f0f10] text-[#0f0f10] disabled:opacity-20 disabled:hover:border-[#0f0f10]/20 transition-colors uppercase font-black cursor-pointer"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  // Render logic for pages: first, last, and within 1 of current page
                  if (
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    Math.abs(pageNum - currentPage) <= 1
                  ) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => {
                          setCurrentPage(pageNum);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`px-3.5 py-2 border transition-all font-black cursor-pointer ${currentPage === pageNum
                          ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]'
                          : 'border-[#0f0f10]/20 hover:border-[#0f0f10] text-[#0f0f10]'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }

                  if (
                    (pageNum === 2 && currentPage > 3) ||
                    (pageNum === totalPages - 1 && currentPage < totalPages - 2)
                  ) {
                    return (
                      <span key={pageNum} className="px-1 text-[#0f0f10]/30 font-black">
                        ...
                      </span>
                    );
                  }

                  return null;
                })}

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => {
                    setCurrentPage(prev => Math.min(prev + 1, totalPages));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 border border-[#0f0f10]/20 hover:border-[#0f0f10] text-[#0f0f10] disabled:opacity-20 disabled:hover:border-[#0f0f10]/20 transition-colors uppercase font-black cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* EMPTY STATE */}
          {filteredProducts.length === 0 && (
            <div className="text-center py-24 border border-dashed border-[#0f0f10]/15 flex flex-col items-center justify-center bg-white rounded-sm">
              <span
                className="text-xs uppercase tracking-[0.25em] font-extrabold mb-3 text-[#0f0f10]"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                No Matching Products Found
              </span>
              <p className="text-xs text-[#0f0f10]/50 max-w-xs font-light mb-6">
                Adjust your active query filters or search query to find matching register entries.
              </p>
              <button
                onClick={handleResetFilters}
                className="border border-[#0f0f10] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest hover:bg-[#0f0f10] hover:text-[#f8f8f6] transition-all"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                Reset Register Search
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE DRAWER FILTERS */}
      <AnimatePresence>
        {isMobileFiltersOpen && (
          <div className="fixed inset-0 z-[200] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileFiltersOpen(false)}
              className="absolute inset-0 bg-black"
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 bottom-0 left-0 w-full max-w-[320px] bg-[#f8f8f6] border-r border-[#0f0f10]/10 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-8">
                {/* Header */}
                <div className="flex justify-between items-center pb-4 border-b border-[#0f0f10]/10">
                  <h3
                    className="text-sm font-extrabold uppercase tracking-widest"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    Filter Option
                  </h3>
                  <button
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="w-8 h-8 border border-[#0f0f10]/10 flex items-center justify-center hover:bg-[#0f0f10] hover:text-[#f8f8f6]"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* SEARCH INPUT (MOBILE) */}
                <div className="space-y-3 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Search</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="ENTER SEARCH QUERY..."
                      value={typedQuery}
                      onChange={(e) => setTypedQuery(e.target.value)}
                      className="w-full bg-white border border-[#0f0f10]/20 py-2.5 px-3 pl-8 text-xs font-semibold tracking-wider placeholder:text-[#0f0f10]/30 focus:outline-none focus:border-[#0f0f10] rounded-none uppercase"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    />
                    <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0f0f10]/40" />
                    {typedQuery && (
                      <button
                        onClick={() => setTypedQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0f0f10]/50"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* CATEGORIES */}
                <div className="space-y-3 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Categories</label>
                  <div className="flex flex-col gap-2">
                    {(['all', 'outerwear', 'tops', 'bottoms', 'accessories', 'utility'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`w-full text-left py-2 px-3 text-xs uppercase tracking-widest font-semibold flex justify-between items-center border ${selectedCategory === cat ? 'bg-[#0f0f10] text-[#f8f8f6] border-[#0f0f10]' : 'border-[#0f0f10]/10 bg-white text-[#0f0f10]/70'}`}
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>{cat} ({categoryCounts[cat]})</span>
                        {selectedCategory === cat && <Check size={12} strokeWidth={3} />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SIZES */}
                <div className="space-y-3 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Sizes</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((size) => {
                      const isSelected = selectedSizes.includes(size);
                      return (
                        <button
                          key={size}
                          onClick={() => handleToggleSize(size)}
                          className={`h-9 border text-xs font-bold font-mono transition-all flex items-center justify-center cursor-pointer ${isSelected
                            ? 'bg-[#0f0f10] border-[#0f0f10] text-[#f8f8f6]'
                            : 'border-[#0f0f10]/15 text-[#0f0f10]/60 bg-white hover:border-[#0f0f10]'
                            }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* TONES */}
                <div className="space-y-3 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Tones</label>
                  <div className="grid grid-cols-2 gap-2">
                    {availableColors.map((color) => {
                      const isSelected = selectedColors.includes(color.name);
                      return (
                        <button
                          key={color.name}
                          onClick={() => handleToggleColor(color.name)}
                          className={`flex items-center gap-2.5 p-2.5 border text-xs font-semibold uppercase tracking-wider bg-white ${isSelected ? 'border-[#0f0f10] text-[#0f0f10]' : 'border-[#0f0f10]/10 text-[#0f0f10]/50'}`}
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        >
                          <span
                            className="w-3.5 h-3.5 border border-[#0f0f10]/15 flex-shrink-0"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span>{color.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* AVAILABILITY */}
                <div className="space-y-3 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Availability</label>
                  <div className="flex flex-col gap-2">
                    {[
                      { id: 'all', label: 'All Items' },
                      { id: 'in-stock', label: 'In Stock' },
                      { id: 'low-stock', label: 'Low Stock (< 5)' },
                      { id: 'out-of-stock', label: 'Sold Out' }
                    ].map((option) => (
                      <button
                        key={option.id}
                        onClick={() => setAvailabilityFilter(option.id as any)}
                        className={`w-full text-left py-2 px-3 text-xs uppercase tracking-widest font-semibold flex justify-between items-center border ${availabilityFilter === option.id ? 'bg-[#0f0f10] text-[#f8f8f6] border-[#0f0f10]' : 'border-[#0f0f10]/10 bg-white text-[#0f0f10]/70'}`}
                      >
                        <span>{option.label}</span>
                        {availabilityFilter === option.id && <Check size={12} strokeWidth={3} />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PRICE FILTER */}
                <div className="space-y-4 text-left">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest font-extrabold opacity-60">Price Filter</label>
                    <span className="text-xs font-semibold font-mono text-[#0f0f10]">${priceRange[0]} - ${priceRange[1]}</span>
                  </div>

                  {/* Manual range inputs */}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0f0f10]/30">$</span>
                      <input
                        type="number"
                        placeholder="MIN"
                        value={priceRange[0] === 0 ? '' : priceRange[0]}
                        onChange={(e) => setPriceRange([e.target.value === '' ? 0 : Number(e.target.value), priceRange[1]])}
                        className="w-full bg-white border border-[#0f0f10]/15 py-1.5 pl-5 pr-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#0f0f10]"
                      />
                    </div>
                    <span className="text-[#0f0f10]/30 font-bold text-xs">-</span>
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0f0f10]/30">$</span>
                      <input
                        type="number"
                        placeholder="MAX"
                        value={priceRange[1] === 1500 ? '' : priceRange[1]}
                        onChange={(e) => setPriceRange([priceRange[0], e.target.value === '' ? 1500 : Number(e.target.value)])}
                        className="w-full bg-white border border-[#0f0f10]/15 py-1.5 pl-5 pr-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#0f0f10]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="1500"
                      step="50"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="w-full accent-[#0f0f10] bg-zinc-200 cursor-pointer h-1 rounded-full appearance-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#0f0f10]/10 mt-8 flex flex-col gap-2">
                <button
                  onClick={handleResetFilters}
                  className="w-full py-2.5 border border-[#0f0f10] bg-transparent text-xs font-bold uppercase tracking-widest hover:bg-[#0f0f10] hover:text-[#f8f8f6]"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Clear All
                </button>
                <button
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="w-full py-2.5 bg-[#0f0f10] text-[#f8f8f6] border border-[#0f0f10] text-xs font-bold uppercase tracking-widest"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
