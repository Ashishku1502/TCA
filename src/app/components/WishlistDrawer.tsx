import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, ShoppingBag, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
// @ts-ignore
import confetti from 'canvas-confetti';
import { WishlistItem } from '../types';
import { Magnetic } from './Magnetic';
import { optimizeImageUrl } from '../utils/imageOptimizer';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: WishlistItem[];
  onRemoveItem: (id: string) => void;
  onMoveToCart: (item: WishlistItem) => void;
}

export function WishlistDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onMoveToCart,
}: WishlistDrawerProps) {
  
  const triggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { x: 0.2, y: 0.8 }, // Explode from the left side where the drawer sits
      colors: ['#0f0f10', '#ffffff', '#a3a39e', '#e5e5e0'], // Monochromatic brutalist theme
    });
  };

  const handleTransfer = (item: WishlistItem) => {
    onMoveToCart(item);
    triggerConfetti();
    toast.success(`Transferred ${item.name} to bag.`, {
      description: 'Your item has been moved from saved archives.',
    });
  };

  const handleTransferAll = () => {
    if (items.length === 0) return;
    
    // Transfer each item
    items.forEach((item) => {
      onMoveToCart(item);
    });

    // Fire dual massive monochrome bursts
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { x: 0.2, y: 0.8 },
      colors: ['#0f0f10', '#ffffff', '#a3a39e', '#e5e5e0'],
    });

    setTimeout(() => {
      confetti({
        particleCount: 50,
        spread: 100,
        origin: { x: 0.3, y: 0.6 },
        colors: ['#0f0f10', '#ffffff', '#a3a39e', '#e5e5e0'],
      });
    }, 200);

    toast.success(`Transferred ${items.length} saved pieces to bag.`, {
      description: 'Your entire private archive has been loaded into your bag.',
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* BACKDROP with dense blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[100]"
          />

          {/* DRAWER PANEL */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 180 }}
            className="fixed left-0 top-0 bottom-0 w-full sm:w-[420px] bg-[#0a0a0a] border-r border-white/10 text-[#fcf9f8] z-[101] flex flex-col justify-between"
          >
            {/* PANEL GRAIN EFFECT */}
            

            {/* HEADER */}
            <div className="relative z-10 p-6 md:p-8 border-b border-white/10 flex justify-between items-center bg-[#0d0d0e]">
              <div className="flex flex-col gap-1">
                <span 
                  className="text-[9px] uppercase tracking-[0.3em] font-bold text-white/50"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  PERSONAL ARCHIVES
                </span>
                <h2 
                  className="text-xl uppercase tracking-widest font-extrabold"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  SAVED ({items.length})
                </h2>
              </div>

              {/* Magnetic close button */}
              <Magnetic range={40} strength={0.3}>
                <button 
                  onClick={onClose}
                  className="w-10 h-10 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors duration-300 rounded-full"
                  aria-label="Close saved archives"
                >
                  <X className="w-5 h-5" />
                </button>
              </Magnetic>
            </div>

            {/* ITEMS LIST */}
            <div className="relative z-10 flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 py-24">
                  <span 
                    className="text-[10px] uppercase tracking-[0.3em] font-bold mb-4"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    NO SAVED ITEMS FOUND
                  </span>
                  <p className="text-xs max-w-xs font-light">
                    Heart products across the collection pages to save them in your private list.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -50, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9, y: 15, transition: { duration: 0.25 } }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden border-b border-white/5 pb-6"
                    >
                      <div className="flex gap-4 items-start">
                        {/* Image */}
                        <div className="w-16 h-20 bg-[#121212] border border-white/10 flex-shrink-0 overflow-hidden group/thumb">
                          <img 
                            src={optimizeImageUrl(item.image, 300)} 
                            alt={item.name} 
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-700 group-hover/thumb:scale-105"
                          />
                        </div>
                        {/* Details */}
                        <div className="flex-1 flex flex-col gap-2">
                          <div className="flex justify-between items-start gap-2">
                            <h4 
                              className="text-xs uppercase font-bold tracking-wider"
                              style={{ fontFamily: "'Inter', sans-serif" }}
                            >
                              {item.name}
                            </h4>
                            <span className="text-xs font-semibold whitespace-nowrap">
                              {item.priceString}
                            </span>
                          </div>

                          <span 
                            className="text-[8px] uppercase tracking-widest text-white/40 font-bold"
                            style={{ fontFamily: "'Inter', sans-serif" }}
                          >
                            Category: {item.category}
                          </span>

                          {/* Quick Actions */}
                          <div className="flex justify-between items-center mt-3">
                            <button
                              onClick={() => handleTransfer(item)}
                              className="flex items-center gap-2 text-[9px] uppercase tracking-widest font-extrabold text-white hover:text-white/60 transition-colors"
                              style={{ fontFamily: "'Inter', sans-serif" }}
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Transfer to Bag</span>
                            </button>

                            <button
                              onClick={() => onRemoveItem(item.id)}
                              className="text-white/30 hover:text-red-500 transition-colors py-1 px-2"
                              aria-label="Delete saved item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* LOWER ASSIST TIP / Confetti-fueled Bulk CTA */}
            <div className="relative z-10 p-6 md:p-8 bg-[#0d0d0e] border-t border-white/10">
              {items.length > 0 ? (
                <Magnetic range={30} strength={0.2}>
                  <button
                    onClick={handleTransferAll}
                    className="w-full py-4 border border-white text-xs font-extrabold uppercase tracking-widest bg-white text-black hover:bg-transparent hover:text-white transition-all duration-500 flex justify-center items-center gap-2 rounded-none group"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    <Sparkles className="w-4 h-4 transition-transform group-hover:rotate-12" />
                    <span>LOAD ALL SAVED TO BAG</span>
                  </button>
                </Magnetic>
              ) : (
                <span 
                  className="text-[8px] uppercase tracking-[0.2em] text-white/30 font-semibold block py-2"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Saved archives are stored locally.
                </span>
              )}
            </div>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
