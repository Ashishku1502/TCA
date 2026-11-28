import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent, useSpring } from 'motion/react';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    id: 'foundation',
    label: '01 / THE FOUNDATION',
    headline: 'HEAVY FABRIC IS KEY',
    description: 'We start at 450 GSM. We believe clothes should feel substantial and hold their shape. Our organic cotton is thick, comfortable, and made to feel premium the second you put it on.',
    bgImage: 'https://images.unsplash.com/photo-1544441893-675973e31985?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080', // Fabric rolls
    fgImage: 'https://images.unsplash.com/photo-1635650804483-2a77a8c9e728?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBzdHJlZXR3ZWFyJTIwZmFzaGlvbiUyMGNhbXBhaWduJTIwbW9ub2Nocm9tZXxlbnwxfHx8fDE3Nzk2MTM3OTl8MA&ixlib=rb-4.1.0&q=80&w=1080', // Streetwear blank
    accentText: 'Heavyweight Combed Cotton fleece'
  },
  {
    id: 'architecture',
    label: '02 / THE ARCHITECTURE',
    headline: 'STITCHED TO HOLD TOGETHER',
    description: 'We don\'t do loose seams. Every piece is drafted by hand and put together with heavy-duty stitching, so you don\'t have to worry about tears, fraying, or seams falling apart.',
    bgImage: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080', // Premium hangers
    fgImage: 'https://images.unsplash.com/photo-1764698192249-641a17d7a4fe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlZGl0b3JpYWwlMjBzdHJlZXR3ZWFyJTIwZmFzaGlvbiUyMG1vZGVsJTIwbWluaW1hbHxlbnwxfHx8fDE3Nzk2MTM3MDJ8MA&ixlib=rb-4.1.0&q=80&w=1080', // Editorial high-end fit
    accentText: 'Custom Clothing Made For Your Brand'
  },
  {
    id: 'ethos',
    label: '03 / THE LEGACY',
    headline: 'BUILT TO LAST A LIFETIME',
    description: 'We really hate fast fashion that shrinks or gets ruined after three washes. Our apparel is designed to survive years of daily wear and commercial washing, made ethically and transparently.',
    bgImage: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080', // Archive / high end showcase
    fgImage: 'https://images.unsplash.com/photo-1777499252952-83fbad1e937a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoaWdoJTIwZW5kJTIwc3RyZWV0d2VhciUyMGZhc2hpb24lMjBjYW1wYWlnbiUyMGRhcmt8ZW58MXx8fHwxNzc5NjEzNzA1fDA&ixlib=rb-4.1.0&q=80&w=1080', // Onyx structured fit
    accentText: 'Ethically Sourced Organic Materials'
  }
];

