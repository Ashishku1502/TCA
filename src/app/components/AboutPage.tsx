import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import { ShieldCheck, Cpu, Leaf, Hammer, ArrowRight } from 'lucide-react';

interface AboutPageProps {
  onNavigateToContact: () => void;
  storefrontImages?: Record<string, string>;
}

const DEFAULT_IMAGES = [
  "/images/streetwear/about-01-fabric.webp", // Overview (closet/garments)
  "/images/streetwear/about-02-founder.webp", // Founder portrait
  "/images/streetwear/about-03-knitting.webp", // Capabilities (machinery)
  "/images/streetwear/about-04-dyeing.webp", // Core values (clean shapes/vats)
  "/images/steps/step-05-shipping.webp", // Logistics / yard
];

const viewportSetting = { once: true, amount: 0.15 };

// ─── SMOOTH SCROLLY ANIMATION SUB-COMPONENTS ───────────────────────────────

function ParallaxImage({ 
  src, 
  alt, 
  direction = 'left', 
  loading = 'lazy' 
}: { 
  src: string; 
  alt: string; 
  direction?: 'left' | 'right'; 
  loading?: 'lazy' | 'eager'; 
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });
  
  // Parallax translation: slide image inside frame with spring smoothing
  const y = useTransform(scrollYProgress, [0, 1], [-50, 50]);
  const ySpring = useSpring(y, { damping: 30, stiffness: 100 });
  
  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden relative select-none">
      <motion.div
        initial={{ 
          opacity: 0,
          filter: 'blur(16px)',
          scale: 1.12
        }}
        whileInView={{ 
          opacity: 1,
          filter: 'blur(0px)',
          scale: 1
        }}
        viewport={viewportSetting}
        transition={{ 
          duration: 1.2, 
          ease: [0.22, 1, 0.36, 1]
        }}
        className="w-full h-full"
      >
        <motion.img
          src={src}
          alt={alt}
          loading={loading}
          style={{ y: ySpring, scale: 1.15 }} // Scale slightly to hide y-translation edges
          className="w-full h-full object-cover brightness-95"
        />
      </motion.div>
    </div>
  );
}

