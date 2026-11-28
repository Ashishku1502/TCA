import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, Cookie, Settings, ArrowLeft, Check } from 'lucide-react';
import { getCookie, setCookie } from '../utils/cookies';

interface CookieConsentProps {
  onAccept: () => void;
  onDecline: () => void;
}

export function CookieConsent({ onAccept, onDecline }: CookieConsentProps) {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(true);

  useEffect(() => {
    // Check if consent has already been given or declined
    const consent = getCookie('tca_cookie_consent');
    if (!consent) {
      // Small visual delay before showing
      const timer = setTimeout(() => {
        setVisible(true);
      }, 1500);
      return () => clearTimeout(timer);
    } else {
      // Load saved preferences if they exist
      const analytics = getCookie('tca_cookie_consent_analytics');
      const marketing = getCookie('tca_cookie_consent_marketing');
      setAnalyticsConsent(analytics === 'accepted');
      setMarketingConsent(marketing === 'accepted');
    }
  }, []);

  const handleAcceptAll = () => {
    setCookie('tca_cookie_consent', 'accepted', 365);
    setCookie('tca_cookie_consent_analytics', 'accepted', 365);
    setCookie('tca_cookie_consent_marketing', 'accepted', 365);
    setVisible(false);
    onAccept();
  };

  const handleDeclineAll = () => {
    setCookie('tca_cookie_consent', 'declined', 365);
    setCookie('tca_cookie_consent_analytics', 'declined', 365);
    setCookie('tca_cookie_consent_marketing', 'declined', 365);
    setVisible(false);
    onDecline();
  };

  const handleSavePreferences = () => {
    setCookie('tca_cookie_consent', 'accepted', 365);
    setCookie('tca_cookie_consent_analytics', analyticsConsent ? 'accepted' : 'declined', 365);
    setCookie('tca_cookie_consent_marketing', marketingConsent ? 'accepted' : 'declined', 365);
    setVisible(false);
    if (analyticsConsent || marketingConsent) {
      onAccept();
    } else {
      onDecline();
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ type: 'spring', damping: 25, stiffness: 180 }}
          className="fixed bottom-6 left-6 right-6 md:left-auto md:right-8 md:max-w-md z-[999] bg-[#0c0c0d] border border-white/15 p-6 shadow-[0px_10px_30px_rgba(0,0,0,0.8)] font-sans select-none text-left"
        >
          {/* Subtle noise pattern inside banner */}
          

          <div className="relative z-10">
            {!showPreferences ? (
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/5 border border-white/10 flex items-center justify-center rounded-lg">
                      <Cookie className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h4 className="text-sm font-semibold text-white">
                      Cookie Preferences
                    </h4>
                  </div>
                  <button
                    onClick={() => setShowPreferences(true)}
                    className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-white/75 hover:text-white transition-all cursor-pointer"
                    title="Manage Preferences"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Description */}
                <p className="text-xs leading-relaxed text-white/75 font-light">
                  We use cookies to save your active shopping cart, remember your custom workspace edits, and keep you signed in. Just normal, helpful stuff—we don't track you across the web or sell your info. Sound good?
                </p>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDeclineAll}
                    className="py-2.5 px-4 bg-transparent border border-white/10 hover:border-white/30 text-white/70 hover:text-white text-xs font-medium transition-all text-center rounded-md cursor-pointer"
                  >
                    No, thanks
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="py-2.5 px-4 bg-white text-black hover:bg-transparent hover:text-white border border-white text-xs font-semibold transition-all text-center rounded-md cursor-pointer"
                  >
                    Yep, sounds good!
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Header with Back button */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowPreferences(false)}
                    className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-white/75 hover:text-white transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <h4 className="text-sm font-semibold text-white">
                    Customize Settings
                  </h4>
                </div>

                {/* Granular Toggles */}
                <div className="space-y-3 pt-1">
                  {/* Essential */}
                  <div className="flex items-start justify-between gap-4 p-2 bg-white/[0.02] border border-white/5 rounded-md">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-white">Essential Cookies</span>
                        <span className="text-[9px] px-1.5 py-0.5 bg-white/10 text-white/70 rounded font-semibold uppercase tracking-wider scale-90 origin-left">Always On</span>
                      </div>
                      <p className="text-[10px] text-white/50 leading-relaxed font-light">
                        Required for basic site functions like cart, checkout terms, and login sessions.
                      </p>
                    </div>
                    <div className="w-9 h-5 bg-emerald-500/20 border border-emerald-500/30 rounded-full p-0.5 flex items-center justify-end opacity-70">
                      <div className="w-3.5 h-3.5 bg-emerald-400 rounded-full flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
                      </div>
                    </div>
                  </div>

                  {/* Analytics */}
                  <div className="flex items-start justify-between gap-4 p-2 bg-white/[0.02] border border-white/5 rounded-md">
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-white">Analytics & Performance</span>
                      <p className="text-[10px] text-white/50 leading-relaxed font-light">
                        Helps us improve our catalog, loading speeds, and detect user interface errors.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnalyticsConsent(!analyticsConsent)}
                      className={`w-9 h-5 rounded-full p-0.5 transition-all duration-200 focus:outline-none border border-white/10 flex items-center cursor-pointer ${
                        analyticsConsent ? 'bg-emerald-500/20 border-emerald-500/40 justify-end' : 'bg-white/5 justify-start'
                      }`}
                    >
                      <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${
                        analyticsConsent ? 'bg-emerald-400' : 'bg-white/30'
                      }`} />
                    </button>
                  </div>

                  {/* Promotional */}
                  <div className="flex items-start justify-between gap-4 p-2 bg-white/[0.02] border border-white/5 rounded-md">
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-white">Marketing & Promotion</span>
                      <p className="text-[10px] text-white/50 leading-relaxed font-light">
                        Used for coordinating product drops and notifying you about custom releases.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMarketingConsent(!marketingConsent)}
                      className={`w-9 h-5 rounded-full p-0.5 transition-all duration-200 focus:outline-none border border-white/10 flex items-center cursor-pointer ${
                        marketingConsent ? 'bg-emerald-500/20 border-emerald-500/40 justify-end' : 'bg-white/5 justify-start'
                      }`}
                    >
                      <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${
                        marketingConsent ? 'bg-emerald-400' : 'bg-white/30'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Save Button */}
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  className="w-full py-2.5 px-4 bg-white text-black hover:bg-transparent hover:text-white border border-white text-xs font-semibold transition-all text-center rounded-md cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
