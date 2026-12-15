import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView } from 'motion/react';
import { Zap, Scissors, Factory, ShieldCheck, Truck, ArrowRight, Package, Clock, Award, ChevronRight } from 'lucide-react';

/* ── Stage data ─────────────────────────────────────────────── */
const STAGES = [
  {
    id: 'design',
    label: 'DESIGN',
    number: '01',
    icon: Scissors,
    headline: 'TECH PACK & PATTERN',
    description: 'Your vision gets translated into precise tech packs, Pantone callouts, and graded patterns across 7 sizes.',
    stat: '72h',
    statLabel: 'Avg. turnaround',
    accent: '#c8ff00',
  },
  {
    id: 'sample',
    label: 'SAMPLE',
    number: '02',
    icon: Package,
    headline: 'SPECIMEN APPROVAL',
    description: 'A production-identical specimen is cut, sewn, and shipped for your review before any bulk commitment.',
    stat: '5–7 days',
    statLabel: 'Sample delivery',
    accent: '#00e5ff',
  },
  {
    id: 'production',
    label: 'PRODUCTION',
    number: '03',
    icon: Factory,
    headline: 'FULL-SCALE CUT & SEW',
    description: 'Your approved pattern enters the line — fabric sourcing, marker layout, bulk cutting, and assembly.',
    stat: '566+',
    statLabel: 'Silhouettes manufactured',
    accent: '#ff6b35',
  },
  {
    id: 'qc',
    label: 'QC',
    number: '04',
    icon: ShieldCheck,
    headline: 'QUALITY CONTROL',
    description: 'AQL 2.5 inspection on every batch — stitching, GSM, colorfastness, and dimensional accuracy.',
    stat: '100%',
    statLabel: 'Inspected before ship',
    accent: '#a78bfa',
  },
  {
    id: 'ship',
    label: 'SHIP',
    number: '05',
    icon: Truck,
    headline: 'GLOBAL FULFILLMENT',
    description: 'Poly-bagged, labeled to your spec, and dispatched — DDP or FOB, worldwide.',
    stat: '12+',
    statLabel: 'Countries shipped to',
    accent: '#34d399',
  },
];

/* ── Animated counter ───────────────────────────────────────── */
function AnimatedCounter({ value, suffix = '' }: { value: string; suffix?: string }) {
  const numMatch = value.match(/^(\d+)/);
  const rest = numMatch ? value.slice(numMatch[0].length) : value;
  const target = numMatch ? parseInt(numMatch[1], 10) : 0;
  const [count, setCount] = useState(0);
  const [fallbackTriggered, setFallbackTriggered] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 'some' });

  useEffect(() => {
    const timer = setTimeout(() => setFallbackTriggered(true), 800);
    return () => clearTimeout(timer);
  }, []);

  const shouldAnimate = isInView || fallbackTriggered;

  useEffect(() => {
    if (!shouldAnimate || !numMatch) return;
    let frame: number;
    const duration = 900;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [shouldAnimate, target]);

  if (!numMatch) return <span ref={ref}>{value}{suffix}</span>;
  return <span ref={ref}>{count}{rest}{suffix}</span>;
}

