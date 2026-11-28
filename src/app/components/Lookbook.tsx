import React, { useRef, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { optimizeImageUrl } from '../utils/imageOptimizer';

const LOOKS = [
  {
    id: '01',
    title: 'SILHOUETTE',
    category: '01 / HOODIE PROGRAM',
    material: '450 GSM Organic Cotton French Terry, double-needle coverstitch, vintage enzyme wash.',
    image: 'https://images.unsplash.com/photo-1613915617430-8ab0fd7c6baf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoaWdoJTIwZmFzaGlvbiUyMHN0cmVldHdlYXIlMjBlZGl0b3JpYWwlMjBibGFjayUyMGFuZCUyMHdoaXRlfGVufDF8fHx8MTc3OTYxNDExOHww&ixlib=rb-4.1.0&q=80&w=1080',
    aspect: 'aspect-[3/4]',
    width: 'w-[70vw] md:w-[28vw]',
    offset: '',
    targetCanvasId: 'h-04-hoodie',
  },
  {
    id: '02',
    title: 'STRUCTURE',
    category: '02 / STREETWEAR FLEECE',
    material: '400 GSM Heavyweight Brushed Fleece Sweatpants, customized side-seamed paneling.',
    image: 'https://images.unsplash.com/photo-1767535990001-48991c6e4b8b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhdmFudCUyMGdhcmRlJTIwc3RyZWV0d2VhciUyMGZ1bGwlMjBib2R5fGVufDF8fHx8MTc3OTYxNDEyMXww&ixlib=rb-4.1.0&q=80&w=1080',
    aspect: 'aspect-[3/4]',
    width: 'w-[70vw] md:w-[28vw]',
    offset: '',
    targetCanvasId: 'p-02-pant',
  },
  {
    id: '03',
    title: 'VOID',
    category: '03 / LUXURY TEE MATRIX',
    material: '280 GSM Combed Ring-Spun Cotton, reactive dyed deep black, high-density satin neck labels.',
    image: 'https://images.unsplash.com/photo-1635650804263-1a1941e14df5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb25vY2hyb21lJTIwc3RyZWV0d2VhciUyMGRldGFpbHxlbnwxfHx8fDE3Nzk2MTQxMjl8MA&ixlib=rb-4.1.0&q=80&w=1080',
    aspect: 'aspect-[3/4]',
    width: 'w-[70vw] md:w-[28vw]',
    offset: '',
    targetCanvasId: 't-09-tee',
  },
  {
    id: '04',
    title: 'FORM',
    category: '04 / WAFFLE SHORTS',
    material: '240 GSM Organic Cotton Waffle knit, elastic drawcord waistband, pigment dyed.',
    image: 'https://images.unsplash.com/photo-1603189343302-e603f7add05a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklBmFzaGlvbiUyMGZhc2hpb24lMjBlZGl0b3JpYWwlMjBtaW5pbWFsfGVufDF8fHx8MTc3OTYxNDEyNnww&ixlib=rb-4.1.0&q=80&w=1080',
    aspect: 'aspect-[3/4]',
    width: 'w-[70vw] md:w-[28vw]',
    offset: '',
    targetCanvasId: 's-11-shorts',
  }
];

interface LookbookProps {
  onNavigateToProducts?: () => void;
  storefrontImages?: Record<string, string>;
}

export function Lookbook({ onNavigateToProducts, storefrontImages }: LookbookProps) {
  const targetRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = React.useState(false);

  const looks = LOOKS.map((look, idx) => {
    const override = storefrontImages?.[`look_${idx + 1}`];
    return override ? { ...look, image: override } : look;
  });

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  const { scrollYProgress } = useScroll({
    target: targetRef,
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 60,
    damping: 22,
    restDelta: 0.001
  });

  const x = useTransform(smoothProgress, [0, 1], ["0%", isMobile ? "-80%" : "-54%"]);
  const yParallax = useTransform(smoothProgress, [0, 1], ["-12%", "12%"]);

  const handleCustomizeBase = (canvasId: string) => {
    localStorage.setItem('tca_selected_canvas_id', canvasId);
    // Dispatch custom event to let OutfitBuilder update instantly
    window.dispatchEvent(new Event('tca_sync_customizer'));
    
    // Scroll smoothly to the Outfit Customizer section
    const element = document.getElementById('outfit-customizer');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isMobile) {
    return (
      <section className="relative bg-[#0a0a0a] text-[#f4f4f0] py-20 border-t border-white/10">
        {/* HEADER / INDICATOR */}
        <div className="px-6 flex justify-between items-center mb-12">
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/80"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            02 / Archives
          </span>
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/80"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Campaign 2026
          </span>
        </div>

        {/* NATIVE HORIZONTAL SCROLL CONTAINER */}
        <div className="flex flex-col gap-10">
          <div className="px-6">
            <h2 
              className="text-5xl leading-[1.0] uppercase tracking-[0.02em] mb-4"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              The New <span className="text-[#a3a39e]">Uniform</span>
            </h2>
            <p className="font-light text-xs text-white/60 max-w-sm leading-relaxed">
              Explore the intersection of brutalist architecture and human form. A study in proportion, texture, and uncompromising B2B utility.
            </p>
          </div>

          <div className="flex gap-6 px-6 overflow-x-auto snap-x snap-mandatory scrollbar-none w-full scroll-smooth">
            {looks.map((look) => (
              <div 
                key={look.id} 
                className="shrink-0 snap-center w-[80vw] flex flex-col relative"
              >
                <div className={`relative w-full overflow-hidden bg-[#1a1a1a] ${look.aspect}`}>
                  <div 
                    className="absolute inset-0 w-full h-full bg-cover bg-center transition-transform duration-[1.5s]"
                    style={{ backgroundImage: `url(${optimizeImageUrl(look.image, 800)})` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20">
                    <button 
                      onClick={() => handleCustomizeBase(look.targetCanvasId)}
                      className="flex items-center gap-2 bg-white text-black px-4 py-3 font-bold tracking-[0.15em] text-[10px] uppercase cursor-pointer"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      <span>Customize Base</span>
                      <Sparkles size={12} className="text-black animate-pulse" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex justify-between gap-2">
                  <div>
                    <h3 className="text-lg uppercase font-extrabold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      {look.id} {look.title}
                    </h3>
                    <span className="text-[10px] uppercase tracking-wider text-white/40 block mt-1">
                      {look.category}
                    </span>
                  </div>
                  <div className="text-right max-w-[150px]">
                    <span className="text-[9px] uppercase tracking-wider text-white/30 block">SPEC</span>
                    <span className="text-[10px] text-white/60 leading-normal block mt-1">
                      {look.material}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            
            {/* VIEW ALL BUTTON CARD */}
            <div className="shrink-0 snap-center w-[60vw] flex items-center justify-center">
              <button 
                onClick={onNavigateToProducts}
                className="flex flex-col items-center justify-center w-32 h-32 rounded-full border border-white/20 hover:border-white transition-colors cursor-pointer"
              >
                <span 
                  className="text-xs uppercase tracking-[0.2em] font-bold text-white"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  View All
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section 
      ref={targetRef} 
      className="relative h-[220vh] bg-[#0a0a0a] text-[#f4f4f0]"
      style={{ position: 'relative' }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
        
        {/* HEADER / INDICATOR */}
        <div className="absolute top-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center z-50 mix-blend-difference pointer-events-none">
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/80"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            02 / Archives
          </span>
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/80"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Campaign 2026
          </span>
        </div>

        {/* HORIZONTAL SCROLL TRACK */}
        <motion.div 
          style={{ x }} 
          className="flex gap-16 md:gap-32 px-6 md:px-32 items-center"
        >
          {/* INTRO TYPOGRAPHY BLOCK */}
          <div className="min-w-[70vw] md:min-w-[28vw] flex flex-col justify-center shrink-0 pr-8 md:pr-0">
            <h2 
              className="text-[10vw] xs:text-[9vw] sm:text-6xl md:text-[8rem] leading-[1.0] uppercase tracking-[0.02em]"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              The
              <br />
              New
              <br />
              <span className="text-[#a3a39e]">Uniform</span>
            </h2>
            <p className="font-light text-sm md:text-base text-white/60 max-w-sm mt-8 md:mt-12 leading-relaxed">
              Explore the intersection of brutalist architecture and human form. A study in proportion, texture, and uncompromising B2B utility.
            </p>
            <div className="mt-12 w-16 h-[1px] bg-white/30" />
          </div>

          {/* LOOKBOOK CARDS */}
          {looks.map((look) => (
            <div 
              key={look.id} 
              className={`shrink-0 relative group flex flex-col ${look.width} ${look.offset}`}
            >
              <div className={`relative w-full overflow-hidden bg-[#1a1a1a] ${look.aspect}`}>
                <motion.div 
                  className="absolute inset-0 w-full h-[124%] -top-[12%] bg-cover bg-center origin-center transition-transform duration-[1.5s] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
                  style={{ backgroundImage: `url(${optimizeImageUrl(look.image, 1200)})`, y: yParallax }}
                />

                {/* FLOATING ACTION BRAND SPEC BUTTON */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 z-20">
                  <button 
                    onClick={() => handleCustomizeBase(look.targetCanvasId)}
                    className="flex items-center gap-3 bg-white text-black px-6 py-4 font-bold tracking-[0.15em] text-xs uppercase hover:scale-105 transition-all duration-300 cursor-pointer shadow-lg rounded-none border border-black"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    <span>Customize Base</span>
                    <Sparkles size={14} className="text-black animate-pulse" />
                  </button>
                </div>

                {/* OVERLAY TYPOGRAPHY ON HOVER */}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              </div>

              {/* METADATA */}
              <div className="mt-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-4">
                    <span 
                      className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/50"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      {look.id}
                    </span>
                    <h3 
                      className="text-2xl md:text-4xl uppercase tracking-normal font-extrabold"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      {look.title}
                    </h3>
                  </div>
                  <span className="text-xs uppercase tracking-[0.1em] text-white/40 font-light">
                    {look.category}
                  </span>
                </div>
                
                <div className="text-left md:text-right flex flex-col gap-1 max-w-[200px]">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-white/30">
                    B2B SPECIFICATION
                  </span>
                  <span className="text-xs font-medium uppercase tracking-wider text-white/70 leading-normal">
                    {look.material}
                  </span>
                </div>
              </div>
              
              {/* GIANT BACKGROUND NUMBER */}
              <div 
                className="absolute -top-20 -left-10 text-[15rem] leading-none opacity-5 pointer-events-none z-0 mix-blend-overlay"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                {look.id}
              </div>
            </div>
          ))}

          {/* OUTRO / CTA */}
          <div className="min-w-[70vw] md:min-w-[28vw] flex flex-col justify-center items-center shrink-0 px-12">
            <button 
              onClick={onNavigateToProducts}
              className="group relative flex items-center justify-center w-40 h-40 md:w-64 md:h-64 rounded-full border border-white/20 hover:border-white transition-colors duration-500 cursor-pointer"
            >
              <div className="absolute inset-2 rounded-full border border-white/5 scale-90 group-hover:scale-100 transition-transform duration-700 ease-out" />
              <span 
                className="text-sm md:text-lg uppercase tracking-[0.2em] font-bold text-white group-hover:scale-110 transition-transform duration-500"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                View All
              </span>
            </button>
          </div>
        </motion.div>

        {/* PROGRESS BAR */}
        <div className="absolute bottom-12 left-6 md:left-12 right-6 md:right-12 h-[1px] bg-white/10 z-50">
          <motion.div 
            className="h-full bg-white origin-left"
            style={{ scaleX: smoothProgress }}
          />
        </div>
      </div>
    </section>
  );
}
