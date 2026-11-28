import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Unlock, ArrowRight, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

interface PasswordGateProps {
  onUnlock: () => void;
}

export function PasswordGate({ onUnlock }: PasswordGateProps) {
  const [code, setCode] = useState('');
  const [isError, setIsError] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized = code.trim().toUpperCase();

    if (sanitized === 'VOID' || sanitized === 'VOID_ACCESS_2026') {
      setIsUnlocked(true);
      toast.success('ACCESS GRANTED', {
        description: 'Archival decryption successful. Welcome to the void.',
        style: { fontFamily: "'Inter', sans-serif", letterSpacing: '0.05em' },
      });
      setTimeout(() => {
        onUnlock();
      }, 800);
    } else {
      setIsError(true);
      toast.error('ACCESS DENIED', {
        description: 'Incorrect security key code. Try again.',
        style: { fontFamily: "'Inter', sans-serif", letterSpacing: '0.05em' },
      });
      setTimeout(() => setIsError(false), 500);
    }
  };

  return (
    <AnimatePresence>
      {!isUnlocked && (
        <motion.div
          exit={{ 
            clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)', // dramatic screen wipe
            y: -100,
            opacity: 0,
            transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } 
          }}
          className="fixed inset-0 z-[300] bg-[#0a0a0a] text-[#fcf9f8] flex flex-col justify-between p-6 sm:p-12 overflow-hidden"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }}
        >
          {/* FILM GRAIN OVERLAY */}
          

          {/* HEADER METADATA */}
          <div className="relative z-10 w-full flex justify-between items-center text-[9px] uppercase tracking-[0.3em] opacity-40 font-bold" style={{ fontFamily: "'Inter', sans-serif" }}>
            <span>TCA SECURE NETWORK</span>
            <span>STATUS: RECALIBRATING</span>
          </div>

          {/* CENTER LOCKED CARD */}
          <div className="relative z-10 flex-1 flex flex-col justify-center items-center max-w-lg mx-auto text-center w-full">
            
            {/* Animated Lock Icon */}
            <motion.div 
              animate={isError ? { x: [-10, 10, -10, 10, 0] } : {}}
              transition={{ duration: 0.4 }}
              className={`w-16 h-16 border flex items-center justify-center mb-10 transition-colors duration-300 ${isError ? 'border-red-500 text-red-500 bg-red-950/20' : 'border-white/10 text-white/40'}`}
            >
              {isUnlocked ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </motion.div>

            <h1 
              className="text-4xl sm:text-5xl uppercase tracking-widest font-extrabold mb-4"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              ARCHIVE LOCKED
            </h1>
            <p className="text-xs text-white/40 font-light leading-relaxed mb-12 max-w-sm">
              This space is reserved for active access keys only. Drops commence in 14 days. Enter credentials below.
            </p>

            <AnimatePresence mode="wait">
              {!showInput ? (
                <motion.button
                  key="trigger"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onClick={() => setShowInput(true)}
                  className="bg-white text-black py-4 px-10 font-bold tracking-widest text-xs uppercase hover:bg-transparent hover:text-white border border-white transition-all duration-300 select-none rounded-none"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  id="gate-trigger-btn"
                >
                  REQUEST ACCESS
                </motion.button>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onSubmit={handleSubmit}
                  className="w-full space-y-4"
                >
                  <div className="relative flex items-center border border-white/20 focus-within:border-white transition-colors duration-500 py-3 px-4 bg-transparent">
                    <input
                      type="password"
                      placeholder="ENTER VIP ACCESS KEY"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="bg-transparent flex-1 text-center text-xs uppercase tracking-[0.25em] focus:outline-none placeholder:text-white/20 font-bold font-mono"
                      id="gate-password-input"
                      autoFocus
                    />
                    <button 
                      type="submit"
                      className="absolute right-4 p-1 hover:translate-x-1 transition-transform"
                      id="gate-submit-btn"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex justify-between items-center px-1 text-[8px] uppercase tracking-[0.2em] opacity-30">
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>Hint: Key is VOID</span>
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>Secure bypass</span>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

          </div>

          {/* FOOTER SYSTEM DETAILS */}
          <div className="relative z-10 w-full flex flex-col sm:flex-row justify-between items-center gap-4 text-[8px] uppercase tracking-[0.2em] opacity-30 font-semibold" style={{ fontFamily: "'Inter', sans-serif" }}>
            <span>©2026 The Collaborative Archive</span>
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Restricted Archive Access Only</span>
            </div>
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
}
