import React from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { optimizeImageUrl } from '../utils/imageOptimizer';

// Animation variants for scroll reveals
const fadeInUp = {
  hidden: { opacity: 0, y: 60 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 1, ease: [0.16, 1, 0.3, 1] as const }
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2
    }
  }
};

const imageZoom = {
  hidden: { scale: 1.1, opacity: 0 },
  visible: { 
    scale: 1, 
    opacity: 1,
    transition: { duration: 1.5, ease: [0.25, 1, 0.5, 1] as const }
  }
};

export function CampaignCulture() {
  return (
    <section className="relative w-full min-h-screen bg-[#0a0a0a] text-[#fcf9f8] overflow-hidden py-24 md:py-32 border-t border-white/10">

      
      {/* SECTION INDICATOR */}
      <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center border-b border-white/10 z-30 bg-[#0a0a0a]/80 backdrop-blur-md">
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          04 / Community
        </span>
        <span 
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/50"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          In The Wild
        </span>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 mt-12">
        
        {/* HEADER */}
        <motion.header 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          className="mb-16 md:mb-32"
        >
          <h1 
            className="text-[11vw] xs:text-[10vw] sm:text-[8rem] md:text-[12rem] lg:text-[15rem] leading-[1.0] uppercase tracking-[0.02em] text-white break-words"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            IN THE <br />
            <span className="text-white/40">WILD</span>
          </h1>
        </motion.header>

        {/* EDITORIAL GRID */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 relative">
          
          {/* LEFT COLUMN: Large Campaign + Quote */}
          <div className="md:col-span-7 flex flex-col gap-16 md:gap-32">
            
            {/* Image Block */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={fadeInUp}
              className="relative group overflow-hidden bg-white/5 border border-white/10"
            >
              <div className="aspect-[4/5] overflow-hidden">
                <motion.img 
                  variants={imageZoom}
                  alt="Brutalist Fashion Editorial" 
                  className="w-full h-full object-cover transform transition-transform duration-[2000ms] group-hover:scale-[1.03]" 
                  src={optimizeImageUrl("https://images.unsplash.com/photo-1544005313-94ddf0286df2", 1200)} 
                />
              </div>
              <div className="absolute bottom-0 left-0 p-6 bg-[#0a0a0a] border-t border-r border-white/10 text-white">
                <p 
                  className="text-[10px] uppercase tracking-[0.25em] font-bold"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  @KAI_STUDIOS
                </p>
              </div>
            </motion.div>

            {/* Quote Block */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeInUp}
              className="md:pl-24 max-w-xl"
            >
              <blockquote 
                className="text-3xl md:text-5xl leading-tight mb-8 italic text-white"
                style={{ fontFamily: "'Bodoni Moda', serif" }}
              >
                "THE SILHOUETTE IS UNMATCHED. PURE ARCHITECTURAL FORM."
              </blockquote>
              <p 
                className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/60"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                — ARCHIVE 01, BERLIN
              </p>
            </motion.div>
          </div>

          {/* RIGHT COLUMN: Staggered Quote + Tall Campaign */}
          <div className="md:col-span-5 flex flex-col gap-16 md:gap-32 md:mt-48">
            
            {/* Staggered Quote Box */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={fadeInUp}
              className="p-8 md:p-12 border-2 border-white/10 bg-transparent hover:bg-white hover:text-black transition-colors duration-500 group"
            >
              <p 
                className="text-base md:text-lg mb-8 leading-relaxed font-light"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                A MASTERCLASS IN MODERN BRUTALISM. THE HEAVYWEIGHT FABRICS DRAPE WITH MILITARY PRECISION YET FEEL COMPLETELY EFFORTLESS.
              </p>
              <div className="flex items-center gap-4 border-t border-current pt-6">
                <span 
                  className="text-[10px] uppercase tracking-[0.2em] font-bold"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  @ARX_01
                </span>
              </div>
            </motion.div>

            {/* Tall Image Block */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={fadeInUp}
              className="relative group overflow-hidden h-[70vh] bg-white/5 border border-white/10"
            >
              <motion.img 
                variants={imageZoom}
                alt="Urban Streetwear Monochrome" 
                className="w-full h-full object-cover transform transition-transform duration-[2000ms] group-hover:scale-[1.03]" 
                src={optimizeImageUrl("https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3", 1200)} 
              />
              <div className="absolute top-0 right-0 p-6 bg-white text-black">
                <Heart className="w-6 h-6 fill-current text-black" />
              </div>
            </motion.div>
          </div>

        </div>
      </div>

      {/* FULL WIDTH INTERSTITIAL */}
      <motion.div 
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={fadeInUp}
        className="w-full my-24 md:my-48"
      >
        <div className="w-full h-[50vh] md:h-[80vh] overflow-hidden relative group">
          <img 
            alt="Cinematic Fashion Shot" 
            className="w-full h-full object-cover object-center transform transition-transform duration-[3000ms] group-hover:scale-[1.05]" 
            src={optimizeImageUrl("https://images.unsplash.com/photo-1635650804483-2a77a8c9e728", 1600)} 
          />
          <div className="absolute inset-0 bg-[#0a0a0a]/30 pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none mix-blend-overlay">
            <h2 
              className="text-[10vw] sm:text-[10rem] md:text-[16rem] text-[#fcf9f8] tracking-widest text-center leading-[1.0]"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              COMMUNITY
            </h2>
          </div>
        </div>
      </motion.div>

      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12">
        {/* BOTTOM MASONRY ROW */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
          
          {/* Quote Block (4 Cols) */}
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={fadeInUp}
            className="md:col-span-4"
          >
            <div className="p-8 md:p-12 border border-white/10 bg-transparent h-full flex flex-col justify-center min-h-[40vh]">
              <blockquote 
                className="text-4xl xs:text-5xl md:text-6xl leading-[1.05] mb-12 uppercase text-white tracking-[0.02em]"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                "UNAPOLOGETIC <br />FORM."
              </blockquote>
              <p 
                className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/60 mt-auto"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                — @STUDIO_V
              </p>
            </div>
          </motion.div>

          {/* Texture Image Block (8 Cols) */}
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={fadeInUp}
            className="md:col-span-8"
          >
            <div className="relative w-full h-[40vh] md:h-full overflow-hidden group border border-white/10">
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-[2000ms] group-hover:scale-110" 
                style={{ backgroundImage: `url(${optimizeImageUrl("https://images.unsplash.com/photo-1600607688066-890987f18a86", 1600)})` }}
              />
              <div className="absolute inset-0 bg-[#0a0a0a]/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                <span 
                  className="text-[10px] text-[#fcf9f8] border border-[#fcf9f8] px-8 py-4 uppercase tracking-[0.2em] font-bold hover:bg-[#fcf9f8] hover:text-[#0a0a0a] transition-colors cursor-pointer"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  VIEW GALLERY
                </span>
              </div>
            </div>
          </motion.div>

        </div>
      </div>

    </section>
  );
}