function StaggeredHeader({ lines, fontSizeClass = "text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem]" }: { lines: string[]; fontSizeClass?: string }) {
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.05
      }
    }
  };
  
  const wordVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 1.0, ease: [0.22, 1, 0.36, 1] as const }
    }
  };

  return (
    <motion.h3 
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={viewportSetting}
      className={`${fontSizeClass} font-black uppercase tracking-wide leading-[0.95]`}
      style={{ fontFamily: "'Anton', sans-serif", letterSpacing: '0.01em' }}
    >
      {lines.map((line, lIdx) => (
        <span key={lIdx} className="block overflow-hidden py-1">
          {line.split(' ').map((word, wIdx) => (
            <span key={wIdx} className="inline-block overflow-hidden mr-3">
              <motion.span variants={wordVariants} className="inline-block">
                {word}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </motion.h3>
  );
}

const textFadeUp = {
  hidden: { opacity: 0, y: 25 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 1.0, delay: 0.3, ease: [0.22, 1, 0.36, 1] as const } 
  }
};

// ─── MICRO WIDGETS ───────────────────────────────────────────────────────────

function VoiceWaveform({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  const [isHovered, setIsHovered] = useState(false);
  const isDark = theme === 'dark';
  
  return (
    <div 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`flex items-center gap-[4px] h-14 cursor-pointer px-5 py-3 border w-fit select-none transition-all duration-300 ${
        isDark 
          ? 'bg-white/[0.03] hover:bg-white/5 border-white/10 text-white' 
          : 'bg-black/[0.03] hover:bg-black/5 border-black/10 text-black'
      }`}
    >
      <span className="text-[8px] font-mono font-extrabold uppercase tracking-[0.2em] mr-4 opacity-50 select-none">
        FOUNDER DIRECTIVE AUDIO FEED
      </span>
      {Array.from({ length: 18 }).map((_, i) => {
        const defaultHeight = 8 + (i % 4) * 7;
        return (
          <motion.div
            key={i}
            className={`w-[3px] rounded-full ${isDark ? 'bg-white' : 'bg-black'}`}
            animate={{
              height: isHovered 
                ? [defaultHeight, Math.random() * 36 + 8, defaultHeight]
                : [defaultHeight, defaultHeight + Math.sin(Date.now() / 200 + i) * 3, defaultHeight]
            }}
            transition={{
              duration: isHovered ? 0.35 + Math.random() * 0.25 : 1.6,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        );
      })}
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export function AboutPage({ onNavigateToContact, storefrontImages }: AboutPageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: scrollRef
  });

  // Calculate translation: 5 panels = 500vw width, scroll range needs to translate by -400vw (or -80% of track width)
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-80%"]);
  const xSpring = useSpring(x, { damping: 30, stiffness: 90 });

  // Dynamic image overrides from admin panel
  const IMAGES = useMemo(() => {
    return DEFAULT_IMAGES.map((defaultSrc, idx) => {
      const override = storefrontImages?.[`about_${idx + 1}`];
      return override || defaultSrc;
    });
  }, [storefrontImages]);

  const offerPillars = [
    {
      icon: <Hammer className="w-6 h-6" />,
      title: 'Custom Patterns & Fits',
      desc: 'We create precise patterns and custom size charts tailored exactly to your brand\'s unique style.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6" />,
      title: 'Double-Checked Quality',
      desc: 'We inspect every single piece, test the seams, and make sure the fabric won\'t shrink or fade after washing.',
    },
    {
      icon: <Cpu className="w-6 h-6" />,
      title: 'Smart Sewing Tech',
      desc: 'We use clean laser cuts, crisp high-density prints, and modern knitting machines to make sure every detail is perfect.',
    },
    {
      icon: <Leaf className="w-6 h-6" />,
      title: 'Eco-Friendly Fabrics',
      desc: 'We source certified organic cotton and recycled blends, using dye houses that recycle their water to keep things clean.',
    },
  ];

  return (
    <div ref={scrollRef} className="w-full relative selection:bg-black selection:text-white bg-[#fbfbfb]">

      {/* ────────────────────── MOBILE STACKED LAYOUT (Vertical) ────────────────────── */}
      <div className="md:hidden flex flex-col w-full text-black">
        {/* Section 1: Overview */}
        <section className="flex flex-col bg-[#fbfbfb] border-b border-black/10">
          <div className="h-[280px] w-full overflow-hidden relative">
            <ParallaxImage src={IMAGES[0]} alt="Streetwear fabric overview" direction="left" loading="eager" />
          </div>
          <div className="py-12 px-6 space-y-4">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/40 block">// 01 // WHO WE ARE</span>
            <StaggeredHeader lines={["WE HELP YOU BUILD", "YOUR BRAND"]} fontSizeClass="text-4xl font-black" />
            <p className="text-sm text-black/75 leading-relaxed font-sans font-medium pt-2">
              Think of us as your go-to partner for making high-quality clothes. We're a team that loves clean design and knows exactly how to build solid, heavy-duty streetwear blanks that fit right, look premium, and last forever.
            </p>
          </div>
        </section>

        {/* Section 2: Founder */}
        <section className="flex flex-col bg-[#0a0a0a] text-white border-b border-white/10">
          <div className="h-[280px] w-full overflow-hidden relative">
            <ParallaxImage src={IMAGES[1]} alt="Founder portrait" direction="right" />
          </div>
          <div className="py-12 px-6 space-y-4">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-white/40 block">// 02 // FROM THE FOUNDER</span>
            <StaggeredHeader lines={["BUILT FOR THE", "LONG HAUL"]} fontSizeClass="text-4xl font-black" />
            <VoiceWaveform theme="dark" />
            <p className="text-sm text-white/70 leading-relaxed font-sans font-medium pt-2">
              TCA grew from a small workshop making samples into a fully-fledged production team. We love fabrics that feel solid and shapes that fit exactly the way you want them to. We are here to help designers bring their ideas to life, from the first sketch to boxes of finished clothes shipped right to your shop.
            </p>
          </div>
        </section>

        {/* Section 3: Capabilities */}
        <section className="flex flex-col bg-[#fbfbfb] border-b border-black/10">
          <div className="h-[280px] w-full overflow-hidden relative">
            <ParallaxImage src={IMAGES[2]} alt="Circular knitting loom tech machinery" direction="left" />
          </div>
          <div className="py-12 px-6 space-y-6">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/40 block">// 03 // WHAT WE DO</span>
            <StaggeredHeader lines={["OUR WORKSHOP"]} fontSizeClass="text-4xl font-black" />
            
            <div className="grid grid-cols-1 gap-4 w-full">
              {offerPillars.map((pillar, idx) => (
                <div key={idx} className="bg-white p-6 border border-black/10 flex flex-col items-start gap-3">
                  <div className="p-2.5 bg-[#f4f4f4] text-black">
                    {React.cloneElement(pillar.icon, { className: 'w-5 h-5 text-current' })}
                  </div>
                  <h4 className="text-sm font-extrabold uppercase tracking-wider mt-1">{pillar.title}</h4>
                  <p className="text-xs text-black/60 leading-relaxed">{pillar.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Mission & Values */}
        <section className="flex flex-col bg-[#0a0a0a] text-white border-b border-white/10">
          <div className="h-[280px] w-full overflow-hidden relative">
            <ParallaxImage src={IMAGES[3]} alt="Industrial reactive dye tubs/vats" direction="right" />
          </div>
          <div className="py-12 px-6 space-y-6">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-white/40 block">// 04 // HOW WE WORK</span>
            <StaggeredHeader lines={["HONEST & DETAILED"]} fontSizeClass="text-4xl font-black" />
            <div className="space-y-4">
              <h4 className="text-sm font-black uppercase tracking-wider">BUILDING BETTER BASICS</h4>
              <p className="text-xs text-white/70 leading-relaxed">
                We want to give designers the best blanks and custom manufacturing possible. We got tired of typical wholesale issues like collars that stretch out, uneven stitching, and colors that bleed. So, we fixed them all to build clothes that feel solid and look great.
              </p>
            </div>
            <div className="space-y-4 pt-4 border-t border-white/10">
              <h4 className="text-sm font-black uppercase tracking-wider">HONESTY IN EVERY STITCH</h4>
              <p className="text-xs text-white/70 leading-relaxed">
                We're completely open about how we work. From where we get our organic fabrics to how we treat our workers and mix our dyes, we share everything. You'll know exactly how your clothes were made, with no secrets.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: Co-Creation CTA */}
        <section className="flex flex-col bg-[#fbfbfb] text-black">
          <div className="h-[280px] w-full overflow-hidden relative">
            <ParallaxImage src={IMAGES[4]} alt="Apparel cargo freight logistics" direction="left" />
          </div>
          <div className="py-12 px-6 space-y-4">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/40 block">// 05 // GROWING TOGETHER</span>
            <StaggeredHeader lines={["GROWING TOGETHER"]} fontSizeClass="text-4xl font-black" />
            <p className="text-sm text-black/70 leading-relaxed font-medium">
              We started out by making custom samples in a small studio, and eventually grew to handle everything from design to shipping. Whether you need 50 hoodies or 50,000 shirts, we treat every order with the same care and attention to detail.
            </p>
            <button 
              onClick={onNavigateToContact}
              className="inline-flex items-center justify-between bg-black text-white px-6 py-4 uppercase font-extrabold tracking-widest text-[10px] border border-black w-full mt-4"
            >
              <span>Let's Work Together</span>
              <ArrowRight size={12} />
            </button>
          </div>
        </section>
      </div>

      {/* ────────────────────── DESKTOP CINEMATIC LAYOUT (Horizontal) ────────────────────── */}
      <div className="hidden md:block h-[500vh] relative">
        <div className="sticky top-0 w-screen h-screen overflow-hidden bg-[#fbfbfb]">
          {/* Header Progress Indicators */}
          <div className="absolute left-10 right-10 top-6 flex justify-between items-center text-[9px] tracking-widest text-black/30 select-none z-30">
            <span>TCA APPAREL // WHOLESALE ABOUT</span>
            <span>USE MOUSE WHEEL TO NAVIGATE PANEL STRIP</span>
          </div>

          <motion.div 
            style={{ x: xSpring }}
            className="flex h-full w-[500vw]"
          >
            {/* PANEL 1: WHO WE ARE (Linen White) */}
            <div className="w-[100vw] h-full flex-shrink-0 grid grid-cols-12 bg-[#fbfbfb] text-black relative">
              <div className="col-span-6 h-full relative border-r border-black/10 overflow-hidden">
                <ParallaxImage src={IMAGES[0]} alt="Fabric Rolls" direction="left" loading="eager" />
              </div>
              <div className="col-span-6 h-full flex flex-col justify-center px-16 lg:px-24 space-y-6 text-left relative z-20">
                <div className="text-[8rem] font-mono font-black text-black/[0.03] leading-none select-none -mb-8">
                  01
                </div>
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-black/40 block">// 01 // WHO WE ARE</span>
                <StaggeredHeader lines={["WE HELP YOU", "BUILD YOUR BRAND"]} fontSizeClass="text-[3.5rem] md:text-[5.5rem] lg:text-[7.5rem]" />
                <p className="text-base lg:text-lg text-black/70 max-w-xl font-medium leading-relaxed pt-2">
                  Think of us as your go-to partner for making high-quality clothes. We're a team that loves clean design and knows exactly how to build solid, heavy-duty streetwear blanks that fit right, look premium, and last forever.
                </p>
              </div>
            </div>

            {/* PANEL 2: FOUNDER DIRECTIVE (Dark Concrete Black) */}
            <div className="w-[100vw] h-full flex-shrink-0 grid grid-cols-12 bg-[#0a0a0a] text-white relative">
              <div className="col-span-6 h-full flex flex-col justify-center px-16 lg:px-24 space-y-6 text-left relative z-20">
                <div className="text-[8rem] font-mono font-black text-white/[0.015] leading-none select-none -mb-8">
                  02
                </div>
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-white/40 block">// 02 // FROM THE FOUNDER</span>
                <StaggeredHeader lines={["BUILT FOR THE", "LONG HAUL"]} fontSizeClass="text-[3.5rem] md:text-[5.5rem] lg:text-[7.5rem]" />
                <div className="space-y-4 max-w-xl">
                  <VoiceWaveform theme="dark" />
                  <p className="text-base lg:text-lg text-white/70 leading-relaxed font-light">
                    TCA grew from a small workshop making samples into a fully-fledged production team. We love fabrics that feel solid and shapes that fit exactly the way you want them to. We are here to help designers bring their ideas to life, from the first sketch to boxes of finished clothes shipped right to your shop.
                  </p>
                </div>
              </div>
              <div className="col-span-6 h-full relative border-l border-white/10 overflow-hidden">
                <ParallaxImage src={IMAGES[1]} alt="Founder Portrait" direction="right" />
              </div>
            </div>

            {/* PANEL 3: CAPABILITIES GRID (Linen White) */}
            <div className="w-[100vw] h-full flex-shrink-0 grid grid-cols-12 bg-[#fbfbfb] text-black relative">
              <div className="col-span-5 h-full relative border-r border-black/10 overflow-hidden">
                <ParallaxImage src={IMAGES[2]} alt="Knitting Machinery" direction="left" />
              </div>
              <div className="col-span-7 h-full flex flex-col justify-center px-16 lg:px-20 space-y-6 text-left relative z-20">
                <div className="text-[8rem] font-mono font-black text-black/[0.03] leading-none select-none -mb-8">
                  03
                </div>
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-black/40 block">// 03 // WHAT WE DO</span>
                <StaggeredHeader lines={["OUR WORKSHOP", "CAPABILITIES"]} fontSizeClass="text-[3.5rem] md:text-[5.5rem] lg:text-[7.5rem]" />
                
                <div className="grid grid-cols-2 gap-4 border border-black/10 overflow-hidden rounded-sm w-full bg-white/50 backdrop-blur-sm">
                  {offerPillars.map((pillar, idx) => (
                    <div 
                      key={idx}
                      className="bg-white p-5 lg:p-7 flex flex-col items-start gap-3 hover:bg-black hover:text-white transition-all duration-300 group"
                    >
                      <div className="p-2 bg-[#f4f4f4] group-hover:bg-zinc-900 group-hover:text-white text-black transition-colors">
                        {React.cloneElement(pillar.icon, { className: 'w-5 h-5 text-current' })}
                      </div>
                      <h4 className="text-sm font-extrabold uppercase tracking-wider mt-1">{pillar.title}</h4>
                      <p className="text-xs text-black/60 group-hover:text-white/70 leading-relaxed font-light">{pillar.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* PANEL 4: HOW WE WORK (Dark Concrete Black) */}
            <div className="w-[100vw] h-full flex-shrink-0 grid grid-cols-12 bg-[#0a0a0a] text-white relative">
              <div className="col-span-6 h-full flex flex-col justify-center px-16 lg:px-24 space-y-8 text-left relative z-20">
                <div className="text-[8rem] font-mono font-black text-white/[0.015] leading-none select-none -mb-8">
                  04
                </div>
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-white/40 block">// 04 // HOW WE WORK</span>
                <StaggeredHeader lines={["HONEST &", "DETAILED"]} fontSizeClass="text-[3.5rem] md:text-[5.5rem] lg:text-[7.5rem]" />
                
                <div className="grid grid-cols-1 gap-6 w-full max-w-xl">
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase tracking-[0.25em] font-extrabold text-white/40 font-mono">[ OUR MISSION ]</span>
                    <h4 className="text-lg font-black uppercase tracking-wider">BUILDING BETTER BASICS</h4>
                    <p className="text-sm text-white/70 leading-relaxed font-light">
                      We want to give designers the best blanks and custom manufacturing possible. We got tired of typical wholesale issues like collars that stretch out, uneven stitching, and colors that bleed. So, we fixed them all to build clothes that feel solid and look great.
                    </p>
                  </div>
                  <div className="space-y-2 border-t border-white/10 pt-4">
                    <span className="text-[9px] uppercase tracking-[0.25em] font-extrabold text-white/40 font-mono">[ OUR VALUES ]</span>
                    <h4 className="text-lg font-black uppercase tracking-wider">HONESTY IN EVERY STITCH</h4>
                    <p className="text-sm text-white/70 leading-relaxed font-light">
                      We're completely open about how we work. From where we get our organic fabrics to how we treat our workers and mix our dyes, we share everything. You'll know exactly how your clothes were made, with no secrets.
                    </p>
                  </div>
                </div>
              </div>
              <div className="col-span-6 h-full relative border-l border-white/10 overflow-hidden">
                <ParallaxImage src={IMAGES[3]} alt="Dyeing Vats" direction="right" />
              </div>
            </div>

            {/* PANEL 5: GROWING TOGETHER CTA (Linen White) */}
            <div className="w-[100vw] h-full flex-shrink-0 grid grid-cols-12 bg-[#fbfbfb] text-black relative">
              <div className="col-span-6 h-full relative border-r border-black/10 overflow-hidden">
                <ParallaxImage src={IMAGES[4]} alt="Shipping Logistics" direction="left" />
              </div>
              <div className="col-span-6 h-full flex flex-col justify-center px-16 lg:px-24 space-y-6 text-left relative z-20">
                <div className="text-[8rem] font-mono font-black text-black/[0.03] leading-none select-none -mb-8">
                  05
                </div>
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-black/40 block">// 05 // GROWING TOGETHER</span>
                <StaggeredHeader lines={["GROWING TOGETHER"]} fontSizeClass="text-[3.5rem] md:text-[5.5rem] lg:text-[7.5rem]" />
                <p className="text-base lg:text-lg text-black/70 max-w-xl font-medium leading-relaxed pt-2">
                  We started out by making custom samples in a small studio, and eventually grew to handle everything from design to shipping. Whether you need 50 hoodies or 50,000 shirts, we treat every order with the same care and attention to detail.
                </p>
                <button 
                  onClick={onNavigateToContact}
                  className="inline-flex items-center gap-5 bg-black text-white px-8 py-4 uppercase font-extrabold tracking-[0.2em] text-xs hover:bg-[#222] transition-all hover:scale-[1.02] active:scale-[0.98] mt-4 shadow-sm border border-black w-fit"
                >
                  <span>Let's Work Together</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>

          {/* Fixed Bottom Indicators */}
          <div className="absolute left-10 right-10 bottom-6 flex justify-between items-center text-[9px] tracking-widest text-black/40 z-30 font-mono">
            <span>TCA BRAND MANUAL ©2026</span>
            <div className="flex gap-4">
              <span>01 / INTRO</span>
              <span>02 / CORE</span>
              <span>03 / TECH</span>
              <span>04 / ETHOS</span>
              <span>05 / CTA</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
