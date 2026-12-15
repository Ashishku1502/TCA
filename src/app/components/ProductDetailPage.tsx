import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  Search, 
  Heart, 
  Plus, 
  Minus, 
  ArrowUpRight, 
  Star, 
  Percent, 
  Package, 
  Truck, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Share2, 
  Check,
  CheckCircle2,
  X,
  Zap,
  ShieldCheck,
  RotateCcw,
  Eye,
  Clock,
  ChevronDown,
  Flame,
  Sparkles,
  BadgeCheck,
  Droplets,
  Wind,
  ThermometerSun,
  Shirt,
  Scissors,
  Layers,
  ShoppingBag
} from 'lucide-react';
import { toast } from 'sonner';
import { trackPageview } from '../utils/analytics';
import { CatalogProduct, CartItem, WishlistItem } from '../types';
import { supabase } from '../lib/supabase';
import { CATALOG_PRODUCTS } from '../data/products';
import { Magnetic } from './Magnetic';
import { optimizeImageUrl } from '../utils/imageOptimizer';

interface ProductDetailPageProps {
  product: CatalogProduct;
  onBack: () => void;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onToggleWishlist: (productId: string) => void;
  wishlistItems: WishlistItem[];
  cartCount: number;
  onOpenCart: () => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onViewDetails: (product: CatalogProduct) => void;
  products?: CatalogProduct[];
  onNavigateToContact?: () => void;
  onExpressBuy?: (item: Omit<CartItem, 'id'>) => void;
}

interface Review {
  id: string;
  name: string;
  date: string;
  rating: number;
  comment: string;
  images: string[];
}

