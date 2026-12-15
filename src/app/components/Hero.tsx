import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, Search, ArrowRight } from 'lucide-react';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { Customer } from '../types';

const CAROUSEL_ITEMS = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1635650804483-2a77a8c9e728?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBzdHJlZXR3ZWFyJTIwZmFzaGlvbiUyMGNhbXBhaWduJTIwbW9ub2Nocm9tZXxlbnwxfHx8fDE3Nzk2MTM3OTl8MA&ixlib=rb-4.1.0&q=80&w=1080",
    title: "TCA BLANKS",
    subtitle: "450 GSM SUPREME COTTON",
    description: "Heavyweight, drop-shoulder silhouettes and organic French Terry bases engineered for luxury custom-dye streetwear brands. MOQ: 50 Units.",
    cta: "Shop Blanks Catalog",
    targetPage: "products" as const,
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1764698192249-641a17d7a4fe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlZGl0b3JpYWwlMjBzdHJlZXR3ZWFyJTIwZmFzaGlvbiUyMG1vZGVsJTIwbWluaW1hbHxlbnwxfHx8fDE3Nzk2MTM3MDJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
    title: "DESIGN LAB",
    subtitle: "BESPOKE CUT & SEW",
    description: "Custom pattern drafting, precision laser cutting, and specialized flatlock stitching. Bring your unique streetwear blueprints to life.",
    cta: "View Services Menu",
    targetPage: "services" as const,
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    title: "DYE LAB",
    subtitle: "VINTAGE WASH & DYE MATRIX",
    description: "Custom pigment garment-dyeing, vintage enzyme washes, distressed stone-washing, and premium softeners optimized for high-end retail brands.",
    cta: "Estimate Production Cost",
    targetPage: "contact" as const,
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1777499252952-83fbad1e937a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoaWdoJTIwZW5kJTIwc3RyZWV0d2VhciUyMGZhc2hpb24lMjBjYW1wYWlnbiUyMGRhcmt8ZW58MXx8fHwxNzc5NjEzNzA1fDA&ixlib=rb-4.1.0&q=80&w=1080",
    title: "UNIFORMS",
    subtitle: "STRUCTURED B2B WORKWEAR",
    description: "Heavy-duty custom uniform canvas programs and reinforced twill products engineered for elite commercial and retail corporate lines.",
    cta: "Start Wholesale Intake",
    targetPage: "wholesale" as const,
  }
];

