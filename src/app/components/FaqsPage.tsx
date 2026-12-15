import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Minus, Search, Layers, Scale, Cpu, Truck, 
  HelpCircle, CheckCircle2, FileText, Send
} from 'lucide-react';
import { toast } from 'sonner';

interface FaqItem {
  id: number;
  question: string;
  answer: string;
  dept: string;
  code: string;
  revised: string;
}

interface FaqGroup {
  category: string;
  items: FaqItem[];
}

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

export function FaqsPage() {
  const [activeFaqId, setActiveFaqId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Support Ticket Form States
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [customInquiry, setCustomInquiry] = useState('');
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [ticketLogs, setTicketLogs] = useState<string[]>([]);
  const [ticketStep, setTicketStep] = useState(0);
  const [generatedTicketId, setGeneratedTicketId] = useState('');

  const terminalLogs = [
    'Reading message...',
    'Checking help guide...',
    'Preparing to send to our team...',
    'Creating support ticket...',
    'Sending message to our manager...'
  ];

  useEffect(() => {
    if (!isSubmittingTicket) return;
    
    if (ticketStep < terminalLogs.length) {
      const timer = setTimeout(() => {
        setTicketLogs(prev => [...prev, terminalLogs[ticketStep]]);
        setTicketStep(prev => prev + 1);
      }, 350);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        setTicketSubmitted(true);
        setIsSubmittingTicket(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isSubmittingTicket, ticketStep]);

  const faqGroups: FaqGroup[] = [
    {
      category: 'ORDERING & MOQ',
      items: [
        {
          id: 1,
          question: 'What are your Minimum Order Quantities (MOQs)?',
          answer: 'For our standard blanks that we keep in stock, the minimum order is 50 pieces per style and color. If you want us to do custom cut-and-sew manufacturing from scratch, the minimum is 100 pieces per style and color. We\'ll handle all sizing options for you.',
          dept: 'SALES DEPT',
          code: 'MOQ-01',
          revised: '2026.05.10'
        },
        {
          id: 2,
          question: 'Can I request a custom sample before committing to bulk?',
          answer: 'Yes, definitely! We always recommend making a sample first to make sure you love the fit. We will build a single prototype based on your design—with your colors, prints, or embroidery—and mail it to you. The sample fee is credited right back to you once you place your bulk order.',
          dept: 'PRODUCTION QA',
          code: 'SAM-02',
          revised: '2026.05.12'
        },
        {
          id: 3,
          question: 'Do you support custom quotes outside the standard numbers?',
          answer: 'Yes, we do. While we list our standard prices online, we love custom projects and large orders. If you need a huge run (1,000+ pieces) or have a unique, custom design, send us a message and we\'ll give you a personalized quote.',
          dept: 'SALES DEPT',
          code: 'QUO-03',
          revised: '2026.05.20'
        }
      ],
    },
    {
      category: 'FABRICS & SEWING',
      items: [
        {
          id: 4,
          question: 'What raw materials and fabric weights do you offer?',
          answer: 'We work with all kinds of high-quality fabrics, from organic heavyweight cotton to soft fleece, waffle knits, and weatherproof nylons. Our fabric weights start at a thick 280 GSM for t-shirts and go up to an incredibly heavy 500 GSM for hoodies and sweatpants.',
          dept: 'TEXTILE LAB',
          code: 'FAB-04',
          revised: '2026.05.15'
        },
        {
          id: 5,
          question: 'Do you handle custom tags, neck labels, and packaging?',
          answer: 'Yes, we do. We can sew on your neck labels, add tear-away tags, stitch care instructions inside, and pack everything in eco-conscious, compostable bags ready for your customers.',
          dept: 'FINISHING QA',
          code: 'FIN-05',
          revised: '2026.05.18'
        },
        {
          id: 6,
          question: 'Are your fabrics pre-shrunk or direct-dyed?',
          answer: 'Yes, all of our cotton is pre-shrunk at high temperatures so it won\'t shrink in your washing machine (we keep shrinkage under 2-3%). We offer standard dyeing, eco-friendly enzyme washes, and direct pigment dyeing for that soft, faded vintage look.',
          dept: 'DYEHOUSE QA',
          code: 'DYE-06',
          revised: '2026.05.22'
        }
      ],
    },
    {
      category: 'SHIPPING',
      items: [
        {
          id: 7,
          question: 'What shipping methods are supported for cargo distribution?',
          answer: 'We ship all over the world. If you need your order fast, we can ship it by air courier. For giant wholesale orders, we ship via sea freight in large cargo containers straight to your local port to save you money.',
          dept: 'SHIPPING DEPT',
          code: 'LOG-07',
          revised: '2026.05.14'
        },
        {
          id: 8,
          question: 'How are customs duties and brokerage fees managed?',
          answer: 'We take care of all the paperwork, including custom invoices, packaging lists, and certificates of origin. Our shipping team is always here to help you get your boxes cleared through customs smoothly.',
          dept: 'SHIPPING DEPT',
          code: 'DUT-08',
          revised: '2026.05.25'
        }
      ],
    }
  ];

  const categories = [
    { id: 'ALL', label: 'ALL QUESTIONS' },
    { id: 'ORDERING & MOQS', label: 'ORDERING & MOQ' },
    { id: 'FABRICATION & MANUFACTURING', label: 'FABRICS & SEWING' },
    { id: 'SHIPPING & PORT ROUTING', label: 'SHIPPING' }
  ];

  const handleToggleFaq = (id: number) => {
    setActiveFaqId(activeFaqId === id ? null : id);
  };

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setActiveFaqId(null);
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail || !customInquiry) {
      toast.error('Required Fields Missing', {
        description: 'Complete all fields to send your message.',
      });
      return;
    }

    const tid = `TCA-TK-${Math.floor(Math.random() * 90000) + 10000}`;
    setGeneratedTicketId(tid);
    setTicketLogs([]);
    setTicketStep(0);
    setIsSubmittingTicket(true);
  };

  const handleCloseTicket = () => {
    setTicketSubmitted(false);
    setIsSubmittingTicket(false);
    setClientName('');
    setClientEmail('');
    setCustomInquiry('');
    setTicketLogs([]);
    setTicketStep(0);
    setGeneratedTicketId('');
  };

  // Filter groups by Category AND Search Query
  const filteredGroups = faqGroups
    .map(group => {
      // Map B2B categories in UI to underlying category strings
      let matchCategory = group.category;
      if (selectedCategory === 'ORDERING & MOQS') matchCategory = 'ORDERING & MOQ';
      if (selectedCategory === 'FABRICATION & MANUFACTURING') matchCategory = 'FABRICS & SEWING';
      if (selectedCategory === 'SHIPPING & PORT ROUTING') matchCategory = 'SHIPPING';

      const isCategoryMatch = selectedCategory === 'ALL' || group.category === matchCategory;
      const matchedItems = isCategoryMatch
        ? group.items.filter(
            item => 
              (item.question || '').toLowerCase().includes((searchQuery || '').toLowerCase()) ||
              (item.answer || '').toLowerCase().includes((searchQuery || '').toLowerCase())
          )
        : [];
      return { ...group, items: matchedItems };
    })
    .filter(group => group.items.length > 0);

  return (
    <div className="w-full relative selection:bg-[#0a0a0a] selection:text-[#fbfbfb] overflow-hidden">

      {/* SECTION 1: FAQ ACCORDIONS (WHITE BACKGROUND) */}
      <section className="w-full bg-[#fbfbfb] text-[#0a0a0a] py-16 md:py-24 px-6 md:px-12 relative border-b border-zinc-200">
        <div className="absolute left-6 right-6 top-6 flex justify-between items-center text-[9px] tracking-widest text-[#0a0a0a]/30 select-none">
          <span>TCA GARMENT SERVICES // SUPPORT CORE</span>
          <span>FAQ REGISTERS 2026</span>
        </div>

        <div className="max-w-[900px] mx-auto space-y-12 md:space-y-16 pt-8">
          
          {/* HEADER SECTION */}
          <div className="text-left space-y-4">
            <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#0a0a0a]/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
              // FREQUENTLY ASKED QUESTIONS
            </span>
            <StaggeredHeader 
              lines={["FREQUENTLY ASKED", "QUESTIONS"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl"
            />
            <p className="text-sm text-[#0a0a0a]/55 max-w-xl font-semibold leading-relaxed pt-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Here are quick, honest answers to help you understand how we make, dye, and ship your garments.
            </p>
          </div>

          {/* INTERACTIVE CATEGORY QUICK TAGS */}
          <div className="flex flex-wrap gap-2.5 justify-start border-b border-black/5 pb-6">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`relative px-5 py-3 text-[10px] font-mono font-extrabold uppercase tracking-[0.15em] transition-all duration-300 border border-zinc-200 ${
                    isSelected ? 'text-[#fbfbfb] border-black' : 'text-[#0a0a0a] hover:bg-black/[0.02] bg-white'
                  }`}
                >
                  <span className="relative z-10">{cat.label}</span>
                  {isSelected && (
                    <motion.div 
                      layoutId="activeFaqCategoryTag"
                      className="absolute inset-0 bg-black -z-0"
                      transition={{ type: 'spring', damping: 20, stiffness: 220 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* SEARCH BAR WIDGET */}
          <div className="relative w-full border border-black/10 bg-white p-1 hover:border-black/30 focus-within:border-black transition-colors duration-300">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH THE FAQ DATABASE..."
              className="w-full bg-transparent text-xs uppercase tracking-widest font-black py-4.5 pl-12 pr-6 focus:outline-none placeholder:text-black/20 text-black font-mono"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-black/35 pointer-events-none" />
          </div>

          {/* ACCORDION FAQS LIST */}
          <div className="space-y-16">
            {filteredGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-6 text-left">
                <div className="flex justify-between items-baseline border-b border-black/10 pb-2.5 font-mono">
                  <span className="text-[9px] uppercase tracking-[0.3em] font-extrabold text-black/35">
                    [ DEPARTMENT SECTOR ]
                  </span>
                  <h3 
                    className="text-xs sm:text-sm uppercase tracking-[0.25em] font-black text-black"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {group.category}
                  </h3>
                </div>
                
                <div className="divide-y divide-black/5 border border-black/10 bg-white shadow-sm overflow-hidden">
                  {group.items.map((item) => {
                    const isOpen = activeFaqId === item.id;
                    
                    return (
                      <div key={item.id} className="w-full transition-all">
                        {/* Accordion Trigger */}
                        <button
                          onClick={() => handleToggleFaq(item.id)}
                          className={`w-full py-6 px-6 sm:px-8 flex justify-between items-center text-left text-sm sm:text-base font-black uppercase tracking-wider transition-all duration-350 focus:outline-none group/btn ${
                            isOpen ? 'bg-[#0a0a0a] text-white' : 'hover:bg-[#0a0a0a] hover:text-white bg-white text-black'
                          }`}
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                        >
                          <span className="pr-6 flex items-center gap-4 sm:gap-6 font-mono">
                            <span className={`text-[10px] ${isOpen ? 'text-white/40' : 'text-black/30 group-hover/btn:text-white/40'}`}>
                              0{item.id} //
                            </span>
                            <span className="transition-transform group-hover/btn:translate-x-1.5 duration-300">{item.question}</span>
                          </span>
                          <div className={`flex-shrink-0 p-1.5 border transition-all duration-350 ${
                            isOpen 
                              ? 'border-white/20 bg-zinc-900 text-white' 
                              : 'border-black/10 bg-[#f4f4f4] text-black group-hover/btn:border-white/20 group-hover/btn:bg-zinc-900 group-hover/btn:text-white'
                          }`}>
                            {isOpen ? <Minus size={10} strokeWidth={3} /> : <Plus size={10} strokeWidth={3} />}
                          </div>
                        </button>
   
                        {/* Accordion Panel */}
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden bg-[#fafafa]"
                            >
                              <div className="p-6 sm:p-8 text-sm sm:text-base text-black/75 leading-relaxed font-sans font-medium space-y-6">
                                <p className="leading-relaxed font-semibold max-w-2xl">{item.answer}</p>
                                
                                {/* Industrial styled spec tags */}
                                <div className="flex flex-wrap gap-2 pt-4 border-t border-black/[0.04]">
                                  <span className="px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest font-extrabold bg-black/[0.04] text-black/55 border border-black/5 rounded-none">
                                    CODE // {item.code}
                                  </span>
                                  <span className="px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest font-extrabold bg-black/[0.04] text-black/55 border border-black/5 rounded-none">
                                    DEPT // {item.dept}
                                  </span>
                                  <span className="px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest font-extrabold bg-black/[0.04] text-black/55 border border-black/5 rounded-none">
                                    LAST UPDATE // {item.revised}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {filteredGroups.length === 0 && (
              <div className="text-center py-16 border border-dashed border-black/10 font-mono">
                <span className="text-xs uppercase tracking-[0.2em] font-black text-black/30">
                  No matching question registers found.
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: SUPPORT INTAKE WIDGET (BLACK BACKGROUND) */}
      <section className="w-full bg-[#0a0a0a] text-white py-16 md:py-20 px-6 md:px-12 relative">
        <div className="max-w-[800px] mx-auto border border-zinc-800 bg-[#121212] p-6 md:p-8 space-y-6 text-left shadow-lg relative">
          <div className="space-y-4 text-left">
            <span className="text-[10px] uppercase tracking-[0.3em] font-extrabold text-white/40 block font-mono">
              // GET IN TOUCH
            </span>
            <StaggeredHeader 
              lines={["HAVE A", "QUESTION?"]} 
              fontSizeClass="text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl"
            />
            <p className="text-xs text-white/60 leading-relaxed font-light" style={{ fontFamily: "'Outfit', sans-serif" }}>
              If you have a question about fabric, fits, or a custom order that we didn't answer above, just drop us a message and we'll get back to you quickly.
            </p>
          </div>

          <div className="h-[1px] bg-zinc-800" />

          {isSubmittingTicket ? (
            /* Minimalist Loading Screen (Dark Variant) */
            <div className="bg-[#121212] border border-zinc-800 p-6 font-mono text-xs space-y-4 min-h-[220px] flex flex-col justify-between text-left">
              <div className="space-y-4">
                <div className="border-b border-zinc-800 pb-3 flex justify-between items-center text-[10px] text-white/40">
                  <span>Processing message...</span>
                  <span>TID: {generatedTicketId}</span>
                </div>
                
                {/* Thin loading line */}
                <div className="w-full bg-zinc-850 h-[2px] overflow-hidden relative mt-2">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(ticketStep / terminalLogs.length) * 100}%` }}
                    className="h-full bg-white"
                    transition={{ duration: 0.3 }}
                  />
                </div>

                <div className="space-y-2 pt-2 text-[10px] text-zinc-400">
                  {ticketLogs.map((log, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <span className="w-1.5 h-1.5 bg-white rounded-full" />
                      <span>{log}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] text-white/40">
                <span>SENDING YOUR MESSAGE</span>
                <span className="font-bold">IN PROCESS</span>
              </div>
            </div>
          ) : ticketSubmitted ? (
            /* Success Response (Dark Variant) */
            <div className="bg-[#0f0f0f] border border-zinc-800 p-6 text-center space-y-4 font-mono">
              <CheckCircle2 className="w-12 h-12 text-white mx-auto animate-bounce" />
              <div className="space-y-2">
                <h4 className="text-sm font-black uppercase tracking-wider text-white">MESSAGE SENT!</h4>
                <p className="text-xs text-white/60 max-w-md mx-auto leading-relaxed">
                  We received your message! We've created support ticket <strong className="text-white">{generatedTicketId}</strong> for you. We will read your inquiry and reply to <strong className="text-white">{clientEmail}</strong> soon.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseTicket}
                className="bg-white text-black hover:bg-zinc-200 transition-colors py-3 px-6 text-[10px] uppercase font-black tracking-wider shadow-sm"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            /* Entry Form */
            <form onSubmit={handleTicketSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-widest font-black text-white/40 block font-mono">
                    01 // YOUR NAME *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-transparent border-b border-zinc-800 focus:border-white p-3 focus:outline-none transition-all text-sm font-mono uppercase tracking-wider text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-widest font-black text-white/40 block font-mono">
                    02 // EMAIL ADDRESS *
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Your email"
                    className="w-full bg-transparent border-b border-zinc-800 focus:border-white p-3 focus:outline-none transition-all text-sm font-mono uppercase tracking-wider text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-widest font-black text-white/40 block font-mono">
                  03 // WHAT'S ON YOUR MIND? *
                </label>
                <textarea
                  required
                  rows={3}
                  value={customInquiry}
                  onChange={(e) => setCustomInquiry(e.target.value)}
                  placeholder="Write your message here..."
                  className="w-full bg-transparent border-b border-zinc-800 focus:border-white p-3 focus:outline-none transition-all text-sm font-mono uppercase tracking-wider text-white leading-relaxed"
                />
              </div>

              <button
                type="submit"
                className="bg-white text-black hover:bg-zinc-200 transition-colors py-4 px-8 uppercase font-black tracking-widest text-[10px] font-mono border border-white flex items-center gap-2 active:translate-y-0.5 shadow-sm"
              >
                <Send className="w-3 h-3" />
                Send Message
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
