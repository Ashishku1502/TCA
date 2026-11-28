import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface ServicesPageProps {
  onNavigateToContact: () => void;
  onNavigateToShipping: () => void;
  storefrontImages?: Record<string, string>;
}

const DEFAULT_SERVICES_ITEMS = [
  {
    num: "01 / MFG",
    title: "TAILORED GARMENT PRODUCTION FROM CONCEPT TO CREATION",
    description: "At TCA Garment Services, we specialize in custom cut-and-sew manufacturing to bring your design ideas to life. Whether it's t-shirts, hoodies, jackets, or pants, we work closely with clients to create high-quality garments tailored to their specific requirements. Our expert designers and pattern makers assist you from concept development to pattern making, ensuring a perfect fit and excellent construction. We also produce samples for approval before full-scale production.",
    image: "/images/steps/step-01-patterns.webp"
  },
  {
    num: "02 / TXTL",
    title: "FABRIC SOURCING & CUSTOMIZATION",
    description: "Fabric quality is crucial to the success of any garment. We provide extensive fabric sourcing services, offering a wide range of materials like cotton, polyester, blends, and sustainable options. Our team can also develop custom fabrics tailored to your unique needs and specifications, ensuring your garments look and feel exactly as you envisioned.",
    image: "/images/streetwear/about-03-knitting.webp"
  },
  {
    num: "03 / CUT",
    title: "PRECISION CUTTING AND EXPERT SEWING FOR LASTING QUALITY",
    description: "Our cutting and sewing services are driven by precision. Using advanced techniques, we ensure each garment is crafted to the highest standards, with clean and accurate cuts for all components. Our skilled seamstresses apply expert sewing to create durable, well-finished products, and we offer customization options to match your design specifications with various sewing techniques and finishes.",
    image: "/images/steps/step-04-sample.webp"
  },
  {
    num: "04 / QA",
    title: "UNCOMPROMISING QUALITY WITH EVERY GARMENT",
    description: "Quality is at the heart of everything we do. We follow a comprehensive quality control process, conducting multiple inspections at every stage of production to catch any issues early. Before shipment, we perform a final review to ensure that every garment meets our high standards. We also seek client approval on the finished product to ensure you're satisfied with the result.",
    image: "/images/steps/step-03-quote.webp"
  },
  {
    num: "05 / SUST",
    title: "ECO-FRIENDLY & ETHICAL MANUFACTURING FOR A BETTER FUTURE",
    description: "We're committed to sustainable manufacturing practices, using eco-friendly fabrics like organic and recycled materials to minimize environmental impact. Our processes are energy-efficient and designed to reduce waste. Additionally, we ensure ethical production, with fair labor practices and safe working conditions for all employees, supporting a responsible future for the fashion industry.",
    image: "/images/steps/step-02-customize.webp"
  },
  {
    num: "06 / SCL",
    title: "FROM PROTOTYPE TO PRODUCTION: SCALING WITH PRECISION",
    description: "Before full-scale production, we create prototypes and samples to perfect your designs, ensuring they meet your specifications before mass production begins. We're equipped for both small and large-scale production runs, adjusting our capacity to meet your needs. Our logistics and shipping services ensure that your products are delivered on time and with ease, handling customs, duties, and providing tracking updates to keep you informed every step of the way.",
    image: "/images/steps/step-05-shipping.webp"
  }
];

export function ServicesPage({ onNavigateToContact, onNavigateToShipping, storefrontImages }: ServicesPageProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Dynamic image overrides from admin panel
  const SERVICES_ITEMS = useMemo(() => {
    return DEFAULT_SERVICES_ITEMS.map((item, idx) => {
      const override = storefrontImages?.[`service_${idx + 1}`];
      return override ? { ...item, image: override } : item;
    });
  }, [storefrontImages]);

  const containerVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } 
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#fbfbfb] text-[#0a0a0a] relative selection:bg-[#000000] selection:text-[#ffffff] overflow-x-hidden flex flex-col justify-start">
      
      {/* Cinematic Background Image Hover Reveal (Ghosts in back at 6% opacity) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#fbfbfb] transition-all duration-700">
        <AnimatePresence mode="wait">
          {hoveredIdx !== null && (
            <motion.div
              key={hoveredIdx}
              initial={{ opacity: 0, scale: 1.03, filter: 'blur(4px)' }}
              animate={{ opacity: 0.07, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={SERVICES_ITEMS[hoveredIdx].image}
                alt="Editorial backdrop"
                className="w-full h-full object-cover grayscale contrast-[1.4] brightness-90"
              />
              <div className="absolute inset-0 bg-[#fbfbfb]/40 mix-blend-color" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle Noise overlay */}
      

      {/* Main Container */}
      <div className="w-full max-w-[1400px] mx-auto px-6 md:px-12 pt-16 pb-24 relative z-20 space-y-16">
        
        {/* Header Title Info */}
        <header className="space-y-4 text-left border-b border-zinc-200 pb-10">
          <div className="flex justify-between items-end">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#0a0a0a]/40 block">
              // PRODUCTION SERVICES
            </span>
            <div className="hidden sm:block font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
              tca blanks division
            </div>
          </div>
          <h2 
            className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[12rem] leading-[0.9] tracking-[0.02em] uppercase text-black font-black"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            CAPABILITIES
          </h2>
        </header>

        {/* Clean Editorial Showcase Grid */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.05 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16 w-full items-start text-left"
        >
          {SERVICES_ITEMS.map((service, index) => (
            <motion.div 
              key={index}
              variants={itemVariants}
              onMouseEnter={() => setHoveredIdx(index)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="space-y-4 group cursor-default transition-all duration-300"
            >
              <div className="space-y-2">
                <span className="text-[9px] font-mono font-bold text-zinc-400 block tracking-widest">
                  {service.num}
                </span>
                <h3 
                  className="text-base md:text-lg font-extrabold tracking-wide leading-snug uppercase border-b border-zinc-200 pb-3 group-hover:border-black transition-colors duration-500"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  {service.title}
                </h3>
              </div>
              <p className="text-xs md:text-sm text-[#0a0a0a]/75 group-hover:text-black transition-colors duration-300 leading-relaxed font-normal">
                {service.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom CTA Block */}
        <div className="border-t border-zinc-205 pt-16 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <p className="text-xs md:text-sm text-[#0a0a0a]/65 max-w-xl text-left leading-relaxed">
            Ready to bring your clothing collection to life? Get in touch with our design studio to set up custom samples and check production pricing.
          </p>
          <div className="flex gap-4">
            <button
              onClick={onNavigateToContact}
              className="bg-[#0a0a0a] text-white hover:bg-zinc-800 py-3.5 px-8 uppercase font-bold tracking-wider text-[11px] transition-all shadow-sm active:translate-y-0.5"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Start Custom Order
            </button>
            <button
              onClick={onNavigateToShipping}
              className="border border-zinc-300 hover:bg-zinc-50 py-3.5 px-8 uppercase font-bold tracking-wider text-[11px] transition-all text-[#0a0a0a]"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Shipping timelines
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
