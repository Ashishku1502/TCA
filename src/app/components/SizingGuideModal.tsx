import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Ruler, HelpCircle } from 'lucide-react';

interface SizingGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSizingQuery?: (query: { height: number; weight: number; preference: string; size: number }) => void;
}

export function SizingGuideModal({ isOpen, onClose, onSizingQuery }: SizingGuideModalProps) {
  const [height, setHeight] = useState<number>(() => {
    const saved = localStorage.getItem('tca_size_height');
    return saved ? Number(saved) : 178;
  }); // in cm
  const [weight, setWeight] = useState<number>(() => {
    const saved = localStorage.getItem('tca_size_weight');
    return saved ? Number(saved) : 72;
  }); // in kg
  const [fitPreference, setFitPreference] = useState<'intended' | 'fitted' | 'extreme'>(() => {
    const saved = localStorage.getItem('tca_size_preference');
    return (saved as 'intended' | 'fitted' | 'extreme') || 'intended';
  });

  // Interactive sizing engine calculation
  const recommendedSize = useMemo(() => {
    // Base size on height
    let base = 48; // Medium / Default
    if (height < 172) base = 46;
    else if (height >= 172 && height < 183) base = 48;
    else if (height >= 183 && height < 190) base = 50;
    else base = 52;

    // Adjust based on weight
    if (weight < 65 && base > 46) base -= 2;
    if (weight > 85 && base < 52) base += 2;

    // Adjust based on user fit preference override
    if (fitPreference === 'fitted' && base > 46) base -= 2;
    if (fitPreference === 'extreme' && base < 52) base += 2;

    return base;
  }, [height, weight, fitPreference]);

  const fitDescription = useMemo(() => {
    switch (fitPreference) {
      case 'fitted':
        return 'Tailored close to the shoulder frame. Preserves clean structural lines without traditional draping.';
      case 'extreme':
        return 'Maximized shoulder drop, exaggerated sleeve volume, and structural drape pooling below the waist.';
      case 'intended':
        return 'Boxy, drop-shoulder silhouette with structured body framing as designed by the Creative Director.';
      default:
        return '';
    }
  }, [fitPreference]);

  const handleApply = () => {
    localStorage.setItem('tca_size_height', String(height));
    localStorage.setItem('tca_size_weight', String(weight));
    localStorage.setItem('tca_size_preference', fitPreference);
    localStorage.setItem('tca_recommended_size', String(recommendedSize));
    window.dispatchEvent(new Event('tcaSizeUpdated'));
    if (onSizingQuery) {
      onSizingQuery({ height, weight, preference: fitPreference, size: recommendedSize });
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* BACKDROP */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-0"
          />

          {/* SIZING BOX */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-[850px] bg-[#0a0a0a] border border-white/10 text-[#fcf9f8] z-10 grid grid-cols-1 md:grid-cols-12 overflow-hidden shadow-2xl"
          >


            {/* CLOSE BUTTON */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-10 h-10 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300 z-40"
            >
              <X className="w-4 h-4" />
            </button>

            {/* LEFT COLUMN: INTERACTIVE ENGINE (7 COLS) */}
            <div className="col-span-1 md:col-span-7 p-6 sm:p-10 border-b md:border-b-0 md:border-r border-white/10">
              <div className="flex items-center gap-2 mb-8 text-white/40">
                <Ruler className="w-4 h-4" />
                <span 
                  className="text-[9px] uppercase tracking-[0.3em] font-bold"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  ARCHIVAL SIZING CALCULATOR
                </span>
              </div>

              <h3 
                className="text-3xl uppercase tracking-normal mb-8 text-white"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                FIND YOUR DIMENSION
              </h3>

              {/* SLIDERS */}
              <div className="space-y-8">
                
                {/* HEIGHT SLIDER */}
                <div className="space-y-3">
                  <div className="flex justify-between items-baseline text-xs uppercase tracking-widest text-white/50" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    <span>Height</span>
                    <span className="text-white font-bold">{height} cm ({Math.round(height / 2.54 / 12)}' {Math.round((height / 2.54) % 12)}")</span>
                  </div>
                  <input
                    type="range"
                    min="160"
                    max="200"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                    id="sizing-height-slider"
                  />
                </div>

                {/* WEIGHT SLIDER */}
                <div className="space-y-3">
                  <div className="flex justify-between items-baseline text-xs uppercase tracking-widest text-white/50" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    <span>Weight</span>
                    <span className="text-white font-bold">{weight} kg ({Math.round(weight * 2.20462)} lbs)</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                    id="sizing-weight-slider"
                  />
                </div>

                {/* FIT PREFERENCE SELECTOR */}
                <div className="space-y-3 pt-2">
                  <span 
                    className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold block"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Drape Preference
                  </span>
                  <div className="grid grid-cols-3 border border-white/10">
                    {(['fitted', 'intended', 'extreme'] as const).map((pref) => (
                      <button
                         key={pref}
                        onClick={() => setFitPreference(pref)}
                        className={`py-3 px-2 text-[9px] uppercase tracking-widest font-bold border-r last:border-r-0 border-white/10 transition-all duration-300 ${fitPreference === pref ? 'bg-white text-black' : 'hover:bg-white/5 text-white/50'}`}
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* FIT DESCRIPTION */}
              <div className="mt-8 p-4 bg-white/[0.02] border border-white/5">
                <p className="text-xs text-white/60 font-light leading-relaxed">
                  <strong className="text-white uppercase tracking-wider block mb-1" style={{ fontFamily: "'Outfit', sans-serif", fontSize: '10px' }}>
                    {fitPreference} Drape:
                  </strong>
                  {fitDescription}
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: RECOMMENDATION DESIGN (5 COLS) */}
            <div className="col-span-1 md:col-span-5 bg-[#0d0d0e] p-6 sm:p-10 flex flex-col justify-between items-center text-center">
              <div className="w-full">
                <span 
                  className="text-[9px] uppercase tracking-[0.25em] font-bold text-white/40 block border-b border-white/10 pb-4 w-full"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  RECOMMENDED SIZE
                </span>

                {/* GIANT SIZE DISPLAY */}
                <div className="my-12">
                  <motion.div
                    key={recommendedSize}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', damping: 15 }}
                    className="text-[7rem] md:text-[8.5rem] leading-[1.05] uppercase text-white tracking-[0.02em]"
                    style={{ fontFamily: "'Anton', sans-serif" }}
                  >
                    {recommendedSize}
                  </motion.div>
                  <span 
                    className="text-[9px] uppercase tracking-[0.3em] font-bold text-white/50 block -mt-2"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    EU SIZE ARCHIVE
                  </span>
                </div>
              </div>

              {/* SPECIFICATION CARD */}
              <div className="w-full border-t border-white/10 pt-6 text-left space-y-3">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-white/50" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  <span>Shoulder drop</span>
                  <span className="text-white font-mono">Boxy Fit</span>
                </div>
                <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-white/50" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  <span>Sleeve length</span>
                  <span className="text-white font-mono">Extended</span>
                </div>
                <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-white/50" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  <span>Chest fall</span>
                  <span className="text-white font-mono">Architectural</span>
                </div>

                <button 
                  onClick={handleApply}
                  className="w-full bg-white text-black py-3 mt-4 text-center font-bold tracking-widest text-[10px] hover:bg-transparent hover:text-white border border-white transition-colors duration-300"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                  id="sizing-accept-btn"
                >
                  APPLY DIMENSION
                </button>
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