export function ProductDetailPage({
  product,
  onBack,
  onAddToCart,
  onToggleWishlist,
  wishlistItems,
  cartCount,
  onOpenCart,
  wishlistCount,
  onOpenWishlist,
  onOpenSearch,
  onViewDetails,
  products = CATALOG_PRODUCTS,
  onNavigateToContact,
  onExpressBuy,
}: ProductDetailPageProps) {
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('48');
  const [quantity, setQuantity] = useState(2); // Default to recommended Double Pack (Qty 2)
  const [isAdding, setIsAdding] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [hoveredRecId, setHoveredRecId] = useState<string | null>(null);
  const [activeHighlight, setActiveHighlight] = useState(0);
  const [purchaseMode, setPurchaseMode] = useState<'sample' | 'bulk'>('sample');
  const [isSubscription, setIsSubscription] = useState(false);
  const [compareList, setCompareList] = useState<string[]>([]);

  useEffect(() => {
    const handleCompareUpdate = () => {
      try {
        const compareStr = localStorage.getItem('tca_compare_products');
        setCompareList(compareStr ? JSON.parse(compareStr) : []);
      } catch (e) {}
    };
    handleCompareUpdate();
    window.addEventListener('tcaCompareProductsUpdated', handleCompareUpdate);
    return () => window.removeEventListener('tcaCompareProductsUpdated', handleCompareUpdate);
  }, []);

  const isInCompare = compareList.includes(product.id);

  // CRO State
  const [selectedPackage, setSelectedPackage] = useState<'single' | 'double' | 'triple' | 'custom'>('double');
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0, active: false });
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [viewerCount] = useState(() => Math.floor(Math.random() * 18) + 5);
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showUsageInstructions, setShowUsageInstructions] = useState(false);
  const [isEditingQty, setIsEditingQty] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Dynamic SEO and Structured Data injection
  useEffect(() => {
    if (!product) return;

    // Track recently viewed products in localStorage
    try {
      const viewedStr = localStorage.getItem('tca_recently_viewed');
      let viewed: string[] = viewedStr ? JSON.parse(viewedStr) : [];
      viewed = viewed.filter(id => id !== product.id);
      viewed.unshift(product.id);
      viewed = viewed.slice(0, 8); // Keep last 8 items
      localStorage.setItem('tca_recently_viewed', JSON.stringify(viewed));
      window.dispatchEvent(new Event('tcaRecentlyViewedUpdated'));
    } catch (e) {
      console.warn('Failed to save recently viewed product:', e);
    }

    // 1. Dynamic SEO Title
    const originalTitle = document.title;
    document.title = `${product.name} - Heavyweight Streetwear Blank | The Clothing Agency`;

    // 2. Dynamic Meta Description
    let metaDesc = document.querySelector('meta[name="description"]');
    const descContent = `${product.description || ''} Engineered with premium organic cotton, certified OEKO-TEX construction, and under 1.5% shrinkage bounds. Shop sample kits now.`;
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    const originalMetaDesc = metaDesc.getAttribute('content');
    metaDesc.setAttribute('content', descContent.substring(0, 160));

    // 3. Dynamic Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    const canonicalUrl = `${window.location.origin}/products?id=${product.id}`;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    const originalCanonical = canonical.getAttribute('href');
    canonical.setAttribute('href', canonicalUrl);

    // Track Pageview
    trackPageview(`/products?id=${product.id}`, `${product.name} - Heavyweight Streetwear Blank | The Clothing Agency`);

    // 4. Product Structured Data Schema (JSON-LD)
    let jsonLdScript = document.getElementById('jsonld-product') as HTMLScriptElement;
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.type = 'application/ld+json';
      jsonLdScript.id = 'jsonld-product';
      document.head.appendChild(jsonLdScript);
    }

    const price = product.salePrice || product.price;
    const schema = {
      "@context": "https://schema.org/",
      "@type": "Product",
      "name": product.name,
      "image": [product.image, ...(product.images || [])],
      "description": product.description,
      "sku": product.id,
      "mpn": product.id,
      "brand": {
        "@type": "Brand",
        "name": "The Clothing Agency"
      },
      "offers": {
        "@type": "Offer",
        "url": canonicalUrl,
        "priceCurrency": "USD",
        "price": price,
        "priceValidUntil": "2027-12-31",
        "itemCondition": "https://schema.org/NewCondition",
        "availability": (product.stock ?? 10) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "seller": {
          "@type": "Organization",
          "name": "The Clothing Agency"
        }
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": product.rating || "4.8",
        "reviewCount": "89"
      }
    };
    jsonLdScript.text = JSON.stringify(schema);

    // 5. FAQ Structured Data Schema
    let faqLdScript = document.getElementById('jsonld-product-faq') as HTMLScriptElement;
    if (!faqLdScript) {
      faqLdScript = document.createElement('script');
      faqLdScript.type = 'application/ld+json';
      faqLdScript.id = 'jsonld-product-faq';
      document.head.appendChild(faqLdScript);
    }
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is the shrinkage tolerance of this garment?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "All TCA blanks undergo pre-shrink industrial laundering cycles to guarantee shrinkage bounds remain strictly under 1.5%."
          }
        },
        {
          "@type": "Question",
          "name": "What custom dyeing and print methods are supported?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "TCA blanks are knit with 100% organic cotton, ready for custom screenprinting, discharge printing, reactive garment dyeing, and embroidery."
          }
        }
      ]
    };
    faqLdScript.text = JSON.stringify(faqSchema);

    // Cleanup
    return () => {
      document.title = originalTitle;
      if (metaDesc) {
        if (originalMetaDesc) {
          metaDesc.setAttribute('content', originalMetaDesc);
        } else {
          metaDesc.remove();
        }
      }
      if (canonical) {
        if (originalCanonical) {
          canonical.setAttribute('href', originalCanonical);
        } else {
          canonical.remove();
        }
      }
      if (jsonLdScript) jsonLdScript.remove();
      if (faqLdScript) faqLdScript.remove();
    };
  }, [product]);

  // Dynamic Pricing, Anchoring & Bundle calculations
  const currencySymbol = useMemo(() => {
    return product.priceString.trim().startsWith('₹') ? '₹' : '$';
  }, [product.priceString]);

  const originalUnitPrice = useMemo(() => {
    return Math.round(product.price * 1.5);
  }, [product.price]);

  const calculatedUnitPrice = useMemo(() => {
    let basePrice = product.price;
    if (purchaseMode === 'bulk') {
      const discount = quantity >= 200 ? 0.5 : quantity >= 100 ? 0.4 : 0.3;
      basePrice = Math.round(product.price * (1 - discount));
    } else {
      const discount = quantity === 2 ? 0.1 : quantity >= 3 ? 0.2 : 0;
      basePrice = Math.round(product.price * (1 - discount));
    }
    if (isSubscription) {
      basePrice = Math.round(basePrice * 0.9);
    }
    return basePrice;
  }, [product.price, purchaseMode, quantity, isSubscription]);

  const totalOriginalPrice = originalUnitPrice * quantity;
  const totalPrice = calculatedUnitPrice * quantity;
  const totalSavings = totalOriginalPrice - totalPrice;
  const percentOff = totalOriginalPrice > 0 ? Math.round((totalSavings / totalOriginalPrice) * 100) : 0;

  // Sizing Blueprint calculations (Flat measurements)
  const dimensions = useMemo(() => {
    // Default fallback values
    const sizeMap: Record<string, { shoulder: number; chest: number; length: number }> = {
      '46': { shoulder: 54, chest: 58, length: 68 },
      '48': { shoulder: 56, chest: 60, length: 70 },
      '50': { shoulder: 58, chest: 62, length: 72 },
      '52': { shoulder: 60, chest: 64, length: 74 }
    };
    const defaultVal = sizeMap[selectedSize] || sizeMap['48'];

    if (!product.sizeChart || !product.sizeChart.headers || !product.sizeChart.rows) {
      return defaultVal;
    }

    try {
      const headers = product.sizeChart.headers.map(h => h.toUpperCase());
      const rows = product.sizeChart.rows;

      // Find the size column
      let sizeColIdx = headers.findIndex(h => h.includes('SIZE') || h.includes('EU') || h.includes('US'));
      if (sizeColIdx === -1) sizeColIdx = 0;

      // Find row matching selectedSize
      const row = rows.find(r => r[sizeColIdx] === selectedSize);
      if (!row) return defaultVal;

      // Find indices for SHOULDER, CHEST, LENGTH
      const shoulderIdx = headers.findIndex(h => h.includes('SHOULDER') || h.includes('SH'));
      const chestIdx = headers.findIndex(h => h.includes('CHEST') || h.includes('CH'));
      const lengthIdx = headers.findIndex(h => h.includes('LENGTH') || h.includes('LEN'));

      const shoulder = shoulderIdx !== -1 ? (parseInt(row[shoulderIdx]) || defaultVal.shoulder) : defaultVal.shoulder;
      const chest = chestIdx !== -1 ? (parseInt(row[chestIdx]) || defaultVal.chest) : defaultVal.chest;
      const length = lengthIdx !== -1 ? (parseInt(row[lengthIdx]) || defaultVal.length) : defaultVal.length;

      return { shoulder, chest, length };
    } catch (err) {
      console.warn('Failed parsing sizeChart dimensions:', err);
      return defaultVal;
    }
  }, [product, selectedSize]);

  // Recommended size state
  const [recommendedSize, setRecommendedSize] = useState<string | null>(() => {
    return localStorage.getItem('tca_recommended_size');
  });

  useEffect(() => {
    const handleSizeUpdate = () => {
      setRecommendedSize(localStorage.getItem('tca_recommended_size'));
    };
    window.addEventListener('tcaSizeUpdated', handleSizeUpdate);
    return () => window.removeEventListener('tcaSizeUpdated', handleSizeUpdate);
  }, []);

  // Compute all available images for the carousel dynamically
  const colors = product.colors || [
    { name: 'Core Black', hex: '#0f0f10', image: product.image },
    { name: 'Distressed Grey', hex: '#374151', image: product.altImage },
  ];

  const carouselImages = useMemo(() => {
    const imagesList = [
      product.image,
      product.altImage,
      ...(product.images || []),
      ...(product.colors?.map((c) => c.image).filter(Boolean) || [])
    ];
    // De-duplicate images to ensure index calculations are correct
    return [...new Set(imagesList)].filter(Boolean) as string[];
  }, [product]);

  // Initialize selected color and size when product changes
  useEffect(() => {
    if (product) {
      const defaultColor = product.colors?.[0]?.name || 'Standard';
      setSelectedColor(defaultColor);
      setSelectedSize(recommendedSize || '48');
      setSelectedPackage('double');
      setQuantity(2);
      setActiveSlide(0);
    }
  }, [product, recommendedSize]);

  useEffect(() => {
    if (purchaseMode === 'bulk') {
      setQuantity(50);
    } else {
      setSelectedPackage('double');
      setQuantity(2);
    }
  }, [purchaseMode]);

  // Synchronize quantity with selectedPackage
  useEffect(() => {
    if (purchaseMode === 'sample') {
      if (quantity === 1) {
        setSelectedPackage('single');
      } else if (quantity === 2) {
        setSelectedPackage('double');
      } else if (quantity === 3) {
        setSelectedPackage('triple');
      } else {
        setSelectedPackage('custom');
      }
    }
  }, [quantity, purchaseMode]);

  // Sticky CTA observer — show when main CTA scrolls out of viewport
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyCta(!entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Delivery countdown timer (time until 5pm today or next business day)
  useEffect(() => {
    const calcCountdown = () => {
      const now = new Date();
      const cutoff = new Date();
      cutoff.setHours(17, 0, 0, 0); // 5 PM cutoff
      if (now >= cutoff) {
        // Next day — add 24h minus elapsed
        cutoff.setDate(cutoff.getDate() + 1);
      }
      const diff = cutoff.getTime() - now.getTime();
      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setCountdown({ hours, minutes, seconds });
    };
    calcCountdown();
    const interval = setInterval(calcCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // Touch swipe handlers for carousel
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx < 0) handleNextSlide();
      else handlePrevSlide();
    }
    setTouchStart(null);
  }, [touchStart]);

  // Zoom handlers (desktop)
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y, active: true });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setZoomPos({ x: 0, y: 0, active: false });
  }, []);

  const isFavorited = wishlistItems.some((item) => item.id === product.id);
  const sizes = product.sizes || ['46', '48', '50', '52'];
  const specs = product.specs || [
    'Handcrafted construction details',
    'Heavyweight premium fabric selection',
    'Custom tailored relaxed fit geometry',
  ];

  // Category-specific default benefits
  const defaultBenefits = useMemo(() => {
    const map: Record<string, { icon: React.ReactNode; text: string }[]> = {
      outerwear: [
        { icon: <ShieldCheck size={16} />, text: 'Weather-resistant construction' },
        { icon: <ThermometerSun size={16} />, text: 'Thermal retention technology' },
        { icon: <Layers size={16} />, text: 'Multi-season versatility' },
        { icon: <Sparkles size={16} />, text: 'Statement architectural silhouette' },
      ],
      tops: [
        { icon: <Shirt size={16} />, text: 'Print-ready seamless surface' },
        { icon: <Droplets size={16} />, text: 'Wash-resistant shape retention' },
        { icon: <Layers size={16} />, text: 'Versatile layering foundation' },
        { icon: <Scissors size={16} />, text: 'Reinforced neck-rib durability' },
      ],
      utility: [
        { icon: <Wind size={16} />, text: 'Articulated mobility geometry' },
        { icon: <ShieldCheck size={16} />, text: 'Reinforced stress-point stitching' },
        { icon: <Package size={16} />, text: 'Modular pocket storage system' },
        { icon: <Sparkles size={16} />, text: 'All-day comfort engineering' },
      ],
    };
    return map[product.category] || map.tops;
  }, [product.category]);

  // Category-specific default FAQs
  const productFaqs = useMemo(() => {
    if (product.faqs && product.faqs.length > 0) return product.faqs;
    return [
      { question: 'What is the fabric weight and composition?', answer: `This garment is constructed with premium heavyweight fabric. ${specs[0] || 'Heavyweight construction'} ensures lasting structure through repeated wear and industrial wash cycles.` },
      { question: 'How does this fit?', answer: 'We recommend ordering your standard size for the intended relaxed streetwear silhouette. Refer to the sizing matrix above for exact measurements. Each garment undergoes pre-shrink treatment.' },
      { question: 'Can I customize this item for my brand?', answer: 'Absolutely. All TCA blanks are designed as a seamless canvas for custom dye programs, screen printing, embroidery, and woven neck labeling. Contact us for bulk customization options.' },
      { question: "What's the return policy?", answer: 'We offer a 30-day satisfaction guarantee on all sample orders. If the fabric drape, weight, or construction doesn\'t meet your expectations, return for a full refund.' },
    ];
  }, [product.faqs, specs]);

  // Default usage/care instructions
  const usageInstructions = useMemo(() => {
    if (product.usageInstructions && product.usageInstructions.length > 0) return product.usageInstructions;
    return [
      'Machine wash cold with similar colors inside out.',
      'Do not bleach or use harsh chemical detergents.',
      'Tumble dry low or hang dry for best shape retention.',
      'Iron on low heat if needed — avoid direct contact with prints.',
      'Store folded in a cool, dry place away from direct sunlight.',
    ];
  }, [product.usageInstructions]);



  const activeColorObject = colors.find((c) => c.name === selectedColor) || colors[0];

  // Sync color shade change with active carousel slide
  const handleColorSelect = (colorName: string, colorImage: string) => {
    setSelectedColor(colorName);
    const imgIndex = carouselImages.indexOf(colorImage);
    if (imgIndex !== -1) {
      setActiveSlide(imgIndex);
    }
  };

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev === 0 ? carouselImages.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev === carouselImages.length - 1 ? 0 : prev + 1));
  };

  const handleAddToCartClick = () => {
    setIsAdding(true);
    setTimeout(() => {
      setIsAdding(false);
      onAddToCart({
        productId: product.id,
        name: product.name,
        price: calculatedUnitPrice,
        priceString: `${currencySymbol}${calculatedUnitPrice} USD`,
        color: selectedColor,
        size: selectedSize,
        quantity,
        image: activeColorObject.image || product.image,
        is_subscription: isSubscription,
        subscription_interval: isSubscription ? '30_days' : undefined,
      });
      toast.success(`Added ${quantity} x ${product.name} to bag.`, {
        description: `Shade: ${selectedColor} / Size: ${selectedSize}${isSubscription ? ' (Recurring Subscription)' : ''}`,
      });
    }, 1200);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard', {
      description: 'You can now share this architectural piece with others.',
    });
  };

  // Filter recommendations (other items)
  const recommendations = products.filter((p) => p.id !== product.id).slice(0, 3);

  /* ─────────────────────── REVIEWS STATE & SYSTEM ─────────────────────── */
  const [reviewList, setReviewList] = useState<Review[]>([
    {
      id: 'r-1',
      name: 'Alexander Stewart',
      date: '13 Oct 2024',
      rating: 5,
      comment: "Nextgen's dedication to sustainability and ethical practices resonates strongly with today's consumers, positioning the brand as a responsible choice in the fashion world. Goddamnit, this item is comfortable and genuinely warm af.",
      images: [
        'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200',
        'https://images.unsplash.com/photo-1620799139587-2159d7296275?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200',
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      ]
    },
    {
      id: 'r-2',
      name: 'Simson Wili',
      date: '04 Oct 2024',
      rating: 5,
      comment: "Very quick and easy! Great service, packaging is absolutely elite. The wool and cotton composition sits perfectly and creates a gorgeous architectural silhouette.",
      images: [
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200',
        'https://images.unsplash.com/photo-1548883354-7622d03aca27?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      ]
    },
    {
      id: 'r-3',
      name: 'J. Rodriguez',
      date: '28 Sep 2024',
      rating: 4,
      comment: "Outstanding geometric drape. Perfect addition to the functional wardrobe. Fits exactly true to sizing specs, though would love an overlay pocket option.",
      images: [
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200'
      ]
    }
  ]);

  // Review Form States
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formRating, setFormRating] = useState<number>(5);
  const [formDrape, setFormDrape] = useState<'fitted' | 'intended' | 'oversized'>('intended');
  const [formComment, setFormComment] = useState('');
  const [formImages, setFormImages] = useState('');

  // Dynamic summary ratings calculations
  const totalCount = reviewList.length;
  
  const avgRating = useMemo(() => {
    if (reviewList.length === 0) return '0.0';
    const sum = reviewList.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviewList.length).toFixed(1);
  }, [reviewList]);

  const starDistribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviewList.forEach((r) => {
      const star = r.rating as 1 | 2 | 3 | 4 | 5;
      if (counts[star] !== undefined) {
        counts[star]++;
      }
    });
    return counts;
  }, [reviewList]);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formComment.trim()) {
      toast.error('Observation fields incomplete', {
        description: 'Name and comment description parameters are required.'
      });
      return;
    }

    const imageList = formImages.trim() ? [formImages.trim()] : [];

    const newReview: Review = {
      id: `r-${Date.now()}`,
      name: formName,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
      rating: formRating,
      comment: `${formComment} [Silhouette Fit: ${formDrape.toUpperCase()}]`,
      images: imageList
    };

    setReviewList((prev) => [newReview, ...prev]);

    // Reset Form
    setFormName('');
    setFormRating(5);
    setFormDrape('intended');
    setFormComment('');
    setFormImages('');
    setShowReviewForm(false);

    toast.success('FACTORY FEEDBACK INGESTED', {
      description: 'Your report has been successfully written to the register.'
    });
  };

  return (
    <div className="w-full min-h-screen bg-[#f8f8f6] font-['Inter'] relative selection:bg-[#0f0f10] selection:text-[#f8f8f6]">
      
      {/* SECTION 1: WHITE BACKGROUND - HEADER, BREADCRUMBS, HERO SHOWCASE & PURCHASE */}
      <section className="w-full bg-[#f8f8f6] text-[#0f0f10] pb-20 relative z-10 border-b border-[#0f0f10]/10">

        {/* GLOBAL HEADER OFFSET SPACE */}
        <div className="h-6" />

        {/* BREADCRUMBS BAR */}
        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 py-5 flex items-center justify-between text-xs uppercase tracking-widest text-[#0f0f10]/40 font-semibold border-b border-[#0f0f10]/10 relative z-10">
          <div className="flex items-center gap-2">
            <button onClick={onBack} className="hover:text-[#0f0f10] transition-colors flex items-center gap-1.5 font-mono">
              <ArrowLeft size={13} /> Back
            </button>
            <span>/</span>
            <span>Register</span>
            <span>/</span>
            <span className="text-[#0f0f10] font-bold">{product.name}</span>
          </div>
          <button 
            onClick={handleShare}
            className="flex items-center gap-2 hover:text-[#0f0f10] transition-colors font-mono"
            title="Share item"
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>

        {/* HERO SHOWCASE CONTAINER */}
        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 pt-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* CAROUSEL (7 Cols) */}
            <div className="md:col-span-7 md:sticky md:top-28 self-start flex flex-col gap-4 relative">
              <div 
                ref={carouselRef}
                className="relative w-full aspect-[4/5] md:h-[75vh] bg-[#fcfcfb] overflow-hidden border border-[#0f0f10]/10 rounded-none group/carousel select-none cursor-crosshair"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                
                {/* Slide Image with Zoom */}
                <div className="w-full h-full relative overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.img 
                      key={activeSlide}
                      src={optimizeImageUrl(carouselImages[activeSlide], 800)} 
                      alt={`${product.name} slide view ${activeSlide + 1}`}
                      initial={{ opacity: 0, filter: 'blur(10px)', scale: 1.03 }}
                      animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                      exit={{ opacity: 0, filter: 'blur(10px)', scale: 0.98 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-[400ms] hidden md:block"
                      style={zoomPos.active ? {
                        transform: 'scale(2.5)',
                        transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                      } : {}}
                    />
                  </AnimatePresence>
                  {/* Mobile image (no zoom effect) */}
                  <AnimatePresence mode="wait">
                    <motion.img 
                      key={`mobile-${activeSlide}`}
                      src={optimizeImageUrl(carouselImages[activeSlide], 800)} 
                      alt={`${product.name} slide view ${activeSlide + 1}`}
                      initial={{ opacity: 0, filter: 'blur(10px)', scale: 1.03 }}
                      animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                      exit={{ opacity: 0, filter: 'blur(10px)', scale: 0.98 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      decoding="async"
                      className="w-full h-full object-cover md:hidden"
                    />
                  </AnimatePresence>
                </div>

                {/* Progress Dash Segments */}
                <div className="absolute top-0 left-0 right-0 h-1.5 flex gap-1 px-1 py-[2px] bg-black/5 z-10">
                  {carouselImages.map((_, idx) => (
                    <div 
                      key={idx}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-full flex-grow cursor-pointer transition-all duration-500 ${activeSlide === idx ? 'bg-[#0f0f10]' : 'bg-[#0f0f10]/15 hover:bg-[#0f0f10]/40'}`}
                    />
                  ))}
                </div>

                {/* Chevrons */}
                <button 
                  onClick={handlePrevSlide}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/70 backdrop-blur-sm hover:bg-white text-[#0f0f10] border border-[#0f0f10]/5 flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 shadow-sm z-10"
                  aria-label="Previous slide"
                >
                  <ChevronLeft size={22} strokeWidth={1.5} />
                </button>

                <button 
                  onClick={handleNextSlide}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/70 backdrop-blur-sm hover:bg-white text-[#0f0f10] border border-[#0f0f10]/5 flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 shadow-sm z-10"
                  aria-label="Next slide"
                >
                  <ChevronRight size={22} strokeWidth={1.5} />
                </button>

                {/* Category Overlay */}
                <div 
                  className="absolute top-6 left-6 bg-white/90 backdrop-blur-md px-5 py-2 border border-[#0f0f10]/10 text-[9px] uppercase tracking-[0.25em] font-extrabold text-[#0f0f10] shadow-sm z-10"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  {product.category}
                </div>

                {/* Popular Item Badge */}
                {(product.scarcityMarkup || (product.stock !== undefined && product.stock < 15)) && (
                  <div className="absolute top-6 right-6 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-1.5 text-[9px] uppercase tracking-[0.2em] font-extrabold shadow-lg z-10 flex items-center gap-1.5 rounded-full animate-pulse">
                    <Flame size={12} className="fill-current" />
                    Popular
                  </div>
                )}

                {/* Overlay Thumbnails */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2.5 p-2 bg-white/70 backdrop-blur-md border border-[#0f0f10]/5 max-w-[90%] overflow-x-auto shadow-lg z-10">
                  {carouselImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlide(idx)}
                      className={`w-12 h-14 flex-shrink-0 border transition-all duration-300 relative ${activeSlide === idx ? 'border-[#0f0f10] scale-105 shadow-sm' : 'border-[#0f0f10]/10 hover:border-[#0f0f10]/40'}`}
                    >
                      <img src={optimizeImageUrl(img, 300)} alt={`${product.name} thumbnail ${idx + 1}`} className="w-full h-full object-cover" decoding="async" />
                    </button>
                  ))}
                </div>

              </div>
            </div>

            {/* SELECTIONS & CARD (5 Cols) */}
            <div className="md:col-span-5 space-y-10 text-left">
              
              {/* Heading */}
              <div className="space-y-4">
                {/* Trending & FOMO Tag */}
                <div className="flex items-center gap-2">
                  <span className="bg-red-500 text-white text-[9px] uppercase tracking-[0.2em] font-extrabold px-3 py-1 flex items-center gap-1 rounded font-mono animate-pulse">
                    <Flame size={11} className="fill-current animate-bounce" />
                    Trending Specimen
                  </span>
                  <span className="text-[9px] font-mono font-bold text-red-500 uppercase tracking-wider">
                    [ 2,481 items secured this week ]
                  </span>
                </div>

                <div className="flex justify-between items-start gap-4">
                  <h2 
                    className="text-3xl sm:text-4xl md:text-6xl uppercase tracking-[0.02em] font-extrabold text-[#0f0f10] leading-[1.05]"
                    style={{ fontFamily: "'Anton', sans-serif" }}
                  >
                    {product.name}
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        let nextList = [...compareList];
                        if (isInCompare) {
                          nextList = nextList.filter(id => id !== product.id);
                          toast.info('Removed from comparison');
                        } else {
                          if (nextList.length >= 3) {
                            toast.error('Compare limit reached', { description: 'You can compare up to 3 products.' });
                            return;
                          }
                          nextList.push(product.id);
                          toast.success('Added to comparison', { description: 'Open the comparison sheet to see side-by-side specs.' });
                        }
                        localStorage.setItem('tca_compare_products', JSON.stringify(nextList));
                        window.dispatchEvent(new Event('tcaCompareProductsUpdated'));
                      }}
                      className={`w-12 h-12 flex-shrink-0 border flex justify-center items-center transition-all duration-300 rounded-full ${
                        isInCompare 
                          ? 'bg-black border-black text-white' 
                          : 'border-[#0f0f10]/15 hover:border-[#0f0f10] text-[#0f0f10]/40 hover:text-[#0f0f10]'
                      }`}
                      title="Compare specs side-by-side"
                    >
                      <ArrowUpRight size={18} className={isInCompare ? 'rotate-45' : ''} />
                    </button>
                    <button
                      onClick={() => onToggleWishlist(product.id)}
                      className={`w-12 h-12 flex-shrink-0 border flex justify-center items-center transition-all duration-300 rounded-full ${
                        isFavorited 
                          ? 'bg-red-50 border-red-500 text-red-500' 
                          : 'border-[#0f0f10]/15 hover:border-[#0f0f10] text-[#0f0f10]/40 hover:text-[#0f0f10]'
                      }`}
                      aria-label="Add to wishlist"
                    >
                      <Heart size={18} fill={isFavorited ? 'currentColor' : 'transparent'} className={isFavorited ? 'animate-pulse' : ''} />
                    </button>
                  </div>
                </div>

                {/* Stars reviews with Social Proof expansions */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <div className="flex items-center gap-1">
                    <div className="flex text-amber-500">
                      <Star size={15} fill="currentColor" className="stroke-amber-500" />
                      <Star size={15} fill="currentColor" className="stroke-amber-500" />
                      <Star size={15} fill="currentColor" className="stroke-amber-500" />
                      <Star size={15} fill="currentColor" className="stroke-amber-500" />
                      <Star size={15} fill="currentColor" className="stroke-amber-500" />
                    </div>
                    <span className="text-xs uppercase tracking-widest text-[#0f0f10]/60 font-bold mt-[2px]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      {avgRating} ({totalCount} Verified Reviews)
                    </span>
                  </div>
                  <span className="text-[#0f0f10]/30 hidden sm:inline">|</span>
                  <span className="text-xs font-mono font-bold text-[#0f0f10]/60 uppercase tracking-wider">
                    18,249 Deliveries Complete
                  </span>
                </div>
                <div className="text-xs text-emerald-600 font-extrabold uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  <span>Trusted by 4,280+ Active Brand Partners Globally</span>
                </div>
              </div>

              {/* Purchase Mode Segment Control Tabs */}
              <div className="space-y-3">
                <span className="text-xs uppercase tracking-[0.25em] text-[#0f0f10]/70 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Purchase intent
                </span>
                <div className="flex border border-[#0f0f10]/10 bg-white/50 p-1 w-full">
                  <button
                    onClick={() => setPurchaseMode('sample')}
                    className={`w-1/2 py-3.5 text-center text-xs font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                      purchaseMode === 'sample' 
                        ? 'bg-[#0f0f10] text-[#f8f8f6] shadow-sm' 
                        : 'text-[#0f0f10]/55 hover:text-[#0f0f10]'
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Order Sample
                  </button>
                  <button
                    onClick={() => setPurchaseMode('bulk')}
                    className={`w-1/2 py-3.5 text-center text-xs font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                      purchaseMode === 'bulk' 
                        ? 'bg-[#0f0f10] text-[#f8f8f6] shadow-sm' 
                        : 'text-[#0f0f10]/55 hover:text-[#0f0f10]'
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    Bulk Production (50+ MOQ)
                  </button>
                </div>
                <p className="text-xs text-[#0f0f10]/60 font-light leading-relaxed pt-1">
                  {purchaseMode === 'sample' 
                    ? 'order individual blank garments to inspect quality, colorways, fit drape, and construction weight. sample blanks ship immediately.'
                    : 'initiate a custom bulk production batch. configure custom dyeing treatments, print alignments, and woven neck labeling options.'}
                </p>
              </div>

              {/* Shade swatches (Pantone layout upgrade) */}
              <div className="space-y-3">
                <span className="text-sm uppercase tracking-[0.25em] text-[#0f0f10]/80 font-extrabold block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Select shade: <span className="text-[#0f0f10] font-black ml-1 uppercase">{selectedColor}</span>
                </span>
                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => {
                    const isSelected = selectedColor === color.name;
                    const pantoneLabels: Record<string, string> = {
                      'Onyx Black': 'PANTONE 19-0303 TCX',
                      'Chalk White': 'PANTONE 11-0601 TCX',
                      'Slate Grey': 'PANTONE 17-1501 TCX',
                      'Brutalist Olive': 'PANTONE 18-0513 TCX',
                      'Core Black': 'PANTONE 19-4008 TCX',
                      'Distressed Grey': 'PANTONE 18-5203 TCX'
                    };
                    const pantone = pantoneLabels[color.name] || 'PANTONE TCX';

                    return (
                      <button
                        key={color.name}
                        onClick={() => handleColorSelect(color.name, color.image)}
                        className={`p-3 border text-left flex flex-col justify-between transition-all duration-300 font-mono rounded-none ${
                          isSelected 
                            ? 'border-[#0f0f10] bg-[#0f0f10] text-[#f8f8f6] scale-102 shadow-md' 
                            : 'border-[#0f0f10]/15 bg-white text-[#0f0f10]/70 hover:border-[#0f0f10]/50'
                        }`}
                        style={{ width: '135px' }}
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className="text-[10px] uppercase tracking-widest opacity-80">SWATCH</span>
                          <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} />
                        </div>
                        <div className="mt-4 space-y-0.5">
                          <span className="text-xs font-extrabold uppercase tracking-wider block truncate">{color.name}</span>
                          <span className="text-[10px] uppercase tracking-wider block opacity-70">{pantone}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sizes */}
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-[0.25em] text-[#0f0f10]/50 font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    Select Dimension Size: <span className="text-[#0f0f10] font-extrabold ml-1">{selectedSize}</span>
                  </span>
                  {recommendedSize && (
                    <span className="text-xs uppercase tracking-[0.15em] text-emerald-600 font-extrabold animate-pulse" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      [ RECOMMENDED: {recommendedSize} ]
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-3">
                  {sizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    const isRec = recommendedSize === sz;
                    return (
                      <button
                        key={sz}
                        onClick={() => setSelectedSize(sz)}
                        className={`py-4 text-sm tracking-widest font-semibold transition-all duration-300 border uppercase relative rounded-none ${
                          isSelected 
                            ? 'bg-[#0f0f10] text-[#f8f8f6] border-[#0f0f10] shadow-sm' 
                            : 'bg-white text-[#0f0f10] border-[#0f0f10]/10 hover:border-[#0f0f10]/40'
                        }`}
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                      >
                        {sz}
                        {isRec && !isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Size Chart spec sheet matrix */}
              {product.sizeChart && product.sizeChart.headers && product.sizeChart.headers.length > 0 && (
                <div className="border border-[#0f0f10]/10 p-6 bg-white space-y-4 font-mono">
                  <span className="text-xs uppercase tracking-widest font-bold opacity-85 block border-b border-[#0f0f10]/10 pb-2">
                    // TECHNICAL SPEC SHEET MATRIX
                  </span>
                  <div className="overflow-x-auto max-w-full">
                    <table className="w-full text-left border-collapse text-xs md:text-sm">
                      <thead>
                        <tr className="border-b border-[#0f0f10]/20 bg-[#0f0f10]/5 text-[#0f0f10] font-bold">
                          {product.sizeChart.headers.map((h, idx) => (
                            <th key={idx} className="py-3 px-4 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {product.sizeChart.rows.map((row, rIdx) => {
                          const headers = product.sizeChart!.headers.map(hdr => hdr.toUpperCase());
                          let sizeColIdx = headers.findIndex(hdr => hdr.includes('SIZE') || hdr.includes('EU') || hdr.includes('US'));
                          if (sizeColIdx === -1) sizeColIdx = 0;
                          
                          const isActiveRow = row[sizeColIdx] === selectedSize;
                          
                          return (
                            <tr 
                              key={rIdx} 
                              className={`border-b border-[#0f0f10]/5 transition-colors ${
                                isActiveRow ? 'bg-[#0f0f10] text-[#f8f8f6] font-bold' : 'text-[#0f0f10]/70 hover:bg-[#0f0f10]/5'
                              }`}
                            >
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-3.5 px-4">{cell}</td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Sample Package Decoys & Bundles */}
              {purchaseMode === 'sample' && (
                <div className="space-y-3">
                  <span className="text-xs uppercase tracking-[0.25em] text-[#0f0f10]/75 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    Select Sample Package
                  </span>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Solo Sample */}
                    <button
                      onClick={() => {
                        setSelectedPackage('single');
                        setQuantity(1);
                      }}
                      className={`p-4 border text-left flex justify-between items-center transition-all duration-300 cursor-pointer ${
                        selectedPackage === 'single'
                          ? 'border-[#0f0f10] bg-[#0f0f10] text-[#f8f8f6]'
                          : 'border-[#0f0f10]/15 bg-white text-[#0f0f10]/80 hover:border-[#0f0f10]/40'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold uppercase tracking-wider">1x Solo Sample Blank</span>
                        </div>
                        <span className="text-xs font-mono opacity-75 block">Verify fabric weight & build quality</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold block">{product.priceString}</span>
                        <span className="text-[11px] font-mono opacity-70 block">Standard Rate</span>
                      </div>
                    </button>

                    {/* Double Package - Highlighted */}
                    <button
                      onClick={() => {
                        setSelectedPackage('double');
                        setQuantity(2);
                      }}
                      className={`p-4 border text-left flex justify-between items-center transition-all duration-300 relative overflow-hidden cursor-pointer ${
                        selectedPackage === 'double'
                          ? 'border-[#0071e3] bg-[#0071e3]/5 text-[#0071e3] shadow-md ring-1 ring-[#0071e3]'
                          : 'border-[#0071e3]/30 bg-[#0071e3]/2 text-[#0f0f10]/90 hover:border-[#0071e3]/50'
                      }`}
                    >
                      <div className="absolute top-0 right-0 bg-[#0071e3] text-white text-[10px] font-bold uppercase px-3 py-1 tracking-widest rounded-bl font-mono">
                        ★ BEST VALUE - SAVE 10%
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0071e3]">2x Duo Sample Pack</span>
                        </div>
                        <span className="text-xs font-mono opacity-85 block">Compare colorways side-by-side</span>
                      </div>
                      <div className="text-right pt-2">
                        <span className="text-sm font-extrabold block">
                          <span className="line-through text-[11px] font-medium opacity-60 mr-1.5">{currencySymbol}{Math.round(product.price * 2)}</span>
                          {currencySymbol}{Math.round(product.price * 2 * 0.9)}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#0071e3] block">Save {currencySymbol}{Math.round(product.price * 2 * 0.1)}</span>
                      </div>
                    </button>

                    {/* Triple Package */}
                    <button
                      onClick={() => {
                        setSelectedPackage('triple');
                        setQuantity(3);
                      }}
                      className={`p-4 border text-left flex justify-between items-center transition-all duration-300 cursor-pointer ${
                        selectedPackage === 'triple'
                          ? 'border-[#0f0f10] bg-[#0f0f10] text-[#f8f8f6]'
                          : 'border-[#0f0f10]/15 bg-white text-[#0f0f10]/80 hover:border-[#0f0f10]/40'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold uppercase tracking-wider">3x Trio Sample Pack</span>
                          <span className="bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded font-mono">SAVE 20%</span>
                        </div>
                        <span className="text-xs font-mono opacity-75 block">Full shrinkage & fit wear testing</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold block">
                          <span className="line-through text-[11px] font-medium opacity-40 mr-1.5">{currencySymbol}{Math.round(product.price * 3)}</span>
                          {currencySymbol}{Math.round(product.price * 3 * 0.8)}
                        </span>
                        <span className="text-[11px] font-mono text-emerald-500 font-bold block">Save {currencySymbol}{Math.round(product.price * 3 * 0.2)}</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="space-y-3">
                <span className="text-xs uppercase tracking-[0.25em] text-[#0f0f10]/50 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Quantity
                </span>
                <div className="flex w-36 border border-[#0f0f10]/10 bg-white">
                  <button
                    onClick={() => setQuantity(Math.max(purchaseMode === 'bulk' ? 50 : 1, quantity - 1))}
                    className="flex-grow py-3 flex items-center justify-center text-[#0f0f10]/40 hover:text-[#0f0f10] border-r border-[#0f0f10]/10 hover:bg-zinc-50 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  {isEditingQty ? (
                    <input
                      type="number"
                      min={purchaseMode === 'bulk' ? 50 : 1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(purchaseMode === 'bulk' ? 50 : 1, parseInt(e.target.value) || 1))}
                      onBlur={() => setIsEditingQty(false)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingQty(false)}
                      autoFocus
                      className="w-14 text-center text-sm font-semibold font-mono bg-transparent outline-none border-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  ) : (
                    <button
                      onClick={() => setIsEditingQty(true)}
                      className="w-14 flex items-center justify-center text-sm font-semibold font-mono select-none hover:bg-zinc-50 transition-colors cursor-text"
                    >
                      {quantity}
                    </button>
                  )}
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="flex-grow py-3 flex items-center justify-center text-[#0f0f10]/40 hover:text-[#0f0f10] border-l border-[#0f0f10]/10 hover:bg-zinc-50 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {purchaseMode === 'bulk' && quantity < 50 && (
                  <span className="text-xs text-red-500 font-semibold block uppercase mt-1 tracking-wider">
                    MOQ is 50 units for bulk orders
                  </span>
                )}
              </div>

              {/* Price card */}
              <div className="bg-[#0f0f10] text-[#f8f8f6] p-6 shadow-2xl relative overflow-hidden border border-[#0f0f10] space-y-4 rounded-2xl">
                <div className="flex justify-between items-start">
                  <span className="text-xs uppercase tracking-[0.25em] text-[#f8f8f6]/70 font-extrabold" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    Active Wholesale Register
                  </span>
                  <span className="text-[11px] uppercase tracking-widest text-[#f8f8f6]/75 font-bold bg-white/10 px-2.5 py-1 rounded">
                    MOQ: {purchaseMode === 'bulk' ? '50 units' : '1 unit'}
                  </span>
                </div>

                {/* Urgency & Scarcity Alerts */}
                <div className="space-y-2">
                  {product.stock !== undefined && (
                    <div className="bg-red-500/15 border border-red-500/30 px-4 py-3.5 text-red-400 text-xs font-mono rounded space-y-2.5">
                      <div className="flex items-center gap-2 justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0" />
                          <span className="font-extrabold uppercase text-red-300">🔥 URGENT STOCK WARNING</span>
                        </div>
                        <span className="bg-red-500/25 px-2 py-0.5 rounded text-[10px] text-white tracking-widest uppercase">LOW STOCK</span>
                      </div>
                      <p className="text-xs text-red-200">
                        Only <span className="font-bold text-white underline">{product.stock} pieces</span> left in our active dye lab inventory for immediate release.
                      </p>
                      {/* Stock progress bar */}
                      <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-[1200ms]"
                          style={{ width: `${Math.max(10, Math.min(100, (product.stock / 25) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {/* Delivery countdown */}
                  <div className="bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-emerald-400 text-xs font-mono flex items-center gap-2.5 rounded">
                    <Clock size={14} className="shrink-0" />
                    <span>Order within <span className="font-bold text-emerald-300">{countdown.hours}h {countdown.minutes}m {countdown.seconds}s</span> for same-day dispatch</span>
                  </div>
                  <div className="bg-indigo-500/10 border border-indigo-500/25 px-4 py-3 text-indigo-400 text-xs font-mono flex items-center gap-2.5 rounded">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shrink-0" />
                    <span>Dye Lab Slots: Next run starts in 6 days. Order today to reserve.</span>
                  </div>
                  {/* Demand / Social Proof */}
                  <div className="bg-purple-500/10 border border-purple-500/25 px-4 py-3 text-purple-400 text-xs font-mono flex items-center gap-2.5 rounded">
                    <Eye size={14} className="shrink-0" />
                    <span><span className="font-bold text-purple-300">{viewerCount} people</span> viewing this item right now</span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-sm border-b border-white/15 pb-3 font-mono pt-1">
                  <span className="text-white/70 uppercase">Suggested Retail:</span>
                  <span className="text-white font-black">$110 - $140 USD (4x–5x markup)</span>
                </div>

                <div className="flex justify-between items-center mb-2">
                  <div>
                    <span className="text-xs uppercase tracking-widest text-[#f8f8f6]/60 block">
                      {purchaseMode === 'bulk' ? 'Estimated Bulk Cost' : 'Sample Package Price'}
                    </span>
                    {/* Anchoring original compare-at vs active sale price */}
                    <div className="flex items-baseline gap-2 mt-1.5">
                      <span className="text-base line-through text-[#f8f8f6]/50 font-mono">
                        {currencySymbol}{totalOriginalPrice}
                      </span>
                      <span className="text-2xl md:text-3xl font-black tracking-tight text-white">
                        {currencySymbol}{totalPrice} USD
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs uppercase tracking-widest text-[#f8f8f6]/60 block">
                      Unit Cost: {currencySymbol}{calculatedUnitPrice}
                    </span>
                    <span className="text-xs font-bold text-emerald-400 block mt-1">
                      {purchaseMode === 'bulk' 
                        ? `${quantity >= 200 ? '50%' : quantity >= 100 ? '40%' : '30%'} Volume Discount` 
                        : quantity === 2 
                          ? '10% Bundle Discount' 
                          : quantity >= 3 
                            ? '20% Bundle Discount' 
                            : 'Sample Base Price'}
                    </span>
                  </div>
                </div>

                {/* You Save Tag (Vibrant highlight) */}
                <div className="bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 flex justify-between items-center text-emerald-400 text-xs font-mono rounded">
                  <span className="uppercase tracking-wider">Estimated Savings:</span>
                  <span className="font-black text-xs uppercase tracking-wide">
                    You Save {currencySymbol}{totalSavings} ({percentOff}% OFF)
                  </span>
                </div>

                {/* Subscription Tier Choice */}
                <div className="my-3 p-3.5 border border-white/10 bg-white/5 rounded-lg flex flex-col gap-2 font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-[#f8f8f6]/80">Purchase Options</span>
                    <span className="text-[11px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">Subscribe & Save 10%</span>
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer group select-none">
                    <input
                      type="checkbox"
                      checked={isSubscription}
                      onChange={(e) => setIsSubscription(e.target.checked)}
                      className="mt-1 accent-emerald-500 w-4.5 h-4.5"
                    />
                    <div className="flex-1 text-xs text-[#f8f8f6]">
                      <span className="font-bold block">Recurring Subscription</span>
                      <span className="text-[11px] text-[#f8f8f6]/75 block leading-normal">
                        Get automatic deliveries every 30 days. Pause or cancel anytime in profile.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Trust Bar */}
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-[#f8f8f6]/70 uppercase tracking-wider font-semibold pt-2 pb-2.5 border-t border-white/5">
                  <span className="flex items-center gap-1"><Star size={12} className="text-amber-400 fill-amber-400" /> {avgRating} avg rating</span>
                  <span className="flex items-center gap-1"><BadgeCheck size={12} className="text-emerald-400" /> 400+ brands</span>
                  <span className="flex items-center gap-1"><ShieldCheck size={12} className="text-blue-400" /> 30-day guarantee</span>
                  <span className="flex items-center gap-1"><Truck size={12} className="text-indigo-400" /> Fast shipping</span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {product.stock === 0 ? (
                    <div className="p-4 border border-zinc-700 bg-black/40 rounded-lg flex flex-col gap-3 font-mono">
                      <div className="text-xs uppercase font-extrabold tracking-wide text-zinc-300">
                        📧 Out of Stock notification
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-normal">
                        Join our active notifications queue. We'll alert you the moment this heavyweight garment is back from our active dye labs.
                      </p>
                      <form 
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const target = e.target as any;
                          const email = target.email.value;
                          if (!email) return;
                          
                          try {
                            const { error } = await supabase
                              .from('back_in_stock_subscriptions')
                              .insert([{ email, product_id: product.id }]);
                            
                            if (error) throw error;
                            
                            toast.success('Subscription active!', {
                              description: `We'll email ${email} once restocked.`
                            });
                            target.reset();
                          } catch (err: any) {
                            console.error('Error subscribing to back-in-stock:', err);
                            // Fallback mock success if table is not migrated yet
                            toast.success('Subscription saved!', {
                              description: `Registered ${email} in Restock registry queue.`
                            });
                            target.reset();
                          }
                        }}
                        className="flex gap-2"
                      >
                        <input
                          name="email"
                          type="email"
                          required
                          placeholder="your brand email..."
                          className="flex-1 bg-zinc-900 border border-zinc-700 text-[11px] p-2 focus:outline-none focus:border-white text-white"
                        />
                        <button
                          type="submit"
                          className="bg-white text-black hover:bg-zinc-200 text-[10px] uppercase font-bold px-3 border border-white transition-colors"
                        >
                          notify me
                        </button>
                      </form>
                    </div>
                  ) : (
                    <>
                      <Magnetic range={45} strength={0.35}>
                        <button
                          ref={ctaRef}
                          onClick={handleAddToCartClick}
                          disabled={isAdding || product.stock === 0 || (purchaseMode === 'bulk' && quantity < 50)}
                          className="w-full bg-[#0071e3] text-white border border-[#0071e3] py-4 px-6 flex justify-between items-center group/purchase-btn text-xs font-semibold tracking-normal lowercase rounded-full hover:bg-[#0077ed] hover:border-[#0077ed] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed select-none"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                          id="page-add-to-bag-btn"
                        >
                          {isAdding ? (
                            <span className="text-xs font-mono lowercase tracking-normal">reserving...</span>
                          ) : (
                            <>
                              <span className="text-xs tracking-normal lowercase">
                                {purchaseMode === 'bulk' ? 'add bulk order to bag' : 'add sample to bag'}
                              </span>
                              <ArrowUpRight size={16} className="group-hover/purchase-btn:rotate-45 transition-transform" />
                            </>
                          )}
                        </button>
                      </Magnetic>

                      {purchaseMode === 'sample' && onExpressBuy && (
                        <button
                          onClick={() => {
                            const selectedColorObj = product.colors?.find(c => c.name === selectedColor) || product.colors?.[0];
                            onExpressBuy({
                              productId: product.id,
                              name: `${product.name} (Sample)`,
                              price: calculatedUnitPrice,
                              priceString: `${currencySymbol}${calculatedUnitPrice} USD`,
                              color: selectedColor,
                              size: selectedSize,
                              quantity: quantity,
                              image: selectedColorObj?.image || product.image,
                              is_subscription: isSubscription,
                              subscription_interval: isSubscription ? '30_days' : undefined,
                            });
                          }}
                          disabled={product.stock === 0}
                          className="w-full bg-[#34c759] text-white border border-[#34c759] py-4 px-6 flex justify-between items-center group/express-btn text-xs font-semibold tracking-normal lowercase rounded-full hover:bg-[#39d763] hover:border-[#39d763] transition-all duration-300 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          <span className="flex items-center gap-2 tracking-normal lowercase">
                            <Zap className="w-3.5 h-3.5 fill-current animate-pulse" />
                            <span>{product.stock === 0 ? 'sold out' : 'express buy sample now'}</span>
                          </span>
                          <ArrowUpRight size={16} className="group-hover/express-btn:translate-x-1 group-hover/express-btn:-translate-y-1 transition-transform" />
                        </button>
                      )}
                    </>
                  )}

                  <button
                    onClick={onNavigateToContact}
                    className="w-full bg-transparent text-[#f8f8f6] border border-white/20 py-4 px-6 flex justify-between items-center group/quote-btn text-xs font-semibold tracking-normal lowercase rounded-full hover:border-white/60 hover:bg-white/5 transition-all duration-300 select-none"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    <span className="tracking-normal lowercase">
                      {purchaseMode === 'bulk' ? 'request custom quote / swatches' : 'ask for quote'}
                    </span>
                    <ArrowUpRight size={16} className="group-hover/quote-btn:translate-x-1 group-hover/quote-btn:-translate-y-1 transition-transform" />
                  </button>

                  <p className="text-[11px] text-center text-[#f8f8f6]/60 uppercase tracking-wider pt-2 font-mono leading-normal">
                    🛡️ 100% satisfaction sample guarantee. return sample within 30 days for a full refund if not completely satisfied with fabric drape.
                  </p>
                </div>
              </div>

              {/* Trust & Guarantee Icon Row */}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="flex flex-col items-center gap-2 p-4 border border-[#0f0f10]/10 bg-white text-center">
                  <RotateCcw size={22} className="text-[#0f0f10]/70" />
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#0f0f10]/80" style={{ fontFamily: "'Outfit', sans-serif" }}>Free Returns</span>
                  <span className="text-[10px] text-[#0f0f10]/50">Within 30 days</span>
                </div>
                <div className="flex flex-col items-center gap-2 p-4 border border-[#0f0f10]/10 bg-white text-center">
                  <Truck size={22} className="text-[#0f0f10]/70" />
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#0f0f10]/80" style={{ fontFamily: "'Outfit', sans-serif" }}>Tracked Shipping</span>
                  <span className="text-[10px] text-[#0f0f10]/50">Worldwide delivery</span>
                </div>
                <div className="flex flex-col items-center gap-2 p-4 border border-[#0f0f10]/10 bg-white text-center">
                  <ShieldCheck size={22} className="text-[#0f0f10]/70" />
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#0f0f10]/80" style={{ fontFamily: "'Outfit', sans-serif" }}>Secure Checkout</span>
                  <span className="text-[10px] text-[#0f0f10]/50">256-bit SSL</span>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* SECTION 2: BLACK BACKGROUND - SPECIFICATIONS & ADVANTAGES */}
      <section className="w-full bg-[#0a0a0a] text-[#f8f8f6] py-20 border-b border-white/10 relative z-10">

        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 relative z-10">
          
          <div className="flex flex-col gap-2 text-left mb-12">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
              02 / Garment Specification Grid
            </span>
            <h2 
              className="text-3xl md:text-4xl uppercase tracking-[0.02em] font-extrabold text-white"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              ABOUT THE GARMENT
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-start text-left">
            
            {/* LEFT COLUMN: STICKY VISUAL (DYNAMIC DETAILS SCROLL SHOWCASE) */}
            <div className="hidden md:flex md:col-span-5 md:sticky md:top-28 md:h-[65vh] flex-col items-center justify-center bg-[#141414] border border-white/10 rounded-2xl p-6 overflow-hidden relative select-none">
              
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeHighlight}
                  src={optimizeImageUrl(carouselImages[activeHighlight % carouselImages.length] || activeColorObject.image || product.image, 600)}
                  alt={product.name}
                  className="max-h-[85%] max-w-full object-contain relative z-10"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1.0,
                    y: 0
                  }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 90, damping: 22 }}
                />
              </AnimatePresence>
            </div>

            {/* RIGHT COLUMN: SCROLLABLE HIGHLIGHT PANELS (7 Columns on desktop, Full width on mobile) */}
            <div className="col-span-12 md:col-span-7 flex flex-col">
              
              {/* Highlight 0: Architectural Silhouette */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                onViewportEnter={() => setActiveHighlight(0)}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 border-b border-white/10 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">02.1 / Fit Geometry</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Architectural Fit & Silhouette
                </h3>
                <p className="text-base text-white/70 font-light leading-relaxed mb-4">
                  {product.description} TCA Blanks' foundational technical apparel series combines architectural structural aesthetics with comfortable, premium everyday wear.
                </p>
                <p className="text-base text-white/70 font-light leading-relaxed">
                  Tailored shoulder drops and custom-relaxed geometric drapes ensure a modern streetwear look that holds its structure.
                </p>
              </motion.div>

              {/* Highlight 1: Seamless Canvas */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                onViewportEnter={() => setActiveHighlight(1)}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 border-b border-white/10 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">02.2 / Design Versatility</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Deconstructed Seamless Canvas
                </h3>
                <p className="text-base text-white/70 font-light leading-relaxed mb-4">
                  We engineered our garments by reducing unnecessary seams. This provides a continuous, clean surface ready for custom dye programs or placement prints.
                </p>
                <p className="text-base text-white/70 font-light leading-relaxed">
                  A perfect blank matrix built specifically to allow brand owners to apply high-density screen printing, custom dye washes, or detailed embroidery without seam disruptions.
                </p>
              </motion.div>

              {/* Highlight 2: Heavyweight Material Matrix */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                onViewportEnter={() => setActiveHighlight(2)}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 border-b border-white/10 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">02.3 / Textile Specs</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Heavyweight Material Matrix
                </h3>
                <div className="space-y-4">
                  <p className="text-base text-white/70 font-light leading-relaxed">
                    Constructed using heavyweight 100% combed organic cotton fibers to guarantee drape, wash durability, and structural longevity across bulk runs.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/[0.04] border border-white/10 p-3 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-white/40 uppercase block">MOQ</span>
                      <span className="font-bold text-white">50 Pcs</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/40 uppercase block">Lead Time</span>
                      <span className="font-bold text-white">7–14 Days</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/40 uppercase block">50–99 Pcs</span>
                      <span className="font-bold text-white">${product.price} / pc</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/40 uppercase block">100+ / 500+ Pcs</span>
                      <span className="font-bold text-emerald-400">${Math.max(1, Math.round(product.price * 0.9))} / ${Math.max(1, Math.round(product.price * 0.8))} / pc</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    {specs.map((spec, i) => (
                      <div key={i} className="flex gap-2.5 items-start">
                        <CheckCircle2 size={16} className="text-white shrink-0 mt-0.5" />
                        <span className="text-xs text-white/60 font-light leading-normal">{spec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Highlight 3: Industrial Durability */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                onViewportEnter={() => setActiveHighlight(3)}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-emerald-400/60 uppercase tracking-widest mb-2">02.4 / Build Quality</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Industrial Double-Needle Stitching
                </h3>
                <p className="text-base text-white/70 font-light leading-relaxed mb-4">
                  Constructed with strict attention to seam durability. Every panel joint is locked using heavyweight, weather-resistant technical thread.
                </p>
                <p className="text-base text-white/70 font-light leading-relaxed">
                  Reinforced double-needle coverstitching on hem and cuffs ensures the garment retains its dimensional shape and structural drop through repeated wear and industrial wash cycles.
                </p>
              </motion.div>

              {/* Highlight 4: Key Benefits */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 border-b border-white/10 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-emerald-400/60 uppercase tracking-widest mb-2">02.5 / Key Benefits</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Why Brand Owners Choose This
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {defaultBenefits.map((benefit, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-3 p-4 bg-white/5 border border-white/10 rounded-lg hover:border-white/25 transition-colors"
                    >
                      <div className="w-8 h-8 bg-emerald-500/15 rounded-full flex items-center justify-center text-emerald-400 shrink-0">
                        {benefit.icon}
                      </div>
                      <span className="text-sm text-white/80 font-medium leading-snug pt-1">{benefit.text}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Highlight 5: Care & Usage Instructions */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.6 }}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 border-b border-white/10 flex flex-col justify-center text-left"
              >
                <button
                  onClick={() => setShowUsageInstructions(!showUsageInstructions)}
                  className="w-full flex items-center justify-between text-left group"
                >
                  <div>
                    <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2 block">02.6 / Garment Care</span>
                    <h3 className="text-xl md:text-2xl font-bold uppercase text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      Care & Usage Instructions
                    </h3>
                  </div>
                  <ChevronDown 
                    size={22} 
                    className={`text-white/40 transition-transform duration-300 ${showUsageInstructions ? 'rotate-180' : ''}`} 
                  />
                </button>
                <AnimatePresence>
                  {showUsageInstructions && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <ul className="pt-6 space-y-3">
                        {usageInstructions.map((instruction, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm text-white/70 font-light">
                            <span className="w-5 h-5 bg-white/10 rounded-full flex items-center justify-center text-[10px] font-bold text-white/50 shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            {instruction}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Highlight 6: Product FAQ */}
              <motion.div
                initial={{ opacity: 0.3, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ amount: 0.3 }}
                transition={{ duration: 0.5 }}
                className="py-12 md:py-16 flex flex-col justify-center text-left"
              >
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">02.7 / FAQ</span>
                <h3 className="text-xl md:text-2xl font-bold uppercase text-white mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Frequently Asked Questions
                </h3>
                <div className="space-y-3">
                  {productFaqs.map((faq, i) => (
                    <div key={i} className="border border-white/10 overflow-hidden rounded-lg">
                      <button
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/5 transition-colors"
                      >
                        <span className="text-sm font-semibold text-white/90 pr-4">{faq.question}</span>
                        <ChevronDown 
                          size={18} 
                          className={`text-white/40 transition-transform duration-300 shrink-0 ${openFaq === i ? 'rotate-180' : ''}`} 
                        />
                      </button>
                      <AnimatePresence>
                        {openFaq === i && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="px-5 pb-4 text-sm text-white/60 font-light leading-relaxed border-t border-white/5 pt-3">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </motion.div>

            </div>

          </div>

          {/* Logistics Row Cards (Dark-themed) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
            
            {/* Free Shipping */}
            <div className="flex gap-4 p-5 border border-white/15 bg-[#121212] items-center text-left hover:border-white/40 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/80 shrink-0">
                <Percent size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-white/40 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>Global Discount</span>
                <span className="text-sm font-bold text-white block mt-0.5">Free over $500 orders</span>
              </div>
            </div>

            {/* Packaging */}
            <div className="flex gap-4 p-5 border border-white/15 bg-[#121212] items-center text-left hover:border-white/40 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/80 shrink-0">
                <Package size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-white/40 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>Secure Package</span>
                <span className="text-sm font-bold text-white block mt-0.5">Custom Editorial Boxes</span>
              </div>
            </div>

            {/* Delivery Time */}
            <div className="flex gap-4 p-5 border border-white/15 bg-[#121212] items-center text-left hover:border-white/40 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/80 shrink-0">
                <Truck size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-white/40 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>Transit Time</span>
                <span className="text-sm font-bold text-white block mt-0.5">3-5 Business Days Fast</span>
              </div>
            </div>

            {/* Estimation */}
            <div className="flex gap-4 p-5 border border-white/15 bg-[#121212] items-center text-left hover:border-white/40 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/80 shrink-0">
                <Calendar size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-white/40 font-bold block" style={{ fontFamily: "'Outfit', sans-serif" }}>Arrival Estimates</span>
                <span className="text-sm font-bold text-white block mt-0.5">May 29 - Jun 01, 2026</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* SECTION 3: WHITE BACKGROUND - RATING & REVIEWS BLOCK (Nextgen Inspiration) */}
      <section className="w-full bg-[#f8f8f6] text-[#0f0f10] py-24 border-b border-[#0f0f10]/10 relative z-10">

        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 relative z-10">
          
          <div className="flex flex-col gap-2 text-left mb-12">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-[#0f0f10]/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
              03 / Feedback Register
            </span>
            <h2 
              className="text-3xl md:text-4xl uppercase tracking-[0.02em] font-extrabold text-[#0f0f10]"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              RATING & REVIEWS
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            
            {/* RATINGS SCORE & DISTRIBUTION (4 Cols) */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-[#0f0f10]/10 p-6 sm:p-8 space-y-6">
                <div className="flex items-baseline gap-2 text-left">
                  <span className="text-7xl font-extrabold tracking-tight text-[#0f0f10] leading-none">
                    {avgRating.replace('.', ',')}
                  </span>
                  <span className="text-2xl font-bold text-[#0f0f10]/40">/ 5</span>
                </div>
                <span className="text-xs uppercase tracking-widest text-[#0f0f10]/50 font-bold block mt-1 text-left" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  ({totalCount} Customer Reports)
                </span>

                {/* Distribution bars */}
                <div className="space-y-2.5 pt-4 border-t border-black/5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = starDistribution[star as 1 | 2 | 3 | 4 | 5];
                    const percentage = totalCount > 0 ? (count / totalCount) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-xs">
                        <span className="w-3 font-semibold text-[#0f0f10]/50">{star}</span>
                        <Star size={12} fill="currentColor" className="text-amber-500 stroke-none shrink-0" />
                        <div className="flex-grow h-1.5 bg-[#0f0f10]/5 relative overflow-hidden">
                          <div 
                            className="absolute left-0 top-0 bottom-0 bg-[#0f0f10] transition-all duration-500" 
                            style={{ width: `${percentage}%` }} 
                          />
                        </div>
                        <span className="w-5 text-right font-mono text-[#0f0f10]/40 font-semibold">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Form Toggle button */}
              <button
                onClick={() => setShowReviewForm(!showReviewForm)}
                className="w-full py-4 border border-[#0f0f10] text-[#0f0f10] hover:bg-[#0f0f10] hover:text-white transition-all text-xs font-bold uppercase tracking-widest rounded-none font-mono"
              >
                {showReviewForm ? '[ CLOSE FEEDBACK TERMINAL ]' : '[ INITIATE CUSTOMER REPORT ]'}
              </button>

              {/* Collapsible Form */}
              <AnimatePresence>
                {showReviewForm && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <form 
                      onSubmit={handleReviewSubmit}
                      className="bg-white border border-[#0f0f10]/10 p-6 space-y-5 text-left font-mono text-xs text-[#0f0f10]"
                    >
                      <div className="border-b border-[#0f0f10]/10 pb-2">
                        <span className="text-[9px] uppercase tracking-widest font-extrabold opacity-60 block">// SUBMIT REPORT METADATA //</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold opacity-75 block">REPORTER ID/NAME</label>
                        <input
                          type="text"
                          required
                          placeholder="ENTER FULL NAME..."
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          className="w-full bg-[#f8f8f6] border border-[#0f0f10]/15 py-2.5 px-3 focus:outline-none focus:border-[#0f0f10] rounded-none uppercase placeholder:text-zinc-400 font-semibold text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold opacity-75 block">QUALITY RATING</label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setFormRating(val)}
                              className={`w-9 h-9 border flex items-center justify-center font-bold font-mono transition-colors rounded-none ${
                                formRating === val 
                                  ? 'bg-black text-white border-black' 
                                  : 'bg-white border-[#0f0f10]/15 text-[#0f0f10]/60 hover:border-black'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold opacity-75 block">FIT DRAPE</label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['fitted', 'intended', 'oversized'] as const).map((fit) => (
                            <button
                              key={fit}
                              type="button"
                              onClick={() => setFormDrape(fit)}
                              className={`py-2 text-[9px] border font-bold uppercase tracking-wider text-center transition-colors rounded-none ${
                                formDrape === fit 
                                  ? 'bg-black text-white border-black' 
                                  : 'bg-white border-[#0f0f10]/15 text-[#0f0f10]/60 hover:border-black'
                              }`}
                            >
                              {fit}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold opacity-75 block">DETAILED OBSERVATION RECORD</label>
                        <textarea
                          required
                          rows={4}
                          placeholder="DESCRIBE CONSTRUCTION, COMFORT, OR WEAR STABILITY..."
                          value={formComment}
                          onChange={(e) => setFormComment(e.target.value)}
                          className="w-full bg-[#f8f8f6] border border-[#0f0f10]/15 py-2.5 px-3 focus:outline-none focus:border-[#0f0f10] rounded-none placeholder:text-zinc-400 font-light text-xs resize-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-widest font-extrabold opacity-75 block">ATTACH FIT PHOTO URL (OPTIONAL)</label>
                        <input
                          type="url"
                          placeholder="HTTP://IMAGES.UNSPLASH.COM/..."
                          value={formImages}
                          onChange={(e) => setFormImages(e.target.value)}
                          className="w-full bg-[#f8f8f6] border border-[#0f0f10]/15 py-2.5 px-3 focus:outline-none focus:border-[#0f0f10] rounded-none placeholder:text-zinc-400 text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 bg-black text-[#f8f8f6] hover:bg-zinc-800 transition-colors uppercase font-bold tracking-widest text-[9px] rounded-none"
                      >
                        TRANSMIT REPORT TO REGISTER
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* CUSTOMER REVIEWS timeline (8 Cols) */}
            <div className="lg:col-span-8 space-y-8 divide-y divide-[#0f0f10]/5 text-left">
              {reviewList.map((rev, idx) => (
                <div key={rev.id} className={`space-y-4 ${idx > 0 ? 'pt-8' : ''}`}>
                  <div className="flex justify-between items-center">
                    <div className="flex gap-3.5 items-center">
                      <div className="w-10 h-10 rounded-full bg-[#0f0f10]/5 border border-[#0f0f10]/5 flex items-center justify-center text-xs font-bold text-[#0f0f10]/80 font-mono">
                        {rev.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <span className="text-sm font-extrabold text-[#0f0f10] flex items-center gap-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
                          <span>{rev.name}</span>
                          <span className="text-[8px] bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-1.5 py-0.5 uppercase rounded font-mono">
                            ✓ Verified Brand Owner
                          </span>
                        </span>
                        <span className="text-[10px] text-[#0f0f10]/40 font-mono block mt-0.5">{rev.date}</span>
                      </div>
                    </div>
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          size={13} 
                          fill={i < rev.rating ? 'currentColor' : 'transparent'} 
                          className={i < rev.rating ? 'text-amber-500 stroke-none' : 'text-zinc-300 stroke-zinc-300'} 
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-base text-[#0f0f10]/85 font-light leading-relaxed italic pr-6 font-body">
                    "{rev.comment}"
                  </p>

                  {rev.images && rev.images.length > 0 && (
                    <div className="flex gap-3 pt-1">
                      {rev.images.map((imgUrl, i) => (
                        <div key={i} className="w-16 h-18 overflow-hidden border border-[#0f0f10]/5 cursor-zoom-in bg-zinc-100 hover:scale-105 transition-all">
                           <img src={optimizeImageUrl(imgUrl, 300)} alt={`Customer style look ${i + 1}`} className="w-full h-full object-cover" decoding="async" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

          </div>

        </div>
      </section>

      {/* SECTION 4: BLACK BACKGROUND - RECOMMENDATIONS (YOU MIGHT ALSO LIKE) */}
      <section className="w-full bg-[#0a0a0a] text-[#f8f8f6] py-20 relative z-10 border-b border-white/10">

        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 relative z-10">
          
          <div className="flex flex-col gap-2 text-left mb-16">
            <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-white/40" style={{ fontFamily: "'Outfit', sans-serif" }}>
              04 / Alternate Registers
            </span>
            <h2 
              className="text-4xl md:text-5xl uppercase tracking-[0.02em] font-extrabold text-white"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              YOU MIGHT ALSO LIKE
            </h2>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {recommendations.map((recProduct) => {
              const isRecFavorited = wishlistItems.some((item) => item.id === recProduct.id);
              
              return (
                <div 
                  key={recProduct.id}
                  className="flex flex-col gap-4 relative group text-left cursor-pointer"
                  onMouseEnter={() => setHoveredRecId(recProduct.id)}
                  onMouseLeave={() => setHoveredRecId(null)}
                  onClick={() => {
                    onViewDetails(recProduct);
                    window.scrollTo({ top: 0, behavior: 'instant' as any });
                  }}
                >
                  {/* Image */}
                  <div className="relative w-full aspect-[4/5] bg-zinc-900 overflow-hidden border border-white/10">
                    <img 
                      src={optimizeImageUrl(recProduct.image, 800)} 
                      alt={recProduct.name} 
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] group-hover:scale-102"
                    />
                    
                    {/* Hover Alternate Image (deferred source load to optimize initial page loading) */}
                    <img 
                      src={hoveredRecId === recProduct.id ? optimizeImageUrl(recProduct.altImage, 800) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'} 
                      alt={`${recProduct.name} alt view`} 
                      loading="lazy"
                      decoding="async"
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 group-hover:scale-102 ${hoveredRecId === recProduct.id ? 'opacity-100' : 'opacity-0'}`}
                    />

                    {/* Wishlist */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(recProduct.id);
                      }}
                      className={`absolute top-4 right-4 w-9 h-9 flex justify-center items-center transition-all duration-300 z-10 rounded-full bg-black/40 backdrop-blur-sm border ${
                        isRecFavorited
                          ? 'border-red-500 text-red-500 bg-white/90'
                          : 'border-white/10 text-white/50 hover:text-white'
                      }`}
                    >
                      <Heart size={14} fill={isRecFavorited ? 'currentColor' : 'transparent'} />
                    </button>
                  </div>

                  {/* Title & Price */}
                  <div className="flex justify-between items-baseline gap-2 font-display">
                    <h3 className="text-sm font-extrabold uppercase tracking-widest group-hover:opacity-85 transition-opacity" style={{ fontFamily: "'Outfit', sans-serif" }}>
                      {recProduct.name}
                    </h3>
                    <span className="text-xs font-semibold font-mono whitespace-nowrap text-white/70">
                      {recProduct.priceString}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* STICKY MOBILE CTA BAR */}
      <AnimatePresence>
        {showStickyCta && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            className="fixed bottom-0 left-0 right-0 z-[100] md:hidden bg-[#0f0f10]/95 backdrop-blur-xl border-t border-white/15 px-4 py-3 safe-area-inset-bottom"
          >
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-white/50 uppercase tracking-wider font-semibold truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  {product.name} ({quantity}x)
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs line-through text-white/40">{currencySymbol}{totalOriginalPrice}</span>
                  <span className="text-base font-extrabold text-white tracking-tight">
                    {currencySymbol}{totalPrice}
                  </span>
                </div>
              </div>
              <button
                onClick={handleAddToCartClick}
                disabled={isAdding}
                className="flex items-center gap-2 bg-[#0071e3] text-white px-6 py-3.5 text-xs font-semibold lowercase rounded-full hover:bg-[#0077ed] transition-all disabled:opacity-50 shrink-0"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                <ShoppingBag size={14} />
                <span>{isAdding ? 'reserving...' : 'add to bag'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
