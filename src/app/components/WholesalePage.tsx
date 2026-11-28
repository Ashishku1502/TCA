import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValueEvent } from 'motion/react';
import { 
  CheckCircle2, Calculator, FileSpreadsheet, PackageOpen, X, 
  Layers, Scale, Cpu, Truck, Settings, ArrowRight, Activity,
  Upload, ShieldCheck, AlertTriangle, FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { Customer, CartItem, StoreSettings } from '../types';

interface WholesalePageProps {
  onNavigateToContact: () => void;
  onNavigateToProducts: () => void;
  selectedBaseId: string;
  setSelectedBaseId: (id: string) => void;
  calcQuantity: number;
  setCalcQuantity: (qty: number) => void;
  selectedServices: string[];
  setSelectedServices: React.Dispatch<React.SetStateAction<string[]>>;
  isSwatchModalOpen: boolean;
  setIsSwatchModalOpen: (open: boolean) => void;
  studioName: string;
  setStudioName: (name: string) => void;
  shippingAddress: string;
  setShippingAddress: (addr: string) => void;
  emailAddress: string;
  setEmailAddress: (email: string) => void;
  storefrontImages?: Record<string, string>;
  activeUser: Customer | null;
  onSubmitWholesaleLicense: (details: { 
    companyName: string; 
    companyNumber: string; 
    vatNumber?: string; 
    licenseUrl: string;
    draftItems?: CartItem[];
    shippingAddress?: string;
  }) => Promise<boolean>;
  onOpenAuth?: () => void;
  cartItems: CartItem[];
  storeSettings: StoreSettings;
}

// B2B Calculator Garment Bases
interface GarmentBase {
  id: string;
  name: string;
  weight: string;
  basePrice: number;
  description: string;
}

const GARMENT_BASES: GarmentBase[] = [
  { id: 'hoodie', name: 'HEAVYWEIGHT HOODIE', weight: '450GSM Fleece', basePrice: 24.00, description: 'Double-lined hood, front kangaroo pocket, with a comfortable drop-shoulder fit.' },
  { id: 'tee-classic', name: 'CLASSIC JERSEY TEE', weight: '280GSM Combed Cotton', basePrice: 12.00, description: 'Classic tight collar that won\'t stretch out, sewn with custom side-seams.' },
  { id: 'sweats', name: 'TERRY FLEECE SWEATPANTS', weight: '360GSM French Terry', basePrice: 18.00, description: 'Deep pockets with zippers, stretchy elastic cuffs, and hidden drawstrings.' },
  { id: 'tee-oversized', name: 'OVERSIZED BOX TEE', weight: '200GSM Fine Jersey', basePrice: 8.50, description: 'A wide, boxy drape, vintage-style neckline, and raw hem detailing.' }
];

// B2B Calculator Services
interface CustomService {
  id: string;
  name: string;
  pricePerUnit: number;
  description: string;
}

const CUSTOM_SERVICES: CustomService[] = [
  { id: 'dyeing', name: 'Custom Dyeing', pricePerUnit: 2.50, description: 'Custom dye baths matched to your exact color codes.' },
  { id: 'printing', name: 'Screen & Puff Printing', pricePerUnit: 3.00, description: 'High-quality plastisol prints or textured puff ink details.' },
  { id: 'embroidery', name: 'High-Density Embroidery', pricePerUnit: 4.00, description: 'Tight, multi-thread stitching for durable brand logos.' },
  { id: 'tags', name: 'Custom Brand Tags', pricePerUnit: 1.00, description: 'Satin-stitch labels sewn onto the neck or bottom hems.' },
  { id: 'distressing', name: 'Vintage Stone Washing', pricePerUnit: 3.50, description: 'Enzyme wash treatments for that soft, broken-in feel.' }
];

// Swatch Specification Database
interface SwatchOption {
  id: string;
  name: string;
  gsm: number;
  composition: string;
  weave: string;
  shrinkage: string;
  stretch: string;
}

const SWATCH_DATABASE: SwatchOption[] = [
  { id: 'fine-jersey', name: '200GSM Ring-Spun Cotton (Fine Jersey)', gsm: 200, composition: '100% Organic Cotton', weave: 'Fine Jersey Knit', shrinkage: '< 3.0%', stretch: '12% Natural' },
  { id: 'heavy-jersey', name: '280GSM Combed Organic Cotton (Jersey)', gsm: 280, composition: '100% Organic Cotton', weave: 'Heavy Jersey Knit', shrinkage: '< 2.0%', stretch: '8% Natural' },
  { id: 'french-terry', name: '360GSM French Terry (Heavy Loopback)', gsm: 360, composition: '100% Combed Cotton', weave: 'Heavy Loopback Weave', shrinkage: '< 2.5%', stretch: '10% Natural' },
  { id: 'cotton-fleece', name: '450GSM Organic loopback cotton fleece', gsm: 450, composition: '100% Organic Cotton', weave: 'Loopback Fleece Weave', shrinkage: '< 1.8%', stretch: '5% Natural' },
  { id: 'heavyweight-fleece', name: '500GSM Mercerized Heavyweight Fleece', gsm: 500, composition: '90% Cotton / 10% Poly', weave: 'Double-Face Brushed Fleece', shrinkage: '< 1.0%', stretch: '4% Natural' },
  { id: 'pantone-cards', name: 'Custom Pantone Dye Swatches', gsm: 0, composition: 'Reactive Dye Finish', weave: 'Pantone TCX Cotton Cards', shrinkage: 'N/A', stretch: 'N/A' }
];

const DEFAULT_PROCESS_STEPS = [
  {
    step: '01',
    title: 'Choose a Style',
    desc: 'Browse our blanks catalog to choose your styles, fits, and fabric weights.',
    image: '/images/steps/step-01-patterns.webp',
    caption: 'Pattern grading & sizing layout',
  },
  {
    step: '02',
    title: 'Add Custom Details',
    desc: 'Tell us how you want to customize them—whether that\'s custom dyeing, screen prints, puff prints, embroidery, or custom brand tags.',
    image: '/images/steps/step-02-customize.webp',
    caption: 'Screen printing & embellishment',
  },
  {
    step: '03',
    title: 'Get an Honest Quote',
    desc: 'We\'ll send you an exact wholesale quote based on your order size. The more you order, the more you save per piece.',
    image: '/images/steps/step-03-quote.webp',
    caption: 'Wholesale pricing & fabric swatches',
  },
  {
    step: '04',
    title: 'Review a Sample Piece',
    desc: 'Before we sew your full order, we will create a sample garment and mail it to you. We\'ll check the fit and wash it to verify zero shrinkage.',
    image: '/images/steps/step-04-sample.webp',
    caption: 'Quality inspection & fit check',
  },
  {
    step: '05',
    title: 'Box & Ship',
    desc: 'Once you approve the sample, we start production. We check every piece by hand, box them up safely, and ship them straight to you.',
    image: '/images/steps/step-05-shipping.webp',
    caption: 'Packed & ready to ship',
  },
];

const WHY_CHOOSE = [
  'Thick, heavyweight fabrics that feel incredibly premium.',
  'Pre-shrunk, boxy streetwear fits that look great on everyone.',
  'Double-stitched seams and clean finishes ready for retail.',
  'Made with certified organic and premium combed cotton.',
  'Tons of basic colors in stock and ready to ship right now.',
];

const BENEFITS = [
  {
    icon: <Calculator className="w-5 h-5 text-white" />,
    title: 'Fair Volume Discounts',
    desc: 'Our pricing drops as your order size increases.',
  },
  {
    icon: <FileSpreadsheet className="w-5 h-5 text-white" />,
    title: 'Free Design Checks',
    desc: 'We will review your sketches and size charts to make sure they compile perfectly.',
  },
  {
    icon: <PackageOpen className="w-5 h-5 text-white" />,
    title: 'Low Order Minimums',
    desc: 'Start your custom clothing line with an order of just 50 pieces.',
  },
];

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
        <span key={lIdx} className="block overflow-hidden py-1 whitespace-nowrap">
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
  const y = useTransform(scrollYProgress, [0, 1], [-60, 60]);
  const ySpring = useSpring(y, { damping: 30, stiffness: 100 });
  
  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden relative select-none">
      <motion.div
        initial={{ 
          opacity: 0,
          filter: 'blur(16px) grayscale(100%) contrast(125%)',
          scale: 1.12
        }}
        whileInView={{ 
          opacity: 1,
          filter: 'blur(0px) grayscale(100%) contrast(125%)',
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
          style={{ y: ySpring, scale: 1.2 }} // Scale slightly to hide y-translation edges
          className="w-full h-full object-cover grayscale contrast-125 brightness-95"
        />
      </motion.div>
    </div>
  );
}

const textFadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] as const } 
  }
};