interface HeroProps {
  cartCount: number;
  onOpenCart: () => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onNavigateToProducts: () => void;
  onNavigateToHome: () => void;
  onNavigateToPage?: (page: 'home' | 'about' | 'services' | 'products' | 'wholesale' | 'faqs' | 'contact' | 'shipping' | 'product-detail' | 'admin' | 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer') => void;
  marqueeMessages?: string[];
  storefrontImages?: Record<string, string>;
  activeUser?: Customer | null;
}

export function Hero({ 
  cartCount, 
  onOpenCart, 
  wishlistCount, 
  onOpenWishlist, 
  onOpenSearch,
  onNavigateToProducts,
  onNavigateToHome,
  onNavigateToPage,
  marqueeMessages = [
    "Free worldwide shipping on orders over $500",
    "Wholesale heavyweight blanks & cut-and-sew manufacturing",
    "50-piece minimum order quantity with 14-day sample-to-bulk lead time"
  ],
  storefrontImages,
  activeUser
}: HeroProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  const [heroWidth, setHeroWidth] = useState(1200);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHeroWidth(window.innerWidth > 768 ? 1600 : 800);
    }
  }, []);

  const items = CAROUSEL_ITEMS.map((item, idx) => {
    const rawImage = storefrontImages?.[`hero_${idx + 1}`] || item.image;
    return {
      ...item,
      image: optimizeImageUrl(rawImage, heroWidth)
    };
  });

  useEffect(() => {
    if (isHovering) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHovering, items.length]);

  // Prefetch the next slide's image to ensure seamless, flash-free transition
  useEffect(() => {
    const nextIndex = (currentIndex + 1) % items.length;
    const nextImage = items[nextIndex]?.image;
    if (nextImage) {
      const img = new Image();
      img.src = nextImage;
    }
  }, [currentIndex, items]);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#0a0a0a] text-[#f4f4f0]">
      {/* BACKGROUND CAROUSEL */}
      <div className="absolute inset-0 z-0 bg-[#0a0a0a]">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentIndex}
            className="absolute inset-0 origin-center"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 1.2, ease: [0.25, 1, 0.5, 1] } }}
            transition={{ duration: 1.8, ease: [0.25, 1, 0.5, 1] }}
          >
            <img 
              src={items[currentIndex].image}
              alt={items[currentIndex].title}
              className="absolute inset-0 w-full h-full object-cover"
              {...({ fetchpriority: currentIndex === 0 ? "high" : "auto" } as React.ImgHTMLAttributes<HTMLImageElement>)}
              decoding="async"
            />
            <div className="absolute inset-0 bg-black/30 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/20 to-black/40" />
            
            <motion.div 
               className="absolute inset-0 pointer-events-none"
               animate={{ scale: 1.05 }}
               transition={{ duration: 10, ease: "linear" }}
             />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* GLOBAL NAVBAR SPACE OFFSET */}
      <div className="h-6" />

      {/* HERO CONTENT */}
      <div className="absolute inset-0 z-10 flex flex-col justify-end px-6 md:px-12 pb-16 md:pb-32 pointer-events-none">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 md:gap-0">
          
          <div className="flex-1 overflow-hidden pointer-events-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ y: 60, opacity: 0, filter: "blur(10px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -40, opacity: 0, filter: "blur(10px)" }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-1 md:gap-2"
              >
                <motion.span 
                  className="text-[10px] md:text-sm tracking-[0.4em] font-bold text-[#f4f4f0]/80 uppercase ml-1"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3, duration: 1 }}
                >
                  {activeUser 
                    ? `${activeUser.tier === 'vip' ? '🔥 VIP ARCHIVE MEMBER' : '✓ MEMBER LOGGED IN'} • WELCOME BACK, ${activeUser.name.toUpperCase()}`
                    : items[currentIndex].subtitle}
                </motion.span>
                
                <h2 
                  className="text-4xl xs:text-5xl sm:text-7xl md:text-[9rem] lg:text-[13rem] leading-[1.0] tracking-[0.02em] uppercase text-white drop-shadow-2xl"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  {items[currentIndex].title}
                </h2>

                <p className="text-xs sm:text-sm font-medium text-white/95 max-w-xl mt-2 ml-1">
                  Wholesale heavyweight streetwear blanks and custom cut-and-sew manufacturing — 50-piece minimum, sample turnaround in 7–14 days, shipped worldwide.
                </p>
                
                <motion.p 
                  className="font-light text-sm md:text-base max-w-sm text-[#f4f4f0]/80 mt-4 md:mt-2 leading-relaxed ml-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4, duration: 1 }}
                >
                  {items[currentIndex].description}
                </motion.p>
              </motion.div>
            </AnimatePresence>
            
            <motion.button 
              onClick={() => {
                if (onNavigateToPage) {
                  onNavigateToPage(items[currentIndex].targetPage);
                } else {
                  onNavigateToProducts();
                }
              }}
              className="mt-6 md:mt-12 group flex items-center gap-4 bg-[#f4f4f0] text-[#0a0a0a] px-8 py-4 md:py-5 rounded-none hover:bg-white hover:scale-105 transition-all duration-300 pointer-events-auto w-fit cursor-pointer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <span 
                className="uppercase font-extrabold tracking-[0.2em] text-xs mt-[2px]"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                {items[currentIndex].cta}
              </span>
              <motion.div
                className="bg-[#0a0a0a] text-[#f4f4f0] p-1 rounded-full group-hover:bg-[#f4f4f0] group-hover:text-[#0a0a0a] transition-colors"
                animate={{ x: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              >
                <ArrowRight size={14} strokeWidth={2.5} />
              </motion.div>
            </motion.button>
          </div>

          <div className="flex flex-col items-start md:items-end gap-6 pointer-events-auto mt-6 md:mt-0">
            <div className="flex gap-4 md:gap-6 items-center">
              {items.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
                  className="relative flex items-center justify-center w-8 h-8 group focus:outline-none"
                >
                  <span className={`absolute w-full h-[2px] bg-white transition-all duration-500 ease-out origin-left ${idx === currentIndex ? 'opacity-100 scale-x-100' : 'opacity-20 scale-x-50 group-hover:opacity-60'}`} />
                  <span 
                    className={`text-[10px] absolute -top-5 tracking-widest transition-opacity duration-300 ${idx === currentIndex ? 'opacity-100' : 'opacity-0 group-hover:opacity-40'}`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    0{idx + 1}
                  </span>
                </button>
              ))}
            </div>
            
            <div 
              className="font-bold text-xs tracking-[0.25em] uppercase text-white/40"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              <span className="text-white">0{currentIndex + 1}</span> / 0{items.length}
            </div>
          </div>
        </div>
      </div>

      {/* MARQUEE FOOTER */}
      <div className="absolute bottom-0 w-full z-20 overflow-hidden border-t border-white/10 bg-[#0a0a0a]/40 backdrop-blur-md">
        <div className="flex whitespace-nowrap py-3 md:py-4 items-center">
          <motion.div 
            className="flex gap-16 text-[10px] md:text-xs uppercase tracking-[0.3em] font-medium text-[#f4f4f0]/70"
            animate={{ x: [0, -1000] }}
            transition={{ repeat: Infinity, duration: 25, ease: "linear" }}
          >
            {[...Array(3)].map((_, i) => (
              <React.Fragment key={i}>
                {marqueeMessages.map((msg, idx) => (
                  <React.Fragment key={idx}>
                    <span>{msg}</span>
                    <span className="opacity-40">•</span>
                  </React.Fragment>
                ))}
              </React.Fragment>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
