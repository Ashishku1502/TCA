import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Globe, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';

interface FooterProps {
  onPlayVideo: () => void;
  onSubscribeEmail?: (email: string) => void;
  onAdminToggle?: () => void;
  onNavigate?: (page: 'home' | 'about' | 'services' | 'products' | 'wholesale' | 'faqs' | 'contact' | 'shipping' | 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer' | 'buying-guide') => void;
}

export function Footer({ onPlayVideo, onSubscribeEmail, onAdminToggle, onNavigate }: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const lastClickRef = useRef<number>(0);

  const handleLogoClick = (e: React.MouseEvent) => {
    const currentTime = Date.now();
    const timeDiff = currentTime - lastClickRef.current;

    if (e.ctrlKey || e.altKey || e.shiftKey || timeDiff < 300) {
      e.preventDefault();
      onAdminToggle?.();
    } else {
      console.log('Secret gateway: Ctrl+Click or Double-Click this giant logo to access TCA Control Panel.');
    }
    lastClickRef.current = currentTime;
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail)) {
      toast.error('INVALID ENTRY', {
        description: 'Provide a valid email format to proceed.',
        style: { fontFamily: "'Outfit', sans-serif", letterSpacing: '0.05em' },
      });
      return;
    }
    setSubscribed(true);
    if (onSubscribeEmail) {
      onSubscribeEmail(newsletterEmail);
    }
    toast.success('SUBSCRIPTION ACTIVE', {
      description: 'You will receive seasonal updates.',
      style: { fontFamily: "'Outfit', sans-serif", letterSpacing: '0.05em' },
    });