/* ── Main component ─────────────────────────────────────────── */
export function ManufacturingPipeline({
  onNavigateToWholesale,
}: {
  onNavigateToWholesale: () => void;
}) {
  const [activeStage, setActiveStage] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 'some' });

  /* Auto-cycle through stages */
  useEffect(() => {
    if (!isInView) return;
    const interval = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % STAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isInView]);

  const current = STAGES[activeStage];
  const Icon = current.icon;

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#0a0a0a] text-white"
      id="manufacturing-pipeline"
    >
      {/* ── GRAIN OVERLAY ────────────────────────────────────── */}
      

      {/* ── SECTION INDICATOR BAR ────────────────────────────── */}
      <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-6 hidden md:flex justify-between items-center border-b border-white/10 z-20">
        <span
          className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/40"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          04 / Manufacturing
        </span>
        <span
          className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/40"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          Sample → Scale
        </span>
      </div>

      {/* ── CONTENT ──────────────────────────────────────────── */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 pt-16 pb-12 md:pt-32 md:pb-28">
        {/* Headline */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 md:mb-20 text-center flex flex-col items-center"
        >
          <h2
            className="text-3xl xs:text-4xl sm:text-[4.5rem] md:text-[6rem] lg:text-[7.5rem] xl:text-[8.5rem] leading-[0.9] tracking-[0.02em] uppercase font-black mb-4 whitespace-nowrap"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            YOUR PRODUCTION{' '}
            <span style={{ color: current.accent, transition: 'color 0.5s ease' }}>
              PIPELINE
            </span>
          </h2>
          <p
            className="text-white/50 text-xs md:text-sm tracking-wider max-w-lg font-light leading-relaxed text-center"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            From first sketch to doorstep — a five-stage manufacturing workflow
            engineered for emerging brands, private labels & wholesale buyers.
          </p>
        </motion.div>

        {/* ── STEPPER + DETAIL GRID ──────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-16">
          {/* LEFT: Vertical stepper (desktop) / Horizontal (mobile) */}
          <div className="lg:w-[280px] flex-shrink-0">
            {/* Desktop stepper */}
            <div className="hidden lg:flex flex-col gap-1">
              {STAGES.map((stage, i) => {
                const StageIcon = stage.icon;
                const isActive = i === activeStage;
                const isPast = i < activeStage;
                return (
                  <button
                    key={stage.id}
                    onClick={() => setActiveStage(i)}
                    className="relative flex items-center gap-4 px-4 py-4 text-left group transition-colors duration-300 rounded-sm"
                    style={{
                      background: isActive ? 'rgba(255,255,255,0.04)' : 'transparent',
                    }}
                    id={`pipeline-stage-${stage.id}`}
                  >
                    {/* Accent bar */}
                    <motion.div
                      className="absolute left-0 top-0 bottom-0 w-[3px] rounded-full"
                      style={{
                        background: isActive ? stage.accent : isPast ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.06)',
                      }}
                      layoutId="stage-bar"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                    {/* Icon */}
                    <div
                      className="w-10 h-10 flex items-center justify-center rounded-md border transition-all duration-300"
                      style={{
                        borderColor: isActive ? stage.accent : 'rgba(255,255,255,0.1)',
                        background: isActive ? `${stage.accent}15` : 'transparent',
                      }}
                    >
                      <StageIcon
                        className="w-4 h-4 transition-colors duration-300"
                        style={{ color: isActive ? stage.accent : 'rgba(255,255,255,0.35)' }}
                      />
                    </div>
                    {/* Label */}
                    <div className="flex flex-col">
                      <span
                        className="text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors duration-300"
                        style={{
                          fontFamily: "'Inter', sans-serif",
                          color: isActive ? stage.accent : 'rgba(255,255,255,0.3)',
                        }}
                      >
                        {stage.number}
                      </span>
                      <span
                        className="text-xs uppercase tracking-[0.12em] font-bold transition-colors duration-300"
                        style={{
                          fontFamily: "'Inter', sans-serif",
                          color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                        }}
                      >
                        {stage.label}
                      </span>
                    </div>
                    {/* Progress ring for active */}
                    {isActive && (
                      <motion.div
                        className="absolute right-4 top-1/2 -translate-y-1/2"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <svg width="20" height="20" viewBox="0 0 20 20">
                          <circle cx="10" cy="10" r="8" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                          <motion.circle
                            cx="10"
                            cy="10"
                            r="8"
                            fill="none"
                            stroke={stage.accent}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 8}
                            strokeDashoffset={2 * Math.PI * 8}
                            animate={{ strokeDashoffset: 0 }}
                            transition={{ duration: 4, ease: 'linear' }}
                          />
                        </svg>
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Mobile horizontal stepper */}
            <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 scrollbar-hide w-full select-none">
              {STAGES.map((stage, i) => {
                const isActive = i === activeStage;
                return (
                  <button
                    key={stage.id}
                    onClick={() => setActiveStage(i)}
                    className="flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-sm border transition-all duration-300"
                    style={{
                      borderColor: isActive ? stage.accent : 'rgba(255,255,255,0.1)',
                      background: isActive ? `${stage.accent}12` : 'transparent',
                    }}
                  >
                    <span
                      className="text-[10px] uppercase tracking-wider font-bold"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        color: isActive ? stage.accent : 'rgba(255,255,255,0.4)',
                      }}
                    >
                      {stage.number}
                    </span>
                    <span
                      className="text-[10px] uppercase tracking-wider font-semibold"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        color: isActive ? '#fff' : 'rgba(255,255,255,0.4)',
                      }}
                    >
                      {stage.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Detail card */}
          <div className="flex-1 min-h-[340px] relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {/* Main detail card */}
                <div
                  className="border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 md:p-10 relative overflow-hidden"
                >
                  {/* Large faded number background */}
                  <div
                    className="absolute -top-10 -right-4 text-[160px] md:text-[220px] font-black leading-none select-none pointer-events-none"
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      color: `${current.accent}08`,
                    }}
                  >
                    {current.number}
                  </div>

                  {/* Icon + headline */}
                  <div className="relative z-10 flex items-start gap-5 mb-6">
                    <div
                      className="w-14 h-14 flex items-center justify-center rounded-lg border"
                      style={{
                        borderColor: `${current.accent}40`,
                        background: `${current.accent}12`,
                      }}
                    >
                      <Icon className="w-6 h-6" style={{ color: current.accent }} />
                    </div>
                    <div className="flex-1">
                      <h3
                        className="text-xl md:text-2xl uppercase tracking-wide font-bold mb-1"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        {current.headline}
                      </h3>
                      <span
                        className="text-[10px] uppercase tracking-[0.2em] font-semibold"
                        style={{
                          fontFamily: "'Inter', sans-serif",
                          color: current.accent,
                        }}
                      >
                        STAGE {current.number} — {current.label}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p
                    className="relative z-10 text-white/60 text-sm md:text-base font-light leading-relaxed max-w-xl mb-8"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    {current.description}
                  </p>

                  {/* KPI badge */}
                  <div className="relative z-10 inline-flex items-center gap-3 border border-white/10 bg-white/[0.03] px-5 py-3 rounded-sm">
                    <span
                      className="text-2xl md:text-3xl font-black tracking-tight"
                      style={{ fontFamily: "'Inter', sans-serif", color: current.accent }}
                    >
                      <AnimatedCounter value={current.stat} />
                    </span>
                    <span
                      className="text-[10px] uppercase tracking-[0.15em] text-white/45 font-semibold"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      {current.statLabel}
                    </span>
                  </div>
                </div>

                {/* Progress dots / connector line */}
                <div className="flex items-center gap-2 mt-6">
                  {STAGES.map((_, i) => (
                    <motion.div
                      key={i}
                      className="h-[3px] rounded-full"
                      style={{
                        width: i === activeStage ? 32 : 12,
                        background:
                          i === activeStage
                            ? current.accent
                            : i < activeStage
                            ? 'rgba(255,255,255,0.2)'
                            : 'rgba(255,255,255,0.08)',
                      }}
                      layout
                      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    />
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* ── BOTTOM KPI ROW ─────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 md:mt-20 grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {[
            { icon: Clock, value: '14', suffix: ' days', label: 'Sample-to-bulk lead' },
            { icon: Factory, value: '50', suffix: ' pcs', label: 'Min. order quantity' },
            { icon: Award, value: '450', suffix: '+ GSM', label: 'Heavyweight standard' },
            { icon: Zap, value: '24', suffix: '/7', label: 'Discord support' },
          ].map((kpi, i) => (
            <div
              key={i}
              className="border border-white/8 bg-white/[0.02] p-5 md:p-6 flex flex-col gap-2"
            >
              <kpi.icon className="w-4 h-4 text-white/25 mb-1" />
              <span
                className="text-xl md:text-2xl font-black tracking-tight text-white"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix} />
              </span>
              <span
                className="text-[10px] uppercase tracking-[0.15em] text-white/35 font-semibold"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                {kpi.label}
              </span>
            </div>
          ))}
        </motion.div>

        {/* ── CTA ────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 md:mt-16 flex flex-col sm:flex-row items-start sm:items-center gap-4"
        >
          <button
            onClick={onNavigateToWholesale}
            className="group relative inline-flex items-center gap-3 px-8 py-4 bg-white text-[#0a0a0a] font-bold text-xs uppercase tracking-[0.25em] overflow-hidden transition-all duration-500 hover:gap-5"
            style={{ fontFamily: "'Inter', sans-serif" }}
            id="pipeline-cta-wholesale"
          >
            <span className="relative z-10">START YOUR ORDER</span>
            <ArrowRight className="w-4 h-4 relative z-10 transition-transform duration-300 group-hover:translate-x-1" />
            <span className="absolute inset-0 bg-gradient-to-r from-[#c8ff00] to-[#00e5ff] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </button>
          <span
            className="text-[10px] uppercase tracking-[0.2em] text-white/30 font-semibold flex items-center gap-2"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            <ChevronRight className="w-3 h-3" />
            NO COMMITMENT — GET A FREE SAMPLE FIRST
          </span>
        </motion.div>
      </div>

      {/* ── BOTTOM DIVIDER ───────────────────────────────────── */}
      <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </section>
  );
}
