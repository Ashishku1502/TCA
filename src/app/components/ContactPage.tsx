import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Mail, Instagram, MessageSquare, Send, Upload, File, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { isHoneypotTriggered, RateLimiter, sanitizeInput } from '../utils/security';

const viewportSetting = { once: true, amount: 0.15 };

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

export function ContactPage() {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const contactRateLimiter = useRef(new RateLimiter('contact_form', 3, 60000, 180000));

  /* ─────────────────────── ESTIMATOR STATES ─────────────────────── */
  const [silhouette, setSilhouette] = useState<'hoodie' | 'tee' | 'sweatpants' | 'shorts' | 'jacket'>('hoodie');
  const [quantity, setQuantity] = useState(150);
  const [gsm, setGsm] = useState<200 | 280 | 360 | 450 | 500>(360);
  const [treatmentScreen, setTreatmentScreen] = useState(false);
  const [treatmentPuff, setTreatmentPuff] = useState(false);
  const [treatmentEmbroidery, setTreatmentEmbroidery] = useState(false);
  const [treatmentDye, setTreatmentDye] = useState(false);
  const [treatmentTags, setTreatmentTags] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const mockupSpec = localStorage.getItem('tca_mockup_spec');
    if (mockupSpec) {
      setMessage(mockupSpec);
      localStorage.removeItem('tca_mockup_spec');
      toast.success('Design loaded!', {
        description: 'Your mockup details from the customizer are ready to go.',
      });
    }
  }, []);

  /* ─────────────────────── ESTIMATOR LOGIC ─────────────────────── */
  const calculations = React.useMemo(() => {
    // Base cost mapping
    const baseCosts = {
      tee: 12,
      shorts: 16,
      sweatpants: 22,
      hoodie: 28,
      jacket: 36,
    };

    const baseCost = baseCosts[silhouette];

    // Quantity multiplier
    let qtyMultiplier = 1.0;
    if (quantity >= 1000) qtyMultiplier = 0.65;
    else if (quantity >= 500) qtyMultiplier = 0.75;
    else if (quantity >= 250) qtyMultiplier = 0.85;
    else if (quantity >= 100) qtyMultiplier = 0.92;

    // GSM additive cost
    const gsmCosts = {
      200: 0,
      280: 1.5,
      360: 3.0,
      450: 4.5,
      500: 6.0,
    };
    const gsmAdd = gsmCosts[gsm];

    // Treatment costs
    let treatmentCost = 0;
    if (treatmentScreen) treatmentCost += 2.0;
    if (treatmentPuff) treatmentCost += 2.5;
    if (treatmentEmbroidery) treatmentCost += 3.5;
    if (treatmentDye) treatmentCost += 4.5;
    if (treatmentTags) treatmentCost += 1.0;

    const unitPrice = (baseCost * qtyMultiplier) + gsmAdd + treatmentCost;
    const subtotal = unitPrice * quantity;

    // Setup Fee: standard $150, waived above 500 units
    const setupFee = quantity >= 500 ? 0 : 150;
    const totalCost = subtotal + setupFee;

    // Lead Time estimation
    let leadTime = '14-18 Business Days';
    if (quantity >= 1000) leadTime = '30-35 Business Days';
    else if (quantity >= 500) leadTime = '22-26 Business Days';
    else if (quantity >= 250) leadTime = '18-22 Business Days';

    return {
      unitPrice: Number(unitPrice.toFixed(2)),
      subtotal: Math.round(subtotal),
      setupFee,
      totalCost: Math.round(totalCost),
      leadTime,
    };
  }, [silhouette, quantity, gsm, treatmentScreen, treatmentPuff, treatmentEmbroidery, treatmentDye, treatmentTags]);

  const handleApplyEstimate = () => {
    const treatments = [];
    if (treatmentScreen) treatments.push('Screen Print');
    if (treatmentPuff) treatments.push('Puff Print');
    if (treatmentEmbroidery) treatments.push('Premium Embroidery');
    if (treatmentDye) treatments.push('Custom Reactive Dye');
    if (treatmentTags) treatments.push('Custom Brand Tagging');
    if (treatments.length === 0) treatments.push('None');

    const formattedSpecs = `YOUR CUSTOM ORDER SUMMARY:
──────────────────────────────
- Style: ${silhouette.toUpperCase()}
- Fabric Weight: ${gsm} GSM Heavyweight Combed Cotton
- Quantity: ${quantity} units (minimum 50)
- Add-ons: ${treatments.join(', ')}
──────────────────────────────
- Price Per Piece: $${calculations.unitPrice} USD
- Setup Fee: $${calculations.setupFee} USD
- Estimated Total: $${calculations.totalCost} USD
- Estimated Timeline: ${calculations.leadTime}
──────────────────────────────
Anything else you'd like us to know: `;

    setMessage(formattedSpecs);
    toast.success('Quote added!', {
      description: 'Your pricing details have been added to the message below.',
    });
  };

  /* ─────────────────────── ATTACHMENT INTAKE ─────────────────────── */
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      toast.success('File attached!', {
        description: `${file.name} is ready to send.`,
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      toast.success('File attached!', {
        description: `${file.name} is ready to send.`,
      });
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('File removed', {
      description: 'Your attachment has been cleared.',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      toast.error('Missing info', {
        description: 'Please fill in your name, email, and message before sending.',
      });
      return;
    }

    // Bot detection: honeypot check
    if (isHoneypotTriggered(honeypot)) {
      // Silently fake success for bots
      setSubmitted(true);
      return;
    }

    // Spam protection: rate limiting
    const rateLimitStatus = contactRateLimiter.current.check();
    if (!rateLimitStatus.allowed) {
      const retrySeconds = Math.ceil(rateLimitStatus.retryAfterMs / 1000);
      toast.error('Too many attempts', {
        description: `Please wait ${retrySeconds}s before submitting again.`,
      });
      return;
    }
    contactRateLimiter.current.attempt();

    // Sanitize inputs
    const cleanName = sanitizeInput(name);
    const cleanMessage = sanitizeInput(message);

    try {
      const existing = JSON.parse(localStorage.getItem('tca_sample_requests') || '[]');
      const next = [
        {
          id: `REQ-${Date.now().toString().slice(-6)}`,
          name: cleanName,
          company: sanitizeInput(company || ''),
          email: email.trim().toLowerCase(),
          summary: cleanMessage.slice(0, 220),
          status: 'pending',
          createdAt: new Date().toLocaleDateString(),
        },
        ...existing,
      ].slice(0, 20);
      localStorage.setItem('tca_sample_requests', JSON.stringify(next));
    } catch {}

    setSubmitted(true);
    toast.success('Sample / Quote Request Sent!', {
      description: 'Saved to your Account → Samples & Quotes and dispatched to our production team.',
    });
  };

  return (
    <div className="w-full relative selection:bg-[#000000] selection:text-[#ffffff] overflow-hidden">

      {/* SECTION 1: HERO & DIRECT CONTACTS (LINEN WHITE) */}
      <section className="w-full bg-[#fbfbfb] text-[#0a0a0a] py-16 md:py-24 px-6 md:px-12 relative border-b border-zinc-200">
        <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-[#0a0a0a]/30 select-none">
          <span>TCA GARMENT SERVICES // CONTACT</span>
          <span>ESTABLISHED 2026</span>
        </div>

        <div className="max-w-[1200px] mx-auto space-y-16 pt-8">
          {/* HEADER */}
          <div className="text-left space-y-4 max-w-4xl">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#0a0a0a]/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
              // 06 // CONTACT
            </span>
            <StaggeredHeader 
              lines={["LET'S TALK"]} 
              fontSizeClass="text-5xl sm:text-[6.5rem] md:text-[8.5rem] lg:text-[12rem]"
            />
            <p className="text-sm text-[#0a0a0a]/55 max-w-xl font-semibold leading-relaxed">
              Request a free sample or bulk production quote. Whether you have a full tech pack ready or just a rough idea, we'll reply within 48 hours.
            </p>
          </div>

          {/* DIRECT CONTACTS GRID */}
          <div className="space-y-6">
            <h3 className="text-xs uppercase tracking-[0.25em] font-black text-[#0a0a0a]" style={{ fontFamily: "'Outfit', sans-serif" }}>
              REACH US DIRECTLY
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Email Card */}
              <div className="bg-white border border-zinc-200 p-6 flex items-start gap-4 hover:border-black transition-all shadow-sm">
                <div className="p-2 bg-zinc-50 border border-zinc-100">
                  <Mail className="w-5 h-5 text-black" />
                </div>
                <div className="space-y-1">
                  <div className="text-[9px] uppercase tracking-widest text-[#0a0a0a]/40 font-black" style={{ fontFamily: "'Outfit', sans-serif" }}>EMAIL US</div>
                  <a href="mailto:info.tcagarmentservices@gmail.com" className="text-xs sm:text-sm font-semibold hover:opacity-60 transition-opacity">
                    info.tcagarmentservices@gmail.com
                  </a>
                </div>
              </div>

              {/* Direct Messaging Card */}
              <div className="bg-white border border-zinc-200 p-6 flex items-start gap-4 hover:border-black transition-all shadow-sm">
                <div className="p-2 bg-zinc-50 border border-zinc-100">
                  <MessageSquare className="w-5 h-5 text-black" />
                </div>
                <div className="space-y-1">
                  <div className="text-[9px] uppercase tracking-widest text-[#0a0a0a]/40 font-black" style={{ fontFamily: "'Outfit', sans-serif" }}>LIVE CHAT</div>
                  <p className="text-xs text-[#0a0a0a]/60 leading-relaxed font-medium">
                    If you have an active order, you can chat with our team directly for real-time updates.
                  </p>
                </div>
              </div>

              {/* Social Channels Card */}
              <div className="bg-white border border-zinc-200 p-6 flex items-start gap-4 hover:border-black transition-all shadow-sm">
                <div className="p-2 bg-zinc-50 border border-zinc-100">
                  <Instagram className="w-5 h-5 text-black" />
                </div>
                <div className="space-y-1">
                  <div className="text-[9px] uppercase tracking-widest text-[#0a0a0a]/40 font-black" style={{ fontFamily: "'Outfit', sans-serif" }}>DM US ON INSTAGRAM</div>
                  <a 
                    href="https://instagram.com" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-xs font-semibold hover:opacity-60 transition-opacity uppercase tracking-wider block"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    @tcagarmentservices ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE PRICING WIDGET (ONYX BLACK) */}
      <section className="w-full bg-[#0a0a0a] text-white py-16 md:py-24 px-6 md:px-12 relative border-b border-zinc-900">
        <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-white/30 select-none">
          <span>TCA GARMENT SERVICES</span>
          <span>PRICING CALCULATOR</span>
        </div>

        <div className="max-w-[1200px] mx-auto space-y-12 pt-8">
          <div className="text-left space-y-3">
            <span className="text-[10px] uppercase tracking-[0.3em] font-extrabold text-white/40 block">
              // BUILD YOUR QUOTE
            </span>
            <StaggeredHeader 
              lines={["INSTANT PRICING", "CALCULATOR"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-[5.5rem] md:text-[7.5rem] lg:text-[11rem]"
            />
            <p className="text-sm text-zinc-400 max-w-xl font-semibold leading-relaxed">
              Pick a style, set your quantity, and add any extras — you'll see your estimated cost update in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* CALCULATOR CONTROLS (Left 7 Columns) */}
            <div className="lg:col-span-7 bg-[#121212] border border-zinc-800 p-8 space-y-8 text-left shadow-lg">
              
              {/* Silhouette Selection */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-widest font-black text-white/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  01 / Pick a Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(['tee', 'shorts', 'sweatpants', 'hoodie', 'jacket'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSilhouette(s)}
                      className={`py-3 px-1 border text-[10px] font-extrabold uppercase tracking-wider text-center transition-all ${
                        silhouette === s 
                          ? 'bg-white text-black border-white' 
                          : 'border-zinc-800 bg-[#0a0a0a] hover:border-white text-zinc-400'
                      }`}
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <label className="text-[10px] uppercase tracking-widest font-black text-white/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    02 / How Many Pieces?
                  </label>
                  <span className="text-sm font-extrabold text-white">{quantity} units</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="2000"
                  step="25"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full accent-white bg-zinc-850 h-1.5 cursor-pointer appearance-none outline-none border border-zinc-800"
                />
                <div className="flex justify-between text-[8px] text-zinc-500 font-bold">
                  <span>Min: 50</span>
                  <span>500+ (no setup fee)</span>
                  <span>2000+</span>
                </div>
              </div>

              {/* Fabric Density Weight (GSM) */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-widest font-black text-white/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  03 / Fabric Weight (GSM)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {([200, 280, 360, 450, 500] as const).map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => setGsm(wt)}
                      className={`py-3 text-[10px] border text-center transition-all ${
                        gsm === wt 
                          ? 'bg-white text-black border-white' 
                          : 'border-zinc-800 bg-[#0a0a0a] hover:border-white text-zinc-400'
                      }`}
                    >
                      {wt} GSM
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Treatments */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-widest font-black text-white/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  04 / Add-Ons & Extras
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Screen Printing */}
                  <label className="flex items-center gap-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-white select-none border border-zinc-800 bg-[#0a0a0a] p-3 hover:border-zinc-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={treatmentScreen}
                      onChange={(e) => setTreatmentScreen(e.target.checked)}
                      className="w-4 h-4 rounded-none accent-white border-zinc-700 bg-zinc-950 focus:ring-0 focus:outline-none"
                    />
                    <span>Screen Printing</span>
                  </label>
                  {/* Puff Printing */}
                  <label className="flex items-center gap-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-white select-none border border-zinc-800 bg-[#0a0a0a] p-3 hover:border-zinc-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={treatmentPuff}
                      onChange={(e) => setTreatmentPuff(e.target.checked)}
                      className="w-4 h-4 rounded-none accent-white border-zinc-700 bg-zinc-950 focus:ring-0 focus:outline-none"
                    />
                    <span>Puff Print Finish</span>
                  </label>
                  {/* Premium Embroidery */}
                  <label className="flex items-center gap-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-white select-none border border-zinc-800 bg-[#0a0a0a] p-3 hover:border-zinc-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={treatmentEmbroidery}
                      onChange={(e) => setTreatmentEmbroidery(e.target.checked)}
                      className="w-4 h-4 rounded-none accent-white border-zinc-700 bg-zinc-950 focus:ring-0 focus:outline-none"
                    />
                    <span>Premium Embroidery</span>
                  </label>
                  {/* Custom Dye */}
                  <label className="flex items-center gap-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-white select-none border border-zinc-800 bg-[#0a0a0a] p-3 hover:border-zinc-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={treatmentDye}
                      onChange={(e) => setTreatmentDye(e.target.checked)}
                      className="w-4 h-4 rounded-none accent-white border-zinc-700 bg-zinc-950 focus:ring-0 focus:outline-none"
                    />
                    <span>Custom Dyeing</span>
                  </label>
                  {/* Custom brand tag relabeling */}
                  <label className="flex items-center gap-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-white select-none border border-zinc-800 bg-[#0a0a0a] p-3 hover:border-zinc-700 transition-colors sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={treatmentTags}
                      onChange={(e) => setTreatmentTags(e.target.checked)}
                      className="w-4 h-4 rounded-none accent-white border-zinc-700 bg-zinc-950 focus:ring-0 focus:outline-none"
                    />
                    <span>Woven Brand Tagging</span>
                  </label>
                </div>
              </div>
            </div>

            {/* ESTIMATOR LIVE PREVIEW INVOICE CARD (Right 5 Columns) */}
            <div className="lg:col-span-5 h-full">
              <div className="bg-white text-black border border-zinc-200 p-6 md:p-8 flex flex-col justify-between shadow-xl self-stretch min-h-[440px] text-left">
                <div className="space-y-6">
                  <div className="flex justify-between items-start border-b border-zinc-100 pb-4">
                    <div>
                      <span className="text-[8px] uppercase tracking-[0.25em] text-black/40 block font-black">// YOUR QUOTE</span>
                      <h4 className="text-base font-black uppercase tracking-widest text-black">ORDER SUMMARY</h4>
                    </div>
                    <span className="text-[9px] font-bold text-black/50 border border-black/10 px-2 py-0.5">REV. 2026</span>
                  </div>

                  <div className="space-y-3.5 text-xs text-black/85">
                    <div className="flex justify-between items-baseline">
                      <span className="text-black/50 font-medium uppercase">STYLE:</span>
                      <span className="font-extrabold uppercase tracking-wide">{silhouette} (${(calculations.subtotal / quantity).toFixed(2)} / unit)</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-black/50 font-medium uppercase">QUANTITY:</span>
                      <span className="font-extrabold">{quantity} units</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-black/50 font-medium uppercase">WEIGHT:</span>
                      <span className="font-extrabold">{gsm} GSM</span>
                    </div>
                    
                    {/* Treatments list if any */}
                    {(treatmentScreen || treatmentPuff || treatmentEmbroidery || treatmentDye || treatmentTags) && (
                      <div className="border-t border-dashed border-zinc-100 pt-3 space-y-1 text-[11px] text-zinc-650">
                        <div className="text-[9px] text-black/35 font-black uppercase tracking-wider mb-1">ADD-ONS:</div>
                        {treatmentScreen && <div className="flex justify-between"><span>+ SCREEN PRINTING</span><span>+$2.00 / unit</span></div>}
                        {treatmentPuff && <div className="flex justify-between"><span>+ PUFF PRINT FINISH</span><span>+$2.50 / unit</span></div>}
                        {treatmentEmbroidery && <div className="flex justify-between"><span>+ PREMIUM EMBROIDERY</span><span>+$3.50 / unit</span></div>}
                        {treatmentDye && <div className="flex justify-between"><span>+ CUSTOM DYEING</span><span>+$4.50 / unit</span></div>}
                        {treatmentTags && <div className="flex justify-between"><span>+ WOVEN BRAND TAGS</span><span>+$1.00 / unit</span></div>}
                      </div>
                    )}

                    <div className="border-t border-zinc-100 pt-4 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-black/50 font-medium uppercase">SETUP FEE:</span>
                        <span className="font-extrabold">${calculations.setupFee} USD</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-black/50 font-medium uppercase">TIMELINE:</span>
                        <span className="font-extrabold text-black uppercase tracking-wide">{calculations.leadTime}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-zinc-200 mt-6 space-y-4">
                  <div className="flex justify-between items-baseline text-sm font-black border-b border-double border-black pb-2">
                    <span>ESTIMATED TOTAL:</span>
                    <span>${calculations.totalCost.toLocaleString()} USD</span>
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleApplyEstimate}
                    className="w-full bg-black text-white hover:bg-zinc-800 transition-colors py-4 uppercase font-black tracking-widest text-[10px] text-center flex items-center justify-center gap-2 active:translate-y-0.5"
                  >
                    <span>Add this quote to my message</span>
                    <span className="text-xs">↙</span>
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SECTION 3: INTAKE INGESTION MANIFEST (LINEN WHITE) */}
      <section className="w-full bg-[#fbfbfb] text-[#0a0a0a] py-16 md:py-24 px-6 md:px-12 relative">
        <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-[#0a0a0a]/30 select-none">
          <span>TCA GARMENT SERVICES</span>
          <span>CONTACT FORM</span>
        </div>

        <div className="max-w-[800px] mx-auto space-y-12 pt-8">
          
          <div className="text-center space-y-3">
            <span className="text-[10px] uppercase tracking-[0.3em] font-extrabold text-[#0a0a0a]/40 block">
              // SEND US YOUR DETAILS
            </span>
            <StaggeredHeader 
              lines={["START YOUR ORDER"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-[5.5rem] md:text-[7.5rem] lg:text-[11rem]"
            />
            <p className="text-sm text-black/55 max-w-lg mx-auto font-semibold leading-relaxed">
              Tell us what you need — your sizes, quantities, design files — and we'll take it from there.
            </p>
          </div>

          <div className="bg-white border border-zinc-200 p-8 md:p-12 shadow-sm text-left">
            {submitted ? (
              <div className="text-center py-12 space-y-6 flex flex-col items-center justify-center">
                <div className="p-3 bg-zinc-50 border border-zinc-100 rounded-full">
                  <CheckCircle2 className="w-12 h-12 text-black animate-bounce" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-sm font-black uppercase tracking-wider" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    MESSAGE SENT!
                  </h4>
                  <p className="text-xs text-[#0a0a0a]/60 max-w-sm mx-auto leading-relaxed font-semibold">
                    We've got your details. Someone from our team will get back to you within 24 hours.
                  </p>
                </div>
                <button 
                  onClick={() => setSubmitted(false)}
                  className="border border-[#000000] px-6 py-3 text-[10px] font-extrabold uppercase tracking-widest hover:bg-[#000000] hover:text-[#ffffff] transition-all bg-white"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Honeypot field — invisible to humans, traps bots */}
                <div style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
                  <label htmlFor="tca_website_url">Website URL</label>
                  <input
                    type="text"
                    id="tca_website_url"
                    name="website_url"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Name Input */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      01 / Your Name *
                    </label>
                    <input 
                      type="text" 
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="YOUR FULL NAME"
                      className="w-full bg-[#f4f4f4] border border-transparent text-[11px] uppercase tracking-wider font-semibold p-4 focus:outline-none focus:bg-white focus:border-black text-black transition-all"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    />
                  </div>

                  {/* Company Name */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      02 / Brand or Company
                    </label>
                    <input 
                      type="text" 
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="YOUR BRAND NAME"
                      className="w-full bg-[#f4f4f4] border border-transparent text-[11px] uppercase tracking-wider font-semibold p-4 focus:outline-none focus:bg-white focus:border-black text-black transition-all"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    />
                  </div>
                </div>

                {/* Email Input */}
                <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      03 / Your Email *
                    </label>
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                      placeholder="YOUR EMAIL ADDRESS"
                    className="w-full bg-[#f4f4f4] border border-transparent text-[11px] uppercase tracking-wider font-semibold p-4 focus:outline-none focus:bg-white focus:border-black text-black transition-all"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  />
                </div>

                {/* Message Input */}
                <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      04 / Tell Us What You Need *
                    </label>
                  <textarea 
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={6}
                    placeholder="DESCRIBE YOUR ORDER — STYLES, QUANTITIES, COLORS, OR USE THE CALCULATOR ABOVE TO ADD A QUOTE..."
                    className="w-full bg-[#f4f4f4] border border-transparent text-[11px] uppercase tracking-wider font-semibold p-4 focus:outline-none focus:bg-white focus:border-black text-black leading-relaxed transition-all"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  />
                </div>

                {/* Drag and Drop File Upload zone */}
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    05 / Attach Files (Optional)
                  </label>
                  
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={triggerFileInput}
                    className={`border border-dashed p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 relative bg-zinc-50/50 ${
                      isDragActive ? 'border-black bg-[#fbfbfb]' : 'border-zinc-200 hover:border-black'
                    }`}
                  >
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      onChange={handleFileChange}
                      accept=".zip,.pdf,.png,.jpg,.jpeg,.ai"
                      className="hidden" 
                    />

                    {selectedFile ? (
                      <div className="flex flex-col items-center justify-center gap-2 w-full">
                        <File className="w-6 h-6 text-black" />
                        <div className="space-y-0.5">
                          <div className="text-[10px] font-black uppercase tracking-widest text-black truncate max-w-[200px]">
                            {selectedFile.name}
                          </div>
                          <div className="text-[8px] text-[#0a0a0a]/40 font-bold">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="text-[8px] uppercase tracking-widest font-extrabold text-red-500 hover:text-red-700 px-3 py-1 border border-red-500/20 bg-white"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          Remove File
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-black/35" />
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-black uppercase tracking-widest" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            Drop your file here or click to browse
                          </p>
                          <p className="text-[8px] uppercase tracking-widest text-[#0a0a0a]/40 font-bold">
                            .ZIP, .PDF, .AI, .PNG, .JPG — up to 20MB
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Submission */}
                <button
                  type="submit"
                  className="w-full bg-[#000000] text-[#ffffff] hover:bg-zinc-800 transition-colors py-4 uppercase font-black tracking-[0.25em] text-[10px] flex items-center justify-center gap-3"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  <span>Send Message</span>
                  <Send size={10} />
                </button>

              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
