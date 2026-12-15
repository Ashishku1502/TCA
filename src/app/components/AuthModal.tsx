import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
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
  const [showSignInPass, setShowSignInPass] = useState(false);
  const [showSignUpPass, setShowSignUpPass] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput;
    if (!email || !password) {
      setAuthError('Email and password are required.');
      return;
    }

    setIsVerifying(true);
    setAuthError('');
    setNeedsVerificationEmail('');

    try {
      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        const msg = (authError.message || '').toLowerCase();
        if (msg.includes('email not confirmed')) {
          setNeedsVerificationEmail(email);
        }
        if (msg.includes('invalid login credentials')) {
          throw new Error('Incorrect email or password. New users must register on Sign Up first, or click Forgot Password? below.');
        }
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
        .maybeSingle();

      if (profileError || !profile) {
        // Fallback: create a profile if it doesn't exist yet for some reason
        const fallbackName = authData.user.user_metadata?.name || email.split('@')[0];
        const fallbackLocation = authData.user.user_metadata?.location || 'Berlin, Germany';
        let { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .upsert({
            id: authData.user.id,
            name: fallbackName,
            email: email,
            role: 'customer',
            tier: 'regular',
            location: fallbackLocation,
          }, { onConflict: 'id' })
          .select()
          .maybeSingle();

        if (createError && String(createError.message || '').includes('role')) {
          const retry = await supabase
            .from('profiles')
            .upsert({
              id: authData.user.id,
              name: fallbackName,
              email: email,
              tier: 'regular',
              location: fallbackLocation,
            }, { onConflict: 'id' })
            .select()
            .maybeSingle();
          newProfile = retry.data;
          createError = retry.error;
        }

        if (createError && !newProfile) {
          console.warn('Profile fallback upsert warning:', createError);
        }

        const customer: Customer = {
          id: authData.user.id,
          name: newProfile?.name || fallbackName,
          email: email,
          totalSpend: 0,
          ordersCount: 0,
          tier: 'regular',
          role: 'customer',
          lastActiveAt: new Date().toLocaleDateString(),
          joinedAt: new Date().toLocaleDateString(),
          location: newProfile?.location || fallbackLocation,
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

        const userRole = (profile.role as Customer['role']) || (profile.tier === 'admin' ? 'owner' : 'customer');
        const isAdminRole = userRole === 'owner' || userRole === 'manager' || userRole === 'staff' || profile.tier === 'admin';

        const customer: Customer = {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          totalSpend,
          ordersCount,
          tier: isAdminRole ? 'admin' : 'regular',
          role: userRole,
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
      setIsVerifying(false);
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
      setAuthError('Name, email, and password are required.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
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
          emailRedirectTo: window.location.origin,
          data: {
            name,
            location,
            birthday: signupBirthday || undefined,
          }
        }
      });

      if (signupErr) {
        const msg = (signupErr.message || '').toLowerCase();
        if (msg.includes('rate limit')) {
          throw new Error('Supabase email rate limit reached. Wait a few minutes, or disable Email Confirmation / add Custom SMTP in Supabase Auth.');
        }
        if (msg.includes('already registered')) {
          throw new Error('This email is already registered. Please switch to Log In.');
        }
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

      try {
        const { error: upsertErr } = await supabase.from('profiles').upsert({
          id: authData.user.id,
          name,
          email,
          role: 'customer',
          tier: 'regular',
          location,
          birthday: signupBirthday || null,
        }, { onConflict: 'id' });
        if (upsertErr && String(upsertErr.message || '').includes('role')) {
          await supabase.from('profiles').upsert({
            id: authData.user.id,
            name,
            email,
            tier: 'regular',
            location,
            birthday: signupBirthday || null,
          }, { onConflict: 'id' });
        }
      } catch (profileSyncErr) {
        console.warn('Profile sync after sign up:', profileSyncErr);
      }

      const newCustomer: Customer = {
        id: authData.user.id,
        name,
        email,
        totalSpend: 0,
        ordersCount: 0,
        tier: 'regular',
        role: 'customer',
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
      setIsVerifying(false);
    } catch (err: any) {
      setIsVerifying(false);
      setAuthError(err.message || 'Error occurred during registration.');
      toast.error('REGISTRATION ERROR', {
        description: err.message || 'Check connection matrix and try again.',
        style: { fontFamily: "'Inter', sans-serif" }
      });
    }
  };

  const handleResendVerification = async () => {
    if (!needsVerificationEmail) return;
    setIsVerifying(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: needsVerificationEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      toast.success('VERIFICATION SENT', {
        description: `A new verification link was sent to ${needsVerificationEmail}.`,
      });
      setNeedsVerificationEmail('');
      setAuthError('');
    } catch (err: any) {
      toast.error('RESEND FAILED', { description: err.message || 'Could not resend verification email.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email) {
      setAuthError('Enter your email address to reset your password.');
      return;
    }
    setIsVerifying(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setResetEmailSent(true);
      toast.success('RESET LINK SENT', {
        description: `Password recovery email sent to ${email}.`,
      });
    } catch (err: any) {
      const msg = (err.message || '').toLowerCase();
      setAuthError(
        msg.includes('rate limit')
          ? 'Supabase email rate limit reached. Wait a few minutes or configure Custom SMTP in Supabase Auth.'
          : (err.message || 'Could not send reset email.')
      );
    } finally {
      setIsVerifying(false);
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
                    setShowForgotPassword(false);
                    setResetEmailSent(false);
                    setNeedsVerificationEmail('');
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
                    setShowForgotPassword(false);
                    setResetEmailSent(false);
                    setNeedsVerificationEmail('');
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
                    setShowForgotPassword(false);
                    setResetEmailSent(false);
                    setNeedsVerificationEmail('');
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
                  {activeTab === 'signin' && showForgotPassword && (
                    <form onSubmit={handleResetPassword} className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-sans">
                          Account Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={emailInput}
                          onChange={(e) => {
                            setEmailInput(e.target.value);
                            if (authError) setAuthError('');
                            if (resetEmailSent) setResetEmailSent(false);
                          }}
                          placeholder="you@example.com"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 px-4 text-xs tracking-wide focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      {resetEmailSent && (
                        <div className="text-[10px] text-emerald-400 bg-emerald-950/20 border border-emerald-500/30 p-3 font-sans">
                          Recovery link sent. Check your inbox and spam folder.
                        </div>
                      )}

                      {authError && (
                        <div className="flex items-center gap-2 text-[9px] text-red-500 uppercase font-semibold font-sans tracking-wider bg-red-950/15 border border-red-500/20 p-3 leading-tight">
                          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          <span>{authError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isVerifying}
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs disabled:opacity-50 cursor-pointer"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>Send Reset Link</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setResetEmailSent(false);
                            setAuthError('');
                          }}
                          className="text-[9px] uppercase font-sans text-white/50 hover:text-white tracking-widest underline cursor-pointer"
                        >
                          Back to Log In
                        </button>
                      </div>
                    </form>
                  )}

                  {activeTab === 'signin' && !showForgotPassword && (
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
                          placeholder="you@example.com"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 px-4 text-xs tracking-wide focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold font-sans">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showSignInPass ? 'text' : 'password'}
                            required
                            value={passwordInput}
                            onChange={(e) => {
                              setPasswordInput(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            placeholder="Enter password"
                            className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3.5 pl-4 pr-11 text-xs tracking-wide focus:outline-none"
                            style={{ fontFamily: "'Inter', sans-serif" }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignInPass(!showSignInPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1 cursor-pointer"
                            title={showSignInPass ? 'Hide password' : 'Show password'}
                          >
                            {showSignInPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {authError && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-[9px] text-red-500 uppercase font-semibold font-sans tracking-wider bg-red-950/15 border border-red-500/20 p-3 leading-tight">
                            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                            <span>{authError}</span>
                          </div>
                          {needsVerificationEmail && (
                            <button
                              type="button"
                              onClick={handleResendVerification}
                              className="w-full py-2 text-[9px] uppercase font-bold tracking-widest border border-white/20 text-white/80 hover:bg-white hover:text-black transition-colors cursor-pointer"
                            >
                              Resend Verification Email
                            </button>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isVerifying}
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs disabled:opacity-50 cursor-pointer"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        <span>{isVerifying ? 'Signing In...' : 'Log In'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-2 flex flex-col items-center gap-2 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(true);
                            setAuthError('');
                          }}
                          className="text-[9px] uppercase font-sans text-white/50 hover:text-white tracking-widest underline cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                        <p className="text-[9px] uppercase font-sans text-white/30 tracking-widest leading-relaxed">
                          Sign in with your registered TCA account email and password.
                        </p>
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
                          placeholder="you@example.com"
                          className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 px-3.5 text-xs tracking-wide focus:outline-none"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-[0.25em] text-white/40 font-bold">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showSignUpPass ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={signupPassword}
                            onChange={(e) => {
                              setSignupPassword(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            placeholder="Min 6 characters"
                            className="w-full bg-transparent border border-white/10 focus:border-white transition-colors py-3 pl-3.5 pr-11 text-xs tracking-wide focus:outline-none"
                            style={{ fontFamily: "'Inter', sans-serif" }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignUpPass(!showSignUpPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1 cursor-pointer"
                            title={showSignUpPass ? 'Hide password' : 'Show password'}
                          >
                            {showSignUpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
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
                        disabled={isVerifying}
                        className="w-full bg-white text-black py-3.5 px-6 flex justify-between items-center font-bold tracking-widest hover:bg-transparent hover:text-white border border-white transition-all duration-300 uppercase text-xs pt-3 mt-2 disabled:opacity-50 cursor-pointer"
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
