import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, Key, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Customer } from '../types';
import { supabase } from '../lib/supabase';
import confetti from 'canvas-confetti';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  onLoginSuccess: (user: Customer) => void;
  onWhitelistSuccess: () => void;
  onRegisterCustomer: (customer: Customer) => void;
}

export function AuthModal({ isOpen, onClose, customers, onLoginSuccess, onWhitelistSuccess, onRegisterCustomer }: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'whitelist'>('signin');

  // Login inputs
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  // Sign up inputs
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupLocation, setSignupLocation] = useState('');
  const [signupBirthday, setSignupBirthday] = useState('');

  // Access code input
  const [passcodeInput, setPasscodeInput] = useState('');

  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();
    if (!email || !password) return;

    setIsVerifying(true);
    setAuthError('');

    const isRecognizedAdminEmail =
      email === 'teamaccelry@gmail.com' ||
      email === 'padala.rohit12@gmail.com' ||
      email === 'admin@tcablanks.com' ||
      email === 'admin@tcagarmentservices.com' ||
      email === 'admin';

    const configuredMasterKey = typeof window !== 'undefined' ? (localStorage.getItem('tca_owner_master_passcode') || 'TCA-OWNER-2026!') : 'TCA-OWNER-2026!';
    const passUpper = password.toUpperCase();
    const passLower = password.toLowerCase();
    const isMasterPasskey = 
      password === configuredMasterKey || 
      passUpper === 'TCA-OWNER-2026!' || 
      passLower === 'admin123' ||
      passLower === 'admin';

    // 0. Direct Owner / Admin Master Verification
    if (isRecognizedAdminEmail && isMasterPasskey) {
      sessionStorage.setItem('tca_owner_session', 'authenticated');
      localStorage.setItem('tca_owner_session', 'authenticated');

      const adminCustomer: Customer = {
        id: 'admin-master-session',
        name: email === 'padala.rohit12@gmail.com' ? 'Rohit Padala' : 'TCA Operations',
        email: email === 'admin' ? 'teamaccelry@gmail.com' : email,
        totalSpend: 154200,
        ordersCount: 42,
        tier: 'admin',
        lastActiveAt: new Date().toLocaleDateString(),
        joinedAt: '01/01/2026',
        location: 'Berlin, Germany',
        wholesaleStatus: 'approved',
        wholesaleDiscount: 25,
        companyName: 'TCA Garment Services GmbH',
      };

      onLoginSuccess(adminCustomer);
      confetti({
        particleCount: 80,
        spread: 50,
        colors: ['#ffffff', '#10b981'],
      });
      toast.success('ADMIN PRIVILEGES GRANTED', {
        description: `Owner session established for ${adminCustomer.email}.`,
        style: { fontFamily: "'Inter', sans-serif" }
      });
      setEmailInput('');
      setPasswordInput('');
      setIsVerifying(false);
      return;
    }

    try {
      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        throw new Error(authError.message);
      }

      if (!authData.user) {
        throw new Error('User context not found after authentication.');
      }

      // 2. Retrieve user's profile metadata from public.profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        // Fallback: create a profile if it doesn't exist yet for some reason
        const fallbackName = email.split('@')[0];
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            name: fallbackName,
            email: email,
            tier: 'regular',
            location: 'Berlin, Germany',
          })
          .select()
          .single();

        if (createError || !newProfile) {
          throw new Error('Could not synchronize profile metadata.');
        }

        const customer: Customer = {
          id: authData.user.id,
          name: fallbackName,
          email: email,
          totalSpend: 0,
          ordersCount: 0,
          tier: 'regular',
          lastActiveAt: new Date().toLocaleDateString(),
          joinedAt: new Date().toLocaleDateString(),
          location: 'Berlin, Germany',
          wholesaleStatus: 'none',
          wholesaleDiscount: 0,
        };
        onLoginSuccess(customer);
      } else {
        // Calculate spends/orders from orders table
        const { data: orderList } = await supabase
          .from('orders')
          .select('total')
          .eq('customer_email', email);

        const totalSpend = orderList ? orderList.reduce((sum: number, o: any) => sum + Number(o.total), 0) : 0;
        const ordersCount = orderList ? orderList.length : 0;

        const isDesignatedAdmin =
          profile.tier === 'admin' ||
          (profile.email && (
            profile.email.toLowerCase() === 'teamaccelry@gmail.com' ||
            profile.email.toLowerCase() === 'padala.rohit12@gmail.com' ||
            profile.email.toLowerCase() === 'admin@tcablanks.com' ||
            profile.email.toLowerCase() === 'admin@tcagarmentservices.com'
          ));

        const customer: Customer = {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          totalSpend,
          ordersCount,
          tier: isDesignatedAdmin ? 'admin' : 'regular',
          lastActiveAt: new Date().toLocaleDateString(),
          joinedAt: new Date(profile.created_at || Date.now()).toLocaleDateString(),
          location: profile.location || 'Berlin, Germany',
          companyName: profile.company_name,
          companyNumber: profile.company_number,
          vatNumber: profile.vat_number,
          wholesaleLicenseUrl: profile.wholesale_license_url,
          wholesaleStatus: profile.wholesale_status || 'none',
          wholesaleDiscount: Number(profile.wholesale_discount || 0),
        };

        if (customer.tier === 'admin') {
          sessionStorage.setItem('tca_owner_session', 'authenticated');
          localStorage.setItem('tca_owner_session', 'authenticated');
        }

        onLoginSuccess(customer);
      }

      confetti({
        particleCount: 80,
        spread: 50,
        colors: ['#ffffff', '#a3a39e'],
      });

      toast.success('LOGIN SUCCESSFUL', {
        description: `Authenticated brand account session.`,
        style: { fontFamily: "'Inter', sans-serif" }
      });

      setEmailInput('');
      setPasswordInput('');
    } catch (err: any) {
      setIsVerifying(false);
      setAuthError(err.message || 'Invalid email or password.');
      toast.error('ACCESS REJECTED', {
        description: err.message || 'Verification of security files failed.',
        style: { fontFamily: "'Inter', sans-serif" }
      });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = signupEmail.trim().toLowerCase();
    const password = signupPassword;
    const name = signupName.trim();
    const location = signupLocation.trim() || 'Berlin, Germany';

    if (!email || !password || !name) {
      toast.error('Missing Details', {
        description: 'Name, email, and password credentials are mandatory.',
        style: { fontFamily: "'Inter', sans-serif" }
      });
      return;
    }

    setIsVerifying(true);
    setAuthError('');

    try {
      // 1. Sign up user in Supabase Auth with metadata (which the DB trigger automatically copies into profiles)
      const { data: authData, error: signupErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            location,
            birthday: signupBirthday || undefined,
          }
        }
      });

      if (signupErr) {
        throw new Error(signupErr.message);
      }

      if (!authData.user) {
        throw new Error('User registration context rejected by server.');
      }

      // If email confirmation is enabled, session will be null/undefined.
      // We must notify the user to verify their email instead of logging them in automatically.
      if (!authData.session) {
        setIsVerifying(false);
        confetti({
          particleCount: 80,
          spread: 50,
          colors: ['#ffffff', '#a3a39e', '#10b981'],
        });
        toast.success('REGISTRATION SUCCESSFUL', {
          description: `Verification link sent to ${email}. Please check your inbox.`,
          style: { fontFamily: "'Inter', sans-serif" }
        });
        setSignupName('');
        setSignupEmail('');
        setSignupPassword('');
        setSignupLocation('');
        setSignupBirthday('');
        onClose();
        return;
      }

      const newCustomer: Customer = {
        id: authData.user.id,
        name,
        email,
        totalSpend: 0,
        ordersCount: 0,
        tier: 'regular',
        lastActiveAt: new Date().toLocaleDateString(),
        joinedAt: new Date().toLocaleDateString(),
        location,
        wholesaleStatus: 'none',
        wholesaleDiscount: 0,
        birthday: signupBirthday || undefined,
      };

      confetti({
        particleCount: 120,
        spread: 70,
        colors: ['#ffffff', '#a3a39e', '#10b981'],
      });

      toast.success('ACCOUNT CREATED', {
        description: `Welcome to TCA, ${name}. Your brand profile is ready.`,
        style: { fontFamily: "'Inter', sans-serif" }
      });

      onRegisterCustomer(newCustomer);
      onLoginSuccess(newCustomer);

      setSignupName('');
      setSignupEmail('');
      setSignupPassword('');
      setSignupLocation('');
      setSignupBirthday('');
    } catch (err: any) {
      setIsVerifying(false);
      setAuthError(err.message || 'Error occurred during registration.');
      toast.error('REGISTRATION ERROR', {
        description: err.message || 'Check connection matrix and try again.',
        style: { fontFamily: "'Inter', sans-serif" }
      });
    }
  };

  const handleWhitelistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const key = passcodeInput.trim().toUpperCase();
    if (!key) return;

    setIsVerifying(true);
    setAuthError('');

    setTimeout(() => {
      if (key === 'VOID' || key === 'VOID_ACCESS_2026') {
        setIsVerifying(false);
        confetti({
          particleCount: 100,
          spread: 60,
          colors: ['#ffffff', '#d97706'],
        });

        toast.success('ACCESS GRANTED', {
          description: 'Early access unlocked.',
          style: { fontFamily: "'Inter', sans-serif" }
        });
        onWhitelistSuccess();
        setPasscodeInput('');
      } else {
        setIsVerifying(false);
        setAuthError('Invalid access code');
        toast.error('ACCESS DENIED', {
          description: 'Incorrect security key code. Try VOID.',
          style: { fontFamily: "'Inter', sans-serif" }
        });
      }
    }, 1000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* BACKDROP */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!isVerifying ? onClose : undefined}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-0"
          />

          {/* MAIN MODAL CONTAINER */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="relative w-full max-w-[500px] bg-[#0a0a0b] border border-white/10 text-[#fcf9f8] z-10 overflow-hidden shadow-2xl p-8"
          >
            {/* GRAIN OVERLAY */}


            {/* HEADER */}
            <div className="flex justify-between items-center border-b border-white/10 pb-5 mb-6">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-white/40" />
                <span className="text-[10px] font-sans tracking-[0.25em] font-bold text-white/50 uppercase">
                  Login & Registration
                </span>
              </div>
              {!isVerifying && (
                <button
                  onClick={onClose}
                  className="w-8 h-8 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* TAB SELECTOR */}
            {!isVerifying && (
              <div className="grid grid-cols-3 gap-1 mb-6 border-b border-white/5 pb-4">
                <button
                  onClick={() => {
                    setActiveTab('signin');
                    setAuthError('');
                  }}
                  className={`py-2 text-[9px] uppercase font-bold tracking-widest border transition-all duration-300 ${activeTab === 'signin' ? 'bg-white text-black border-white' : 'bg-transparent text-white/40 border-white/5 hover:border-white/20 hover:text-white'}`}
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    setActiveTab('signup');
                    setAuthError('');
                  }}
                  className={`py-2 text-[9px] uppercase font-bold tracking-widest border transition-all duration-300 ${activeTab === 'signup' ? 'bg-white text-black border-white' : 'bg-transparent text-white/40 border-white/5 hover:border-white/20 hover:text-white'}`}
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Sign Up
                </button>
                <button
                  onClick={() => {
                    setActiveTab('whitelist');
                    setAuthError('');
                  }}
                  className={`py-2 text-[9px] uppercase font-bold tracking-widest border transition-all duration-300 ${activeTab === 'whitelist' ? 'bg-white text-black border-white' : 'bg-transparent text-white/40 border-white/5 hover:border-white/20 hover:text-white'}`}
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Access Code
                </button>
              </div>
            )}

            {/* CONTENT FORM */}
            <div className="relative">
              {isVerifying ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="animate-spin w-10 h-10 border-2 border-white border-t-transparent rounded-full" />
                  <span className="text-[10px] uppercase font-sans tracking-[0.2em] text-white/60">
                    Verifying credentials...
                  </span>
                </div>
              ) : (
                <>
                  {activeTab === 'signin' && (
                    <form onSubmit={handleSignIn} className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-sans">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={emailInput}
                          onChange={(e) => {
                            setEmailInput(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER EMAIL ADDRESS"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 px-4 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-sans">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER PASSWORD"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 px-4 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      {authError && (
                        <div className="flex items-center gap-2 text-[9px] text-red-500 uppercase font-semibold font-sans tracking-wider bg-red-950/15 border border-red-500/20 p-3 leading-tight">
                          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          <span>{authError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs animate-pulse"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>Log In</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-2 text-center space-y-2">
                        <p className="text-[9px] uppercase font-sans text-white/30 tracking-widest leading-relaxed">
                          Brand accounts: <button type="button" onClick={() => { setEmailInput('m.lin@tcagarmentservices.com'); setPasswordInput('TCA-B2B-2026!'); }} className="text-white/60 hover:text-white underline font-bold cursor-pointer">m.lin@tcagarmentservices.com</button>
                        </p>
                        <div className="p-2 border border-emerald-500/20 bg-emerald-950/20 flex items-center justify-between gap-2 text-left">
                          <div className="flex flex-col">
                            <span className="text-[8.5px] uppercase font-mono font-bold text-emerald-400 tracking-wider">🔒 OWNER / ADMIN CREDENTIALS</span>
                            <span className="text-[7.5px] font-mono text-white/50">teamaccelry@gmail.com // TCA-OWNER-2026!</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEmailInput('teamaccelry@gmail.com');
                              setPasswordInput('TCA-OWNER-2026!');
                              toast.info('ADMIN CREDENTIALS LOADED', { description: 'Ready to authenticate as Administrator.' });
                            }}
                            className="text-[8px] uppercase font-mono font-bold px-2 py-1 bg-emerald-500 text-black hover:bg-emerald-400 transition-colors shrink-0 cursor-pointer"
                          >
                            AUTO-FILL
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {activeTab === 'signup' && (
                    <form onSubmit={handleSignUp} className="space-y-4 font-sans">
                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={signupName}
                          onChange={(e) => {
                            setSignupName(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER FULL NAME"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={signupEmail}
                          onChange={(e) => {
                            setSignupEmail(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER EMAIL ADDRESS"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          value={signupPassword}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER PASSWORD"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Location <span className="text-white/20">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={signupLocation}
                          onChange={(e) => {
                            setSignupLocation(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="CITY, COUNTRY (E.G. NEW YORK, USA)"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs uppercase tracking-[0.1em] focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Birthday <span className="text-white/20">(Optional, for special rewards)</span>
                        </label>
                        <input
                          type="date"
                          value={signupBirthday}
                          onChange={(e) => {
                            setSignupBirthday(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs text-white/80 focus:outline-none [color-scheme:dark]"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      {authError && (
                        <div className="flex items-center gap-2 text-[9px] text-red-500 uppercase font-semibold font-mono tracking-wider bg-red-950/15 border border-red-500/20 p-3 leading-tight">
                          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          <span>{authError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs pt-3 mt-2"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>Create Account</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {activeTab === 'whitelist' && (
                    <form onSubmit={handleWhitelistSubmit} className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-sans">
                          Enter Access Code
                        </label>
                        <input
                          type="password"
                          required
                          value={passcodeInput}
                          onChange={(e) => {
                            setPasscodeInput(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder="ENTER ACCESS CODE"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 px-4 text-center text-xs uppercase tracking-[0.25em] focus:outline-none font-mono font-bold"
                        />
                      </div>

                      {authError && (
                        <div className="flex items-center gap-2 text-[9px] text-red-500 uppercase font-semibold font-sans tracking-wider bg-red-950/15 border border-red-500/20 p-3 leading-tight">
                          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          <span>{authError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>Unlock Store</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-2 text-center">
                        <p className="text-[9px] uppercase font-sans text-white/20 tracking-widest leading-relaxed">
                          Hint: Enter <span className="text-white/40 underline font-bold select-all">VOID</span> to unlock early access collection benefits.
                        </p>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>

            {/* FOOTER CODES */}
            <div className="border-t border-white/5 pt-5 mt-6 flex justify-between items-center text-[8px] font-sans text-white/20 tracking-wider">
              <span>©2026 THE CLOTHING AGENCY</span>
              <span>Private Access Only</span>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
