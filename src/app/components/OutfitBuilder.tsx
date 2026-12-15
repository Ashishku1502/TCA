import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, ArrowRight, Heart, ShoppingBag, Layers, Eye, EyeOff, X, Sparkles, Check } from 'lucide-react';
import { toast } from 'sonner';
import { CartItem, WishlistItem } from '../types';
import { optimizeImageUrl } from '../utils/imageOptimizer';

// ─── DATA ───────────────────────────────────────────────────────────────────

interface GarmentOption {
  id: string;
  name: string;
  price: number;
  image: string;
  specs: string;
  weight: string;
  moq: number;
}

const OUTERWEAR_OPTIONS: GarmentOption[] = [
  {
    id: 'h-04-hoodie',
    name: 'H-04 Boxy Hoodie',
    price: 28.00,
    image: '/images/streetwear/prod-hoodie.webp',
    specs: '360GSM French Terry Combed Fleece',
    weight: '360 GSM',
    moq: 50,
  },
  {
    id: 'j-01-bomber',
    name: 'J-01 Tech Bomber',
    price: 36.00,
    image: '/images/streetwear/prod-jacket.webp',
    specs: 'Nylon Taslan Shell with Satin Lining',
    weight: '220 GSM',
    moq: 50,
  }
];

const INNERWEAR_OPTIONS: GarmentOption[] = [
  {
    id: 't-09-tee',
    name: 'T-09 Brutalist Tee',
    price: 12.00,
    image: '/images/streetwear/prod-tee.webp',
    specs: '280GSM Heavy Combed Cotton Jersey',
    weight: '280 GSM',
    moq: 50,
  }
];

const BOTTOMS_OPTIONS: GarmentOption[] = [
  {
    id: 'p-02-pant',
    name: 'P-02 Utility Sweatpant',
    price: 22.00,
    image: '/images/streetwear/prod-pant.webp',
    specs: '360GSM Loopback Combed Cotton',
    weight: '360 GSM',
    moq: 50,
  },
  {
    id: 's-11-shorts',
    name: 'S-11 Street Shorts',
    price: 16.00,
    image: '/images/streetwear/prod-shorts.webp',
    specs: '240GSM Organic Cotton Waffle',
    weight: '240 GSM',
    moq: 50,
  }
];

const PANTONES = [
  { name: 'Onyx Black', hex: '#0a0a0a', code: 'TCX 19-4008' },
  { name: 'Chalk White', hex: '#f6f5ee', code: 'TCX 11-0105' },
  { name: 'Stone Grey', hex: '#7a7a76', code: 'TCX 17-1501' },
  { name: 'Dye Olive', hex: '#404538', code: 'TCX 19-0511' },
  { name: 'Vintage Ochre', hex: '#b08a46', code: 'TCX 16-0947' },
  { name: 'Washed Navy', hex: '#1a2342', code: 'TCX 19-3832' },
];

interface OutfitBuilderProps {
  onAddToCart?: (item: Omit<CartItem, 'id'>) => void;
  onNavigateToContact?: () => void;
  wishlistItems?: WishlistItem[];
  onToggleWishlist?: (productId: string) => void;
  storefrontImages?: Record<string, string>;
}

// ─── COMPONENT ───────────────────────────────────────────────────────────────

