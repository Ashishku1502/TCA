import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Layers, HelpCircle, FileText, ChevronDown, BookOpen, Scaling } from 'lucide-react';

interface BuyingGuidePageProps {
  onNavigateToProducts: () => void;
  onNavigateToWholesale: () => void;
  storefrontImages?: Record<string, string>;
}

interface Article {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  readTime: string;
  author: string;
  date: string;
  content: string[];
  specs: Record<string, string>;
}

export function BuyingGuidePage({ onNavigateToProducts, onNavigateToWholesale, storefrontImages }: BuyingGuidePageProps) {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  const faqData = [
    {
      q: "What is the minimum order quantity (MOQ) for custom-dyed garments?",
      a: "Our standard MOQ for custom B2B production and dyeings is 50 units per colorway. This threshold includes custom lab-dip approval matches to Pantone TPX or TCX color palettes."
    },
    {
      q: "How does fabric weight (GSM) impact garment durability and shrinkage?",
      a: "GSM (Grams per Square Meter) measures knit density. Heavyweight fabrics (360-500 GSM) use thicker combed ring-spun cotton yarns. Because of the density, these garments maintain structural drape and keep laundry shrinkage within a strict 2% to 3% tolerance."
    },
    {
      q: "What is the difference between pigment dyeing and reactive dyeing?",
      a: "Reactive dyeing creates covalent molecular bonds directly with the cellulose cotton fibers for high colorfastness. Pigment dyeing applies a surface pigment coat using physical binders; washing breaks these bonds down, leaving a high-contrast vintage distress patina."
    },
    {
      q: "Are the fits of your hoodies and tees pre-shrunk?",
      a: "Yes. All of our premium blank blanks undergo high-temperature pre-shrink washes at our textile plant. This stabilizes the knit loops, minimizing torque (skewed side seams) and maintaining precise measurements after washing."
    },
    {
      q: "What shipping terms and customs manifests do you handle?",
      a: "We offer both DDP (Delivered Duty Paid) and DAP shipping methods worldwide. Our logistics desks manage all customs compliance documentation, HS classification codes (e.g., HS 6109.10 for cotton knit tees), and B2B commercial invoices."
    }
  ];

  // Dynamic FAQ JSON-LD Schema Injection
  useEffect(() => {
    const schema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqData.map(item => ({
        "@type": "Question",
        "name": item.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.a
        }
      }))
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'buying-guide-faq-schema';
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => {
      const existing = document.getElementById('buying-guide-faq-schema');
      if (existing) {
        existing.remove();
      }
    };
  }, []);

  const fabricSpecs = [
    {
      name: "240 GSM Single Jersey",
      type: "Tees & Base Layers",
      knit: "100% Combed Ring-Spun Cotton",
      drape: "Structured but fluid base laye",
      shrinkage: "Max 3% on high heat",
      vintageWash: "Excellent fading on seams"
    },
    {
      name: "400 GSM French Terry",
      type: "Midweight Hoodies & Crewnecks",
      knit: "100% Organic Cotton (Unbrushed loops)",
      drape: "Premium boxy streetwear drape",
      shrinkage: "Max 2% stabilized",
      vintageWash: "High-contrast vintage patina"
    },
    {
      name: "450 GSM Heavy Fleece",
      type: "Heavyweight Boxy Hoodies",
      knit: "100% Combed Cotton (Brushed back)",
      drape: "Rigid, architectural silhouette",
      shrinkage: "Max 2% pre-shrunk loop",
      vintageWash: "Vibrant and durable base color"
    },
    {
      name: "500 GSM Heavy Brushed Fleece",
      type: "Ultra-Heavy Outerwear / Joggers",
      knit: "100% Ring-Spun Cotton / Fleece",
      drape: "Extremely rigid, holds boxy silhouette",
      shrinkage: "Less than 1.5% due to high knit density",
      vintageWash: "Coveted industrial vintage fade"
    }
  ];

  const articles: Article[] = [
    {
      id: "shrinkage-tolerances",
      category: "Textile Engineering",
      title: "Shrinkage Tolerances & Fiber Stabilization in Heavyweight Combed Cotton",
      subtitle: "Decoding the mechanics of torque, loop density, and industrial wash cycles.",
      readTime: "6 min read",
      author: "Dr. Marcus Vane, Head of Textile Science",
      date: "June 14, 2026",
      content: [
        "In premium streetwear manufacturing, garment shrinkage is one of the most critical metrics determining B2B client retention. A millimeter shift in the side-seams or chest width can turn a perfect oversized silhouette into a poorly proportioned return item. To prevent this, we study the physics of knit loop relaxation.",
        "Cotton fibers possess high moisture-absorption capabilities and are subject to substantial tension during the spinning and knitting processes. When exposed to water and thermal agitation during consumer laundering, these stretched fibers revert to their natural, relaxed state. This relaxation process is what consumers identify as shrinkage.",
        "At TCA, we combat this through a dual-stabilization protocol. First, we employ high-density ring-spun knitting layouts. By feeding long-staple combed cotton under precise tension control, we minimize the potential energy stored within the knit loops. Second, the completed fabrics undergo industrial compaction and high-heat pre-shrink washes. This process artificially relaxes the cotton grid before cutting. As a result, our 400+ GSM French Terry and heavy brushed fleece products maintain a strict shrinkage tolerance of less than 2.0% on a standard 30°C laundry cycle.",
        "For streetwear brands, selecting pre-stabilized blanks is the single most effective way to protect brand equity. Regular tubular blanks often torque—where the side seams twist around the torso after the first wash—due to uneven relaxation of spiral-knit loops. By using side-seamed, stabilized cotton frames, TCA guarantees that the architectural boxy drape designed in your catalog remains identical wash after wash."
      ],
      specs: {
        "Fiber Base": "100% Long-Staple Combed Cotton",
        "Stabilization": "Industrial Compactor Pre-Shrinking",
        "Torque Limit": "Less than 1.2% skew tolerance",
        "Optimal Wash Spec": "Cold wash, hang dry or low tumble"
      }
    },
    {
      id: "dyeing-chemistry",
      category: "Dye Lab Insight",
      title: "Pigment Dyeing vs Reactive Dyeing Chemistry in Vintage Washes",
      subtitle: "Analyzing molecular covalent bonding against surface-binder wash degradation.",
      readTime: "8 min read",
      author: "Elena Rostov, Chemical Dye Consultant",
      date: "May 28, 2026",
      content: [
        "The visual character of streetwear is defined by its wash. The high-contrast, distressed edges of vintage tees and the deep, saturated tones of graphic hoodies require entirely different dyeing chemistries. Understanding the boundary between reactive dye bonds and pigment binders is essential for B2B brands planning custom colorways.",
        "Reactive dyeing is the gold standard for solid, vibrant colors. Reactive dyes contain active functional groups that chemically react with the hydroxyl (-OH) groups of cotton cellulose. This reaction forms a covalent bond—one of the strongest chemical bonds in nature. Because the dye becomes a permanent structural part of the fiber itself, it exhibits exceptional colorfastness against both light exposure and repeated hot laundering.",
        "Conversely, pigment dyeing is not a chemical reaction. Instead, pigments—which are insoluble color particles—are adhered to the surface of the cotton fibers using a liquid polymer binder matrix. Think of it as micro-encapsulated paint wrapping the outer core of the thread.",
        "During vintage enzyme washing, stone washing, or acid washing, the physical friction breaks down this surface binder. This abrasion exposes the natural, uncolored cotton core beneath, specifically along thick double-stitched seams, collars, and hems. This selective wearing creates the coveted 'vintage fade' look. Brands targeting vintage streetwear aesthetics should specify pigment-dyed bases, while those seeking clean, corporate, or permanent graphics should opt for reactive dyeing to prevent crocking and color bleeding."
      ],
      specs: {
        "Bonding Type": "Covalent Chemical (Reactive) vs Polymer Adhesion (Pigment)",
        "Colorfastness Index": "Grade 4-5 (Reactive) vs Grade 2.5-3 (Pigment)",
        "Fading Potential": "Zero-low (Reactive) vs High-aesthetic (Pigment)",
        "Eco-Certification": "OEKO-TEX Standard 100 Approved"
      }
    },
    {
      id: "pattern-draping",
      category: "Apparel Drafting",
      title: "Modular Pattern Draping & Drop-Shoulder Spec Engineering",
      subtitle: "Why structural seams and armhole curvatures dictate streetwear drape quality.",
      readTime: "5 min read",
      author: "H. Takahashi, Lead Pattern Master",
      date: "April 19, 2026",
      content: [
        "A common mistake in streetwear design is making a garment oversized simply by scaling up all dimensions of a standard graded pattern. This results in excessively long sleeves, gaping neck collars, and fabric pooling under the armpits. True streetwear proportions require modular pattern draping and independent shoulder offsets.",
        "To achieve the signature drop-shoulder silhouette, the shoulder seam must be extended outward by 5 to 8 centimeters. However, as the shoulder seam drops, the armhole depth must be shortened and the sleeve cap angle flattened. This adjustment prevents the armhole from pulling the entire body of the hoodie upward when the wearer lifts their arms.",
        "Furthermore, we utilize high-density ribbing at the waistband and cuffs (typically 450 GSM double-spandex rib). This ribbing grips the waist and wrists, allowing the heavyweight cotton body to balloon slightly over the ribbing, creating a rounded, architectural shape. Without this engineered restriction, a heavyweight hoodie would hang flat, looking like a boxy poncho rather than a premium, structured garment.",
        "TCA's patterns are refined through 3D digital simulation and physical drape testing on custom mannequins. We adjust weight distribution across the chest to ensure the garment sits comfortably without pulling backward. This pattern precision separates standard retail blanks from premium streetwear garments."
      ],
      specs: {
        "Shoulder Type": "Dropped Extended Seams",
        "Ribbing Ratio": "95% Cotton / 5% Spandex (Elastic Memory)",
        "Silhouette": "Rounded Boxy / Anti-Pooling Curved Sleeves",
        "Stitching Spec": "Flatlock reinforce + double-needle topstitch"
      }
    }
  ];

  return (
    <div className="w-full min-h-screen bg-[#fbfbfb] text-[#0a0a0a] selection:bg-[#000000] selection:text-[#ffffff] overflow-x-hidden flex flex-col justify-start relative">
      
      {/* Top Hero Banner */}
      <div className="w-full max-w-[1400px] mx-auto px-6 md:px-12 pt-16 pb-12 relative z-20 space-y-12">
        
        {/* Header */}
        <header className="space-y-4 text-left border-b border-zinc-200 pb-10">
          <div className="flex justify-between items-end">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#0a0a0a]/40 block">
              // TECHNICAL EDITORIAL & RESOURCES
            </span>
            <div className="hidden sm:block font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
              SEO ARCHIVE HUB
            </div>
          </div>
          <h2 
            className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl leading-[0.9] tracking-[0.02em] uppercase text-black font-black"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            EDITORIAL & GUIDE
          </h2>
        </header>

        {/* SECTION 1: STREETWEAR BLANKS BUYING GUIDE */}
        <section className="space-y-8 text-left">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#0a0a0a] uppercase border-b border-black pb-2 max-w-[300px]">
            <Layers size={14} />
            <span>01 // Fabric GSM Specification Matrix</span>
          </div>

          <p className="text-sm md:text-base text-[#0a0a0a]/80 max-w-3xl leading-relaxed">
            Understanding fabric weights and compositions is the foundation of a premium brand. Use our technical matrix below to select the appropriate knit density, drape characteristic, and shrinkage profile for your seasonal collection.
          </p>

          <div className="overflow-x-auto border border-zinc-200 bg-white">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs font-sans">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  <th className="p-4 font-bold">Fabric Blueprint</th>
                  <th className="p-4 font-bold">Target Style</th>
                  <th className="p-4 font-bold">Knit Composition</th>
                  <th className="p-4 font-bold">Drape & Silhouette</th>
                  <th className="p-4 font-bold">Shrinkage Tolerance</th>
                  <th className="p-4 font-bold">Vintage Wash Capability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {fabricSpecs.map((spec, i) => (
                  <tr key={i} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="p-4 font-bold font-mono text-[#0a0a0a]">{spec.name}</td>
                    <td className="p-4 text-[#0a0a0a]/85">{spec.type}</td>
                    <td className="p-4 text-zinc-600 font-mono text-[11px]">{spec.knit}</td>
                    <td className="p-4 text-[#0a0a0a]/80">{spec.drape}</td>
                    <td className="p-4 font-mono text-[#f43f5e] text-[11px]">{spec.shrinkage}</td>
                    <td className="p-4 text-zinc-500">{spec.vintageWash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 2: TECHNICAL BLOG EDITORIALS */}
        <section className="space-y-8 text-left pt-8">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#0a0a0a] uppercase border-b border-black pb-2 max-w-[300px]">
            <BookOpen size={14} />
            <span>02 // Technical Editorial Archive</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {articles.map((article) => (
              <div 
                key={article.id}
                className="border border-zinc-200 bg-white p-6 flex flex-col justify-between hover:border-black hover:shadow-sm transition-all duration-300 group"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-mono tracking-wider text-zinc-400">
                    <span>{article.category.toUpperCase()}</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="text-lg font-black tracking-tight leading-snug uppercase group-hover:text-black transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    {article.subtitle}
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedArticle(article)}
                  className="mt-6 border border-zinc-200 hover:border-black hover:bg-black hover:text-white transition-all w-full py-2 flex items-center justify-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider"
                >
                  <FileText size={12} />
                  <span>Read Article</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: FAQ ACCORDION */}
        <section className="space-y-8 text-left pt-8">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#0a0a0a] uppercase border-b border-black pb-2 max-w-[300px]">
            <HelpCircle size={14} />
            <span>03 // Compliance & FAQ Directory</span>
          </div>

          <div className="max-w-3xl space-y-4">
            {faqData.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div 
                  key={idx} 
                  className="border border-zinc-200 bg-white transition-all duration-300"
                >
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full p-5 flex justify-between items-center text-left hover:bg-zinc-50/50 transition-colors focus:outline-none"
                  >
                    <span className="font-bold text-sm md:text-base uppercase tracking-tight pr-4">
                      {faq.q}
                    </span>
                    <ChevronDown 
                      size={18} 
                      className={`text-zinc-400 transition-transform duration-300 flex-shrink-0 ${isOpen ? 'rotate-180 text-black' : ''}`} 
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-1 text-xs md:text-sm text-zinc-600 border-t border-zinc-100 leading-relaxed font-sans">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: B2B INTERNAL LINKING MATRIX */}
        <section className="border-t border-zinc-200 pt-16 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider font-mono">B2B Core Operations Matrix</h4>
            <p className="text-xs md:text-sm text-[#0a0a0a]/65 max-w-xl mt-2 leading-relaxed">
              Transition from structural study to production implementation. Reserve ready-to-ship catalog blanks, configure wholesale minimums, or query shipping thresholds.
            </p>
          </div>
          <div className="flex gap-4 w-full sm:w-auto">
            <button
              onClick={onNavigateToProducts}
              className="flex-1 sm:flex-none bg-[#0a0a0a] text-white hover:bg-zinc-800 py-3.5 px-6 uppercase font-bold tracking-wider text-[10px] font-mono transition-all text-center"
            >
              Browse Blanks Matrix
            </button>
            <button
              onClick={onNavigateToWholesale}
              className="flex-1 sm:flex-none border border-zinc-300 hover:bg-zinc-50 py-3.5 px-6 uppercase font-bold tracking-wider text-[10px] font-mono transition-all text-[#0a0a0a] text-center"
            >
              Request Custom Quote
            </button>
          </div>
        </section>

      </div>

      {/* ARTICLE DRAWER MODAL */}
      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-[200] flex justify-end">
            {/* Backdrop overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedArticle(null)}
              className="absolute inset-0 bg-black cursor-pointer"
            />
            
            {/* Modal Body */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-[650px] h-full bg-[#fbfbfb] text-[#0a0a0a] border-l border-zinc-300 shadow-[0_0_50px_rgba(0,0,0,0.15)] flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-6 border-b border-zinc-200 flex justify-between items-center select-none bg-white">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono font-black uppercase text-white bg-black px-2 py-0.5">
                    {selectedArticle.category}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400 tracking-wider">
                    // TECH_EDITORIAL
                  </span>
                </div>
                <button 
                  onClick={() => setSelectedArticle(null)}
                  className="p-1.5 border border-zinc-200 hover:border-black transition-colors"
                >
                  <ArrowRight size={14} className="text-zinc-600" />
                </button>
              </div>

              {/* Scrollable Contents */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-left">
                <div className="space-y-2">
                  <span className="text-[10px] font-mono text-zinc-400 block">
                    PUBLISHED: {selectedArticle.date} // BY {selectedArticle.author.toUpperCase()}
                  </span>
                  <h2 
                    className="text-2xl md:text-3xl font-black uppercase tracking-tight leading-tight"
                    style={{ fontFamily: "'Anton', sans-serif" }}
                  >
                    {selectedArticle.title}
                  </h2>
                  <p className="text-sm font-mono text-[#f43f5e] font-semibold">
                    {selectedArticle.subtitle}
                  </p>
                </div>

                {/* Technical Specifications Panel */}
                <div className="border border-zinc-200 bg-white p-4 space-y-2 font-mono text-[11px]">
                  <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest block border-b border-zinc-100 pb-1">// ARTICLE METRICS & DATA CODES</span>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(selectedArticle.specs).map(([key, val]) => (
                      <div key={key}>
                        <span className="text-zinc-400 block uppercase text-[9px]">{key}</span>
                        <span className="font-bold text-[#0a0a0a]">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Article Text Content */}
                <div className="space-y-4 text-sm text-zinc-700 leading-relaxed font-sans font-normal">
                  {selectedArticle.content.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-6 border-t border-zinc-200 bg-white text-center">
                <button 
                  onClick={() => {
                    setSelectedArticle(null);
                    onNavigateToWholesale();
                  }}
                  className="w-full bg-[#0a0a0a] text-white hover:bg-zinc-800 py-3 uppercase text-[10px] font-mono font-bold tracking-wider transition-all flex items-center justify-center gap-2"
                >
                  <Scaling size={12} />
                  <span>Configure wholesale run with these specs</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