export function Manifesto({ onPlayVideo }: { onPlayVideo: () => void }) {
  const [activePillar, setActivePillar] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Track the scroll progress of the Manifesto section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Create a smooth spring value
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 60,
    damping: 22,
    restDelta: 0.001
  });

  // Map scroll progress to active pillar with a smooth buffer
  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (latest < 0.33) {
      setActivePillar(0);
    } else if (latest < 0.66) {
      setActivePillar(1);
    } else {
      setActivePillar(2);
    }
  });

  // Smoothly scroll window to target pillar position within scrollable wrapper
  const handleTabClick = (idx: number) => {
    if (!containerRef.current) return;
    const element = containerRef.current;
    const rect = element.getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    
    const scrollRange = element.offsetHeight - window.innerHeight;
    const targets = [0.15, 0.50, 0.85]; // Target scroll percentages for pillars 0, 1, and 2
    const targetScrollY = rect.top + scrollTop + (scrollRange * targets[idx]);

    window.scrollTo({
      top: targetScrollY,
      behavior: 'smooth'
    });
  };

  if (isMobile) {
    return (
      <div className="w-full bg-[#e8e8e3] text-[#0a0a0a] py-16 px-6 border-b border-[#0a0a0a]/10">
        {/* HEADER */}
        <div className="flex justify-between items-center mb-12 border-b border-[#0a0a0a]/10 pb-4 select-none">
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#0a0a0a]/60"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            01 / Manifesto
          </span>
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#0a0a0a]/60"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            The Vision
          </span>
        </div>

        {/* PILLARS STACK */}
        <div className="max-w-3xl mx-auto space-y-16">
          {PILLARS.map((pillar, idx) => (
            <div key={pillar.id} className="space-y-6">
              <span 
                className="text-[10px] tracking-[0.3em] font-extrabold text-[#0a0a0a]/40 block"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                {pillar.label}
              </span>
              <h2 
                className="text-4xl sm:text-5xl uppercase tracking-[-0.03em] text-[#0a0a0a] leading-none"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                {pillar.headline}
              </h2>
              <p className="font-light text-sm text-[#0a0a0a]/80 leading-relaxed">
                {pillar.description}
              </p>
              
              {/* IMAGE FOR MOBILE */}
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#0a0a0a]/10 relative mt-4 select-none">
                <img 
                  src={pillar.fgImage} 
                  alt={pillar.headline} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 bg-[#0a0a0a] text-[#e8e8e3] text-[8px] uppercase tracking-[0.25em] font-mono px-2 py-0.5 font-bold">
                  {pillar.accentText}
                </div>
              </div>
            </div>
          ))}

          {/* PLAY VIDEO CTA */}
          <div className="pt-8 border-t border-[#0a0a0a]/10 flex justify-center">
            <button 
              onClick={onPlayVideo}
              className="group flex items-center gap-4 text-[#0a0a0a] border-b border-[#0a0a0a] pb-1 hover:pr-4 transition-all duration-300 w-fit cursor-pointer"
            >
              <span 
                className="uppercase font-bold tracking-[0.15em] text-xs"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Play Brand Video
              </span>
              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              >
                <ArrowRight size={14} />
              </motion.div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-[200vh] bg-[#e8e8e3] text-[#0a0a0a]"
    >
      <section 
        onClick={onPlayVideo}
        className="sticky top-0 w-full h-screen overflow-hidden flex flex-col justify-center py-24 md:py-32 cursor-pointer"
      >
        {/* HUGE FAR-LEFT PROGRESS LINE */}
        <div className="absolute left-6 md:left-10 top-0 bottom-0 w-[4px] bg-[#0a0a0a]/5 hidden md:block z-50">
          <motion.div 
            className="absolute left-0 top-0 w-full bg-[#0a0a0a] origin-top"
            style={{ 
              height: '100%',
              scaleY: smoothProgress,
            }}
          />
        </div>

        {/* SECTION INDICATOR */}
        <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center border-b border-[#0a0a0a]/10">
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#0a0a0a]/60 pl-4 md:pl-8"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            01 / Manifesto
          </span>
          <span 
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#0a0a0a]/60"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            The Vision (Scroll to Explore)
          </span>
        </div>

        <div 
          className="w-full max-w-[1440px] mx-auto px-6 md:px-16 pl-8 md:pl-24 flex flex-col justify-center h-full relative z-20"
          onClick={(e) => e.stopPropagation()} // Stop propagation so clicking content doesn't auto-trigger the video
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full">
            {/* LEFT COLUMN: PILLARS & TYPOGRAPHY (ONLY TEXT CONTENT) */}
            <div className="col-span-12 lg:col-span-7 flex flex-col justify-center mt-6">
              
              {/* PILLAR SELECTION TABS */}
              <div className="flex flex-col gap-4 mb-10 border-l border-[#0a0a0a]/10 pl-6">
                {PILLARS.map((pillar, idx) => {
                  const isActive = activePillar === idx;
                  return (
                    <button
                      key={pillar.id}
                      onClick={() => handleTabClick(idx)}
                      className="group flex flex-col items-start text-left focus:outline-none cursor-pointer w-fit"
                    >
                      <span 
                        className={`text-[10px] tracking-[0.3em] font-extrabold transition-all duration-300 ${
                          isActive ? 'text-[#0a0a0a]' : 'text-[#0a0a0a]/30 group-hover:text-[#0a0a0a]/60'
                        }`}
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        {pillar.label}
                      </span>
                      {isActive && (
                        <motion.div 
                          layoutId="activePillarLine"
                          className="h-[1.5px] bg-[#0a0a0a] w-12 mt-[6px]"
                          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* DYNAMIC TEXT CONTENT */}
              <div className="min-h-[300px] xs:min-h-[340px] md:min-h-[460px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePillar}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="flex flex-col gap-6"
                  >
                    <h2 
                      className="text-3xl xs:text-4xl sm:text-5xl md:text-7xl lg:text-[8.5rem] xl:text-[9.5rem] leading-[0.9] uppercase tracking-[-0.03em] text-[#0a0a0a] whitespace-normal break-words"
                      style={{ fontFamily: "'Anton', sans-serif" }}
                    >
                      {PILLARS[activePillar].headline}
                    </h2>
                    <p className="font-light text-sm md:text-lg text-[#0a0a0a]/80 leading-relaxed max-w-3xl ml-1 mt-6">
                      {PILLARS[activePillar].description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <button 
                  onClick={onPlayVideo}
                  className="mt-12 group flex items-center gap-4 text-[#0a0a0a] border-b border-[#0a0a0a] pb-1 hover:pr-4 transition-all duration-300 w-fit cursor-pointer self-start"
                >
                  <span 
                    className="uppercase font-bold tracking-[0.15em] text-xs"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Play Brand Video
                  </span>
                  <motion.div
                    animate={{ x: [0, 5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                  >
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </motion.div>
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: EDITORIAL VISUAL SHOWCASE */}
            <div className="hidden lg:flex lg:col-span-5 h-[65vh] relative items-center justify-center overflow-hidden border border-[#0a0a0a]/10 bg-[#dfdfd9] p-8 shadow-inner select-none">
              
              {/* Background grid overlay */}
              <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(to_right,#000_1px,transparent_1px),linear-gradient(to_bottom,#000_1px,transparent_1px)] bg-[size:30px_30px]" />
              
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePillar}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="w-full h-full relative flex items-center justify-center"
                >
                  {/* Background Pillar Image (slides slightly) */}
                  <motion.div 
                    className="absolute w-[80%] h-[75%] border border-[#0a0a0a]/10 overflow-hidden shadow-md left-4 top-8"
                    animate={{ y: [0, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                  >
                    <img 
                      src={PILLARS[activePillar].bgImage} 
                      alt="" 
                      className="w-full h-full object-cover grayscale opacity-90 contrast-110" 
                    />
                  </motion.div>

                  {/* Foreground Pillar Image (slides and floats with parallax offset) */}
                  <motion.div 
                    className="absolute w-[60%] h-[65%] border border-[#0a0a0a]/15 overflow-hidden shadow-2xl right-4 bottom-8 z-10"
                    animate={{ y: [0, 15, 0] }}
                    transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                  >
                    <img 
                      src={PILLARS[activePillar].fgImage} 
                      alt="" 
                      className="w-full h-full object-cover" 
                    />
                  </motion.div>

                  {/* Accent Badge Text */}
                  <div className="absolute top-4 right-4 bg-[#0a0a0a] text-[#e8e8e3] text-[8px] uppercase tracking-[0.25em] font-mono px-3 py-1 font-bold">
                    {PILLARS[activePillar].accentText}
                  </div>
                  
                  {/* Visual border marker lines */}
                  <div className="absolute bottom-4 left-4 text-[#0a0a0a]/40 font-mono text-[7px] tracking-widest uppercase">
                    // MATRIX NODE: {PILLARS[activePillar].id.toUpperCase()}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
