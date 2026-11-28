import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Lock } from 'lucide-react';

/* ─────────────────────── ANIMATION VARIANTS ─────────────────────── */

const fadeInUp: any = {
  hidden: { opacity: 0, y: 50 },
  visible: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 1.2, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

const fadeIn: any = {
  hidden: { opacity: 0 },
  visible: (delay: number = 0) => ({
    opacity: 1,
    transition: { duration: 1.4, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

const lineReveal: any = {
  hidden: { scaleX: 0 },
  visible: (delay: number = 0) => ({
    scaleX: 1,
    transition: { duration: 1.6, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

/* ─────────────────────── COUNTDOWN HOOK ─────────────────────── */

function useCountdown(targetDate: Date) {
  const [time, setTime] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const dObj = new Date(targetDate);
    const tick = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, dObj.getTime() - now);
      setTime({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return time;
}

/* ─────────────────────── ANIMATED COUNTER ─────────────────────── */

function AnimatedDigit({ value, label }: { value: number; label: string }) {
  const display = String(value).padStart(2, '0');
  return (
    <div className="flex flex-col items-center">
      <span
        className="text-[3rem] sm:text-[4.5rem] md:text-[6rem] leading-[1.05] tracking-[0.02em] tabular-nums"
        style={{ fontFamily: "'Anton', sans-serif" }}
      >
        {display}
      </span>
      <span
        className="text-[9px] uppercase tracking-[0.35em] font-bold mt-2 opacity-40"
        style={{ fontFamily: "'Outfit', sans-serif" }}
      >
        {label}
      </span>
    </div>
  );
}

interface LeadCaptureProps {
  dropDate: Date;
  storefrontImages?: Record<string, string>;
}

export function LeadCapture({ dropDate, storefrontImages }: LeadCaptureProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-15%' });

  const countdown = useCountdown(dropDate);

  const bgImg = storefrontImages?.lead_bg || "https://images.unsplash.com/photo-1509631179647-0177331693ae?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1920";

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#0a0a0a] text-[#fcf9f8] overflow-hidden"
    >


      {/* ── BACKGROUND CAMPAIGN IMAGE ── */}
      <div className="absolute inset-0 z-0">
        <motion.div
          initial={{ scale: 1.15 }}
          animate={isInView ? { scale: 1 } : {}}
          transition={{ duration: 8, ease: [0.25, 1, 0.5, 1] }}
          className="absolute inset-0"
        >
          <img
            src={bgImg}
            alt="Campaign editorial"
            className="w-full h-full object-cover opacity-20"
          />
        </motion.div>
        {/* Gradient veil */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-transparent to-[#0a0a0a]/60" />
      </div>

      {/* ── SECTION NAV ── */}
      <motion.div
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        custom={0}
        variants={fadeIn}
        className="relative z-10 w-full px-6 md:px-16 pt-16 md:pt-24 flex justify-between items-center"
      >
        <span
          className="text-[9px] uppercase tracking-[0.35em] font-bold opacity-40"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          05 / Access
        </span>
        <span
          className="text-[9px] uppercase tracking-[0.35em] font-bold opacity-40"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Exclusive
        </span>
      </motion.div>

      {/* ── DIVIDER LINE ── */}
      <motion.div
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        custom={0.2}
        variants={lineReveal}
        className="relative z-10 mx-6 md:mx-16 mt-6 h-px bg-white/10 origin-left"
      />

      {/* ── CONTENT ── */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-16 flex flex-col items-start justify-center min-h-[calc(100vh-120px)] py-24 md:py-32">

        {/* HEADLINE BLOCK */}
        <div className="w-full mb-16 md:mb-24">
          <motion.div
            initial="hidden"
            animate={isInView ? 'visible' : 'hidden'}
            custom={0.15}
            variants={fadeInUp}
          >
            <p
              className="text-[10px] uppercase tracking-[0.4em] font-bold opacity-50 mb-6"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              <Lock className="inline w-3 h-3 mr-2 -mt-px opacity-60" />
              Members-only early access
            </p>
          </motion.div>

          <motion.h2
            initial="hidden"
            animate={isInView ? 'visible' : 'hidden'}
            custom={0.25}
            variants={fadeInUp}
            className="text-[4rem] sm:text-[6.5rem] md:text-[9rem] lg:text-[12rem] leading-[1.0] uppercase tracking-[0.03em]"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            ENTER
            <br />
            <span className="text-white/20">THE</span>{' '}
            <span className="relative inline-block">
              MOVEMENT
              {/* Underline accent */}
              <motion.span
                initial={{ scaleX: 0 }}
                animate={isInView ? { scaleX: 1 } : {}}
                transition={{ duration: 1.4, delay: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-[0.08em] left-0 w-full h-[3px] md:h-[5px] bg-white/25 origin-left"
              />
            </span>
          </motion.h2>
        </div>

        {/* TWO-COLUMN LOWER AREA */}
        <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-end">

          {/* LEFT COLUMN — INFO & STATS */}
          <div className="md:col-span-7 lg:col-span-6 flex flex-col gap-10">
            <motion.p
              initial="hidden"
              animate={isInView ? 'visible' : 'hidden'}
              custom={0.4}
              variants={fadeInUp}
              className="text-sm md:text-base leading-relaxed opacity-50 max-w-md font-light"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Get exclusive first access to unreleased collections, private drops, and behind-the-archive content. No noise — just the work.
            </motion.p>

            {/* STATS ROW */}
            <motion.div
              initial="hidden"
              animate={isInView ? 'visible' : 'hidden'}
              custom={0.85}
              variants={fadeInUp}
              className="flex gap-12"
            >
              <div className="flex flex-col">
                <span
                  className="text-3xl md:text-4xl leading-[1.1] tracking-[0.02em]"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  12K+
                </span>
                <span
                  className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-30 mt-2"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Members
                </span>
              </div>
              <div className="flex flex-col">
                <span
                  className="text-3xl md:text-4xl leading-[1.1] tracking-[0.02em]"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  48H
                </span>
                <span
                  className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-30 mt-2"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Early Access
                </span>
              </div>
              <div className="flex flex-col">
                <span
                  className="text-3xl md:text-4xl leading-[1.1] tracking-[0.02em]"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  03
                </span>
                <span
                  className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-30 mt-2"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Drops / YR
                </span>
              </div>
            </motion.div>
          </div>

          {/* RIGHT COLUMN — COUNTDOWN + DROP INDICATOR */}
          <div className="md:col-span-5 lg:col-span-6 flex flex-col items-start md:items-end gap-10">

            {/* DROP INDICATOR */}
            <motion.div
              initial="hidden"
              animate={isInView ? 'visible' : 'hidden'}
              custom={0.5}
              variants={fadeInUp}
            >
              <p
                className="text-[9px] uppercase tracking-[0.35em] font-bold opacity-40 mb-6 text-left md:text-right"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Next Drop In
              </p>

              {/* COUNTDOWN */}
              <div className="flex items-baseline gap-4 sm:gap-6 md:gap-8 text-white">
                <AnimatedDigit value={countdown.days} label="Days" />
                <span
                  className="text-[2rem] md:text-[3.5rem] leading-none opacity-15 -mt-2"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  :
                </span>
                <AnimatedDigit value={countdown.hours} label="Hrs" />
                <span
                  className="text-[2rem] md:text-[3.5rem] leading-none opacity-15 -mt-2"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  :
                </span>
                <AnimatedDigit value={countdown.minutes} label="Min" />
                <span
                  className="text-[2rem] md:text-[3.5rem] leading-none opacity-15 -mt-2"
                  style={{ fontFamily: "'Anton', sans-serif" }}
                >
                  :
                </span>
                <AnimatedDigit value={countdown.seconds} label="Sec" />
              </div>
            </motion.div>

            {/* DIVIDER */}
            <motion.div
              initial="hidden"
              animate={isInView ? 'visible' : 'hidden'}
              custom={0.65}
              variants={lineReveal}
              className="w-full h-px bg-white/10 origin-right"
            />

            {/* CAMPAIGN QUOTE */}
            <motion.blockquote
              initial="hidden"
              animate={isInView ? 'visible' : 'hidden'}
              custom={0.75}
              variants={fadeInUp}
              className="max-w-sm text-left md:text-right"
            >
              <p
                className="text-xl md:text-2xl leading-snug italic opacity-30 mb-4"
                style={{ fontFamily: "'Bodoni Moda', serif" }}
              >
                "The archive doesn't wait. Neither should you."
              </p>
              <span
                className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-25 block"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                — Creative Director, SS26
              </span>
            </motion.blockquote>
          </div>
        </div>
      </div>

      {/* ── BOTTOM BORDER ── */}
      <motion.div
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        custom={0.9}
        variants={lineReveal}
        className="relative z-10 mx-6 md:mx-16 h-px bg-white/10 origin-left"
      />

      {/* ── BOTTOM METADATA ── */}
      <motion.div
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        custom={1}
        variants={fadeIn}
        className="relative z-10 w-full px-6 md:px-16 py-8 flex justify-between items-center"
      >
        <span
          className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-20"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          © 2026 Archive
        </span>
        <span
          className="text-[8px] uppercase tracking-[0.3em] font-bold opacity-20"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Scroll to continue ↓
        </span>
      </motion.div>
    </section>
  );
}
