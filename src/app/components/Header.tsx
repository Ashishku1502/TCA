import React, { useState, useEffect } from 'react';
import { Menu, Search, X, Heart, ShoppingBag, ArrowRight, User, Bell, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Customer, Notification } from '../types';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  currentPage: 'home' | 'about' | 'services' | 'products' | 'wholesale' | 'faqs' | 'contact' | 'shipping' | 'product-detail' | 'admin' | 'profile' | 'checkout' | 'cart' | 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer' | 'buying-guide';
  setCurrentPage: (page: 'home' | 'about' | 'services' | 'products' | 'wholesale' | 'faqs' | 'contact' | 'shipping' | 'product-detail' | 'admin' | 'profile' | 'checkout' | 'cart' | 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer' | 'buying-guide') => void;
  activeUser: Customer | null;
  whitelistedGuest: boolean;
  onOpenAuth: () => void;
  notifications?: Notification[];
  onMarkAsRead?: (id: string) => void;
  onClearNotifications?: () => void;
  onSelectOrder?: (orderId: string) => void;
}

const menuContainerVariants = {
  open: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.15,
    }
  },
  closed: {
    transition: {
      staggerChildren: 0.04,
      staggerDirection: -1
    }
  }
};

const menuItemVariants = {
  open: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 90, damping: 14 }
  },
  closed: {
    opacity: 0,
    y: -20,
    transition: { duration: 0.15 }
  }
};