export function OutfitBuilder({ onAddToCart, onNavigateToContact, wishlistItems = [], onToggleWishlist, storefrontImages }: OutfitBuilderProps) {
  // Option mappings with storefront overrides
  const outerOptions = useMemo(() => {
    return OUTERWEAR_OPTIONS.map((opt, idx) => {
      const override = storefrontImages?.[`outfit_outer_${idx + 1}`];
      return override ? { ...opt, image: override } : opt;
    });
  }, [storefrontImages]);

  const innerOptions = useMemo(() => {
    return INNERWEAR_OPTIONS.map((opt, idx) => {
      const override = storefrontImages?.[`outfit_inner_${idx + 1}`];
      return override ? { ...opt, image: override } : opt;
    });
  }, [storefrontImages]);

  const bottomOptions = useMemo(() => {
    return BOTTOMS_OPTIONS.map((opt, idx) => {
      const override = storefrontImages?.[`outfit_bottom_${idx + 1}`];
      return override ? { ...opt, image: override } : opt;
    });
  }, [storefrontImages]);

  // Layer garment selections state
  const [selectedOuterGarment, setSelectedOuterGarment] = useState<GarmentOption | null>(OUTERWEAR_OPTIONS[0]);
  const [selectedInnerGarment, setSelectedInnerGarment] = useState<GarmentOption | null>(INNERWEAR_OPTIONS[0]);
  const [selectedBottomGarment, setSelectedBottomGarment] = useState<GarmentOption | null>(BOTTOMS_OPTIONS[0]);

  // Shadow variables resolving to overridden versions
  const selectedOuter = useMemo(() => {
    if (!selectedOuterGarment) return null;
    return outerOptions.find(o => o.id === selectedOuterGarment.id) || selectedOuterGarment;
  }, [selectedOuterGarment, outerOptions]);

  const selectedInner = useMemo(() => {
    if (!selectedInnerGarment) return null;
    return innerOptions.find(o => o.id === selectedInnerGarment.id) || selectedInnerGarment;
  }, [selectedInnerGarment, innerOptions]);

  const selectedBottom = useMemo(() => {
    if (!selectedBottomGarment) return null;
    return bottomOptions.find(o => o.id === selectedBottomGarment.id) || selectedBottomGarment;
  }, [selectedBottomGarment, bottomOptions]);

  // Setters mimicking state behavior
  const setSelectedOuter = (val: GarmentOption | null) => setSelectedOuterGarment(val);
  const setSelectedInner = (val: GarmentOption | null) => setSelectedInnerGarment(val);
  const setSelectedBottom = (val: GarmentOption | null) => setSelectedBottomGarment(val);

  // Layer visibility toggles
  const [outerVisible, setOuterVisible] = useState(true);
  const [innerVisible, setInnerVisible] = useState(true);
  const [bottomVisible, setBottomVisible] = useState(true);

  // Independent color states
  const [outerColor, setOuterColor] = useState(PANTONES[2]); // Stone Grey
  const [outerCustomColor, setOuterCustomColor] = useState('#7a7a76');
  const [useOuterCustom, setUseOuterCustom] = useState(false);

  const [innerColor, setInnerColor] = useState(PANTONES[1]); // Chalk White
  const [innerCustomColor, setInnerCustomColor] = useState('#f6f5ee');
  const [useInnerCustom, setUseInnerCustom] = useState(false);

  const [bottomColor, setBottomColor] = useState(PANTONES[0]); // Onyx Black
  const [bottomCustomColor, setBottomCustomColor] = useState('#0a0a0a');
  const [useBottomCustom, setUseBottomCustom] = useState(false);

  // Expanded tab in controls panel
  const [activeTab, setActiveTab] = useState<'outerwear' | 'innerwear' | 'bottoms'>('outerwear');

  // Independent active colors for outerwear, innerwear, bottoms
  const getOuterHex = () => useOuterCustom ? outerCustomColor : outerColor.hex;
  const getInnerHex = () => useInnerCustom ? innerCustomColor : innerColor.hex;
  const getBottomHex = () => useBottomCustom ? bottomCustomColor : bottomColor.hex;

  // Sync canvas from external events if lookbook calls
  React.useEffect(() => {
    const handleSyncCanvas = () => {
      const savedId = localStorage.getItem('tca_selected_canvas_id');
      if (savedId) {
        // Map to correct category
        const matchOuter = OUTERWEAR_OPTIONS.find(c => c.id === savedId);
        const matchInner = INNERWEAR_OPTIONS.find(c => c.id === savedId);
        const matchBottom = BOTTOMS_OPTIONS.find(c => c.id === savedId);

        if (matchOuter) {
          setSelectedOuter(matchOuter);
          setOuterVisible(true);
          setActiveTab('outerwear');
        } else if (matchInner) {
          setSelectedInner(matchInner);
          setInnerVisible(true);
          setActiveTab('innerwear');
        } else if (matchBottom) {
          setSelectedBottom(matchBottom);
          setBottomVisible(true);
          setActiveTab('bottoms');
        }
        localStorage.removeItem('tca_selected_canvas_id');
      }
    };
    handleSyncCanvas();
    window.addEventListener('tca_sync_customizer', handleSyncCanvas);
    return () => window.removeEventListener('tca_sync_customizer', handleSyncCanvas);
  }, []);

  const handleReset = () => {
    setSelectedOuter(OUTERWEAR_OPTIONS[0]);
    setSelectedInner(INNERWEAR_OPTIONS[0]);
    setSelectedBottom(BOTTOMS_OPTIONS[0]);
    setOuterVisible(true);
    setInnerVisible(true);
    setBottomVisible(true);
    setOuterColor(PANTONES[2]);
    setInnerColor(PANTONES[1]);
    setBottomColor(PANTONES[0]);
    setUseOuterCustom(false);
    setUseInnerCustom(false);
    setUseBottomCustom(false);
    setActiveTab('outerwear');
    toast.info('Outfit stack reset');
  };

  // ── Cost calculation
  const calculatedCost = useMemo(() => {
    let cost = 0;
    if (selectedOuter && outerVisible) cost += selectedOuter.price;
    if (selectedInner && innerVisible) cost += selectedInner.price;
    if (selectedBottom && bottomVisible) cost += selectedBottom.price;
    return Number(cost.toFixed(2));
  }, [selectedOuter, outerVisible, selectedInner, innerVisible, selectedBottom, bottomVisible]);

  // Wishlist bindings
  const isCurrentItemInWishlist = useMemo(() => {
    let targetId = '';
    if (activeTab === 'outerwear') targetId = selectedOuter?.id || '';
    else if (activeTab === 'innerwear') targetId = selectedInner?.id || '';
    else if (activeTab === 'bottoms') targetId = selectedBottom?.id || '';
    return wishlistItems.some(item => item.id === targetId);
  }, [activeTab, selectedOuter, selectedInner, selectedBottom, wishlistItems]);

  const handleWishlistToggle = () => {
    if (!onToggleWishlist) return;
    let targetProduct = null;
    if (activeTab === 'outerwear') targetProduct = selectedOuter;
    else if (activeTab === 'innerwear') targetProduct = selectedInner;
    else if (activeTab === 'bottoms') targetProduct = selectedBottom;

    if (targetProduct) {
      onToggleWishlist(targetProduct.id);
      toast.info('Wishlist Updated', {
        description: `Toggled wishlist state for ${targetProduct.name}.`,
      });
    } else {
      toast.error('No item selected', {
        description: 'Select a garment style in the active tab to toggle wishlist.',
      });
    }
  };

  const handleAddToCart = () => {
    if (!onAddToCart) return;
    
    let addedCount = 0;
    if (selectedOuter && outerVisible) {
      onAddToCart({
        productId: `custom-${selectedOuter.id}-${Date.now()}`,
        name: `Custom ${selectedOuter.name}`,
        price: selectedOuter.price,
        priceString: `$${selectedOuter.price.toFixed(2)}`,
        color: useOuterCustom ? `Custom Hex ${outerCustomColor}` : outerColor.name,
        size: '48',
        quantity: selectedOuter.moq,
        image: selectedOuter.image,
      });
      addedCount++;
    }
    if (selectedInner && innerVisible) {
      onAddToCart({
        productId: `custom-${selectedInner.id}-${Date.now()}`,
        name: `Custom ${selectedInner.name}`,
        price: selectedInner.price,
        priceString: `$${selectedInner.price.toFixed(2)}`,
        color: useInnerCustom ? `Custom Hex ${innerCustomColor}` : innerColor.name,
        size: '48',
        quantity: selectedInner.moq,
        image: selectedInner.image,
      });
      addedCount++;
    }
    if (selectedBottom && bottomVisible) {
      onAddToCart({
        productId: `custom-${selectedBottom.id}-${Date.now()}`,
        name: `Custom ${selectedBottom.name}`,
        price: selectedBottom.price,
        priceString: `$${selectedBottom.price.toFixed(2)}`,
        color: useBottomCustom ? `Custom Hex ${bottomCustomColor}` : bottomColor.name,
        size: '48',
        quantity: selectedBottom.moq,
        image: selectedBottom.image,
      });
      addedCount++;
    }

    if (addedCount > 0) {
      toast.success('Outfit Added to Cart', {
        description: `Successfully added ${addedCount} custom garment(s) to your wholesale cart.`,
      });
    } else {
      toast.error('No visible items to add', {
        description: 'Please select or enable at least one garment layer first.',
      });
    }
  };

  const handleApplyToContact = () => {
    const activeLayers: string[] = [];
    if (selectedOuter && outerVisible) {
      activeLayers.push(`  Layer 1 (Outerwear): ${selectedOuter.name} — Color: ${useOuterCustom ? 'Custom Hex ' + outerCustomColor : outerColor.name + ' (' + outerColor.code + ')'} (Price: $${selectedOuter.price.toFixed(2)} / pc, MOQ: ${selectedOuter.moq})`);
    }
    if (selectedInner && innerVisible) {
      activeLayers.push(`  Layer 2 (Innerwear): ${selectedInner.name} — Color: ${useInnerCustom ? 'Custom Hex ' + innerCustomColor : innerColor.name + ' (' + innerColor.code + ')'} (Price: $${selectedInner.price.toFixed(2)} / pc, MOQ: ${selectedInner.moq})`);
    }
    if (selectedBottom && bottomVisible) {
      activeLayers.push(`  Layer 3 (Bottoms): ${selectedBottom.name} — Color: ${useBottomCustom ? 'Custom Hex ' + bottomCustomColor : bottomColor.name + ' (' + bottomColor.code + ')'} (Price: $${selectedBottom.price.toFixed(2)} / pc, MOQ: ${selectedBottom.moq})`);
    }

    const formattedSpecs = `CUSTOM OUTFIT STACK SPECIFICATION SHEET:
──────────────────────────────
- Combined Unit Cost Estimate: $${calculatedCost.toFixed(2)} USD
- Custom Stack Details:
${activeLayers.join('\n') || '  No visible layers selected.'}
──────────────────────────────
Please manufacture bulk samples matching these specs. Tech pack file details: `;

    localStorage.setItem('tca_mockup_spec', formattedSpecs);
    toast.success('Design saved!', {
      description: 'Taking you to the contact page — your specs are already filled in.',
    });
    if (onNavigateToContact) onNavigateToContact();
  };

  // Render variables for current active tab color configurations
  const currentTabName = activeTab === 'outerwear' ? 'Outerwear' : activeTab === 'innerwear' ? 'Innerwear' : 'Bottoms';
  const isUseCustom = activeTab === 'outerwear' ? useOuterCustom : activeTab === 'innerwear' ? useInnerCustom : useBottomCustom;
  const setUseCustom = activeTab === 'outerwear' ? setUseOuterCustom : activeTab === 'innerwear' ? setUseInnerCustom : setUseBottomCustom;
  const currentCustomColor = activeTab === 'outerwear' ? outerCustomColor : activeTab === 'innerwear' ? innerCustomColor : bottomCustomColor;
  const setCurrentCustomColor = activeTab === 'outerwear' ? setOuterCustomColor : activeTab === 'innerwear' ? setInnerCustomColor : setBottomCustomColor;
  const currentPantone = activeTab === 'outerwear' ? outerColor : activeTab === 'innerwear' ? innerColor : bottomColor;
  const setCurrentPantone = activeTab === 'outerwear' ? setOuterColor : activeTab === 'innerwear' ? setInnerColor : setBottomColor;

  return (
    <section
      id="outfit-customizer"
      className="relative w-full bg-[#f4f4f0] text-[#0a0a0a] px-3 sm:px-6 md:px-12 py-10 md:py-20 border-t border-black/10 selection:bg-[#000] selection:text-[#fff]"
    >
      {/* Film grain */}
      

      {/* Section header bar */}
      <div className="absolute top-0 left-0 w-full px-3 sm:px-6 md:px-12 py-4 md:py-6 hidden md:flex justify-between items-center border-b border-black/10 z-10 bg-[#f4f4f0]/85 backdrop-blur-md">
        <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/50 font-mono">
          // 03.6 // INTERACTIVE DESIGN LAB
        </span>
        <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/50 font-mono">
          3-LAYER OUTFIT STUDIO
        </span>
      </div>

      <div className="w-full max-w-[1400px] mx-auto mt-12 space-y-12 relative z-10">

        {/* HEADER */}
        <div className="flex flex-col items-center text-center gap-4 border-b border-black/5 pb-8">
          <h2 className="text-3xl xs:text-4xl sm:text-[5.5rem] md:text-[7.5rem] lg:text-[9.5rem] xl:text-[10.5rem] leading-[0.9] tracking-[0.02em] uppercase font-black whitespace-nowrap" style={{ fontFamily: "'Anton', sans-serif" }}>
            TCA OUTFIT BUILDER
          </h2>
          <p className="text-black/60 text-xs max-w-lg font-medium leading-relaxed">
            Design a complete collection outfit stack. Customize Outerwear, Innerwear, and Bottoms with independent Pantone reactive dyes, toggle layers visually, and add the entire coordinate pack to your intake order.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 text-xs uppercase tracking-widest text-black/75 hover:text-black font-extrabold transition-all border border-black/15 px-4 py-2 hover:border-black cursor-pointer"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Stack</span>
            </button>
            <button
              onClick={() => {
                const itemsToSave = [
                  selectedOuter && outerVisible ? { productId: selectedOuter.id, name: selectedOuter.name, price: selectedOuter.price, color: useOuterCustom ? outerCustomColor : outerColor.name, image: selectedOuter.image } : null,
                  selectedInner && innerVisible ? { productId: selectedInner.id, name: selectedInner.name, price: selectedInner.price, color: useInnerCustom ? innerCustomColor : innerColor.name, image: selectedInner.image } : null,
                  selectedBottom && bottomVisible ? { productId: selectedBottom.id, name: selectedBottom.name, price: selectedBottom.price, color: useBottomCustom ? bottomCustomColor : bottomColor.name, image: selectedBottom.image } : null,
                ].filter(Boolean);
                if (itemsToSave.length === 0) return;
                try {
                  const existing = JSON.parse(localStorage.getItem('tca_saved_designs') || '[]');
                  const next = [{ id: `DESIGN-${Date.now().toString().slice(-5)}`, createdAt: new Date().toLocaleDateString(), totalPerPc: calculatedCost, items: itemsToSave }, ...existing].slice(0, 15);
                  localStorage.setItem('tca_saved_designs', JSON.stringify(next));
                  toast.success('Design Saved', { description: 'Saved to your Account → Saved Designs.' });
                } catch {}
              }}
              className="flex items-center gap-2 text-xs uppercase tracking-widest bg-black text-white font-extrabold transition-all border border-black px-4 py-2 hover:bg-black/80 cursor-pointer"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Save Design</span>
            </button>
          </div>
        </div>

        {/* MAIN STAGE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* ── LEFT: VISUAL STACK VIEWPORT ── */}
          <div className="lg:col-span-6 space-y-4">

            {/* Canvas viewport */}
            <div className="bg-white border border-black/10 p-4 sm:p-6 flex flex-col justify-between items-center relative overflow-hidden h-[460px] sm:h-[540px] md:h-[680px]">

              {/* View angle background watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
                <span className="text-[60px] sm:text-[90px] font-extrabold text-black/[0.02] tracking-widest font-mono uppercase">
                  TCA STACK
                </span>
              </div>

              {/* Specs overlay */}
              <div className="absolute top-5 left-5 font-mono text-[7px] sm:text-[8px] text-black/45 space-y-1 z-30">
                <div className="font-bold border-b border-black/10 pb-0.5 mb-1 text-black/60">ACTIVE SPEC SHEETS</div>
                {selectedOuter && outerVisible && (
                  <div>OUTER: {selectedOuter.name.toUpperCase()} ({useOuterCustom ? 'HEX ' + outerCustomColor : outerColor.name.toUpperCase()})</div>
                )}
                {selectedInner && innerVisible && (
                  <div>INNER: {selectedInner.name.toUpperCase()} ({useInnerCustom ? 'HEX ' + innerCustomColor : innerColor.name.toUpperCase()})</div>
                )}
                {selectedBottom && bottomVisible && (
                  <div>BOTTOM: {selectedBottom.name.toUpperCase()} ({useBottomCustom ? 'HEX ' + bottomCustomColor : bottomColor.name.toUpperCase()})</div>
                )}
              </div>

              {/* Absolute Visual Layer Stacking Container */}
              <div className="relative w-full flex-1 flex flex-col justify-center items-center h-full z-10 py-4 sm:py-8 select-none">
                
                {/* ── UPPER TORSO STACK (Outerwear + Innerwear) ── */}
                <div className="relative w-full h-[200px] sm:h-[280px] flex justify-center items-center">
                  
                  {/* Layer 2: Innerwear (Tee / Longsleeve) */}
                  <AnimatePresence>
                    {selectedInner && innerVisible && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 15 }}
                        className="absolute inset-0 m-auto flex justify-center items-center w-full max-w-[240px] sm:max-w-[288px] h-[180px] sm:h-[260px] z-10"
                      >
                        {/* Blend color mask */}
                        <div
                          className="absolute w-44 sm:w-56 h-48 sm:h-64 pointer-events-none opacity-[0.22] mix-blend-color transition-colors duration-500 rounded-lg"
                          style={{ 
                            backgroundColor: getInnerHex(),
                            backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.04) 0px, rgba(0,0,0,0.04) 1px, transparent 1px, transparent 2px)'
                          }}
                        />
                        <img
                          src={optimizeImageUrl(selectedInner.image, 800)}
                          alt={selectedInner.name}
                          loading="lazy"
                          className="h-full w-auto object-contain grayscale contrast-125 mix-blend-multiply opacity-[0.98] transition-all duration-300"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Layer 1: Outerwear (Hoodie / Bomber) */}
                  <AnimatePresence>
                    {selectedOuter && outerVisible && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute inset-0 m-auto flex justify-center items-center w-full max-w-[260px] sm:max-w-[320px] h-[200px] sm:h-[280px] z-20"
                      >
                        {/* Blend color mask */}
                        <div
                          className="absolute w-48 sm:w-60 h-52 sm:h-64 pointer-events-none opacity-[0.24] mix-blend-color transition-colors duration-500 rounded-lg"
                          style={{ 
                            backgroundColor: getOuterHex(),
                            backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.05) 0px, rgba(0,0,0,0.05) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.05) 0px, rgba(0,0,0,0.05) 1px, transparent 1px, transparent 4px)'
                          }}
                        />
                        <img
                          src={optimizeImageUrl(selectedOuter.image, 800)}
                          alt={selectedOuter.name}
                          loading="lazy"
                          className="h-full w-auto object-contain grayscale contrast-125 mix-blend-multiply opacity-[0.96] transition-all duration-300"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>

                {/* ── LOWER BODY STACK (Sweatpants / Shorts) ── */}
                <div className="relative w-full h-[160px] sm:h-[240px] flex justify-center items-center -mt-4 sm:-mt-6">
                  
                  {/* Layer 3: Bottoms (Sweatpant / Shorts) */}
                  <AnimatePresence>
                    {selectedBottom && bottomVisible && (
                      <motion.div
                        initial={{ opacity: 0, y: -15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        className="absolute inset-0 m-auto flex justify-center items-center w-full max-w-[240px] sm:max-w-[288px] h-[160px] sm:h-[240px] z-5"
                      >
                        {/* Blend color mask */}
                        <div
                          className="absolute w-40 sm:w-48 h-44 sm:h-56 pointer-events-none opacity-[0.22] mix-blend-color transition-colors duration-500 rounded-lg"
                          style={{ 
                            backgroundColor: getBottomHex(),
                            backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.05) 0px, rgba(0,0,0,0.05) 1px, transparent 1px, transparent 3px)'
                          }}
                        />
                        <img
                          src={optimizeImageUrl(selectedBottom.image, 800)}
                          alt={selectedBottom.name}
                          loading="lazy"
                          className="h-full w-auto object-contain grayscale contrast-125 mix-blend-multiply opacity-[0.98] transition-all duration-300"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>

              </div>

              {/* Cost footer */}
              <div className="absolute bottom-0 left-0 right-0 border-t border-black/5 bg-white/90 backdrop-blur-sm px-4 sm:px-5 py-3 flex justify-between items-baseline z-30">
                <span className="text-[9px] uppercase tracking-widest text-black/50 font-bold">
                  EST. UNIT BUNDLE COST
                </span>
                <div className="text-right">
                  <span className="text-lg sm:text-xl font-extrabold tracking-tight text-black font-mono">${calculatedCost.toFixed(2)}</span>
                  <span className="text-[8px] uppercase tracking-wider text-black/40 block font-bold mt-0.5">Calculated at single scale MOQ ↙</span>
                </div>
              </div>
            </div>

            {/* QUICK TOGGLES WORKSPACE */}
            <div className="bg-white border border-black/10 p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 font-mono text-[9px] w-full">
              <span className="font-extrabold text-black/50 uppercase tracking-widest">LAYER VISIBILITY</span>
              <div className="flex flex-wrap gap-4 items-center">
                <button
                  onClick={() => setOuterVisible(v => !v)}
                  className={`flex items-center gap-1.5 transition-colors ${outerVisible ? 'text-black font-bold' : 'text-black/30'}`}
                >
                  {outerVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>OUTER</span>
                </button>
                <button
                  onClick={() => setInnerVisible(v => !v)}
                  className={`flex items-center gap-1.5 transition-colors ${innerVisible ? 'text-black font-bold' : 'text-black/30'}`}
                >
                  {innerVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>INNER</span>
                </button>
                <button
                  onClick={() => setBottomVisible(v => !v)}
                  className={`flex items-center gap-1.5 transition-colors ${bottomVisible ? 'text-black font-bold' : 'text-black/30'}`}
                >
                  {bottomVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>BOTTOM</span>
                </button>
              </div>
            </div>
          </div>

          {/* ── RIGHT: CONTROLS PANEL ── */}
          <div className="lg:col-span-6 flex flex-col gap-6">

            {/* Layer tabs selectors */}
            <div className="grid grid-cols-3 border border-black/10 bg-white p-1">
              {[
                { id: 'outerwear', label: 'L1 OUTERWEAR', active: activeTab === 'outerwear' },
                { id: 'innerwear', label: 'L2 INNERWEAR', active: activeTab === 'innerwear' },
                { id: 'bottoms', label: 'L3 BOTTOMS', active: activeTab === 'bottoms' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 text-[9px] font-mono font-extrabold tracking-wider transition-all uppercase ${
                    tab.active ? 'bg-black text-white' : 'text-black/50 hover:bg-black/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB CONTENTS */}
            <div className="space-y-6">

              {/* 01 — Garment Silhouette option for the active layer */}
              <div className="space-y-2">
                <label className="text-[9px] uppercase tracking-widest font-extrabold text-black/40 block font-mono">
                  01 // CHOOSE {currentTabName.toUpperCase()} SILHOUETTE
                </label>
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Option 1 */}
                  {activeTab === 'outerwear' && outerOptions.map(opt => {
                    const isSelected = selectedOuter?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => { setSelectedOuter(opt); setOuterVisible(true); }}
                        className={`flex gap-3 p-3 border text-left items-center transition-all bg-white hover:border-black ${isSelected && outerVisible ? 'border-black ring-1 ring-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 'border-black/10'}`}
                      >
                        <div className="w-10 h-12 bg-zinc-50 overflow-hidden flex-shrink-0 border border-black/5">
                          <img src={optimizeImageUrl(opt.image, 150)} alt={opt.name} loading="lazy" className="w-full h-full object-cover grayscale" />
                        </div>
                        <div>
                          <h4 className="text-[10px] uppercase font-extrabold text-black tracking-wide">{opt.name}</h4>
                          <span className="text-[8px] font-mono text-black/50 block mt-0.5">{opt.weight}</span>
                          <span className="text-[8px] font-mono text-black/60 block">${opt.price.toFixed(2)} / pc</span>
                        </div>
                      </button>
                    );
                  })}

                  {activeTab === 'innerwear' && innerOptions.map(opt => {
                    const isSelected = selectedInner?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => { setSelectedInner(opt); setInnerVisible(true); }}
                        className={`flex gap-3 p-3 border text-left items-center transition-all bg-white hover:border-black ${isSelected && innerVisible ? 'border-black ring-1 ring-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 'border-black/10'}`}
                      >
                        <div className="w-10 h-12 bg-zinc-50 overflow-hidden flex-shrink-0 border border-black/5">
                          <img src={optimizeImageUrl(opt.image, 150)} alt={opt.name} loading="lazy" className="w-full h-full object-cover grayscale" />
                        </div>
                        <div>
                          <h4 className="text-[10px] uppercase font-extrabold text-black tracking-wide">{opt.name}</h4>
                          <span className="text-[8px] font-mono text-black/50 block mt-0.5">{opt.weight}</span>
                          <span className="text-[8px] font-mono text-black/60 block">${opt.price.toFixed(2)} / pc</span>
                        </div>
                      </button>
                    );
                  })}

                  {activeTab === 'bottoms' && bottomOptions.map(opt => {
                    const isSelected = selectedBottom?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => { setSelectedBottom(opt); setBottomVisible(true); }}
                        className={`flex gap-3 p-3 border text-left items-center transition-all bg-white hover:border-black ${isSelected && bottomVisible ? 'border-black ring-1 ring-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 'border-black/10'}`}
                      >
                        <div className="w-10 h-12 bg-zinc-50 overflow-hidden flex-shrink-0 border border-black/5">
                          <img src={optimizeImageUrl(opt.image, 150)} alt={opt.name} loading="lazy" className="w-full h-full object-cover grayscale" />
                        </div>
                        <div>
                          <h4 className="text-[10px] uppercase font-extrabold text-black tracking-wide">{opt.name}</h4>
                          <span className="text-[8px] font-mono text-black/50 block mt-0.5">{opt.weight}</span>
                          <span className="text-[8px] font-mono text-black/60 block">${opt.price.toFixed(2)} / pc</span>
                        </div>
                      </button>
                    );
                  })}

                  {/* Disable layer option */}
                  <button
                    onClick={() => {
                      if (activeTab === 'outerwear') setOuterVisible(false);
                      else if (activeTab === 'innerwear') setInnerVisible(false);
                      else if (activeTab === 'bottoms') setBottomVisible(false);
                      toast.info(`${currentTabName} layer hidden`);
                    }}
                    className={`flex gap-3 p-3 border text-left items-center justify-center transition-all bg-zinc-50 hover:bg-zinc-100 ${
                      ((activeTab === 'outerwear' && !outerVisible) ||
                       (activeTab === 'innerwear' && !innerVisible) ||
                       (activeTab === 'bottoms' && !bottomVisible))
                        ? 'border-black ring-1 ring-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 'border-black/10 border-dashed'
                    }`}
                  >
                    <X className="w-4 h-4 text-black/40" />
                    <span className="text-[9px] uppercase font-extrabold text-black/60 tracking-wider">Disable Layer</span>
                  </button>

                </div>
              </div>

              {/* 02 — Pantone reactive color matcher */}
              <div className="space-y-2">
                <label className="text-[9px] uppercase tracking-widest font-extrabold text-black/40 block font-mono">
                  02 // REACTIVE DYE COLORWAY ({currentTabName.toUpperCase()})
                </label>
                <div className="flex flex-wrap gap-2 items-center">
                  {PANTONES.map((pt) => {
                    const isSelected = !isUseCustom && currentPantone.name === pt.name;
                    return (
                      <button
                        key={pt.name}
                        onClick={() => {
                          setUseCustom(false);
                          setCurrentPantone(pt);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 border text-[9px] font-mono transition-all uppercase tracking-wider whitespace-nowrap ${isSelected ? 'bg-black text-white border-black font-extrabold' : 'bg-white border-black/10 hover:border-black text-black/60'}`}
                      >
                        <span className="w-2.5 h-2.5 border border-black/25 flex-shrink-0 rounded-sm" style={{ backgroundColor: pt.hex }} />
                        {pt.name}
                      </button>
                    );
                  })}

                  {/* Custom color picker */}
                  <label className={`flex items-center gap-2 px-3 py-1.5 border text-[9px] font-mono cursor-pointer transition-all uppercase tracking-wider bg-white ${isUseCustom ? 'bg-black text-white border-black' : 'border-black/10 hover:border-black text-black/60'}`}>
                    <span className="w-2.5 h-2.5 border border-black/25 flex-shrink-0 rounded-sm relative overflow-hidden" style={{ backgroundColor: currentCustomColor }}>
                      <input
                        type="color" value={currentCustomColor}
                        onChange={(e) => {
                          setUseCustom(true);
                          setCurrentCustomColor(e.target.value);
                        }}
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                      />
                    </span>
                    <span onClick={() => setUseCustom(true)}>Custom Hex</span>
                  </label>
                </div>
              </div>

              {/* 03 — Spec details for B2B wholesale */}
              <div className="bg-white border border-black/10 p-4 space-y-3 font-mono text-[9px]">
                <label className="text-[9px] uppercase tracking-widest font-extrabold text-black/40 block font-mono">
                  03 // {currentTabName.toUpperCase()} TECHNICAL SPECS
                </label>
                <div className="space-y-1.5 text-black/75">
                  <div className="flex justify-between">
                    <span className="text-black/55">Active Silhouette:</span>
                    <span className="font-extrabold text-black">
                      {(activeTab === 'outerwear' && outerVisible ? selectedOuter?.name :
                        activeTab === 'innerwear' && innerVisible ? selectedInner?.name :
                        activeTab === 'bottoms' && bottomVisible ? selectedBottom?.name : 'None')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/55">Fabric Spec:</span>
                    <span className="text-black">
                      {(activeTab === 'outerwear' && outerVisible ? selectedOuter?.specs :
                        activeTab === 'innerwear' && innerVisible ? selectedInner?.specs :
                        activeTab === 'bottoms' && bottomVisible ? selectedBottom?.specs : 'N/A')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/55">Weight:</span>
                    <span className="text-black font-extrabold">
                      {(activeTab === 'outerwear' && outerVisible ? selectedOuter?.weight :
                        activeTab === 'innerwear' && innerVisible ? selectedInner?.weight :
                        activeTab === 'bottoms' && bottomVisible ? selectedBottom?.weight : 'N/A')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/55">Volume Run MOQ:</span>
                    <span className="text-black">
                      {(activeTab === 'outerwear' && outerVisible ? selectedOuter?.moq :
                        activeTab === 'innerwear' && innerVisible ? selectedInner?.moq :
                        activeTab === 'bottoms' && bottomVisible ? selectedBottom?.moq : 'N/A')} Units
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* 04 — Cost breakdown + Actions */}
            <div className="bg-black text-white p-5 space-y-4">
              {/* Cost breakdown */}
              <div className="space-y-2 border-b border-white/10 pb-4">
                <div className="text-[9px] font-mono uppercase tracking-widest text-white/50">OUTFIT STACK COST SHEET (PER PIECE · MOQ 50 PCS)</div>
                <div className="space-y-1.5">
                  {selectedOuter && outerVisible && (
                    <div className="flex justify-between text-[9px] font-mono">
                      <span className="text-white/60">L1: {selectedOuter.name}</span>
                      <span className="text-white">${selectedOuter.price.toFixed(2)} / pc</span>
                    </div>
                  )}
                  {selectedInner && innerVisible && (
                    <div className="flex justify-between text-[9px] font-mono">
                      <span className="text-white/60">L2: {selectedInner.name}</span>
                      <span className="text-white">${selectedInner.price.toFixed(2)} / pc</span>
                    </div>
                  )}
                  {selectedBottom && bottomVisible && (
                    <div className="flex justify-between text-[9px] font-mono">
                      <span className="text-white/60">L3: {selectedBottom.name}</span>
                      <span className="text-white">${selectedBottom.price.toFixed(2)} / pc</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11px] font-extrabold border-t border-white/10 pt-2 mt-2">
                    <span>COMBINED PACK RATE (PER PIECE)</span>
                    <span className="font-mono">${calculatedCost.toFixed(2)} / pc</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 bg-white text-black hover:bg-zinc-100 transition-colors py-3 uppercase font-extrabold tracking-[0.15em] text-[10px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add Stack to Cart</span>
                  </button>
                  <button
                    onClick={handleWishlistToggle}
                    className={`w-12 flex items-center justify-center border transition-all cursor-pointer ${isCurrentItemInWishlist ? 'bg-white border-white' : 'border-white/30 hover:border-white'}`}
                  >
                    <Heart className={`w-4 h-4 ${isCurrentItemInWishlist ? 'fill-black text-black' : 'text-white/70'}`} />
                  </button>
                </div>
                <button
                  onClick={handleApplyToContact}
                  className="w-full bg-transparent border border-white/30 hover:border-white text-white hover:bg-white/5 transition-all py-3 uppercase font-extrabold tracking-[0.15em] text-[10px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Compile &amp; Send Stack to Intake</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