export function WholesalePage({ 
  onNavigateToContact, 
  onNavigateToProducts,
  selectedBaseId,
  setSelectedBaseId,
  calcQuantity,
  setCalcQuantity,
  selectedServices,
  setSelectedServices,
  isSwatchModalOpen,
  setIsSwatchModalOpen,
  studioName,
  setStudioName,
  shippingAddress,
  setShippingAddress,
  emailAddress,
  setEmailAddress,
  storefrontImages,
  activeUser,
  onSubmitWholesaleLicense,
  onOpenAuth = () => {},
  cartItems,
  storeSettings
}: WholesalePageProps) {
  // Dynamic image overrides from admin panel
  const PROCESS_STEPS = useMemo(() => {
    return DEFAULT_PROCESS_STEPS.map((step, idx) => {
      const override = storefrontImages?.[`wholesale_${idx + 1}`];
      return override ? { ...step, image: override } : step;
    });
  }, [storefrontImages]);

  const totalCartQty = useMemo(() => (cartItems || []).reduce((sum, item) => sum + item.quantity, 0), [cartItems]);
  const isWholesaleDraftStaged = useMemo(() => {
    const limit = storeSettings?.wholesaleQuantityLimit || 50;
    return totalCartQty > limit;
  }, [totalCartQty, storeSettings]);

  // Modal & Form States
  const [swatchSubmitted, setSwatchSubmitted] = useState(false);
  const [selectedSwatches, setSelectedSwatches] = useState<string[]>([
    '360GSM French Terry (Heavy Loopback)',
    '280GSM Combed Organic Cotton (Jersey)'
  ]);

  // Wholesale License Submission States
  const [wholesaleCompanyName, setWholesaleCompanyName] = useState('');
  const [wholesaleCompanyNumber, setWholesaleCompanyNumber] = useState('');
  const [wholesaleVatNumber, setWholesaleVatNumber] = useState('');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [licenseUrl, setLicenseUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmittingLicense, setIsSubmittingLicense] = useState(false);
  const [b2bShippingAddress, setB2bShippingAddress] = useState(activeUser?.location || '');

  useEffect(() => {
    if (activeUser?.location && !b2bShippingAddress) {
      setB2bShippingAddress(activeUser.location);
    }
  }, [activeUser]);

  // Scroll-linked steps refs & state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  
  const { scrollYProgress } = useScroll({
    target: scrollContainerRef,
    offset: ["start start", "end end"]
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(4, Math.floor(latest * 5));
    setActiveStepIdx(idx);
  });

  const handleStepClick = (idx: number) => {
    if (window.innerWidth < 1024) {
      setActiveStepIdx(idx);
      return;
    }
    if (!scrollContainerRef.current) return;
    const rect = scrollContainerRef.current.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const containerTop = rect.top + scrollTop;
    const containerHeight = rect.height;
    const viewportHeight = window.innerHeight;
    const scrollableHeight = containerHeight - viewportHeight;
    // Aim for the middle of each step's scroll range
    const targetProgress = (idx / 5) + 0.1;
    window.scrollTo({
      top: containerTop + targetProgress * scrollableHeight,
      behavior: 'smooth'
    });
  };

  // Terminal/Console Simulation for Swatch Dispatch
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchLogs, setDispatchLogs] = useState<string[]>([]);
  const [dispatchStep, setDispatchStep] = useState(0);

  const terminalLogs = [
    'Verifying studio credentials...',
    'Allocating cotton samples from core archives...',
    'Reviewing textile batch logs for dye compatibility...',
    'Preparing physical swatches and finish spec cards...',
    'Registering DHL Express shipping manifest...',
    'Swatch binder package sealed and queued for pickup.'
  ];

  useEffect(() => {
    if (!isDispatching) return;
    
    if (dispatchStep < terminalLogs.length) {
      const timer = setTimeout(() => {
        setDispatchLogs(prev => [...prev, terminalLogs[dispatchStep]]);
        setDispatchStep(prev => prev + 1);
      }, 400);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        setSwatchSubmitted(true);
        setIsDispatching(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isDispatching, dispatchStep]);

  // Calculate pricing values
  const activeBase = GARMENT_BASES.find(b => b.id === selectedBaseId) || GARMENT_BASES[0];
  const baseCostPerUnit = activeBase.basePrice;
  
  const customizationsCostPerUnit = selectedServices.reduce((acc, serviceId) => {
    const service = CUSTOM_SERVICES.find(s => s.id === serviceId);
    return acc + (service ? service.pricePerUnit : 0);
  }, 0);

  const rawCostPerUnit = baseCostPerUnit + customizationsCostPerUnit;

  // Discount calculations
  let discountRate = 0;
  let tierLabel = 'BASE RATE';
  if (calcQuantity >= 1000) {
    discountRate = 0.35;
    tierLabel = 'TIER 4 (-35%)';
  } else if (calcQuantity >= 500) {
    discountRate = 0.25;
    tierLabel = 'TIER 3 (-25%)';
  } else if (calcQuantity >= 250) {
    discountRate = 0.15;
    tierLabel = 'TIER 2 (-15%)';
  } else if (calcQuantity >= 100) {
    discountRate = 0.10;
    tierLabel = 'TIER 1 (-10%)';
  } else if (calcQuantity >= 50) {
    discountRate = 0.00;
    tierLabel = 'TIER 0 (BASE)';
  } else {
    discountRate = 0.00;
    tierLabel = 'MOQ NOT MET';
  }

  const discountAmountPerUnit = rawCostPerUnit * discountRate;
  const finalCostPerUnit = rawCostPerUnit - discountAmountPerUnit;
  const subtotal = rawCostPerUnit * calcQuantity;
  const discountTotal = discountAmountPerUnit * calcQuantity;
  const finalInvoiceTotal = finalCostPerUnit * calcQuantity;
  const moqNotMet = calcQuantity < 50;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLicenseFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          setLicenseUrl(`https://qecfjauopwbtpcpyauvx.supabase.co/storage/v1/object/public/wholesale-licenses/${file.name}`);
          toast.success("Document uploaded successfully!", {
            description: `${file.name} is staged for review.`,
            style: { fontFamily: "'Outfit', sans-serif" }
          });
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  const handleWholesaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wholesaleCompanyName || !wholesaleCompanyNumber || !licenseUrl) {
      toast.error("Required fields missing", {
        description: "Company Name, CRN, and a license document are required.",
        style: { fontFamily: "'Outfit', sans-serif" }
      });
      return;
    }

    if (isWholesaleDraftStaged && !b2bShippingAddress.trim()) {
      toast.error("Shipping Address Required", {
        description: "Please specify your shipping address for staging your bulk B2B order.",
        style: { fontFamily: "'Outfit', sans-serif" }
      });
      return;
    }

    setIsSubmittingLicense(true);
    try {
      const success = await onSubmitWholesaleLicense({
        companyName: wholesaleCompanyName,
        companyNumber: wholesaleCompanyNumber,
        vatNumber: wholesaleVatNumber,
        licenseUrl,
        draftItems: isWholesaleDraftStaged ? cartItems : undefined,
        shippingAddress: isWholesaleDraftStaged ? b2bShippingAddress : undefined
      });

      if (success) {
        toast.success("Application Submitted!", {
          description: "Your UK trade account request has been logged and is pending review.",
          style: { fontFamily: "'Outfit', sans-serif" }
        });
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit trade application", { style: { fontFamily: "'Outfit', sans-serif" } });
    } finally {
      setIsSubmittingLicense(false);
    }
  };

  const handleToggleService = (serviceId: string) => {
    if (selectedServices.includes(serviceId)) {
      setSelectedServices(prev => prev.filter(id => id !== serviceId));
    } else {
      setSelectedServices(prev => [...prev, serviceId]);
    }
  };

  const handleToggleSwatch = (swatchName: string) => {
    if (selectedSwatches.includes(swatchName)) {
      setSelectedSwatches(prev => prev.filter(s => s !== swatchName));
    } else {
      setSelectedSwatches(prev => [...prev, swatchName]);
    }
  };

  const handleSwatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioName || !shippingAddress || !emailAddress) {
      toast.error('Required Fields Missing', {
        description: 'Brand studio, email, and address are required.',
      });
      return;
    }

    setDispatchLogs([]);
    setDispatchStep(0);
    setIsDispatching(true);
  };

  const handleCloseModal = () => {
    setIsSwatchModalOpen(false);
    setSwatchSubmitted(false);
    setIsDispatching(false);
    setStudioName('');
    setShippingAddress('');
    setEmailAddress('');
    setDispatchLogs([]);
    setDispatchStep(0);
  };

  // Pre-fill swatches from calculator selection when clicking lock estimate
  const handleLockEstimate = () => {
    if (moqNotMet) {
      toast.error('MOQ Requirement Not Met', {
        description: 'Wholesale runs require a minimum of 50 pieces per style.',
      });
      return;
    }
    
    const mappedSwatches: string[] = [];
    if (selectedBaseId === 'hoodie') {
      mappedSwatches.push('450GSM Organic loopback cotton fleece');
    } else if (selectedBaseId === 'tee-classic') {
      mappedSwatches.push('280GSM Combed Organic Cotton (Jersey)');
    } else if (selectedBaseId === 'sweats') {
      mappedSwatches.push('360GSM French Terry (Heavy Loopback)');
    } else if (selectedBaseId === 'tee-oversized') {
      mappedSwatches.push('200GSM Ring-Spun Cotton (Fine Jersey)');
    }
    
    if (selectedServices.includes('dyeing')) {
      mappedSwatches.push('Eco Dye Pantone Finishing Specimens');
    }

    if (mappedSwatches.length > 0) {
      setSelectedSwatches(mappedSwatches);
    }
    
    setIsSwatchModalOpen(true);
    toast.info('Estimate Loaded to Swatch Request', {
      description: 'Review textile specifications matching your configuration.',
    });
  };

  return (
    <div className="w-full relative selection:bg-[#0a0a0a] selection:text-[#fbfbfb] overflow-x-clip">

      {/* SECTION 1: HERO & ADVANTAGES (WHITE BACKGROUND) */}
      <section className="w-full bg-[#fbfbfb] text-[#0a0a0a] py-16 md:py-20 px-6 md:px-12 relative border-b border-zinc-200">
        <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-[#0a0a0a]/30 select-none">
          <span>TCA APPAREL // BLANKS DIVISION</span>
          <span>WHOLESALE PROGRAM 2026</span>
        </div>

        <div className="max-w-[1200px] mx-auto space-y-12 md:space-y-16 pt-8">
          
          {/* HEADER SECTION */}
          <div className="text-left space-y-4 pt-4">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#0a0a0a]/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
              // WHOLESALE BASICS
            </span>
            <StaggeredHeader 
              lines={["PREMIUM BASICS", "FOR YOUR BRAND"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-7xl md:text-8xl lg:text-9xl"
            />
            <p className="text-base text-[#0a0a0a]/60 max-w-3xl font-semibold leading-relaxed pt-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
              We make heavyweight organic cotton blanks for clothing brands. Whether you need blank garments to print on or want us to handle custom dyeing, tags, and washes, we've got you covered.
            </p>
          </div>

          {/* ADVANTAGES & PHOTO BANNER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-zinc-200 pt-10">
            <div className="lg:col-span-7 space-y-6 text-left">
              <h3 className="text-lg font-black uppercase tracking-widest" style={{ fontFamily: "'Outfit', sans-serif" }}>
                01 / WHY BRANDS LOVE US
              </h3>
              
              <div className="space-y-3">
                {WHY_CHOOSE.map((bullet, idx) => (
                  <div key={idx} className="flex items-start gap-4 p-4 border-b border-zinc-100 hover:bg-zinc-50/40 transition-all">
                    <CheckCircle2 className="w-5 h-5 text-black flex-shrink-0 mt-0.5" />
                    <span className="text-sm md:text-base text-[#0a0a0a]/80 font-medium leading-relaxed font-sans" style={{ fontFamily: "'Outfit', sans-serif" }}>{bullet}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={onNavigateToProducts}
                  className="bg-[#0a0a0a] text-[#fbfbfb] border border-black px-8 py-4 uppercase font-black tracking-widest text-xs hover:bg-[#fbfbfb] hover:text-[#0a0a0a] transition-all duration-300 shadow-sm"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Shop Blanks
                </button>
                <button 
                  onClick={() => setIsSwatchModalOpen(true)}
                  className="border border-zinc-300 text-[#0a0a0a] bg-white px-8 py-4 uppercase font-black tracking-widest text-xs hover:bg-[#0a0a0a] hover:text-[#fbfbfb] hover:border-black transition-all duration-300 shadow-sm"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Order Fabric Samples
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative border border-zinc-200 p-2 bg-white shadow-sm self-start">
              <div className="absolute top-4 left-4 z-20 bg-black text-white px-2 py-0.5 text-[8px] tracking-widest uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>
                STUDIO PORTFOLIO
              </div>
              <div className="aspect-[4/3] bg-zinc-50 overflow-hidden relative border border-zinc-100">
                <img 
                  src="/images/streetwear/streetwear-hero.webp" 
                  alt="TCA Wholesales studio" 
                  loading="eager"
                  className="absolute inset-0 w-full h-full object-cover grayscale contrast-[1.1] filter hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-[#0a0a0a]/5 mix-blend-color" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: WHOLESALE TRADE VERIFICATION */}
      <section className="w-full bg-[#0c0c0d] text-white py-24 px-4 sm:px-8 lg:px-16 relative border-b border-white/10 font-['Outfit']">
        <div className="max-w-[1440px] mx-auto space-y-16">
          
          {/* Brutalist Grid Layout: Split Pane Column Setup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border border-white/10 bg-black/20 shadow-2xl">
            
            {/* LEFT COLUMN: Premium B2B Brand Pitch Panel (5 Columns) */}
            <div className="lg:col-span-5 p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between space-y-12 text-left bg-black/45">
              {isWholesaleDraftStaged ? (
                <div className="space-y-8 flex-1 flex flex-col justify-between h-full">
                  <div className="space-y-6">
                    <div className="space-y-2 border-b border-white/10 pb-4">
                      <span className="text-[9px] uppercase tracking-[0.4em] font-extrabold text-emerald-400 block font-mono">
                        // ACTIVE SELECTION
                      </span>
                      <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-none" style={{ fontFamily: "'Anton', sans-serif" }}>
                        B2B BULK DRAFT SPECS
                      </h3>
                      <p className="text-[11px] text-white/40 leading-relaxed font-light mt-2 font-mono">
                        THESE ITEMS ARE STAGED FOR B2B ROUTING. SUBMIT THE LICENSE FORM TO SECURE A DRAFT INVOICE FOR ADMINISTRATOR REVIEW.
                      </p>
                    </div>

                    {/* Staged Items List */}
                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10">
                      {cartItems.map((item) => (
                        <div key={item.id} className="flex gap-4 items-center border border-white/5 bg-black/40 p-3 hover:border-emerald-500/20 transition-colors">
                          <div className="w-10 h-12 bg-black border border-white/10 flex-shrink-0 overflow-hidden">
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover grayscale contrast-110" />
                          </div>
                          <div className="flex-1 min-w-0 text-[10px] font-mono leading-tight">
                            <h4 className="font-extrabold text-white uppercase truncate">{item.name}</h4>
                            <p className="text-white/40 uppercase mt-1">SHADE: {item.color} / SIZE: {item.size}</p>
                            <div className="flex justify-between items-baseline mt-1.5">
                              <span className="text-emerald-400 font-bold">{item.quantity} UNITS</span>
                              <span className="text-white font-bold">{item.priceString} / EA</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pricing Ledgers and Staged Status */}
                  <div className="border-t border-white/10 pt-6 space-y-4 font-mono">
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between items-baseline text-white/50">
                        <span>VOLUME DRAFT QUANTITY:</span>
                        <span className="text-white font-extrabold text-sm">{totalCartQty} PIECES</span>
                      </div>
                      <div className="flex justify-between items-baseline text-white/50">
                        <span>EST. SUB-TOTAL:</span>
                        <span className="text-white font-extrabold text-sm">${cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString()} USD</span>
                      </div>
                      <div className="flex justify-between items-baseline text-white/50">
                        <span>TRADE SHIPPING:</span>
                        <span className="text-emerald-400 font-extrabold">EXEMPT / FREE</span>
                      </div>
                      <div className="flex justify-between items-baseline text-emerald-400 border-t border-dashed border-white/10 pt-3 mt-2 font-bold text-sm">
                        <span>TELEMETRY STATUS:</span>
                        <span className="animate-pulse flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          DRAFT_STAGED
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-8">
                    <div className="space-y-3">
                      <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-emerald-400 block font-mono">
                        // B2B VIP LOGISTICS MATRIX
                      </span>
                      <h3 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-white leading-[0.95]" style={{ fontFamily: "'Anton', sans-serif", letterSpacing: '0.01em' }}>
                        WHOLESALE TRADE VERIFICATION
                      </h3>
                      <p className="text-[12px] text-white/50 leading-relaxed font-light mt-6 max-w-md">
                        To keep things fair for our retail partners, wholesale prices are strictly reserved for registered fashion brands, distributors, and boutiques. Verify your business to unlock deep volume discounts.
                      </p>
                    </div>

                    {/* Cyberpunk Grid List of Benefits - Upgraded to individual Grid Cells */}
                    <div className="space-y-4 pt-4">
                      <span className="text-[9px] text-white/30 font-bold uppercase font-mono tracking-[0.25em] block">
                        // ACCOUNT PRIVILEGES
                      </span>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="border border-white/5 bg-black/60 p-5 space-y-2 relative group hover:border-emerald-500/20 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono text-emerald-400">// LOGISTICS.01</span>
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                          </div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-white">LOW ORDER MINIMUMS</h4>
                          <p className="text-[10px] text-white/40 leading-normal font-light">Scale brand operations with low 50-piece runs.</p>
                        </div>

                        <div className="border border-white/5 bg-black/60 p-5 space-y-2 relative group hover:border-emerald-500/20 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono text-emerald-400">// PRICING.02</span>
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                          </div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-white">40% OFF TARIFF</h4>
                          <p className="text-[10px] text-white/40 leading-normal font-light">Direct wholesale price breaks off retail specs.</p>
                        </div>

                        <div className="border border-white/5 bg-black/60 p-5 space-y-2 relative group hover:border-emerald-500/20 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono text-emerald-400">// SYSTEM.03</span>
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                          </div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-white">CDN IMAGE MAPPING</h4>
                          <p className="text-[10px] text-white/40 leading-normal font-light">Instant WebP compression & Supabase cloud hosting.</p>
                        </div>

                        <div className="border border-white/5 bg-black/60 p-5 space-y-2 relative group hover:border-emerald-500/20 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono text-emerald-400">// TAX.04</span>
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                          </div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-white">EXEMPT B2B BILLING</h4>
                          <p className="text-[10px] text-white/40 leading-normal font-light">VAT-exempt system processing for UK fashion lines.</p>
                        </div>
                      </div>

                      <div className="border border-white/5 bg-black/60 p-5 space-y-2 relative group hover:border-emerald-500/20 transition-all duration-300 w-full text-left">
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-mono text-emerald-400">// TEXTILES.05</span>
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                        </div>
                        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-white">PANTONE DYE FORMULATIONS</h4>
                        <p className="text-[10px] text-white/40 leading-normal font-light">Custom industrial reactive dye baths matched perfectly to your physical color decks.</p>
                      </div>
                    </div>
                  </div>

                  {/* Monochrome streetwear blank apparel thumbnail grid - Upgraded spacing & hover */}
                  <div className="relative border border-white/10 aspect-[16/9] overflow-hidden grayscale contrast-125 brightness-75 hover:brightness-100 transition-all duration-700 group shadow-lg">
                    <img 
                      src="/images/steps/step-03-quote.webp" 
                      alt="TCA Apparel Blank Specs" 
                      loading="lazy"
                      className="w-full h-full object-cover scale-105 group-hover:scale-100 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-300" />
                    <div className="absolute bottom-4 left-4 flex flex-col gap-0.5">
                      <span className="text-[8px] font-mono text-emerald-400 tracking-widest">// PRODUCTION SPECIMEN</span>
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white">SPEC: 450GSM FLEECE BINDER</span>
                    </div>
                  </div>
                </>
              )}
            </div>
 
            {/* RIGHT COLUMN: Redesigned Brutalist B2B Verification Form (7 Columns) */}
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-black/10">
              {!activeUser ? (
                <div className="bg-[#0c0c0d]/60 border border-white/10 p-10 md:p-16 text-center space-y-8 shadow-2xl relative select-none max-w-xl mx-auto w-full">
                  <div className="w-16 h-16 border border-white/10 rounded-full flex items-center justify-center mx-auto bg-black/40 shadow-inner">
                    <ShieldCheck className="w-8 h-8 text-white/30" />
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-sm font-extrabold uppercase tracking-[0.25em] text-white">Sign In Required</h4>
                    <p className="text-[11px] text-white/40 max-w-sm mx-auto leading-relaxed">
                      Please sign in or create an account to submit your business verification and unlock wholesale B2B discounts.
                    </p>
                  </div>
                  <button 
                    onClick={onOpenAuth}
                    className="bg-white text-black hover:bg-transparent hover:text-white border border-white transition-all py-4 px-10 uppercase font-black tracking-widest text-[9px] shadow-lg cursor-pointer font-mono"
                  >
                    Sign In / Register Account
                  </button>
                </div>
              ) : (
                <div className="w-full relative overflow-hidden">
                  
                  {/* Application Form (wholesaleStatus === 'none' || undefined) */}
                  {(activeUser.wholesaleStatus === 'none' || !activeUser.wholesaleStatus) && (
                    <form onSubmit={handleWholesaleSubmit} className="space-y-8">
                      <div className="border-b border-white/10 pb-5">
                        <span className="text-[9px] text-emerald-400 font-mono tracking-[0.25em] uppercase block">
                          // STEP 01 // SUBMIT BUSINESS DETAILS
                        </span>
                        <h4 className="text-xl font-extrabold uppercase text-white mt-1.5" style={{ fontFamily: "'Anton', sans-serif", letterSpacing: '0.02em' }}>Business Identity Details</h4>
                      </div>
 
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold font-mono block">COMPANY NAME *</label>
                          <input 
                            type="text" 
                            required
                            value={wholesaleCompanyName}
                            onChange={(e) => setWholesaleCompanyName(e.target.value)}
                            placeholder="E.G. ACME CLOTHING LTD"
                            className="w-full bg-[#0c0c0d] border border-white/10 hover:border-white/30 focus:border-emerald-400 focus:bg-black focus:outline-none p-5 text-sm text-white placeholder:text-white/20 transition-all font-mono uppercase tracking-wider rounded-none"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold font-mono block">COMPANIES HOUSE (CRN) *</label>
                          <input 
                            type="text" 
                            required
                            value={wholesaleCompanyNumber}
                            onChange={(e) => setWholesaleCompanyNumber(e.target.value)}
                            placeholder="E.G. 08123456"
                            className="w-full bg-[#0c0c0d] border border-white/10 hover:border-white/30 focus:border-emerald-400 focus:bg-black focus:outline-none p-5 text-sm text-white placeholder:text-white/20 transition-all font-mono uppercase tracking-wider rounded-none"
                          />
                        </div>
                      </div>
 
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold font-mono block">UK VAT REGISTRATION NUMBER (OPTIONAL)</label>
                        <input 
                          type="text" 
                          value={wholesaleVatNumber}
                          onChange={(e) => setWholesaleVatNumber(e.target.value)}
                          placeholder="E.G. GB123456789"
                          className="w-full bg-[#0c0c0d] border border-white/10 hover:border-white/30 focus:border-emerald-400 focus:bg-black focus:outline-none p-5 text-sm text-white placeholder:text-white/20 transition-all font-mono uppercase tracking-wider rounded-none"
                        />
                      </div>

                      {isWholesaleDraftStaged && (
                        <div className="space-y-2 animate-fade-in">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-emerald-400 font-bold font-mono block">SHIPPING ADDRESS FOR B2B STAGED DRAFT ORDER *</label>
                          <input 
                            type="text" 
                            required
                            value={b2bShippingAddress}
                            onChange={(e) => setB2bShippingAddress(e.target.value)}
                            placeholder="E.G. 100 BROADWAY, NEW YORK, NY 10005, UNITED STATES"
                            className="w-full bg-[#0c0c0d] border border-emerald-500/20 hover:border-emerald-400 focus:border-emerald-400 focus:bg-black focus:outline-none p-5 text-sm text-white placeholder:text-white/20 transition-all font-mono uppercase tracking-wider rounded-none"
                          />
                        </div>
                      )}
 
                      {/* DOCUMENT UPLOAD DROPZONE */}
                      <div className="space-y-3">
                        <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold font-mono block">UPLOAD WHOLESALE LICENSE OR BUSINESS PROOF *</label>
                        
                        <div className="border border-dashed border-white/15 hover:border-emerald-400 hover:bg-white/[0.02] transition-all duration-300 rounded-none p-12 bg-black/40 text-center relative cursor-pointer group">
                          <input 
                            type="file" 
                            required
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={handleFileChange}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                          <div className="space-y-4">
                            <div className="w-14 h-14 border border-white/10 rounded-full flex items-center justify-center mx-auto bg-[#0a0a0b] group-hover:scale-105 group-hover:border-emerald-400 transition-all duration-300 shadow-inner">
                              <Upload className="w-5 h-5 text-white/40 group-hover:text-emerald-400 transition-colors" />
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-sm font-semibold text-white/80">Click to upload document file or drag & drop</p>
                              <p className="text-[9px] text-white/30 font-mono uppercase tracking-[0.15em]">SUPPORTED FORMATS: PDF, PNG, JPG (MAX 10MB)</p>
                            </div>
                          </div>
                        </div>
 
                        {isUploading && (
                          <div className="bg-black border border-white/10 p-5 space-y-3 font-mono text-[10px] shadow-lg">
                            <div className="flex justify-between items-center text-white/50">
                              <span>Uploading B2B document manifest...</span>
                              <span className="font-bold text-emerald-400">{uploadProgress}%</span>
                            </div>
                            <div className="w-full bg-zinc-900 h-[4px] rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                            </div>
                          </div>
                        )}
 
                        {licenseFile && !isUploading && (
                          <div className="bg-emerald-950/20 border border-emerald-500/30 p-5 flex items-center gap-4 font-mono text-[10px] text-emerald-300 shadow-lg">
                            <div className="w-10 h-10 border border-emerald-500/20 bg-emerald-950/40 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <p className="font-semibold truncate text-[12px] uppercase tracking-wide text-white">{licenseFile.name}</p>
                              <p className="text-[9px] text-emerald-400/50 font-light mt-0.5">SIZE: {Math.round(licenseFile.size / 1024)} KB</p>
                            </div>
                          </div>
                        )}
                      </div>
 
                      <button
                        type="submit"
                        disabled={isSubmittingLicense || isUploading || !licenseUrl}
                        className={`w-full py-4.5 uppercase font-black tracking-[0.3em] text-[11px] text-center font-mono border transition-all duration-300 ${
                          isSubmittingLicense || isUploading || !licenseUrl
                            ? 'bg-white/5 text-white/20 border-white/5 cursor-not-allowed'
                            : 'bg-emerald-400 text-black hover:bg-black hover:text-emerald-400 border-emerald-400 shadow-sm active:scale-[0.99] cursor-pointer hover:shadow-[0_0_20px_rgba(52,211,153,0.25)]'
                        }`}
                      >
                        {isSubmittingLicense ? 'Submitting Details...' : 'Submit B2B Verification'}
                      </button>
                    </form>
                  )}
 
                  {/* Status Pending */}
                  {activeUser.wholesaleStatus === 'pending' && (
                    <div className="space-y-8">
                      <div className="border-b border-white/10 pb-5">
                        <span className="text-[9px] text-amber-400 font-mono tracking-[0.25em] uppercase block">
                          // B2B REGISTRY SYSTEM
                        </span>
                        <h4 className="text-xl font-extrabold uppercase text-white mt-1.5 animate-pulse" style={{ fontFamily: "'Anton', sans-serif" }}>Verification Pending</h4>
                      </div>

                      <div className="flex items-start gap-4 p-5 sm:p-6 bg-amber-950/20 border border-amber-500/30 text-amber-200 rounded-none shadow-lg">
                        <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5 animate-pulse" />
                        <div className="space-y-1.5 text-left">
                          <h4 className="text-xs font-bold uppercase tracking-[0.15em] leading-tight font-mono text-amber-400">// APPLICATION UNDER AUDIT</h4>
                          <p className="text-[11px] text-white/70 leading-relaxed font-sans mt-1.5">
                            We got your wholesale application! Our verification team is auditing your Companies House details and uploaded documents. We'll update your wholesale status shortly.
                          </p>
                        </div>
                      </div>
 
                      <div className="border border-white/10 p-6 sm:p-8 bg-black/40 font-mono text-xs space-y-6 text-left shadow-2xl">
                        <span className="text-[9px] text-white/30 font-bold uppercase block tracking-widest">// SUBMITTED DETAILS REGISTRY</span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8 text-[11px] text-white/80">
                          <div className="space-y-1">
                            <span className="text-[8px] text-white/30 block font-bold tracking-wider">COMPANY NAME</span>
                            <span className="uppercase font-semibold tracking-wide block text-white">{activeUser.companyName}</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[8px] text-white/30 block font-bold tracking-wider">CRN NUMBER</span>
                            <span className="font-semibold tracking-wide block text-white">{activeUser.companyNumber}</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[8px] text-white/30 block font-bold tracking-wider">VAT NUMBER</span>
                            <span className="uppercase font-semibold tracking-wide block text-white">{activeUser.vatNumber || 'NOT PROVIDED'}</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[8px] text-white/30 block font-bold tracking-wider">APPLICATION STATUS</span>
                            <span className="font-extrabold uppercase text-amber-400 flex items-center gap-1.5 mt-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                              Pending Audit
                            </span>
                          </div>
                        </div>
                        
                        {activeUser.wholesaleLicenseUrl && (
                          <div className="border-t border-white/5 pt-5 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-white/30" />
                            <a 
                              href={activeUser.wholesaleLicenseUrl} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-[9px] text-emerald-400 hover:text-emerald-300 hover:underline font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                            >
                              View uploaded document <ArrowRight className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
 
                  {/* Status Approved */}
                  {activeUser.wholesaleStatus === 'approved' && (
                    <div className="space-y-8">
                      <div className="border-b border-white/10 pb-5">
                        <span className="text-[9px] text-emerald-400 font-mono tracking-[0.25em] uppercase block">
                          // B2B REGISTRY SYSTEM
                        </span>
                        <h4 className="text-xl font-extrabold uppercase text-white mt-1.5" style={{ fontFamily: "'Anton', sans-serif" }}>VIP PARTNER ACTIVE</h4>
                      </div>

                      <div className="flex items-start gap-4 p-5 sm:p-6 bg-emerald-950/20 border border-emerald-500/30 text-emerald-200 rounded-none shadow-lg animate-fade-in">
                        <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1 text-left">
                          <h4 className="text-xs font-bold uppercase tracking-[0.15em] leading-tight font-mono text-emerald-400">// PARTNER PIPELINE ACTIVE</h4>
                          <p className="text-[11px] text-white/70 leading-relaxed font-sans mt-1.5">
                            Congratulations! Your wholesale account has been verified. Your custom discount rate is active storefront-wide.
                          </p>
                        </div>
                      </div>
 
                      <div className="border border-white/10 p-6 sm:p-8 bg-black/40 font-mono text-xs space-y-6 text-left shadow-2xl relative overflow-hidden">
                        <span className="text-[9px] text-white/30 font-bold uppercase block tracking-widest">// ACTIVE B2B VIP PROFILE</span>
                        
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                          <div className="space-y-2">
                            <h4 className="text-base font-extrabold uppercase text-white tracking-wide leading-tight">{activeUser.companyName}</h4>
                            <p className="text-[9px] text-white/30 uppercase mt-1 tracking-widest">
                              Verified Status: VIP Partner // CRN: {activeUser.companyNumber}
                            </p>
                          </div>
                          
                          <div className="bg-emerald-400 text-black p-5 text-center flex-shrink-0 w-full sm:w-auto font-mono hover:scale-105 transition-transform duration-300 shadow-[0_0_30px_rgba(52,211,153,0.15)]">
                            <span className="text-[8px] block tracking-widest font-black uppercase">YOUR DISCOUNT RATE</span>
                            <span className="text-3xl font-black tracking-tight mt-0.5 block">{activeUser.wholesaleDiscount || 0}% OFF</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
 
                  {/* Status Rejected */}
                  {activeUser.wholesaleStatus === 'rejected' && (
                    <div className="space-y-8 text-left">
                      <div className="border-b border-white/10 pb-5">
                        <span className="text-[9px] text-red-500 font-mono tracking-[0.25em] uppercase block">
                          // B2B REGISTRY SYSTEM
                        </span>
                        <h4 className="text-xl font-extrabold uppercase text-white mt-1.5" style={{ fontFamily: "'Anton', sans-serif" }}>Verification Declined</h4>
                      </div>

                      <div className="flex items-start gap-4 p-5 sm:p-6 bg-red-950/20 border border-red-500/30 text-red-200 rounded-none shadow-lg">
                        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-bold uppercase tracking-[0.15em] leading-tight font-mono text-red-400">// VERIFICATION DECLINED</h4>
                          <p className="text-[11px] text-white/70 leading-relaxed font-sans mt-1.5">
                            Unfortunately, our audit team was unable to verify your Companies House registry details or credentials. Please check your information or resubmit a clearer business license / document.
                          </p>
                        </div>
                      </div>
 
                      <button
                        onClick={() => {
                          // Reset states for resubmission
                          setWholesaleCompanyName(activeUser.companyName || '');
                          setWholesaleCompanyNumber(activeUser.companyNumber || '');
                          setWholesaleVatNumber(activeUser.vatNumber || '');
                          setLicenseFile(null);
                          setLicenseUrl('');
                          onSubmitWholesaleLicense({
                            companyName: '',
                            companyNumber: '',
                            vatNumber: '',
                            licenseUrl: '',
                          }); // resets to none on server
                        }}
                        className="w-full bg-white text-black hover:bg-transparent hover:text-white border border-white transition-all py-4 uppercase font-black tracking-widest text-[10px] font-mono shadow-md cursor-pointer text-center"
                      >
                        Resubmit B2B Details
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
 
          </div>
        </div>
      </section>

      {/* SECTION 2: BULK ORDER CALCULATOR (BLACK BACKGROUND) */}
      <section className="w-full bg-[#0a0a0a] text-white py-16 md:py-20 px-6 md:px-12 relative">
        <div className="max-w-[1200px] mx-auto space-y-10">
          <div className="text-left space-y-2">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-white/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
              // ORDER ESTIMATOR
            </span>
            <StaggeredHeader 
              lines={["ORDER ESTIMATOR"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-7xl md:text-8xl lg:text-9xl"
            />
            <p className="text-sm text-white/60 font-semibold max-w-xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Pick a style and toggle custom details below to see how much your wholesale order would cost.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* CALCULATOR CONTROLS (DARK INTERFACE) */}
            <div className="lg:col-span-7 bg-[#121212] border border-zinc-800 p-6 md:p-8 space-y-8 flex flex-col justify-between text-left shadow-lg">
              <div className="space-y-6">
                
                {/* 1. SELECT BASE STYLE */}
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-widest font-black block text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    01 // PICK A STYLE
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {GARMENT_BASES.map((garment) => {
                      const isSelected = garment.id === selectedBaseId;
                      return (
                        <button
                           key={garment.id}
                           type="button"
                           onClick={() => setSelectedBaseId(garment.id)}
                           className={`p-4 border text-left transition-all relative ${
                             isSelected 
                               ? 'border-white bg-white text-black shadow-md' 
                               : 'border-zinc-800 hover:border-zinc-600 text-white/70 bg-zinc-950'
                           }`}
                        >
                          <div className="text-sm font-black tracking-wider uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>{garment.name}</div>
                          <div className="text-[10px] mt-1 text-zinc-400" style={{ fontFamily: "'Outfit', sans-serif" }}>{garment.weight}</div>
                          <div className={`text-sm font-bold mt-3 ${isSelected ? 'text-black' : 'text-white'}`} style={{ fontFamily: "'Outfit', sans-serif" }}>
                            ${garment.basePrice.toFixed(2)} <span className="text-[9px] font-normal opacity-60">/ unit</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-white/50 mt-1" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    Description: {activeBase.description}
                  </p>
                </div>

                {/* 2. SPECIFY QUANTITY */}
                <div className="space-y-3 pt-4 border-t border-zinc-800">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest font-black block text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      02 // HOW MANY DO YOU NEED?
                    </label>
                    <div className="flex items-center gap-2 border border-zinc-800 px-3 py-1 text-sm font-bold bg-zinc-950" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      Quantity:
                      <input 
                        type="number" 
                        min="1"
                        max="5000"
                        value={calcQuantity}
                        onChange={(e) => setCalcQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                        className="w-16 bg-transparent text-right outline-none text-white font-black"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 py-2">
                    <input 
                      type="range"
                      min="10"
                      max="1500"
                      step="10"
                      value={calcQuantity}
                      onChange={(e) => setCalcQuantity(parseInt(e.target.value))}
                      className="w-full h-[2px] bg-zinc-800 appearance-none outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white"
                    />
                  </div>

                  {/* Quantity presets */}
                  <div className="flex flex-wrap gap-2 pt-1" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    {[50, 100, 250, 500, 1000].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setCalcQuantity(qty)}
                        className={`px-3 py-1 text-[11px] border transition-all ${
                          calcQuantity === qty 
                            ? 'bg-white text-black border-white font-bold' 
                            : 'border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900 text-white/50'
                        }`}
                      >
                        {qty} items {qty === 50 ? '(Minimum)' : qty === 1000 ? '(Tier 4)' : ''}
                      </button>
                    ))}
                  </div>

                  {moqNotMet ? (
                    <div className="bg-red-950/20 border border-red-800 text-red-300 p-3 text-xs font-semibold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      Our wholesale minimum is 50 pieces per style.
                    </div>
                  ) : (
                    <div className="bg-zinc-900/50 border border-zinc-800 text-zinc-300 p-2.5 text-[10px] flex items-center gap-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      <CheckCircle2 className="w-3.5 h-3.5 text-white flex-shrink-0" />
                      <span>Great! This meets our minimum order threshold ({tierLabel})</span>
                    </div>
                  )}
                </div>

                {/* 3. ADD EMBELLISHMENT SERVICES */}
                <div className="space-y-3 pt-4 border-t border-zinc-800">
                  <label className="text-[10px] uppercase tracking-widest font-black block text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    03 // ADD CUSTOM DETAILS
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {CUSTOM_SERVICES.map((service) => {
                      const isChecked = selectedServices.includes(service.id);
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => handleToggleService(service.id)}
                          className={`p-3 border text-left transition-all flex items-start gap-3 ${
                            isChecked 
                              ? 'bg-white border-white text-black shadow-md' 
                              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-white/70'
                          }`}
                        >
                          <input 
                            type="checkbox" 
                            checked={isChecked} 
                            readOnly 
                            className="mt-0.5 h-4 w-4 accent-white pointer-events-none" 
                          />
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>{service.name}</div>
                            <div className={`text-xs mt-1 ${isChecked ? 'text-black/60' : 'text-white/40'}`} style={{ fontFamily: "'Outfit', sans-serif" }}>
                              +${service.pricePerUnit.toFixed(2)} per item
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

              <div className="pt-6 border-t border-zinc-800 mt-6 text-[10px] text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Estimates exclude shipping and customs fees. Prices are valid for 30 days.
              </div>
            </div>

            {/* BREAKDOWN INVOICE LEDGER (LUXURY CONTRAST WHITE RECEIPT) */}
            <div className="lg:col-span-5 bg-[#fafaf9] text-[#0a0a0a] border border-zinc-200 p-6 md:p-8 flex flex-col justify-between text-left shadow-lg font-mono self-stretch">
              <div className="space-y-6">
                <div className="flex justify-between items-center border-b border-zinc-200 pb-4">
                  <div>
                    <h4 className="text-xs font-black tracking-widest uppercase">YOUR ESTIMATE</h4>
                    <span className="text-[10px] text-black/50 block mt-0.5">TCA Blanks Wholesale Estimate</span>
                  </div>
                </div>

                <div className="space-y-4 text-xs md:text-sm">
                  {/* Line Item: Base garment */}
                  <div className="flex justify-between items-start">
                    <span className="text-black/60 max-w-[220px]">
                      {activeBase.name}<br/>
                      <span className="text-[10px] text-black/40">{activeBase.weight}</span>
                    </span>
                    <span className="text-black/80 font-bold">
                      {calcQuantity} x ${baseCostPerUnit.toFixed(2)}
                    </span>
                  </div>

                  {/* Line Item: Customizations */}
                  {selectedServices.map((serviceId) => {
                    const service = CUSTOM_SERVICES.find(s => s.id === serviceId);
                    if (!service) return null;
                    return (
                      <div key={serviceId} className="flex justify-between items-start text-xs text-black/70">
                        <span className="text-black/50 flex items-center gap-1">
                          + {service.name}
                        </span>
                        <span className="text-black/80 font-semibold">
                          {calcQuantity} x ${service.pricePerUnit.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}

                  <div className="h-[1px] bg-zinc-200 my-4" />

                  {/* Pricing calculations */}
                  <div className="flex justify-between text-black/60">
                    <span>PRICE PER PIECE</span>
                    <span>${rawCostPerUnit.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-black/60">
                    <span>QUANTITY DISCOUNT</span>
                    <span>-{(discountRate * 100).toFixed(0)}%</span>
                  </div>

                  <div className="flex justify-between font-bold text-black border-t border-zinc-200 pt-3 mt-1 text-sm md:text-base">
                    <span>FINAL PRICE PER UNIT</span>
                    <span className="text-black">${finalCostPerUnit.toFixed(2)} / unit</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6 pt-6 border-t border-zinc-200 mt-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-[11px] text-black/40">
                    <span>ESTIMATED SUBTOTAL</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-black/40">
                    <span>QUANTITY DISCOUNT</span>
                    <span>-${discountTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2">
                    <span className="text-[10px] font-black text-black/50">ESTIMATED TOTAL</span>
                    <span className="text-3xl font-black tracking-tight text-black">${finalInvoiceTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLockEstimate}
                  disabled={moqNotMet}
                  className={`w-full py-4 uppercase font-black tracking-widest text-xs font-mono transition-all duration-300 text-center flex items-center justify-center gap-2 ${
                    moqNotMet 
                      ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed border border-zinc-300' 
                      : 'bg-black text-white hover:bg-zinc-800 border border-black shadow-sm active:scale-[0.98]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Lock in Estimate & Order Samples
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>      {/* SECTION 3: HOW WE WORK (INTERACTIVE STEP SLIDER - SCROLL-LINKED) */}
      <div ref={scrollContainerRef} className="relative h-auto lg:h-[200vh] bg-[#fbfbfb] py-12 lg:py-0">
        <div className="relative lg:sticky top-0 lg:top-[72px] h-auto lg:h-[calc(100vh-72px)] w-full flex items-center overflow-visible lg:overflow-hidden border-b border-zinc-200">
          <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-[#0a0a0a]/30 select-none font-mono">
            <span>TCA PRODUCTION PIPELINE</span>
            <span>STAGE // {activeStepIdx + 1} OF 5</span>
          </div>

          <div className="max-w-[1600px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center px-4 md:px-8 pt-10 lg:pt-0">
            
            {/* Left: Dynamic Image Viewer */}
            <div className="lg:col-span-7 bg-zinc-100 border border-zinc-200 aspect-[16/10] lg:aspect-auto h-[35vh] sm:h-[45vh] lg:h-[68vh] relative overflow-hidden group">
              <AnimatePresence mode="wait">
                <motion.img 
                  key={activeStepIdx}
                  src={PROCESS_STEPS[activeStepIdx].image}
                  alt={PROCESS_STEPS[activeStepIdx].caption}
                  initial={{ opacity: 0, filter: 'blur(8px)', scale: 1.03 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{ opacity: 0, filter: 'blur(8px)', scale: 1.03 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover grayscale contrast-125 brightness-95"
                />
              </AnimatePresence>
              <div className="absolute bottom-4 left-4 z-20 bg-black/70 backdrop-blur-sm text-white px-3 py-1 text-[9px] font-mono tracking-widest uppercase">
                {PROCESS_STEPS[activeStepIdx].caption}
              </div>
            </div>

            {/* Right: Step Selectors & Content */}
            <div className="lg:col-span-5 flex flex-col justify-start py-2 text-left space-y-5 lg:pl-4">
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-zinc-400 block font-mono">
                  // How We Work
                </span>
                <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight font-sans">
                  Production Steps
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 max-w-xl">
                  Scroll down to view our production timeline, or click any step below.
                </p>
              </div>

              {/* Flex Container for Steps and Progress Bar */}
              <div className="flex gap-4 items-stretch">
                {/* Steps List */}
                <div className="space-y-1.5 flex-1">
                  {PROCESS_STEPS.map((step, idx) => {
                    const isActive = activeStepIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleStepClick(idx)}
                        className={`w-full p-3 border text-left flex items-start gap-4 transition-all duration-300 relative ${
                          isActive 
                            ? 'border-black bg-black text-white shadow-md' 
                            : 'border-zinc-200 hover:border-zinc-400 text-zinc-655 bg-white'
                        }`}
                      >
                        <span className={`font-mono text-xs font-bold ${isActive ? 'text-white' : 'text-zinc-400'}`}>
                          {step.step}
                        </span>
                        <div className="space-y-0.5">
                          <h4 className="text-xs font-extrabold uppercase tracking-wide leading-tight">
                            {step.title}
                          </h4>
                          <AnimatePresence initial={false}>
                            {isActive && (
                              <motion.p 
                                initial={{ height: 0, opacity: 0, marginTop: 0 }}
                                animate={{ height: "auto", opacity: 0.85, marginTop: 4 }}
                                exit={{ height: 0, opacity: 0, marginTop: 0 }}
                                transition={{ duration: 0.25, ease: "easeInOut" }}
                                className="text-[11px] font-normal leading-relaxed overflow-hidden font-sans text-neutral-200"
                              >
                                {step.desc}
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Vertical Progress Bar */}
                <div className="w-[3px] bg-zinc-200 relative rounded-full self-stretch overflow-hidden flex-shrink-0 hidden sm:block">
                  <motion.div 
                    className="w-full bg-black origin-top h-full"
                    style={{ scaleY: scrollYProgress }}
                  />
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* SECTION 4: PARTNER ADVANTAGES (BLACK BACKGROUND) */}
      <section className="w-full bg-[#0a0a0a] text-white py-16 md:py-20 px-6 md:px-12 relative">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 text-left items-start">
          <div className="lg:col-span-7 space-y-8">
            <StaggeredHeader 
              lines={["WHY WORK", "WITH US"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-7xl md:text-8xl lg:text-9xl"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {BENEFITS.map((benefit, idx) => (
                <div key={idx} className="bg-zinc-900/50 border border-zinc-800 p-6 space-y-4 hover:shadow-md transition-shadow">
                  <div className="p-3 bg-zinc-950 w-fit border border-zinc-800">
                    {benefit.icon}
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-widest font-mono text-white">
                    {benefit.title}
                  </h4>
                  <p className="text-[11px] text-white/60 leading-relaxed font-mono">
                    {benefit.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white text-black p-8 space-y-6 border border-zinc-200 shadow-lg text-left font-mono">
            <h4 className="text-xs font-black uppercase tracking-widest text-black flex items-center gap-2">
              <Activity className="w-4 h-4 text-black" />
              CUSTOM ORDERS
            </h4>
            <p className="text-xs text-black/60 leading-relaxed">
              While you can buy standard blanks directly from our store, our real strength is helping you make custom clothes from your own sketches and tech packs.
            </p>
            <div className="border-l-2 border-black pl-4 text-xs italic text-black font-bold">
              “Need something special or a different quantity? We love custom projects. Just ask!”
            </div>
            
            <button 
              onClick={onNavigateToContact}
              className="w-full bg-black text-white hover:bg-zinc-800 py-4 uppercase font-black tracking-[0.15em] text-[10px] transition-colors border border-black"
            >
              Get in Touch About a Custom Order
            </button>
          </div>
        </div>
      </section>

      {/* SWATCH REQUEST OVERLAY MODAL */}
      <AnimatePresence>
        {isSwatchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="bg-[#fbfbfb] text-black border border-zinc-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto relative selection:bg-black selection:text-[#fbfbfb] shadow-lg"
            >
              <button 
                onClick={handleCloseModal}
                className="absolute top-4 right-4 p-2 hover:bg-black/5 transition-colors border border-zinc-200"
              >
                <X className="w-5 h-5 text-black" />
              </button>

              <div className="p-8 space-y-6 text-left">
                <div className="space-y-1">
                  <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-[#0a0a0a]/40 block font-mono">
                    // FABRIC SAMPLES
                  </span>
                  <h3 className="text-2xl font-black uppercase tracking-wider font-mono flex items-center gap-2">
                    <Layers className="w-5 h-5 text-black" />
                    Fabric Sample Binder
                  </h3>
                </div>

                {isDispatching ? (
                  <div className="bg-white border border-zinc-200 p-6 font-mono text-xs space-y-4 min-h-[300px] flex flex-col justify-between text-left">
                    <div className="space-y-4">
                      <div className="border-b border-zinc-100 pb-3 flex justify-between items-center text-[10px] text-black/50">
                        <span>Processing Sample Binder Order</span>
                        <span>WAITING...</span>
                      </div>
                      
                      <div className="w-full bg-zinc-100 h-[2px] overflow-hidden relative mt-2">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(dispatchStep / terminalLogs.length) * 100}%` }}
                          className="h-full bg-black"
                          transition={{ duration: 0.3 }}
                        />
                      </div>

                      <div className="space-y-2 pt-2 text-[10px] text-zinc-500">
                        {dispatchLogs.map((log, idx) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <span className="w-1.5 h-1.5 bg-black rounded-full" />
                            <span>{log}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-[10px] text-black/40">
                      <span>STATUS: PACKAGING FABRIC SAMPLES</span>
                      <span className="font-bold">IN PROCESS</span>
                    </div>
                  </div>
                ) : swatchSubmitted ? (
                  <div className="py-12 text-center space-y-6 flex flex-col items-center justify-center">
                    <CheckCircle2 className="w-16 h-16 text-black animate-bounce" />
                    <div className="space-y-3">
                      <h4 className="text-base font-black uppercase tracking-widest font-mono">
                        WE RECEIVED YOUR REQUEST!
                      </h4>
                      <p className="text-xs text-[#0a0a0a]/70 max-w-md leading-relaxed font-mono">
                        Your fabric samples have been registered! We're packing up your swatches (heavyweight cotton, fleece, jersey, and color samples) and shipping them out to you.
                      </p>
                      <div className="bg-black/5 p-4 text-[10px] border border-zinc-200 font-mono text-black/75 uppercase tracking-wide max-w-md mx-auto">
                        Sample fee is credited back: The $15 sample fee will be deducted from your very first bulk order!
                      </div>
                    </div>
                    <button
                      onClick={handleCloseModal}
                      className="bg-black text-white hover:bg-zinc-800 transition-colors py-4 px-8 uppercase font-black tracking-widest text-[10px] font-mono shadow-sm"
                    >
                      Back to Wholesale
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSwatchSubmit} className="space-y-6">
                    <p className="text-xs text-[#0a0a0a]/60 leading-relaxed font-mono">
                      Order our premium fabric sample binder to feel all of our fabric weights, see our stitch quality, and check out color options.
                    </p>

                    <div className="space-y-3">
                      <label className="text-[10px] uppercase tracking-widest font-black text-[#0a0a0a]/50 block font-mono">
                        01 // CHOOSE YOUR SWATCHES
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SWATCH_DATABASE.map((opt) => {
                          const isSelected = selectedSwatches.includes(opt.name);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleToggleSwatch(opt.name)}
                              className={`p-3 border text-left transition-all flex flex-col justify-between min-h-[90px] ${
                                isSelected 
                                  ? 'bg-zinc-50 border-black text-black shadow-sm' 
                                  : 'border-zinc-200 hover:border-zinc-400 text-black/60 bg-white'
                              }`}
                            >
                              <div>
                                <span className="text-[9px] font-black uppercase tracking-wider block leading-snug">{opt.name}</span>
                                {opt.gsm > 0 && (
                                  <span className={`text-[8px] font-mono block mt-1 ${isSelected ? 'text-black/50' : 'text-black/40'}`}>
                                    Fabric: {opt.composition}
                                  </span>
                                )}
                              </div>
                              
                              {opt.gsm > 0 ? (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-2 border-t border-zinc-100 pt-1 text-[8px] font-mono">
                                  <div>SHRINKAGE: {opt.shrinkage}</div>
                                  <div>STRETCH: {opt.stretch}</div>
                                </div>
                              ) : (
                                <span className={`text-[8px] font-mono ${isSelected ? 'text-black/50' : 'text-black/40'}`}>Eco Colors</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-zinc-100">
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold text-[#0a0a0a]/40 block font-mono">
                          02 // YOUR BRAND OR LABEL NAME *
                        </label>
                        <input
                          type="text"
                          required
                          value={studioName}
                          onChange={(e) => setStudioName(e.target.value)}
                          placeholder="Your brand name"
                          className="w-full bg-transparent border-b border-zinc-200 focus:border-black p-3 focus:outline-none transition-all text-xs font-mono uppercase tracking-wider text-black"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold text-[#0a0a0a]/40 block font-mono">
                          03 // EMAIL ADDRESS *
                        </label>
                        <input
                          type="email"
                          required
                          value={emailAddress}
                          onChange={(e) => setEmailAddress(e.target.value)}
                          placeholder="Your email"
                          className="w-full bg-transparent border-b border-zinc-200 focus:border-black p-3 focus:outline-none transition-all text-xs font-mono uppercase tracking-wider text-black"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold text-[#0a0a0a]/40 block font-mono">
                          04 // SHIPPING ADDRESS *
                        </label>
                        <textarea
                          required
                          value={shippingAddress}
                          onChange={(e) => setShippingAddress(e.target.value)}
                          rows={3}
                          placeholder="Your full shipping address"
                          className="w-full bg-transparent border-b border-zinc-200 focus:border-black p-3 focus:outline-none transition-all text-xs font-mono uppercase tracking-wider text-black leading-relaxed"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#0a0a0a] text-[#fbfbfb] hover:bg-zinc-800 transition-colors py-4 uppercase font-black tracking-[0.25em] text-[10px] text-center font-mono border border-black shadow-sm"
                    >
                      ORDER SAMPLE BINDER ($15.00)
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