export function Header({
  cartCount,
  onOpenCart,
  wishlistCount,
  onOpenWishlist,
  onOpenSearch,
  currentPage,
  setCurrentPage,
  activeUser,
  whitelistedGuest,
  onOpenAuth,
  notifications = [],
  onMarkAsRead = () => { },
  onClearNotifications = () => { },
  onSelectOrder,
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'About', target: 'about' as const },
    { label: 'Services', target: 'services' as const },
    { label: 'Products', target: 'products' as const },
    { label: 'Wholesale', target: 'wholesale' as const },
    { label: 'Buying Guide', target: 'buying-guide' as const },
    { label: 'FAQs', target: 'faqs' as const },
    { label: 'Contact', target: 'contact' as const },
  ];

  const handleNavClick = (target: typeof currentPage) => {
    setCurrentPage(target);
    setIsMobileMenuOpen(false);
    setIsNotificationOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as any });
  };

  const isOverlayMode = currentPage === 'home';
  const displayScrolled = (isScrolled || !isOverlayMode) && !isMobileMenuOpen;

  return (
    <>
      <header
        className={`${isOverlayMode ? 'fixed' : 'sticky'} top-0 left-0 right-0 w-full z-[100] transition-all duration-500 ease-in-out px-5 md:px-8 flex items-center justify-between ${displayScrolled
            ? 'bg-white/72 backdrop-blur-xl backdrop-saturate-[1.8] text-[#1d1d1f] border-b border-[#1d1d1f]/8 py-2.5'
            : 'bg-transparent text-[#ffffff] border-b border-transparent py-4'
          }`}
      >
        {/* LOGO */}
        <div className="w-1/3 lg:w-[180px] xl:w-[220px] lg:flex-shrink-0 flex items-center justify-start">
          <h1
            onClick={() => handleNavClick('home')}
            className="text-lg md:text-xl font-extrabold tracking-[0.15em] cursor-pointer hover:opacity-70 transition-all duration-300 select-none"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            TCA
          </h1>
        </div>

        {/* DESKTOP MENU */}
        <nav className="hidden lg:flex items-center justify-center gap-5 xl:gap-7 flex-1">
          {navLinks.map((link) => {
            const isActive = currentPage === link.target;
            return (
              <button
                key={link.target}
                onClick={() => handleNavClick(link.target)}
                className={`relative text-[12px] font-normal tracking-normal py-1.5 px-0.5 hover:opacity-100 transition-all duration-300 whitespace-nowrap ${isActive
                    ? (displayScrolled ? 'text-[#1d1d1f] font-medium' : 'text-white font-medium')
                    : (displayScrolled ? 'text-[#1d1d1f]/60 hover:text-[#1d1d1f]' : 'text-white/65 hover:text-white')
                  }`}
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                {link.label}
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className={`absolute -bottom-0.5 left-0 right-0 h-[1.5px] rounded-full ${displayScrolled ? 'bg-[#1d1d1f]' : 'bg-white'}`}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* UTILITY BUTTONS */}
        <div className="flex gap-4 md:gap-6 items-center w-1/3 lg:w-[200px] xl:w-[250px] lg:flex-shrink-0 justify-end">
          {/* SEARCH */}
          <button
            onClick={onOpenSearch}
            className={`hidden lg:block hover:scale-110 transition-transform duration-300 p-1 ${displayScrolled ? 'text-[#000000]' : 'text-white'}`}
            aria-label="Open search overlay"
          >
            <Search size={18} strokeWidth={2.0} />
          </button>

          {/* NOTIFICATIONS BELL & DROPDOWN */}
          <div className="relative hidden lg:block">
            <button
              onClick={() => setIsNotificationOpen(!isNotificationOpen)}
              className={`relative hover:scale-110 transition-transform duration-300 p-1 flex items-center ${displayScrolled ? 'text-[#000000]' : 'text-white'}`}
              aria-label="Open notifications"
            >
              <Bell size={18} strokeWidth={2.0} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[#f43f5e] rounded-full border border-black animate-pulse" />
              )}
            </button>
            <AnimatePresence>
              {isNotificationOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="absolute right-[-40px] sm:right-0 mt-4 w-76 sm:w-96 bg-[#0c0c0d] border border-white/15 p-4 z-50 text-left font-sans shadow-[0px_10px_35px_rgba(0,0,0,0.85)] max-h-[400px] overflow-y-auto"
                >
                  <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-3 select-none">
                    <span className="text-[9px] tracking-widest font-black uppercase font-mono text-white/40">// NOTIFICATIONS ({unreadCount})</span>
                    {notifications.length > 0 && (
                      <button
                        onClick={() => {
                          onClearNotifications();
                          setIsNotificationOpen(false);
                        }}
                        className="text-[9px] font-mono font-bold text-white/40 hover:text-white uppercase tracking-wider transition-colors bg-transparent border-0 cursor-pointer"
                      >
                        [ CLEAR ALL ]
                      </button>
                    )}
                  </div>
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                      <div className="text-center py-8 text-white/20 text-[10px] font-mono uppercase tracking-widest leading-relaxed select-none">
                        No updates yet.<br />We'll let you know when things change.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setIsNotificationOpen(false);
                            if (onMarkAsRead) {
                              onMarkAsRead(n.id);
                            }

                            // Extract order reference code if present
                            const messageText = n.message || '';
                            const titleText = n.title || '';
                            const orderMatch = (titleText + ' ' + messageText).match(/(TCA-\d+|B2B-DRAFT-\d+)/);

                            if (orderMatch && onSelectOrder) {
                              onSelectOrder(orderMatch[0]);
                            } else {
                              handleNavClick('profile');
                            }
                          }}
                          className={`p-3 border transition-all flex flex-col gap-1.5 relative cursor-pointer ${n.read
                              ? 'bg-transparent border-white/5 opacity-50'
                              : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                            }`}
                        >
                          <div className="flex justify-between items-start gap-3">
                            <span className="text-xs font-bold text-white tracking-wide leading-snug">{n.title}</span>
                            {!n.read && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkAsRead(n.id);
                                }}
                                className="text-emerald-400 hover:text-white transition-colors p-0.5 bg-transparent border-0 cursor-pointer"
                                title="Mark as read"
                              >
                                <Check size={12} strokeWidth={2.5} />
                              </button>
                            )}
                          </div>
                          <p className="text-[10px] text-white/70 leading-relaxed font-light font-sans">{n.message}</p>
                          <div className="flex justify-between items-center text-[8px] text-white/30 font-mono uppercase mt-1 border-t border-white/[0.04] pt-1">
                            <span className={`px-1 rounded-sm border ${n.type === 'promo'
                                ? 'text-amber-400 border-amber-500/20 bg-amber-500/5'
                                : n.type === 'wholesale'
                                  ? 'text-indigo-400 border-indigo-500/20 bg-indigo-500/5'
                                  : n.type === 'drop'
                                    ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5'
                                    : 'text-zinc-400 border-zinc-700 bg-zinc-800/10'
                              }`}>{n.type}</span>
                            <span>{n.createdAt}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* USER PROFILE / AUTH */}
          <button
            onClick={() => {
              if (activeUser || whitelistedGuest) {
                handleNavClick('profile');
              } else {
                onOpenAuth();
              }
            }}
            className={`hidden lg:flex hover:scale-110 transition-transform duration-300 p-1 items-center gap-1.5 ${displayScrolled ? 'text-[#000000]' : 'text-white'} ${currentPage === 'profile' ? 'opacity-100 scale-110' : 'opacity-85'}`}
            aria-label="Open brand hub"
          >
            <User size={18} strokeWidth={2.0} />
            {(activeUser || whitelistedGuest) && (
              <span className={`text-[8px] uppercase tracking-widest font-extrabold hidden sm:inline-block font-mono border px-1 ${displayScrolled ? 'border-black text-black' : 'border-white text-white'}`}>
                {activeUser ? activeUser.tier : 'guest'}
              </span>
            )}
          </button>

          {/* WISHLIST */}
          <button
            onClick={onOpenWishlist}
            className={`hidden lg:flex relative hover:scale-110 transition-transform duration-300 p-1 items-center ${displayScrolled ? 'text-[#000000]' : 'text-white'}`}
            aria-label="Open saved archives"
          >
            <Heart size={18} strokeWidth={2.0} />
            {wishlistCount > 0 && (
              <motion.span
                key={`wishlist-${wishlistCount}`}
                initial={{ scale: 0.6 }}
                animate={{ scale: [1, 1.4, 0.95, 1] }}
                transition={{ type: 'spring', damping: 10, stiffness: 120 }}
                className={`absolute -top-1 -right-2 text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center border ${displayScrolled
                    ? 'bg-[#000000] text-[#ffffff] border-[#ffffff]'
                    : 'bg-white text-black border-black'
                  }`}
              >
                {wishlistCount}
              </motion.span>
            )}
          </button>

          {/* CART */}
          <button
            onClick={onOpenCart}
            className={`relative hover:scale-110 transition-transform duration-300 p-1 flex items-center ${displayScrolled ? 'text-[#000000]' : 'text-white'}`}
            aria-label="Open checkout cart"
          >
            <ShoppingBag size={18} strokeWidth={2.0} />
            {cartCount > 0 && (
              <motion.span
                key={`cart-${cartCount}`}
                initial={{ scale: 0.6 }}
                animate={{ scale: [1, 1.4, 0.95, 1] }}
                transition={{ type: 'spring', damping: 10, stiffness: 120 }}
                className={`absolute -top-1 -right-2 text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center border ${displayScrolled
                    ? 'bg-[#000000] text-[#ffffff] border-[#ffffff]'
                    : 'bg-white text-black border-black'
                  }`}
              >
                {cartCount}
              </motion.span>
            )}
          </button>

          {/* MOBILE MENU TOGGLE */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`lg:hidden p-1 hover:opacity-75 transition-opacity duration-300 ${displayScrolled ? 'text-[#000000]' : 'text-white'}`}
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* MOBILE FULLSCREEN FROSTED MENU */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 bg-[#0a0a0c]/96 backdrop-blur-2xl text-[#f5f5f7] z-[90] pt-28 pb-12 px-8 flex flex-col justify-between overflow-y-auto lg:hidden"
          >
            {/* MOBILE QUICK ACTIONS */}
            <div className="flex gap-3 items-center border-b border-white/10 pb-5 mb-5 select-none shrink-0">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenSearch();
                }}
                className="flex-1 py-2.5 border border-white/10 flex items-center justify-center gap-2 hover:bg-white/5 transition-all text-[10px] font-mono font-bold tracking-wider"
              >
                <Search size={12} /> SEARCH
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (activeUser || whitelistedGuest) {
                    handleNavClick('profile');
                  } else {
                    onOpenAuth();
                  }
                }}
                className="flex-1 py-2.5 border border-white/10 flex items-center justify-center gap-2 hover:bg-white/5 transition-all text-[10px] font-mono font-bold tracking-wider"
              >
                <User size={12} /> {activeUser ? (activeUser.tier || 'member').toUpperCase() : 'ACCOUNT'}
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenWishlist();
                }}
                className="flex-1 py-2.5 border border-white/10 flex items-center justify-center gap-2 hover:bg-white/5 transition-all text-[10px] font-mono font-bold tracking-wider"
              >
                <Heart size={12} /> SAVED ({wishlistCount})
              </button>
            </div>

            {/* Nav list container */}
            <motion.nav
              variants={menuContainerVariants}
              initial="closed"
              animate="open"
              exit="closed"
              className="flex flex-col gap-2 text-left"
            >
              {navLinks.map((link, idx) => {
                const isActive = currentPage === link.target;
                const specLabels: Record<string, string> = {
                  about: 'brand_archive',
                  services: 'manufacturing',
                  products: 'blanks_matrix',
                  wholesale: 'order_intake',
                  'buying-guide': 'editorial_hub',
                  faqs: 'compliance',
                  contact: 'connect_desk'
                };
                const specLabel = specLabels[link.target] || 'system';

                return (
                  <motion.button
                    key={link.target}
                    variants={menuItemVariants}
                    onClick={() => handleNavClick(link.target)}
                    className={`text-3xl font-light tracking-[0.05em] lowercase py-4 border-b border-white/5 w-full text-left flex justify-between items-center group cursor-pointer transition-colors duration-300 ${isActive ? 'text-white font-medium' : 'text-white/60 hover:text-white'
                      }`}
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="text-[10px] font-mono text-white/30">0{idx + 1} //</span>
                      <span className="font-sans leading-none">{link.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[8px] font-mono text-white/20 tracking-wider uppercase group-hover:text-white/40 transition-colors">
                        [{specLabel}]
                      </span>
                      <ArrowRight size={14} className="text-white/40 group-hover:text-white transition-colors group-hover:translate-x-1 duration-300" />
                    </div>
                  </motion.button>
                );
              })}
            </motion.nav>

            {/* B2B Footer info in mobile menu */}
            <div className="pt-6 border-t border-white/5 flex flex-col gap-4 text-left select-none">
              <div
                className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono"
              >
                TCA GARMENT SERVICES // GLOBAL
              </div>
              <div className="text-[10px] text-white/50 leading-relaxed font-light font-sans max-w-sm">
                Premium wholesale apparel manufacturer and blanks supply. Built with architectural drape, heavyweight cotton composition, and double-needle lockstitching details.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