    // Invoke welcome_1 edge function trigger
    try {
      const name = newsletterEmail.split('@')[0];
      const { error } = await supabase.functions.invoke('send-invoice', {
        body: {
          type: 'welcome_1',
          email: newsletterEmail,
          name: name
        }
      });
      if (error) {
        console.warn('Welcome email trigger edge function error:', error);
      } else {
        console.log('welcome_1 dispatched securely to subscriber:', newsletterEmail);
      }
    } catch (err) {
      console.warn('Failed to dispatch welcome_1 email:', err);
    }
  };

  return (
    <footer className="relative w-full bg-[#0a0a0a] text-[#fcf9f8] overflow-hidden pt-24 pb-12 border-t border-white/10">
      {/* GRAIN TEXTURE OVERLAY */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.04] mix-blend-overlay z-0"
        style={{ 
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/7/76/1k_Dissolve_Noise_Texture.png')", 
          backgroundRepeat: 'repeat' 
        }}
      />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 flex flex-col justify-between h-full">
        
        {/* TOP ROW: NEWSLETTER & MANIFESTO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 pb-16 border-b border-white/10">
          
          {/* Newsletter Input (5 columns) */}
          <div className="lg:col-span-5 flex flex-col gap-8 justify-between">
            <div>
              <span 
                className="text-[9px] uppercase tracking-[0.3em] font-bold opacity-40 block mb-6"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                [ SEASONAL UPDATES ]
              </span>
              <h3 
                className="text-xl md:text-2xl leading-snug tracking-wide max-w-sm mb-6 font-bold"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Join the archive register for private bulletins.
              </h3>
            </div>
            
            <div className="w-full">
              <form onSubmit={handleSubscribe} className="relative w-full max-w-md mb-4">
                <div className="flex border border-white/20 focus-within:border-white transition-all duration-500 bg-[#0a0a0a]">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder={subscribed ? "SUBSCRIPTION LOCKED" : "ENTER EMAIL"}
                    disabled={subscribed}
                    className="bg-transparent flex-1 text-xs uppercase tracking-[0.15em] focus:outline-none placeholder:text-white/20 disabled:opacity-50 py-4 px-5 text-white"
                    style={{ fontFamily: "'Inter', sans-serif" }}
                    id="footer-email-input"
                  />
                  <button 
                    type="submit" 
                    disabled={subscribed}
                    className="px-6 bg-white text-black border-l border-white/20 hover:bg-transparent hover:text-white transition-all duration-300 flex items-center justify-center disabled:opacity-50"
                    id="footer-email-submit"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <span 
                  className="text-[8px] uppercase tracking-[0.25em] opacity-35 block mt-2 ml-1"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  {subscribed ? "Confirmed" : "By registering you agree to our terms."}
                </span>
              </form>

              {/* WhatsApp CTA */}
              <div className="w-full max-w-md mt-6">
                <button
                  onClick={() => {
                    toast('WHATSAPP SUPPORT', {
                      description: 'Connecting to our WhatsApp support agent...',
                      style: { fontFamily: "'Inter', sans-serif", letterSpacing: '0.05em' },
                    });
                    window.open('https://wa.me/17063060778', '_blank');
                  }}
                  className="w-full bg-transparent hover:bg-white text-white hover:text-black border border-white/20 hover:border-white py-4 px-5 flex justify-between items-center transition-all duration-300 group select-none text-xs font-semibold tracking-[0.15em] rounded-none"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  id="footer-whatsapp-btn"
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-4 h-4 text-white group-hover:text-black transition-colors" />
                    <span>SUPPORT VIA WHATSAPP</span>
                  </div>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>

          {/* Spacer (1 column) */}
          <div className="hidden lg:block lg:col-span-1" />

          {/* Manifesto Statement (6 columns) */}
          <div className="lg:col-span-6 flex flex-col justify-between lg:text-right lg:items-end">
            <span 
              className="text-[9px] uppercase tracking-[0.3em] font-bold opacity-40 block mb-6"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              [ THE CREATIVE DIRECTIVE ]
            </span>
            <blockquote 
              className="text-xl md:text-3xl italic leading-snug opacity-40 max-w-xl mb-8 lg:mb-0"
              style={{ fontFamily: "'Bodoni Moda', serif" }}
            >
              "We reject the fleeting tempo of modern production. The Collaborative Archive exists as a documentation of permanent forms, engineered for endurance, detailed with brutalist clarity."
            </blockquote>
          </div>

        </div>

        {/* MIDDLE ROW: NAV LINKS & METADATA */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-8 py-16 text-xs border-b border-white/10 text-left">
          
          {/* Col 1: Brand Navigation */}
          <div className="lg:col-span-3">
            <span 
              className="text-[9px] uppercase tracking-[0.25em] font-bold opacity-30 block mb-4"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              ARCHIVE
            </span>
            <ul className="flex flex-col gap-2 font-light opacity-60">
              <li><button onClick={() => onNavigate?.('home')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">01 // HOME</button></li>
              <li><button onClick={() => onNavigate?.('about')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">02 // ABOUT US</button></li>
              <li><button onClick={() => onNavigate?.('services')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">03 // SERVICES</button></li>
              <li><button onClick={() => onNavigate?.('products')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">04 // PRODUCTS</button></li>
              <li><button onClick={() => onNavigate?.('buying-guide')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">05 // BUYING GUIDE</button></li>
            </ul>
          </div>

          {/* Col 2: Support */}
          <div className="lg:col-span-3">
            <span 
              className="text-[9px] uppercase tracking-[0.25em] font-bold opacity-30 block mb-4"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              SUPPORT
            </span>
            <ul className="flex flex-col gap-2 font-light opacity-60">
              <li><button onClick={() => onNavigate?.('shipping')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">SHIPPING PROCESS</button></li>
              <li><button onClick={() => onNavigate?.('wholesale')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">WHOLESALE INFO</button></li>
              <li><button onClick={() => onNavigate?.('faqs')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">FAQS REGISTER</button></li>
              <li><button onClick={() => onNavigate?.('contact')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">CONTACT PORTAL</button></li>
            </ul>
          </div>

          {/* Col 3: Socials & Policies */}
          <div className="lg:col-span-3">
            <span 
              className="text-[9px] uppercase tracking-[0.25em] font-bold opacity-30 block mb-4"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              POLICIES &amp; CONNECT
            </span>
            <ul className="flex flex-col gap-2 font-light opacity-60">
              <li><a href="https://www.instagram.com/theclothingagency/" target="_blank" rel="noopener noreferrer" className="hover:opacity-100 hover:text-white transition-all hover:tracking-wide">INSTAGRAM (@THECLOTHINGAGENCY)</a></li>
              <li><button onClick={() => onNavigate?.('privacy')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">PRIVACY</button></li>
              <li><button onClick={() => onNavigate?.('terms')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">TERMS</button></li>
              <li><button onClick={() => onNavigate?.('shipping')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">SHIPPING</button></li>
              <li><button onClick={() => onNavigate?.('refund')} className="hover:opacity-100 hover:text-white transition-all text-left uppercase cursor-pointer">RETURNS</button></li>
              <li>
                <button 
                  onClick={onPlayVideo}
                  className="hover:opacity-100 hover:text-white transition-all hover:tracking-wide cursor-pointer text-left focus:outline-none"
                  id="footer-campaign-film-btn"
                >
                  CAMPAIGN FILM
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Business Contact & Address */}
          <div className="lg:col-span-3 flex flex-col justify-between">
            <div>
              <span 
                className="text-[9px] uppercase tracking-[0.25em] font-bold opacity-30 block mb-4"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                BUSINESS CONTACT
              </span>
              <div className="font-light opacity-70 leading-relaxed mb-4 space-y-1.5 text-[11px]">
                <div className="uppercase font-semibold text-white">TCA Garment Services LLC</div>
                <div>1420 Industrial Way, Los Angeles, CA 90021, USA</div>
                <div>
                  Email: <a href="mailto:sales@theclothingagency.com" className="underline hover:text-white">sales@theclothingagency.com</a>
                </div>
                <div>
                  Phone: <a href="tel:+12135550194" className="underline hover:text-white">+1 (213) 555-0194</a>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 opacity-40">
              <Globe className="w-3.5 h-3.5" />
              <span 
                className="text-[8px] uppercase tracking-[0.2em] font-bold"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Worldwide B2B Fulfillment
              </span>
            </div>
          </div>

        </div>

        {/* BOTTOM ROW: GIANT BRAND ACCENT & COPYRIGHT */}
        <div className="pt-12 flex flex-col gap-8">
          {/* GIANT FOOTER BRANDING (Double click for secret admin portal access) */}
          <div 
            onClick={handleLogoClick}
            className="w-full select-none overflow-hidden cursor-pointer group"
          >
            <h1 
              className="text-[9vw] sm:text-[6rem] md:text-[8rem] lg:text-[10rem] leading-[0.95] uppercase text-white tracking-normal text-center group-hover:text-white/90 group-hover:scale-[1.01] transition-all duration-700 font-extrabold"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              TCA GARMENT SERVICES
            </h1>
          </div>

          {/* FINAL METADATA FOOTNOTE */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-[9px] uppercase tracking-[0.25em] opacity-40">
            <span style={{ fontFamily: "'Outfit', sans-serif" }}>
              ©2026 THE COLLABORATIVE ARCHIVE. ALL RIGHTS RESERVED.
            </span>
            <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center md:justify-end" style={{ fontFamily: "'Outfit', sans-serif" }}>
              <button onClick={() => onNavigate?.('terms')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">Terms of Use</button>
              <button onClick={() => onNavigate?.('privacy')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">Privacy Policy</button>
              <button onClick={() => onNavigate?.('refund')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">Refund Policy</button>
              <button onClick={() => onNavigate?.('cookie')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">Cookie Policy</button>
              <button onClick={() => onNavigate?.('gdpr')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">GDPR</button>
              <button onClick={() => onNavigate?.('disclaimer')} className="hover:opacity-100 transition-opacity cursor-pointer focus:outline-none uppercase">Disclaimers</button>
              <button 
                onClick={() => {
                  window.location.hash = 'owner-portal';
                  onAdminToggle?.();
                }} 
                className="hover:opacity-100 hover:text-white transition-all cursor-pointer focus:outline-none uppercase text-white/30 flex items-center gap-1 font-mono tracking-wider ml-1"
                title="Restricted Owner Access Portal"
              >
                [ 🔒 OWNER ACCESS ]
              </button>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
