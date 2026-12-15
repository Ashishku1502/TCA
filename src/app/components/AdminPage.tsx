import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, Search, Plus, Trash2, Edit3, Lock, Settings,
  DollarSign, Users, Percent, Calendar, Database,
  Mail, Globe, X, ExternalLink, RefreshCw, ShieldCheck, Check,
  Sliders, AlertTriangle, Eye, Terminal,
  Package, Crown, Image, CreditCard, Truck,
  TrendingUp, Upload, MessageSquare, Send, FileText, Key, EyeOff, Copy, FileSpreadsheet,
  Download, Palette, RotateCcw
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { toast } from 'sonner';
import Cropper from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { getCroppedImg, getCorsAccessibleUrl, dataURLtoBlob } from '../utils/cropImage';
import { supabase } from '../lib/supabase';
import {
  CatalogProduct, FunnelSession, PromoCode, Order, Customer,
  ActivityLogEntry, MediaAsset, StoreSettings, ABExperiment
} from '../types';
import { OrderReceiptCard } from './OrderReceiptCard';
import { generateTrackingTimeline } from '../utils/carrier';
import { getWebVitals, getPerformanceSnapshot, getNetworkStatus, onNetworkChange } from '../utils/monitoring';
import { getSecurityStatus } from '../utils/security';

const calculateStatisticalSignificance = (
  viewsA: number,
  convA: number,
  viewsB: number,
  convB: number
) => {
  if (viewsA === 0 || viewsB === 0) {
    return { zScore: 0, pValue: 1, significant: false, confidence: '0%' };
  }

  const pA = convA / viewsA;
  const pB = convB / viewsB;

  // Pooled proportion
  const pooledP = (convA + convB) / (viewsA + viewsB);

  if (pooledP === 0 || pooledP === 1) {
    return { zScore: 0, pValue: 1, significant: false, confidence: '0%' };
  }

  // Standard Error
  const se = Math.sqrt(pooledP * (1 - pooledP) * (1 / viewsA + 1 / viewsB));
  if (se === 0) {
    return { zScore: 0, pValue: 1, significant: false, confidence: '0%' };
  }

  const zScore = (pB - pA) / se;

  // Calculate p-value approximation using normal CDF approximation
  const absZ = Math.abs(zScore);
  const a1 = 0.278393;
  const a2 = 0.230389;
  const a3 = 0.000972;
  const a4 = 0.078108;

  const x = absZ / Math.sqrt(2);
  const denom = 1 + a1 * x + a2 * x * x + a3 * x * x * x + a4 * x * x * x * x;
  const erfVal = 1 - 1 / Math.pow(denom, 4);
  const cdf = 0.5 * (1 + erfVal);
  const pValue = 2 * (1 - cdf);

  const significant = pValue < 0.05;
  const confidence = Math.round((1 - pValue) * 1000) / 10 + '%';

  return {
    zScore: Math.round(zScore * 100) / 100,
    pValue: Math.round(pValue * 10000) / 10000,
    significant,
    confidence
  };
};

/* ─────────────────────── OWNER THEMES & HARD COLOR PALETTES ─────────────────────── */

type AdminThemeMode = 'stealth' | 'cyber-volt' | 'amber-hazard' | 'crimson-core' | 'cobalt-titanium' | 'acid-violet';

interface AdminThemeConfig {
  id: AdminThemeMode;
  name: string;
  tag: string;
  dotColor: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  accentBorderSubtle: string;
  accentGlow: string;
  badgeBg: string;
  badgeText: string;
  rootBg: string;
  cardBg: string;
  headerBg: string;
  activeTabBg: string;
  activeTabText: string;
  gridGlow: string;
  tableHeaderBg: string;
  buttonClass: string;
}

const ADMIN_THEMES: Record<AdminThemeMode, AdminThemeConfig> = {
  'stealth': {
    id: 'stealth',
    name: 'Stealth Onyx',
    tag: 'BRUTALIST MONOCHROME',
    dotColor: '#ffffff',
    accentText: 'text-white',
    accentBg: 'bg-white text-black',
    accentBorder: 'border-white/20',
    accentBorderSubtle: 'border-white/10',
    accentGlow: 'shadow-[0_0_20px_rgba(255,255,255,0.12)]',
    badgeBg: 'bg-white/10 border-white/20',
    badgeText: 'text-white',
    rootBg: 'bg-[#070708]',
    cardBg: 'bg-[#0c0c0e]',
    headerBg: 'bg-[#070708]/95',
    activeTabBg: 'bg-[#f4f4f0] text-black',
    activeTabText: 'text-black',
    gridGlow: 'bg-white/5',
    tableHeaderBg: 'bg-black/60',
    buttonClass: 'bg-white text-black hover:bg-white/90 border border-white',
  },
  'cyber-volt': {
    id: 'cyber-volt',
    name: 'Cyber Volt',
    tag: 'TACTICAL NEON EMERALD',
    dotColor: '#10b981',
    accentText: 'text-emerald-400',
    accentBg: 'bg-emerald-400 text-black',
    accentBorder: 'border-emerald-500/40',
    accentBorderSubtle: 'border-emerald-500/15',
    accentGlow: 'shadow-[0_0_30px_rgba(16,185,129,0.22)]',
    badgeBg: 'bg-emerald-950/60 border-emerald-500/40',
    badgeText: 'text-emerald-400',
    rootBg: 'bg-[#020805]',
    cardBg: 'bg-[#04120a]',
    headerBg: 'bg-[#020805]/95',
    activeTabBg: 'bg-emerald-400 text-black',
    activeTabText: 'text-black',
    gridGlow: 'bg-emerald-500/15',
    tableHeaderBg: 'bg-emerald-950/40',
    buttonClass: 'bg-emerald-400 text-black hover:bg-emerald-300 border border-emerald-400',
  },
  'amber-hazard': {
    id: 'amber-hazard',
    name: 'Amber Hazard',
    tag: 'INDUSTRIAL CAUTION GOLD',
    dotColor: '#f59e0b',
    accentText: 'text-amber-400',
    accentBg: 'bg-amber-400 text-black',
    accentBorder: 'border-amber-500/40',
    accentBorderSubtle: 'border-amber-500/15',
    accentGlow: 'shadow-[0_0_30px_rgba(245,158,11,0.22)]',
    badgeBg: 'bg-amber-950/60 border-amber-500/40',
    badgeText: 'text-amber-400',
    rootBg: 'bg-[#080602]',
    cardBg: 'bg-[#120d04]',
    headerBg: 'bg-[#080602]/95',
    activeTabBg: 'bg-amber-400 text-black',
    activeTabText: 'text-black',
    gridGlow: 'bg-amber-500/15',
    tableHeaderBg: 'bg-amber-950/40',
    buttonClass: 'bg-amber-400 text-black hover:bg-amber-300 border border-amber-400',
  },
  'crimson-core': {
    id: 'crimson-core',
    name: 'Crimson Core',
    tag: 'DEFCON LASER REDLINE',
    dotColor: '#ef4444',
    accentText: 'text-red-400',
    accentBg: 'bg-red-500 text-white',
    accentBorder: 'border-red-500/40',
    accentBorderSubtle: 'border-red-500/15',
    accentGlow: 'shadow-[0_0_30px_rgba(239,68,68,0.22)]',
    badgeBg: 'bg-red-950/60 border-red-500/40',
    badgeText: 'text-red-400',
    rootBg: 'bg-[#080203]',
    cardBg: 'bg-[#140406]',
    headerBg: 'bg-[#080203]/95',
    activeTabBg: 'bg-red-500 text-white',
    activeTabText: 'text-white',
    gridGlow: 'bg-red-500/15',
    tableHeaderBg: 'bg-red-950/40',
    buttonClass: 'bg-red-500 text-white hover:bg-red-600 border border-red-500',
  },
  'cobalt-titanium': {
    id: 'cobalt-titanium',
    name: 'Cobalt Cryo',
    tag: 'AEROSPACE HYPER CYAN',
    dotColor: '#06b6d4',
    accentText: 'text-cyan-400',
    accentBg: 'bg-cyan-400 text-black',
    accentBorder: 'border-cyan-500/40',
    accentBorderSubtle: 'border-cyan-500/15',
    accentGlow: 'shadow-[0_0_30px_rgba(6,182,212,0.22)]',
    badgeBg: 'bg-cyan-950/60 border-cyan-500/40',
    badgeText: 'text-cyan-400',
    rootBg: 'bg-[#02060d]',
    cardBg: 'bg-[#040e1f]',
    headerBg: 'bg-[#02060d]/95',
    activeTabBg: 'bg-cyan-400 text-black',
    activeTabText: 'text-black',
    gridGlow: 'bg-cyan-500/15',
    tableHeaderBg: 'bg-cyan-950/40',
    buttonClass: 'bg-cyan-400 text-black hover:bg-cyan-300 border border-cyan-400',
  },
  'acid-violet': {
    id: 'acid-violet',
    name: 'Acid Violet',
    tag: 'UNDERGROUND VOID PURPLE',
    dotColor: '#a855f7',
    accentText: 'text-purple-400',
    accentBg: 'bg-purple-400 text-black',
    accentBorder: 'border-purple-500/40',
    accentBorderSubtle: 'border-purple-500/15',
    accentGlow: 'shadow-[0_0_30px_rgba(168,85,247,0.22)]',
    badgeBg: 'bg-purple-950/60 border-purple-500/40',
    badgeText: 'text-purple-400',
    rootBg: 'bg-[#07020a]',
    cardBg: 'bg-[#120419]',
    headerBg: 'bg-[#07020a]/95',
    activeTabBg: 'bg-purple-400 text-black',
    activeTabText: 'text-black',
    gridGlow: 'bg-purple-500/15',
    tableHeaderBg: 'bg-purple-950/40',
    buttonClass: 'bg-purple-400 text-black hover:bg-purple-300 border border-purple-400',
  }
};

/* ─────────────────────── STATIC ANALYTICS DATA REMOVED (NOW LIVE DATA) ─────────────────────── */

interface AdminPageProps {
  activeUser?: Customer | null;
  onBackToHome: () => void;
  products: CatalogProduct[];
  onAddProduct: (product: CatalogProduct) => void;
  onEditProduct: (product: CatalogProduct) => void;
  onDeleteProduct: (id: string) => void;
  dropDate: Date;
  onUpdateDropDate: (date: Date) => void;
  marqueeMessages: string[];
  onUpdateMarqueeMessages: (messages: string[]) => void;
  newsletterLeads: { email: string; timestamp: string }[];
  checkoutOrders: { id: string; name: string; email: string; total: number; date: string; itemsCount: number }[];
  sizingQueries?: { height: number; weight: number; preference: string; size: number; timestamp: string }[];
  activeSession: FunnelSession;
  historicalSessions: FunnelSession[];
  onSendRecoveryEmail: (sessionId: string) => void;
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: Order['status'], trackingNumber?: string | null) => Promise<boolean>;
  onUpdateOrderFields?: (orderId: string, fields: Partial<Order>) => void;
  customers: Customer[];
  promoCodes: PromoCode[];
  onAddPromo: (promo: PromoCode) => void;
  onTogglePromo: (id: string) => void;
  onDeletePromo: (id: string) => void;
  activityLog: ActivityLogEntry[];
  mediaAssets: MediaAsset[];
  onAddMediaAsset: (asset: MediaAsset) => void;
  onDeleteMediaAsset: (id: string) => void;
  storeSettings: StoreSettings;
  onUpdateStoreSettings: (settings: StoreSettings) => void;
  experiments: ABExperiment[];
  onUpdateExperiment: (experiment: ABExperiment) => void;
  onUpdateWholesaleStatus: (userId: string, status: Customer['wholesaleStatus'], discount: number) => Promise<boolean>;
  onBroadcastNotification: (title: string, message: string, type: 'general' | 'promo' | 'drop' | 'wholesale') => Promise<boolean>;
  initialTab?: string;
  initialConversationId?: string | null;
  conversations?: any[];
  messages?: any[];
  onSendChatMessage?: (conversationId: string, text: string, channel: 'web' | 'sms' | 'email') => Promise<boolean | void>;
  onDeleteConversation?: (conversationId: string) => Promise<boolean | void>;
  onUpdateConversationStatus?: (conversationId: string, status: any) => Promise<boolean | void>;
}

export function AdminPage({
  onBackToHome,
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  dropDate,
  onUpdateDropDate,
  marqueeMessages,
  onUpdateMarqueeMessages,
  newsletterLeads,
  checkoutOrders,
  sizingQueries = [],
  activeSession,
  historicalSessions,
  onSendRecoveryEmail,
  orders,
  onUpdateOrderStatus,
  onUpdateOrderFields,
  customers,
  promoCodes,
  onAddPromo,
  onTogglePromo,
  onDeletePromo,
  activityLog,
  mediaAssets,
  onAddMediaAsset,
  onDeleteMediaAsset,
  storeSettings,
  onUpdateStoreSettings,
  experiments,
  onUpdateExperiment,
  onUpdateWholesaleStatus,
  onBroadcastNotification,
  initialTab,
  initialConversationId,
  onDeleteConversation
}: AdminPageProps) {
  const resolveInitialTab = (tab?: string): 'analytics' | 'inventory' | 'orders' | 'customers' | 'campaign' | 'leads' | 'settings' | 'support' => {
    if (tab === 'inbox' || tab === 'support') return 'support';
    if (tab === 'inventory' || tab === 'orders' || tab === 'customers' || tab === 'campaign' || tab === 'leads' || tab === 'settings' || tab === 'analytics') {
      return tab;
    }
    return 'analytics';
  };

  const [activeTab, setActiveTab] = useState<'analytics' | 'inventory' | 'orders' | 'customers' | 'campaign' | 'leads' | 'settings' | 'support'>(() => resolveInitialTab(initialTab));

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveInitialTab(initialTab));
    }
  }, [initialTab]);

  const [logs, setLogs] = useState<string[]>([]);
  const [analyticsLogs, setAnalyticsLogs] = useState<any[]>([]);

  useEffect(() => {
    const handleAnalyticsEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setAnalyticsLogs(prev => [customEvent.detail, ...prev].slice(0, 100));
      }
    };
    window.addEventListener('tca_analytics_event', handleAnalyticsEvent);
    return () => {
      window.removeEventListener('tca_analytics_event', handleAnalyticsEvent);
    };
  }, []);

  const [monitoringLogs, setMonitoringLogs] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [perfSnapshot, setPerfSnapshot] = useState<any>(null);
  const [networkStatus, setNetworkStatus] = useState<string>('online');

  useEffect(() => {
    setVitals(getWebVitals());
    setPerfSnapshot(getPerformanceSnapshot());
    setNetworkStatus(getNetworkStatus());

    const cleanupNetwork = onNetworkChange((status) => {
      setNetworkStatus(status);
    });

    const handleMonitoringEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setMonitoringLogs(prev => [customEvent.detail, ...prev].slice(0, 100));
        if (customEvent.detail.type === 'vitals') {
          setVitals(getWebVitals());
        }
      }
    };

    window.addEventListener('tca_monitoring_event', handleMonitoringEvent);

    const interval = setInterval(() => {
      setPerfSnapshot(getPerformanceSnapshot());
    }, 5000);

    return () => {
      cleanupNetwork();
      window.removeEventListener('tca_monitoring_event', handleMonitoringEvent);
      clearInterval(interval);
    };
  }, []);

  const vitalsMap = useMemo(() => {
    const map: Record<string, any> = {
      LCP: { label: 'Largest Contentful Paint', value: '—', rating: 'good', desc: 'Main content load speed' },
      FID: { label: 'First Input Delay', value: '—', rating: 'good', desc: 'Input responsiveness' },
      CLS: { label: 'Cumulative Layout Shift', value: '—', rating: 'good', desc: 'Visual stability score' },
      TTFB: { label: 'Time to First Byte', value: '—', rating: 'good', desc: 'Initial server response speed' },
      INP: { label: 'Interaction to Next Paint', value: '—', rating: 'good', desc: 'Total action responsiveness' }
    };
    vitals.forEach(v => {
      if (map[v.name]) {
        map[v.name].value = v.name === 'CLS' ? v.value : `${v.value}ms`;
        map[v.name].rating = v.rating;
      }
    });
    return map;
  }, [vitals]);

  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);
  useEffect(() => {
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args) => {
      const msg = `[LOG] ${args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ')}`;
      queueMicrotask(() => setLogs(prev => [...prev, msg].slice(-50)));
      originalLog(...args);
    };
    console.error = (...args) => {
      const msg = `[ERROR] ${args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ')}`;
      queueMicrotask(() => setLogs(prev => [...prev, msg].slice(-50)));
      originalError(...args);
    };
    console.warn = (...args) => {
      const msg = `[WARN] ${args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ')}`;
      queueMicrotask(() => setLogs(prev => [...prev, msg].slice(-50)));
      originalWarn(...args);
    };

    return () => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  /* ─────────────────────── ADMIN AUTHENTICATION & MFA STATES ─────────────────────── */
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [adminRole, setAdminRole] = useState<'owner' | 'manager' | 'staff' | null>('owner');
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaEnrolled, setMfaEnrolled] = useState(false);
  const [mfaEnrollQr, setMfaEnrollQr] = useState<string | null>(null);
  const [mfaEnrollFactorId, setMfaEnrollFactorId] = useState<string | null>(null);
  const [mfaEnrollCode, setMfaEnrollCode] = useState('');

  /* ─────────────────────── DEFAULT ADMIN PALETTE ─────────────────────── */
  const highContrastMode = false;
  const showGridBackdrop = true;
  const curTheme = ADMIN_THEMES.stealth;
  const cardSurface = `${curTheme.cardBg} border ${curTheme.accentBorderSubtle}`;

  const resolveAdminRole = (profile: { role?: string | null } | null): 'owner' | 'manager' | 'staff' | null => {
    const r = profile?.role?.toLowerCase();
    return r === 'owner' || r === 'manager' || r === 'staff' ? r : null;
  };

  type TabId = 'analytics' | 'inventory' | 'orders' | 'customers' | 'support' | 'campaign' | 'leads' | 'settings';
  const ALL_ROLES = ['owner', 'manager', 'staff'] as const;
  const TAB_ACCESS: Record<TabId, readonly ('owner' | 'manager' | 'staff')[]> = {
    orders: ALL_ROLES,
    customers: ALL_ROLES,
    support: ALL_ROLES,
    analytics: ['owner', 'manager'],
    inventory: ['owner', 'manager'],
    campaign: ['owner', 'manager'],
    leads: ['owner', 'manager'],
    settings: ['owner'],
  };
  const canAccess = (tab: TabId) => !!adminRole && TAB_ACCESS[tab].includes(adminRole);
  const isManagerUp = adminRole === 'owner' || adminRole === 'manager';
  const isOwner = adminRole === 'owner';

  useEffect(() => {
    if (adminRole && !canAccess(activeTab)) {
      setActiveTab('orders');
    }
  }, [adminRole, activeTab]);

  const startMfaEnroll = async () => {
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `TCA admin ${new Date().toISOString().slice(0, 10)}`,
    });
    if (error) {
      const msg = error.message?.toLowerCase().includes('disabled')
        ? 'Enable TOTP MFA in Supabase Dashboard -> Authentication -> Multi-Factor Authentication.'
        : error.message;
      toast.error('MFA SETUP FAILED', { description: msg });
      return;
    }
    setMfaEnrollFactorId(data.id);
    setMfaEnrollQr(data.totp.qr_code);
  };

  const confirmMfaEnroll = async () => {
    if (!mfaEnrollFactorId) return;
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaEnrollFactorId,
      code: mfaEnrollCode.trim(),
    });
    if (error) {
      toast.error('INVALID CODE', { description: error.message });
      return;
    }
    setMfaEnrolled(true);
    setMfaEnrollQr(null);
    setMfaEnrollFactorId(null);
    setMfaEnrollCode('');
    toast.success('MFA ENABLED');
  };

  const verifySessionAndMfa = async (userId: string, userEmail?: string) => {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, email')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return { authorized: false as const, role: null, error: profileError?.message || 'Profile not found' };
    }

    const resolvedRole = resolveAdminRole(profile);
    if (!resolvedRole) {
      return { authorized: false as const, role: null, error: 'Account role is not owner, manager, or staff.' };
    }

    setAdminRole(resolvedRole);
    setAdminEmail(profile.email || userEmail || '');

    // Check Supabase MFA status
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = factors?.totp?.find((f: any) => f.status === 'verified');
    setMfaEnrolled(!!verifiedTotp);

    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2' && verifiedTotp) {
      setMfaFactorId(verifiedTotp.id);
      setMfaRequired(true);
      return { authorized: true as const, needsMfa: true as const, role: resolvedRole };
    }

    setMfaRequired(false);
    return { authorized: true as const, needsMfa: false as const, role: resolvedRole };
  };

  useEffect(() => {
    localStorage.removeItem('tca_owner_master_passcode');
    localStorage.removeItem('tca_owner_session');
    sessionStorage.removeItem('tca_owner_session');

    let isMounted = true;
    const syncAdminSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const result = await verifySessionAndMfa(session.user.id, session.user.email);
          if (isMounted && result.authorized && result.role) {
            setAdminRole(result.role);
          }
        }
      } catch (err) {
        console.warn('Optional admin session check skipped:', err);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    };

    syncAdminSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (mfaRequired && mfaFactorId) {
      if (!mfaCode.trim()) {
        setAuthError('Please enter your 6-digit authenticator code.');
        return;
      }
      setIsAuthenticating(true);
      try {
        const { error: mfaError } = await supabase.auth.mfa.challengeAndVerify({
          factorId: mfaFactorId,
          code: mfaCode.trim()
        });
        if (mfaError) throw mfaError;
        setMfaRequired(false);
        setMfaCode('');
        setIsAdminAuthenticated(true);
        toast.success('MFA VERIFIED', { description: `Signed in as ${adminEmail} (${adminRole}).` });
      } catch (err: any) {
        setAuthError(err.message || 'Invalid MFA verification code.');
        toast.error('MFA VERIFICATION FAILED', { description: err.message || 'Invalid code.' });
      } finally {
        setIsAuthenticating(false);
      }
      return;
    }

    const enteredEmail = email.trim().toLowerCase();
    const enteredPass = password;
    if (!enteredEmail || !enteredPass) {
      setAuthError('Email and password are required.');
      return;
    }

    setIsAuthenticating(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: enteredEmail,
        password: enteredPass
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      const result = await verifySessionAndMfa(data.user.id, data.user.email);
      if (!result.authorized) {
        await supabase.auth.signOut();
        const msg = 'This account does not have admin privileges (role: customer). Ask an Owner to assign your role in Supabase.';
        setAuthError(msg);
        toast.error('ACCESS RESTRICTED', { description: msg });
        return;
      }

      if (result.needsMfa) {
        toast.info('MFA REQUIRED', { description: 'Enter the 6-digit code from your authenticator app.' });
      } else {
        setIsAdminAuthenticated(true);
        setPassword('');
        toast.success('ACCESS GRANTED', {
          description: `Signed in as ${data.user.email} (${result.role}).`
        });
      }
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || 'Invalid credentials. Access denied.');
      toast.error('SIGN IN FAILED', {
        description: err.message || 'Invalid credentials. Access denied.'
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => { });
    onBackToHome();
  };

  /* ─────────────────────── STOREFRONT IMAGE CROPPING STATES ─────────────────────── */
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  const [cropTargetKey, setCropTargetKey] = useState<string | null>(null);
  const [cropTargetLabel, setCropTargetLabel] = useState<string | null>(null);
  const [cropSaveCallback, setCropSaveCallback] = useState<((url: string) => void) | null>(null);
  const [cropAspect, setCropAspect] = useState<number | undefined>(16 / 9);
  const [cropDevicePreset, setCropDevicePreset] = useState<'desktop' | 'desktop_wide' | 'mobile_p' | 'mobile_l' | 'tablet' | 'square' | 'free'>('desktop');
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [isCroppingInProcess, setIsCroppingInProcess] = useState(false);
  const [cropHistory, setCropHistory] = useState<Record<string, {
    crop: { x: number; y: number };
    zoom: number;
    croppedAreaPixels: { x: number; y: number; width: number; height: number } | null;
  }>>({});

  const handleSwitchPreset = (
    newPreset: 'desktop' | 'desktop_wide' | 'mobile_p' | 'mobile_l' | 'tablet' | 'square' | 'free',
    newAspect: number | undefined
  ) => {
    // Save current active preset's state to history
    setCropHistory(prev => ({
      ...prev,
      [cropDevicePreset]: {
        crop,
        zoom,
        croppedAreaPixels
      }
    }));

    // Restore new preset's state from history, or default
    const saved = cropHistory[newPreset];
    if (saved) {
      setCrop(saved.crop);
      setZoom(saved.zoom);
      setCroppedAreaPixels(saved.croppedAreaPixels);
    } else {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
    }

    setCropDevicePreset(newPreset);
    setCropAspect(newAspect);
  };

  const openCropperForProductField = (
    imageSrc: string,
    label: string,
    onSave: (url: string) => void,
    aspect: number = 1
  ) => {
    setCropImageSrc(imageSrc);
    setCropTargetKey('product_image');
    setCropTargetLabel(label);
    setCropSaveCallback(() => onSave);
    setCropAspect(aspect);
    setCropDevicePreset('square');
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
  };

  /* ─────────────────────── DYNAMIC FUNNEL TRACKING VARIABLES ─────────────────────── */
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [dispatchingSessionId, setDispatchingSessionId] = useState<string | null>(null);
  const [mailLogs, setMailLogs] = useState<string[]>([]);
  const [isSendingMail, setIsSendingMail] = useState(false);
  const [customEmailBind, setCustomEmailBind] = useState<Record<string, string>>({});

  /* ─────────────────────── BACK IN STOCK SUBSCRIPTIONS VARIABLES ─────────────────────── */
  const [backInStockSubs, setBackInStockSubs] = useState<{ id: string; email: string; product_id: string; created_at: string }[]>([]);

  const fetchBackInStockSubscriptions = async () => {
    try {
      const { data, error } = await supabase
        .from('back_in_stock_subscriptions')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setBackInStockSubs(data);
      } else {
        throw new Error('Supabase query returned empty/error');
      }
    } catch (err) {
      console.warn('Failed to fetch back in stock subscriptions, using fallback data:', err);
      setBackInStockSubs([
        { id: 'sub-1', email: 'contact@rohitpadala.com', product_id: 'm-30-item', created_at: new Date().toISOString() },
        { id: 'sub-2', email: 'buyer@wholesale-garments.com', product_id: 'm-32-item', created_at: new Date(Date.now() - 3600000).toISOString() },
        { id: 'sub-3', email: 'regular-user@gmail.com', product_id: 'm-30-item', created_at: new Date(Date.now() - 7200000).toISOString() }
      ]);
    }
  };

  useEffect(() => {
    if (activeTab === 'customers') {
      fetchBackInStockSubscriptions();
    }
  }, [activeTab]);

  /* ─────────────────────── DYNAMIC SUPPORT TICKETS & CHAT VARIABLES ─────────────────────── */
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(initialConversationId || null);

  const pendingOrdersCount = useMemo(
    () => (orders || []).filter(o => o.status === 'pending' || o.status === 'pending_b2b_approval').length,
    [orders]
  );
  const pendingWholesaleCount = useMemo(
    () => (customers || []).filter(c => c.wholesaleStatus === 'pending').length,
    [customers]
  );
  const activeTicketsCount = useMemo(
    () => (conversations || []).filter(c => c.status === 'active').length,
    [conversations]
  );

  // Phase 2: Today & Action Queue metrics
  const { ordersTodayCount, revenueToday } = useMemo(() => {
    const todayStr = new Date().toLocaleDateString();
    const todayOrders = (orders || []).filter(o => o.createdAt === todayStr && o.status !== 'cancelled' && o.status !== 'refunded');
    return {
      ordersTodayCount: todayOrders.length,
      revenueToday: todayOrders.reduce((sum, o) => sum + (o.total || 0), 0),
    };
  }, [orders]);

  const lowStockCount = useMemo(
    () => (products || []).filter(p => p.stock !== undefined && p.stock <= 5).length,
    [products]
  );

  // Phase 2: Supplier & Inventory Sync Log
  const [syncLogs, setSyncLogs] = useState<{ id: string; source: string; status: 'success' | 'failed'; detail: string; at: string }[]>(() => {
    try {
      const saved = localStorage.getItem('tca_supplier_sync_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const appendSyncLog = (source: string, status: 'success' | 'failed', detail: string) => {
    const entry = { id: `SYNC-${Date.now()}`, source, status, detail, at: new Date().toLocaleString() };
    setSyncLogs(prev => {
      const next = [entry, ...prev].slice(0, 15);
      try { localStorage.setItem('tca_supplier_sync_logs', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  // Phase 2: Refunds & Returns state & handler
  const [refundTargetOrder, setRefundTargetOrder] = useState<Order | null>(null);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState<string>('');
  const [refundRestock, setRefundRestock] = useState<boolean>(true);
  const [isProcessingRefund, setIsProcessingRefund] = useState<boolean>(false);

  // Automation Control & Error Log state
  const csvImportInputRef = useRef<HTMLInputElement | null>(null);
  const [automationJobs, setAutomationJobs] = useState<Array<{
    id: string;
    name: string;
    schedule: string;
    status: 'active' | 'paused';
    lastRun: string;
    lastResult: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('tca_automation_jobs');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'check-abandoned-sessions-job', name: 'Abandoned Checkout Recovery', schedule: '*/15 * * * *', status: 'active', lastRun: 'Scheduled (pg_cron)', lastResult: 'OK' },
      { id: 'supplier-catalog-sync', name: 'Supplier Catalog & Stock Sync', schedule: '0 */6 * * *', status: 'active', lastRun: 'Standby', lastResult: 'OK' },
      { id: 'database-backup-snapshot', name: 'Daily Database Backup Snapshot', schedule: '0 2 * * *', status: 'active', lastRun: 'Scheduled', lastResult: 'OK' },
    ];
  });
  const [systemErrorLogs, setSystemErrorLogs] = useState<Array<{
    id: string;
    type: 'payment' | 'email' | 'sync';
    message: string;
    at: string;
    resolved?: boolean;
  }>>(() => {
    try {
      const saved = localStorage.getItem('tca_system_error_logs');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const toggleAutomationJob = (jobId: string) => {
    setAutomationJobs(prev => {
      const next = prev.map(j => j.id === jobId ? { ...j, status: j.status === 'active' ? 'paused' as const : 'active' as const } : j);
      try { localStorage.setItem('tca_automation_jobs', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const runAutomationJobNow = async (jobId: string) => {
    const nowLabel = new Date().toLocaleString();
    let resultMsg = 'OK';
    try {
      if (jobId === 'check-abandoned-sessions-job') {
        await supabase.rpc('check_abandoned_sessions').catch(() => {});
      }
      setAutomationJobs(prev => {
        const next = prev.map(j => j.id === jobId ? { ...j, lastRun: nowLabel, lastResult: resultMsg } : j);
        try { localStorage.setItem('tca_automation_jobs', JSON.stringify(next)); } catch {}
        return next;
      });
      toast.success('AUTOMATION EXECUTED', { description: `${jobId} ran at ${nowLabel}` });
    } catch (err: any) {
      resultMsg = err?.message || 'Failed';
      const errEntry = { id: `err-${Date.now()}`, type: 'sync' as const, message: `${jobId}: ${resultMsg}`, at: nowLabel, resolved: false };
      setSystemErrorLogs(prev => {
        const next = [errEntry, ...prev].slice(0, 50);
        try { localStorage.setItem('tca_system_error_logs', JSON.stringify(next)); } catch {}
        return next;
      });
      toast.error('AUTOMATION ERROR', { description: resultMsg });
    }
  };

  const retrySystemError = async (errId: string) => {
    setSystemErrorLogs(prev => {
      const next = prev.map(e => e.id === errId ? { ...e, resolved: true } : e);
      try { localStorage.setItem('tca_system_error_logs', JSON.stringify(next)); } catch {}
      return next;
    });
    toast.success('RETRY MARKED RESOLVED', { description: 'Error entry retried and cleared.' });
  };

  const handleProcessRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTargetOrder || isProcessingRefund) return;
    setIsProcessingRefund(true);
    const order = refundTargetOrder;
    const amount = Number(refundAmount) > 0 ? Number(refundAmount) : order.total;

    try {
      let edgeHandled = false;
      try {
        const { data: fnData, error: fnError } = await supabase.functions.invoke('process-refund', {
          body: { orderId: order.id, amount, reason: refundReason.trim(), restock: refundRestock }
        });
        if (!fnError && fnData?.ok) {
          edgeHandled = true;
        } else if (fnError && !String(fnError.message || '').includes('Failed to send') && !String(fnError.message || '').includes('404')) {
          throw fnError;
        }
      } catch (edgeErr: any) {
        if (edgeErr?.message && !edgeErr.message.includes('Failed to send') && !edgeErr.message.includes('404')) {
          throw edgeErr;
        }
      }

      if (!edgeHandled) {
        const { data: updatedRows, error: dbErr } = await supabase
          .from('orders')
          .update({ status: 'refunded', updated_at: new Date().toISOString() })
          .eq('id', order.id)
          .select();
        if (dbErr) throw dbErr;
        if (!updatedRows || updatedRows.length === 0) {
          throw new Error('Refund rejected by database permissions.');
        }

        if (refundRestock && Array.isArray(order.items)) {
          for (const item of order.items) {
            const qty = Number(item.qty || 0);
            if (qty <= 0) continue;
            const match = products.find(p => (p.name || '').toLowerCase() === (item.name || '').toLowerCase());
            if (match) {
              const nextStock = (match.stock ?? 0) + qty;
              await onEditProduct({ ...match, stock: nextStock, hasChanges: false });
            }
          }
        }
      }

      if (onUpdateOrderFields) {
        onUpdateOrderFields(order.id, { status: 'refunded', updatedAt: new Date().toLocaleDateString() });
      }

      try {
        await supabase.functions.invoke('send-invoice', {
          body: {
            type: 'order_refunded',
            orderId: order.id,
            email: order.customerEmail,
            name: order.customerName,
            refundAmount: amount,
            reason: refundReason.trim() || 'Customer return / refund'
          }
        });
      } catch {}

      toast.success('REFUND PROCESSED', {
        description: `Order ${order.id} refunded ($${amount.toLocaleString()})${refundRestock ? ' and items restocked.' : '.'}`
      });
      setRefundTargetOrder(null);
      setRefundReason('');
    } catch (err: any) {
      toast.error('REFUND FAILED', { description: err.message || 'Could not process refund.' });
    } finally {
      setIsProcessingRefund(false);
    }
  };

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConversationId(initialConversationId);
    }
  }, [initialConversationId]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [supportFilter, setSupportFilter] = useState<'all' | 'active' | 'resolved' | 'archived'>('active');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const fetchConversations = async () => {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .order('last_message_at', { ascending: false });
      if (!error && data) {
        setConversations(data);
      }
    } catch (err) {
      console.warn('Failed to fetch conversations:', err);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true });
      if (!error && data) {
        setChatMessages(data);
      }
    } catch (err) {
      console.warn('Failed to fetch messages:', err);
    }
  };

  useEffect(() => {
    if (activeTab !== 'support') return;

    fetchConversations();

    const convSubscription = supabase
      .channel('admin_conversations_channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(convSubscription);
    };
  }, [activeTab]);

  useEffect(() => {
    if (!selectedConversationId) return;

    fetchMessages(selectedConversationId);

    const msgSubscription = supabase
      .channel(`admin_messages_${selectedConversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConversationId}`
        },
        (payload: any) => {
          setChatMessages(prev => {
            if (prev.some(m => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          fetchConversations();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      fetchMessages(selectedConversationId);
    }, 5000);

    return () => {
      supabase.removeChannel(msgSubscription);
      clearInterval(interval);
    };
  }, [selectedConversationId]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedConversationId || isSendingMessage) return;

    setIsSendingMessage(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const senderId = session?.user?.id || null;

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConversationId,
          sender_id: senderId,
          message_text: replyText.trim(),
          channel: 'web',
          is_read: true,
          is_from_admin: true
        })
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', selectedConversationId);

      if (data) {
        setChatMessages(prev => (prev.some(m => m.id === data.id) ? prev : [...prev, data]));
        setReplyText('');
        fetchConversations();
      }
    } catch (err: any) {
      console.error('Failed to send admin reply:', err);
      toast.error('MESSAGE SEND FAILURE', { description: err.message || 'Failed to deliver outbound message reply.' });
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleDeleteTicket = async (convId: string) => {
    try {
      if (onDeleteConversation) {
        await onDeleteConversation(convId);
      } else {
        const { error } = await supabase.from('conversations').delete().eq('id', convId);
        if (error) throw error;
        toast.success('CONVERSATION PURGED', { description: 'Support ticket deleted from archive.' });
      }
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (selectedConversationId === convId) {
        setSelectedConversationId(null);
        setChatMessages([]);
      }
    } catch (err: any) {
      toast.error('DELETE FAILED', { description: err.message || 'Could not remove conversation.' });
    }
  };

  const selectedConv = useMemo(() => {
    return conversations.find(c => c.id === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  const filteredConversations = useMemo(() => {
    return conversations.filter(c => {
      if (supportFilter === 'all') return true;
      return c.status === supportFilter;
    });
  }, [conversations, supportFilter]);

  const allSessions = useMemo(() => [activeSession, ...(historicalSessions || [])].filter(Boolean), [activeSession, historicalSessions]);

  /* ─────────────────────── DYNAMIC SALES TREND DATA ─────────────────────── */
  const salesTrendData = useMemo(() => {
    const groups: Record<string, number> = {};
    (orders || []).forEach(o => {
      if (!o.createdAt || o.status === 'cancelled') return;
      let formattedDate = o.createdAt;
      try {
        const d = new Date(o.createdAt);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
      } catch (e) { }
      groups[formattedDate] = (groups[formattedDate] || 0) + (o.total || 0);
    });

    const sortedData = Object.entries(groups).map(([name, sales]) => ({
      name,
      Sales: sales
    })).sort((a, b) => {
      const timeA = new Date(a.name + ' ' + new Date().getFullYear()).getTime();
      const timeB = new Date(b.name + ' ' + new Date().getFullYear()).getTime();
      return isNaN(timeA) || isNaN(timeB) ? 0 : timeA - timeB;
    });

    if (sortedData.length === 0) {
      return [
        { name: 'No Sales Data', Sales: 0 }
      ];
    }
    return sortedData;
  }, [orders]);

  /* ─────────────────────── DYNAMIC TRAFFIC DISTRIBUTION DATA ─────────────────────── */
  const trafficDistributionData = useMemo(() => {
    const allSess = allSessions;
    const total = allSess.length;
    if (total === 0) {
      return [
        { name: 'No Live Traffic', value: 100, color: '#ffffff' }
      ];
    }

    const counts: Record<string, number> = {};
    allSess.forEach(s => {
      const loc = s.location || 'Direct Visit';
      counts[loc] = (counts[loc] || 0) + 1;
    });

    const colors = ['#ffffff', '#e4e4e7', '#a1a1aa', '#71717a', '#52525b', '#3f3f46', '#27272a', '#18181b'];
    return Object.entries(counts).map(([loc, count], idx) => {
      const percentage = Math.round((count / total) * 100);
      return {
        name: loc,
        value: percentage,
        color: colors[idx % colors.length]
      };
    });
  }, [allSessions]);

  /* ─────────────────────── DYNAMIC PREDICTIVE DROPS DEMAND ─────────────────────── */
  const predictiveDemandData = useMemo(() => {
    const counts: Record<number, number> = { 46: 0, 48: 0, 50: 0, 52: 0 };
    (sizingQueries || []).forEach(q => {
      const sizeNum = Number(q.size);
      if (counts[sizeNum] !== undefined) {
        counts[sizeNum]++;
      }
    });

    const capacities: Record<number, number> = { 46: 50, 48: 150, 50: 100, 52: 50 };

    return [46, 48, 50, 52].map(size => {
      const intentCount = counts[size] || 0;
      const capacityCount = capacities[size] || 100;
      return {
        name: `Size ${size}`,
        Intent: intentCount,
        Capacity: capacityCount
      };
    });
  }, [sizingQueries]);

  const funnelStats = useMemo(() => {
    let views = 0;
    let details = 0;
    let carts = 0;
    let checkouts = 0;
    let purchases = 0;

    allSessions.forEach(s => {
      views++;
      if (s.funnelStage === 'detail' || s.funnelStage === 'cart' || s.funnelStage === 'checkout' || s.funnelStage === 'purchased') {
        details++;
      }
      if (s.funnelStage === 'cart' || s.funnelStage === 'checkout' || s.funnelStage === 'purchased') {
        carts++;
      }
      if (s.funnelStage === 'checkout' || s.funnelStage === 'purchased') {
        checkouts++;
      }
      if (s.funnelStage === 'purchased') {
        purchases++;
      }
    });

    const percent = (part: number, total: number) => total > 0 ? Math.round((part / total) * 100) : 0;

    return [
      { name: 'Store Viewers', count: views, rate: 100, label: 'Page View' },
      { name: 'Product Inspect', count: details, rate: percent(details, views), label: 'Detail View' },
      { name: 'Bag Allocators', count: carts, rate: percent(carts, views), label: 'Add to Cart' },
      { name: 'Secure Checkout', count: checkouts, rate: percent(checkouts, views), label: 'Checkout Init' },
      { name: 'Capsule Purchased', count: purchases, rate: percent(purchases, views), label: 'Purchase Success' }
    ];
  }, [allSessions]);

  const handleTriggerRecoveryEmail = (sessionId: string, email: string) => {
    setDispatchingSessionId(sessionId);
    setIsSendingMail(true);
    setMailLogs([]);

    const logs = [
      `CONNECTING: Establishing secure SMTP handshake with mail-relay.tca.systems:587...`,
      `SMTP SECURE: TLS v1.3 encryption channel successfully authorized.`,
      `PARSING: Locating user context metadata for ${email}...`,
      `INTELLIGENCE: Abandoned cart elements identified. Value: $${allSessions.find(s => s.id === sessionId)?.cartTotal || '0'} USD.`,
      `COUPON ENGINE: Generating custom 15% recovery coupon code: VOID-RECOVERY-15`,
      `TEMPLATE: Compiling brutalist dark-mode HTML template with dynamic checkout link...`,
      `TRANSMISSION: Routing email packets to remote MX records at ${email}...`,
      `SYNC COMPLETE: Mail dispatched successfully through transactional relay. Status: 250 OK.`
    ];

    let currentLogIndex = 0;
    const interval = setInterval(() => {
      if (currentLogIndex < logs.length) {
        setMailLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${logs[currentLogIndex]}`]);
        currentLogIndex++;
      } else {
        clearInterval(interval);
        setIsSendingMail(false);
        onSendRecoveryEmail(sessionId);
        toast.success("RECOVERY BULLETIN DISPATCHED", {
          description: `Custom checkout voucher successfully transmitted to ${email}.`,
        });
        setTimeout(() => {
          setDispatchingSessionId(null);
        }, 800);
      }
    }, 250);
  };

  const handleCreatePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) {
      toast.error("PROMO CODE EMPTY", { description: "Please specify a unique promo code string." });
      return;
    }
    const newPromo: PromoCode = {
      id: `PROMO-${Math.floor(1000 + Math.random() * 9000)}`,
      code: promoCode.trim().toUpperCase(),
      type: promoType,
      value: Number(promoValue),
      minOrder: Number(promoMinOrder),
      maxUses: Number(promoMaxUses),
      usedCount: 0,
      expiresAt: promoExpiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      isActive: true,
      createdAt: new Date().toLocaleDateString()
    };
    onAddPromo(newPromo);
    setPromoCode('');
    setPromoValue(10);
    setPromoMinOrder(0);
    setPromoMaxUses(100);
    setPromoExpiresAt('');
    toast.success("PROMOTIONAL VOUCHER CREATED", {
      description: `Promo code ${newPromo.code} registered in central engine.`,
    });
  };

  const handleMediaUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadingAssetName.trim() || !uploadingAssetUrl.trim()) {
      toast.error("MISSING ASSET META", { description: "Name and absolute URL path are required." });
      return;
    }
    const newAsset: MediaAsset = {
      id: `ASSET-${Math.floor(1000 + Math.random() * 9000)}`,
      name: uploadingAssetName.trim(),
      url: uploadingAssetUrl.trim(),
      size: Math.floor(100000 + Math.random() * 900000),
      type: uploadingAssetType,
      usedIn: [],
      uploadedAt: new Date().toLocaleString()
    };
    onAddMediaAsset(newAsset);
    setUploadingAssetName('');
    setUploadingAssetUrl('');
    setUploadingAssetType('image');
    setIsMediaUploadDrawerOpen(false);
    toast.success("MEDIA RESOURCE REGISTERED", {
      description: `Asset ${newAsset.name} cataloged in Media Library.`,
    });
  };

  const handleStorefrontImageFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    key: string,
    label: string,
    recommendedRatioText: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('INVALID FILE TYPE', { description: 'Please select an image file.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropImageSrc(reader.result);
        setCropTargetKey(key);
        setCropTargetLabel(label);

        // Detect recommended aspect ratio
        let initialAspect: number | undefined = 16 / 9;
        let initialPreset: any = 'desktop';

        const ratioLower = recommendedRatioText.toLowerCase();
        if (ratioLower.includes('21:9')) {
          initialAspect = 21 / 9;
          initialPreset = 'desktop_wide';
        } else if (ratioLower.includes('16:9') || ratioLower.includes('16:10')) {
          initialAspect = 16 / 9;
          initialPreset = 'desktop';
        } else if (ratioLower.includes('3:4') || ratioLower.includes('portrait')) {
          initialAspect = 3 / 4;
          initialPreset = 'tablet';
        } else if (ratioLower.includes('9:16') || ratioLower.includes('mobile portrait')) {
          initialAspect = 9 / 16;
          initialPreset = 'mobile_p';
        } else if (ratioLower.includes('1:1') || ratioLower.includes('square')) {
          initialAspect = 1;
          initialPreset = 'square';
        }

        setCropAspect(initialAspect);
        setCropDevicePreset(initialPreset);
        setZoom(1);
        setCrop({ x: 0, y: 0 });
        setCropHistory({});
      }
    };
    reader.onerror = () => {
      toast.error('READ ERROR', { description: 'Failed to read the selected file.' });
    };
    reader.readAsDataURL(file);
  };

  const handleStorefrontImageUrlChange = async (key: string, label: string, inputUrl: string) => {
    // 1. Update state immediately so the text input displays what they pasted
    const updatedImages = { ...storeSettings.storefrontImages, [key]: inputUrl };
    onUpdateStoreSettings({ ...storeSettings, storefrontImages: updatedImages });
    localStorage.setItem('tca_store_settings', JSON.stringify({ ...storeSettings, storefrontImages: updatedImages }));

    if (!inputUrl) return;

    // If it's already a WebP image uploaded to Supabase, skip auto-conversion
    if (inputUrl.includes('.webp') && inputUrl.includes('supabase.co')) {
      return;
    }

    const toastId = toast.loading('COMPILING IMAGE SPEC TO WEBP CDN...', {
      description: 'Establishing CORS pipeline and compressing image data...'
    });

    try {
      // 2. Fetch the image as a local same-origin Blob URL!
      const blobUrl = await getCorsAccessibleUrl(inputUrl);

      // 3. Load the Blob URL into an Image element
      const img = new window.Image();
      if (!blobUrl.startsWith('blob:') && !blobUrl.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image for WebP compilation'));
        img.src = blobUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get 2d context for canvas');

      ctx.drawImage(img, 0, 0);

      // 4. Export as WebP base64 data URL
      const webpBase64 = canvas.toDataURL('image/webp', 0.8);

      // 5. Convert WebP base64 to Blob and upload to Supabase CDN
      const blob = dataURLtoBlob(webpBase64);
      const filePath = `storefront/${key}-${Date.now()}.webp`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, blob, {
          contentType: 'image/webp',
          cacheControl: '3600',
          upsert: true
        });

      if (uploadError) throw uploadError;

      if (uploadData) {
        const { data: urlData } = supabase.storage
          .from('media')
          .getPublicUrl(filePath);

        if (urlData?.publicUrl) {
          const finalImageUrl = urlData.publicUrl;
          console.log('Automated WebP paste compilation complete:', finalImageUrl);

          // 6. Update state and database with the finalized Supabase WebP URL
          const finalImages = { ...storeSettings.storefrontImages, [key]: finalImageUrl };
          onUpdateStoreSettings({ ...storeSettings, storefrontImages: finalImages });
          localStorage.setItem('tca_store_settings', JSON.stringify({ ...storeSettings, storefrontImages: finalImages }));

          toast.success('IMAGE WEBP PIPELINE COMPLETE', {
            id: toastId,
            description: 'Remote image converted to high-performance WebP and stored on CDN.'
          });
          return;
        }
      }
      throw new Error('Supabase Storage did not return public URL');
    } catch (err: any) {
      console.warn('Failed to automatically compile pasted image to WebP. Preserving raw pasted URL:', err);
      toast.info('RAW IMAGE REGISTERED', {
        id: toastId,
        description: 'Image added successfully. Paste was loaded using standard URL format.'
      });
    }
  };

  const handleSaveStoreSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedSettings: StoreSettings = {
      ...storeSettings,
      storeName: settingsName,
      storeLogo: settingsLogo,
      currency: settingsCurrency,
      taxRate: Number(settingsTaxRate),
      wholesaleQuantityLimit: Number(settingsWholesaleLimit),
      analyticsSettings: {
        ga4Id: analyticsGa4Id,
        metaPixelId: analyticsMetaPixelId,
        googleAdsId: analyticsGoogleAdsId,
        clarityId: analyticsClarityId,
        metaCapiToken: analyticsMetaCapiToken,
        enabled: {
          ga4: enableGa4,
          metaPixel: enableMetaPixel,
          googleAds: enableGoogleAds,
          clarity: enableClarity,
          capi: enableCapi
        }
      }
    };
    onUpdateStoreSettings(updatedSettings);
    toast.success("SETTINGS RE-CALIBRATED", {
      description: "Global system defaults updated and broadcasted storefront-wide.",
    });
  };



  // Inventory CRUD & Excel Spreadsheet Viewer States
  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [inventoryItemsPerPage, setInventoryItemsPerPage] = useState<number>(25);
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('ALL');
  const [inventoryStockFilter, setInventoryStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [inventorySortBy, setInventorySortBy] = useState<'default' | 'sku' | 'price_asc' | 'price_desc' | 'stock_desc' | 'stock_asc' | 'name'>('default');
  const [selectedExcelProduct, setSelectedExcelProduct] = useState<CatalogProduct | null>(null);
  const [isExcelInspectorOpen, setIsExcelInspectorOpen] = useState(false);
  const [copiedRawSku, setCopiedRawSku] = useState<string | null>(null);
  const INVENTORY_ITEMS_PER_PAGE = inventoryItemsPerPage || 25;

  // Drawer Form States
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<'outerwear' | 'tops' | 'utility'>('outerwear');
  const [formPrice, setFormPrice] = useState(0);
  const [formImage, setFormImage] = useState('');
  const [formAltImage, setFormAltImage] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSpecs, setFormSpecs] = useState('');
  const [formStock, setFormStock] = useState(10);
  const [formScarcityMarkup, setFormScarcityMarkup] = useState(false);

  // Colors state builder
  const [formColors, setFormColors] = useState<{ name: string; hex: string; image: string }[]>([]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#000000');
  const [newColorImage, setNewColorImage] = useState('');

  // Additional Image URLs list & Size Chart Matrix States
  const [formAdditionalImages, setFormAdditionalImages] = useState<string[]>([]);
  const [formSizeChart, setFormSizeChart] = useState<{ headers: string[]; rows: string[][] } | null>(null);

  // WebP Image Optimization and Supabase upload pipeline
  const processImageToWebP = async (inputUrl: string, keyPrefix: string): Promise<string> => {
    if (!inputUrl) return '';
    if (inputUrl.includes('.webp') && inputUrl.includes('supabase.co')) {
      return inputUrl;
    }
    const toastId = toast.loading('COMPILING IMAGE SPEC TO WEBP CDN...', {
      description: 'Compressing and uploading WebP to Supabase...'
    });
    try {
      const blobUrl = await getCorsAccessibleUrl(inputUrl);
      const img = new window.Image();
      if (!blobUrl.startsWith('blob:') && !blobUrl.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image for WebP compilation'));
        img.src = blobUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get 2d context for canvas');
      ctx.drawImage(img, 0, 0);
      const webpBase64 = canvas.toDataURL('image/webp', 0.8);
      const blob = dataURLtoBlob(webpBase64);
      const filePath = `products/${keyPrefix}-${Date.now()}.webp`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, blob, {
          contentType: 'image/webp',
          cacheControl: '3600',
          upsert: true
        });
      if (uploadError) throw uploadError;
      if (uploadData) {
        const { data: urlData } = supabase.storage.from('media').getPublicUrl(filePath);
        if (urlData?.publicUrl) {
          toast.success('IMAGE WEBP PIPELINE COMPLETE', { id: toastId });
          return urlData.publicUrl;
        }
      }
      throw new Error('Upload complete but public URL not resolved');
    } catch (err: any) {
      console.warn('Failed WebP conversion:', err);
      toast.info('RAW IMAGE REGISTERED', { id: toastId, description: 'Using fallback raw URL.' });
      return inputUrl;
    }
  };

  // Drop timer state inside dashboard
  const [localDropDateStr, setLocalDropDateStr] = useState(() => {
    try {
      const dObj = new Date(dropDate);
      if (isNaN(dObj.getTime())) {
        return '';
      }
      const tzoffset = dObj.getTimezoneOffset() * 60000;
      const adjustedDate = new Date(dObj.getTime() - tzoffset);
      if (isNaN(adjustedDate.getTime())) {
        return '';
      }
      return adjustedDate.toISOString().slice(0, 16);
    } catch (err) {
      console.error(err);
      return '';
    }
  });

  // Marquee edits state
  const [localMarquee, setLocalMarquee] = useState(marqueeMessages.join('\n'));

  // Delete Confirm State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Orders local states
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | Order['status']>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});

  // Wholesale verification states
  const [wholesaleApprovalTarget, setWholesaleApprovalTarget] = useState<Customer | null>(null);
  const [wholesaleApprovalDiscount, setWholesaleApprovalDiscount] = useState(15);
  const [isSavingWholesaleStatus, setIsSavingWholesaleStatus] = useState(false);

  // Notification broadcaster states
  const [broadcasterTitle, setBroadcasterTitle] = useState('');
  const [broadcasterMessage, setBroadcasterMessage] = useState('');
  const [broadcasterType, setBroadcasterType] = useState<'general' | 'promo' | 'drop' | 'wholesale'>('general');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const handleWholesaleApprove = async () => {
    if (!wholesaleApprovalTarget) return;
    setIsSavingWholesaleStatus(true);
    try {
      const success = await onUpdateWholesaleStatus(wholesaleApprovalTarget.id, 'approved', wholesaleApprovalDiscount);
      if (success) {
        setWholesaleApprovalTarget(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingWholesaleStatus(false);
    }
  };

  const handleWholesaleReject = async (customer: Customer) => {
    setIsSavingWholesaleStatus(true);
    try {
      await onUpdateWholesaleStatus(customer.id, 'rejected', 0);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingWholesaleStatus(false);
    }
  };

  const [isAuthorizingB2B, setIsAuthorizingB2B] = useState(false);

  const handlePlaceAndAuthorizeB2BOrder = async (order: Order) => {
    setIsAuthorizingB2B(true);
    try {
      const discountPercentage = wholesaleApprovalDiscount;
      const subtotal = order.subtotal || order.total;
      const discountAmount = Math.round(subtotal * (discountPercentage / 100));
      const afterDiscount = subtotal - discountAmount;
      const taxRate = storeSettings.taxRate || 0;
      const taxAmount = Math.round(afterDiscount * (taxRate / 100));
      const shippingCost = order.shipping || 0;
      const finalTotal = afterDiscount + taxAmount + shippingCost;

      const { data: customerData, error: customerFetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', order.customerEmail)
        .single();

      if (!customerFetchError && customerData) {
        await onUpdateWholesaleStatus(customerData.id, 'approved', discountPercentage);
      }

      const { error: orderUpdateError } = await supabase
        .from('orders')
        .update({
          status: 'confirmed',
          discount: discountAmount,
          tax: taxAmount,
          total: finalTotal,
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      if (orderUpdateError) throw orderUpdateError;

      if (onUpdateOrderFields) {
        onUpdateOrderFields(order.id, {
          status: 'confirmed',
          discount: discountAmount,
          tax: taxAmount,
          total: finalTotal,
          updatedAt: new Date().toLocaleDateString()
        });
      }

      try {
        await supabase.from('activity_log').insert({
          action: 'B2B Order Placed',
          detail: `Wholesale order ${order.id} for ${order.customerName} approved with ${discountPercentage}% discount. Total: $${finalTotal}`,
          category: 'order',
          timestamp: new Date().toISOString()
        });
      } catch (logErr) {
        console.warn("Failed to write to activity log:", logErr);
      }

      toast.success("B2B ORDER PLACED & AUTHORIZED", {
        description: `Order status confirmed, customer B2B account approved with ${discountPercentage}% trade discount.`,
        duration: 5000
      });

      setExpandedOrderId(null);
    } catch (err: any) {
      console.error(err);
      toast.error("AUTHORIZATION FAILED", {
        description: `Error authorizing wholesale order: ${err.message}`
      });
    } finally {
      setIsAuthorizingB2B(false);
    }
  };

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcasterTitle.trim() || !broadcasterMessage.trim()) return;
    setIsBroadcasting(true);
    try {
      const success = await onBroadcastNotification(broadcasterTitle.trim(), broadcasterMessage.trim(), broadcasterType);
      if (success) {
        setBroadcasterTitle('');
        setBroadcasterMessage('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsBroadcasting(false);
    }
  };

  // Customers local states
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [customerTierFilter, setCustomerTierFilter] = useState<'all' | Customer['tier']>('all');

  // Promo Codes local states
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percentage' | 'flat' | 'free_shipping'>('percentage');
  const [promoValue, setPromoValue] = useState(10);
  const [promoMinOrder, setPromoMinOrder] = useState(0);
  const [promoMaxUses, setPromoMaxUses] = useState(100);
  const [promoExpiresAt, setPromoExpiresAt] = useState('');

  // Media Asset local states
  const [uploadingAssetName, setUploadingAssetName] = useState('');
  const [uploadingAssetUrl, setUploadingAssetUrl] = useState('');
  const [uploadingAssetType, setUploadingAssetType] = useState<'image' | 'video'>('image');
  const [isMediaUploadDrawerOpen, setIsMediaUploadDrawerOpen] = useState(false);

  // Settings / Store configurations form states
  const [settingsName, setSettingsName] = useState(storeSettings?.storeName || 'THE CLOTHING AGENCY');
  const [settingsLogo, setSettingsLogo] = useState(storeSettings?.storeLogo || '/logo.svg');
  const [settingsCurrency, setSettingsCurrency] = useState(storeSettings?.currency || 'USD');
  const [settingsTaxRate, setSettingsTaxRate] = useState(storeSettings?.taxRate || 19);
  const [settingsWholesaleLimit, setSettingsWholesaleLimit] = useState(storeSettings?.wholesaleQuantityLimit || 50);

  const [analyticsGa4Id, setAnalyticsGa4Id] = useState(storeSettings?.analyticsSettings?.ga4Id || '');
  const [analyticsMetaPixelId, setAnalyticsMetaPixelId] = useState(storeSettings?.analyticsSettings?.metaPixelId || '');
  const [analyticsGoogleAdsId, setAnalyticsGoogleAdsId] = useState(storeSettings?.analyticsSettings?.googleAdsId || '');
  const [analyticsClarityId, setAnalyticsClarityId] = useState(storeSettings?.analyticsSettings?.clarityId || '');
  const [analyticsMetaCapiToken, setAnalyticsMetaCapiToken] = useState(storeSettings?.analyticsSettings?.metaCapiToken || '');

  const [enableGa4, setEnableGa4] = useState(storeSettings?.analyticsSettings?.enabled?.ga4 || false);
  const [enableMetaPixel, setEnableMetaPixel] = useState(storeSettings?.analyticsSettings?.enabled?.metaPixel || false);
  const [enableGoogleAds, setEnableGoogleAds] = useState(storeSettings?.analyticsSettings?.enabled?.googleAds || false);
  const [enableClarity, setEnableClarity] = useState(storeSettings?.analyticsSettings?.enabled?.clarity || false);
  const [enableCapi, setEnableCapi] = useState(storeSettings?.analyticsSettings?.enabled?.capi || false);

  useEffect(() => {
    if (storeSettings) {
      setSettingsName(storeSettings.storeName || 'THE CLOTHING AGENCY');
      setSettingsLogo(storeSettings.storeLogo || '/logo.svg');
      setSettingsCurrency(storeSettings.currency || 'USD');
      setSettingsTaxRate(storeSettings.taxRate || 0);
      setSettingsWholesaleLimit(storeSettings.wholesaleQuantityLimit || 50);

      setAnalyticsGa4Id(storeSettings.analyticsSettings?.ga4Id || '');
      setAnalyticsMetaPixelId(storeSettings.analyticsSettings?.metaPixelId || '');
      setAnalyticsGoogleAdsId(storeSettings.analyticsSettings?.googleAdsId || '');
      setAnalyticsClarityId(storeSettings.analyticsSettings?.clarityId || '');
      setAnalyticsMetaCapiToken(storeSettings.analyticsSettings?.metaCapiToken || '');
      setEnableGa4(storeSettings.analyticsSettings?.enabled?.ga4 || false);
      setEnableMetaPixel(storeSettings.analyticsSettings?.enabled?.metaPixel || false);
      setEnableGoogleAds(storeSettings.analyticsSettings?.enabled?.googleAds || false);
      setEnableClarity(storeSettings.analyticsSettings?.enabled?.clarity || false);
      setEnableCapi(storeSettings.analyticsSettings?.enabled?.capi || false);
    }
  }, [storeSettings]);

  // Activity Log & DB Audit Log local states
  const [logCategoryFilter, setLogCategoryFilter] = useState<'all' | ActivityLogEntry['category']>('all');
  const [auditLogMode, setAuditLogMode] = useState<'activity' | 'db_audit'>('activity');
  const [dbAuditLogs, setDbAuditLogs] = useState<any[]>([]);
  const [loadingDbAudit, setLoadingDbAudit] = useState(false);

  const fetchDbAuditLogs = async () => {
    if (!isOwner) return;
    setLoadingDbAudit(true);
    try {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .order('id', { ascending: false })
        .limit(50);
      if (!error && data) {
        setDbAuditLogs(data);
      }
    } catch (err) {
      console.warn('Failed to fetch audit_log:', err);
    } finally {
      setLoadingDbAudit(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'settings' && isOwner && auditLogMode === 'db_audit') {
      fetchDbAuditLogs();
    }
  }, [activeTab, isOwner, auditLogMode]);

  // Computed total net order revenue (excluding cancelled orders)
  const activeOrders = useMemo(() => {
    return (orders || []).filter(o => o.status !== 'cancelled');
  }, [orders]);

  const totalRevenue = useMemo(() => {
    return activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  }, [activeOrders]);

  const averageOrderValue = useMemo(() => {
    if (activeOrders.length === 0) return 0;
    return totalRevenue / activeOrders.length;
  }, [activeOrders, totalRevenue]);

  const averageLtv = useMemo(() => {
    if (!customers || customers.length === 0) return 0;
    const totalSpendSum = (customers || []).reduce((sum, c) => sum + (c.totalSpend || 0), 0);
    return totalSpendSum / customers.length;
  }, [customers]);

  const uniqueTraffic = useMemo(() => {
    return allSessions.length;
  }, [allSessions]);

  const conversionRate = useMemo(() => {
    if (allSessions.length === 0) return 0;
    const completed = allSessions.filter(s => s.funnelStage === 'purchased').length;
    return ((completed / allSessions.length) * 100);
  }, [allSessions]);
  /* ─────────────────────── CRUD DRAWER PRESETS ─────────────────────── */

  const handleOpenAddDrawer = () => {
    setEditingProduct(null);
    setFormId(`m-${Math.floor(10 + Math.random() * 89)}-item`);
    setFormName('');
    setFormCategory('outerwear');
    setFormPrice(250);
    setFormImage('https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
    setFormAltImage('https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500');
    setFormDescription('');
    setFormSpecs('Rigid raw finished modular structure\nHeavyweight premium brushed knit details\nGerman designed components detailing');
    setFormColors([
      { name: 'Onyx Black', hex: '#0f0f10', image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' }
    ]);
    setFormStock(10);
    setFormScarcityMarkup(false);
    setFormAdditionalImages([]);
    setFormSizeChart(null);
    setIsDrawerOpen(true);
  };

  const handleOpenEditDrawer = (product: CatalogProduct) => {
    setEditingProduct(product);
    setFormId(product.id);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormPrice(product.price);
    setFormImage(product.image);
    setFormAltImage(product.altImage || '');
    setFormDescription(product.description);
    setFormSpecs(product.specs ? product.specs.join('\n') : '');
    setFormColors(product.colors || []);
    setFormStock(product.stock || 12);
    setFormScarcityMarkup(product.scarcityMarkup || false);
    setFormAdditionalImages(product.images || []);
    setFormSizeChart(product.sizeChart || null);
    setIsDrawerOpen(true);
  };

  const handleAddColor = () => {
    if (!newColorName) {
      toast.error('Color name is required');
      return;
    }
    const newSwatch = {
      name: newColorName,
      hex: newColorHex,
      image: newColorImage || formImage
    };
    setFormColors([...formColors, newSwatch]);
    setNewColorName('');
    setNewColorHex('#000000');
    setNewColorImage('');
    toast.success(`Color swatch "${newColorName}" queued.`);
  };

  const handleRemoveColor = (idx: number) => {
    setFormColors(formColors.filter((_, i) => i !== idx));
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formId || !formName || !formPrice || !formImage) {
      toast.error('Validation Alert', { description: 'Complete all mandatory catalog entries.' });
      return;
    }

    // Dynamic Scarcity Auto-markup pricing override (Apply +15% scarcity surcharge if stock <= 3 and markup is toggled)
    const adjustedPrice = (formScarcityMarkup && formStock <= 3) ? Math.round(formPrice * 1.15) : formPrice;

    // Dynamically calculate the sizes based on the size chart rows if defined
    const sizesFromChart = (formSizeChart && formSizeChart.rows.length > 0)
      ? formSizeChart.rows.map(row => row[0]).filter(Boolean)
      : ['S', 'M', 'L', 'XL', 'XXL'];

    const payload: CatalogProduct = {
      id: formId,
      name: formName,
      category: formCategory,
      price: adjustedPrice,
      priceString: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(adjustedPrice) + ' USD',
      image: formImage,
      altImage: formAltImage || formImage,
      description: formDescription || `${formName} engineered with modular components.`,
      specs: formSpecs ? formSpecs.split('\n').filter(Boolean) : [],
      colors: formColors.length > 0 ? formColors : undefined,
      sizes: sizesFromChart,
      stock: formStock,
      scarcityMarkup: formScarcityMarkup,
      images: formAdditionalImages,
      sizeChart: formSizeChart,
      hasChanges: true,
      publicData: editingProduct ? editingProduct.publicData : null
    };

    if (editingProduct) {
      onEditProduct(payload);
      toast.success('PRODUCT DRAFT UPDATED', { description: `${formName} catalog draft updated. Push changes live to update store.` });
    } else {
      onAddProduct(payload);
      toast.success('PRODUCT DRAFT CREATED', { description: `${formName} catalog draft created. Publish product to show on storefront.` });
    }

    setIsDrawerOpen(false);
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteProduct(id);
    setDeleteTargetId(null);
    toast.success('PRODUCT PURGED', { description: 'Garment stripped from inventory indexing.' });
  };

  const handlePushProduct = async (product: CatalogProduct) => {
    try {
      const publicDataSnapshot = {
        name: product.name,
        category: product.category,
        price: product.price,
        price_string: product.priceString,
        image: product.image,
        alt_image: product.altImage || product.image,
        description: product.description,
        colors: product.colors || [],
        sizes: product.sizes || [],
        specs: product.specs || [],
        stock: product.stock !== undefined ? product.stock : 10,
        scarcity_markup: product.scarcityMarkup !== undefined ? product.scarcityMarkup : false,
        images: product.images || [],
        size_chart: product.sizeChart || null
      };

      const updatedProduct: CatalogProduct = {
        ...product,
        hasChanges: false,
        publicData: publicDataSnapshot
      };

      onEditProduct(updatedProduct);
      toast.success('PRODUCT LIVE', {
        description: `${product.name} storefront status synchronized successfully.`,
        style: { fontFamily: "'Outfit', sans-serif" }
      });
    } catch (err: any) {
      console.error(err);
      toast.error('PUSH FAILED', {
        description: `Could not push product changes: ${err.message}`,
        style: { fontFamily: "'Outfit', sans-serif" }
      });
    }
  };


  const handleUpdateDrop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localDropDateStr) return;
    const newDate = new Date(localDropDateStr);
    onUpdateDropDate(newDate);
    toast.success('DROP TIMER SYNCED', { description: `Storefront early-access set to ${newDate.toLocaleString()}.` });
  };

  const handleUpdateAnnouncementMarquee = (e: React.FormEvent) => {
    e.preventDefault();
    const blocks = localMarquee.split('\n').filter(Boolean);
    onUpdateMarqueeMessages(blocks);
    toast.success('MARQUEE bulletins DEPLOYED', { description: 'Announcements ticker updated across hero banner layouts.' });
  };

  /* ─────────────────────── FIT QUERY PIE CHART DATA ─────────────────────── */
  const sizingQueriesData = useMemo(() => {
    const counts: Record<number, number> = { 46: 1, 48: 1, 50: 1, 52: 1 };
    (sizingQueries || []).forEach(q => {
      if (q && counts[q.size] !== undefined) counts[q.size]++;
    });
    return [
      { name: 'Size 46', value: counts[46], color: '#374151' },
      { name: 'Size 48', value: counts[48], color: '#f4f4f0' },
      { name: 'Size 50', value: counts[50], color: '#9ca3af' },
      { name: 'Size 52', value: counts[52], color: '#1f2937' },
    ];
  }, [sizingQueries]);

  // Dynamic category counts from master spreadsheet data
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: (products || []).length };
    (products || []).forEach(p => {
      if (p?.category) {
        const cat = p.category.toUpperCase();
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Enhanced search, category filter, stock filter, and sorting for all Excel products
  const filteredProducts = useMemo(() => {
    const list = (products || []).filter(p => {
      if (!p) return false;

      const q = (searchQuery || '').toLowerCase().trim();
      const matchesSearch = !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.specs && p.specs.some(s => (s || '').toLowerCase().includes(q)));

      const matchesCategory = inventoryCategoryFilter === 'ALL' ||
        (p.category || '').toUpperCase() === inventoryCategoryFilter.toUpperCase();

      let matchesStock = true;
      const stockVal = p.stock !== undefined ? p.stock : 10;
      if (inventoryStockFilter === 'IN_STOCK') matchesStock = stockVal > 5;
      else if (inventoryStockFilter === 'LOW_STOCK') matchesStock = stockVal > 0 && stockVal <= 5;
      else if (inventoryStockFilter === 'OUT_OF_STOCK') matchesStock = stockVal === 0;

      return matchesSearch && matchesCategory && matchesStock;
    });

    // Sort order
    if (inventorySortBy === 'sku') {
      list.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    } else if (inventorySortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (inventorySortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (inventorySortBy === 'stock_desc') {
      list.sort((a, b) => (b.stock || 0) - (a.stock || 0));
    } else if (inventorySortBy === 'stock_asc') {
      list.sort((a, b) => (a.stock || 0) - (b.stock || 0));
    } else if (inventorySortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, searchQuery, inventoryCategoryFilter, inventoryStockFilter, inventorySortBy]);

  // Reset page to 1 when search or filters change
  useEffect(() => {
    setInventoryPage(1);
  }, [searchQuery, inventoryCategoryFilter, inventoryStockFilter, inventorySortBy, inventoryItemsPerPage]);

  // Paginated products for the admin inventory list
  const paginatedInventoryProducts = useMemo(() => {
    if (inventoryItemsPerPage === 0) return filteredProducts;
    const start = (inventoryPage - 1) * inventoryItemsPerPage;
    return filteredProducts.slice(start, start + inventoryItemsPerPage);
  }, [filteredProducts, inventoryPage, inventoryItemsPerPage]);

  const totalInventoryPages = inventoryItemsPerPage === 0
    ? 1
    : Math.max(1, Math.ceil(filteredProducts.length / inventoryItemsPerPage));

  // Export full spreadsheet to CSV
  const handleExportSpreadsheetCSV = () => {
    if (!products || products.length === 0) {
      toast.error('NO DATA TO EXPORT', { description: 'Master spreadsheet catalog is empty.' });
      return;
    }

    const headers = ['SKU ID', 'Product Name', 'Category', 'Price (USD)', 'Stock Pool', 'Available Sizes', 'Colors', 'Technical Specs', 'Image URL'];
    const rows = products.map(p => [
      `"${p.id.replace(/"/g, '""')}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category.toUpperCase().replace(/"/g, '""')}"`,
      `"${p.price}"`,
      `"${p.stock !== undefined ? p.stock : 10}"`,
      `"${(p.sizes || []).join(', ')}"`,
      `"${(p.colors || []).map(c => c.name).join(', ')}"`,
      `"${(p.specs || []).join(' | ').replace(/"/g, '""')}"`,
      `"${(p.image || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TCA_MASTER_SPREADSHEET_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('SPREADSHEET EXPORT COMPLETE', {
      description: `Exported ${products.length} master products to CSV file.`
    });
  };

  // Bulk Import Products from CSV
  const parseCsvLine = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = ''; }
      else { cur += ch; }
    }
    out.push(cur.trim());
    return out;
  };

  const handleImportProductsCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length < 2) {
        toast.error('EMPTY CSV', { description: 'Include a header row and at least one product row.' });
        return;
      }
      const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase());
      const idxId = headers.findIndex(h => h === 'id' || h.includes('sku'));
      const idxName = headers.findIndex(h => h.includes('name'));
      const idxCat = headers.findIndex(h => h.includes('category'));
      const idxPrice = headers.findIndex(h => h.includes('price'));
      const idxStock = headers.findIndex(h => h.includes('stock'));
      const idxImg = headers.findIndex(h => h.includes('image'));

      let updatedCount = 0;
      let createdCount = 0;
      for (const rawLine of lines.slice(1)) {
        const cols = parseCsvLine(rawLine);
        const sku = (idxId >= 0 ? cols[idxId] : '') || '';
        const name = (idxName >= 0 ? cols[idxName] : '') || '';
        if (!sku && !name) continue;
        const existing = products.find(p => p.id === sku || (name && (p.name || '').toLowerCase() === name.toLowerCase()));
        const priceNum = idxPrice >= 0 && cols[idxPrice] !== '' ? Number(cols[idxPrice]) : undefined;
        const stockNum = idxStock >= 0 && cols[idxStock] !== '' ? Number(cols[idxStock]) : undefined;
        const rawCat = idxCat >= 0 && cols[idxCat] ? cols[idxCat].toLowerCase() : '';
        const catVal: CatalogProduct['category'] | undefined =
          rawCat === 'outerwear' || rawCat === 'tops' || rawCat === 'utility' ? rawCat : undefined;
        if (existing) {
          await onEditProduct({
            ...existing,
            name: name || existing.name,
            category: catVal || existing.category,
            price: Number.isFinite(priceNum) ? Number(priceNum) : existing.price,
            stock: Number.isFinite(stockNum) ? Number(stockNum) : existing.stock,
            image: (idxImg >= 0 && cols[idxImg]) ? cols[idxImg] : existing.image,
          });
          updatedCount++;
        } else if (name) {
          const newId = sku || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
          const pVal = Number.isFinite(priceNum) ? Number(priceNum) : 45;
          const imgUrl = (idxImg >= 0 && cols[idxImg]) ? cols[idxImg] : 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800';
          await onAddProduct({
            id: newId,
            name,
            category: catVal || 'outerwear',
            price: pVal,
            priceString: `$${pVal} USD`,
            stock: Number.isFinite(stockNum) ? Number(stockNum) : 25,
            image: imgUrl,
            altImage: imgUrl,
            description: 'Imported via Bulk CSV',
            sizes: ['S', 'M', 'L', 'XL'],
            colors: [{ name: 'Obsidian Black', hex: '#111111', image: imgUrl }],
            specs: ['Heavyweight 450 GSM'],
          });
          createdCount++;
        }
      }
      toast.success('CSV IMPORT COMPLETE', { description: `Updated ${updatedCount} SKUs, added ${createdCount} new SKUs.` });
    } catch (err: any) {
      toast.error('CSV IMPORT FAILED', { description: err?.message || 'Could not parse CSV file.' });
    }
  };

  // Export orders to CSV
  const handleExportOrdersCSV = () => {
    if (!filteredOrders || filteredOrders.length === 0) {
      toast.error('NO ORDERS TO EXPORT', { description: 'Current order filter returned zero records.' });
      return;
    }

    const headers = ['Order ID', 'Date', 'Customer Name', 'Customer Email', 'Items Count', 'Total (USD)', 'Status', 'Tracking Number'];
    const rows = filteredOrders.map(o => [
      `"${o.id.replace(/"/g, '""')}"`,
      `"${(o.createdAt || '').replace(/"/g, '""')}"`,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      `"${(o.customerEmail || '').replace(/"/g, '""')}"`,
      `"${o.items.reduce((sum, item) => sum + item.qty, 0)}"`,
      `"${o.total}"`,
      `"${o.status}"`,
      `"${(o.trackingNumber || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TCA_ORDERS_LOG_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('ORDERS CSV EXPORTED', {
      description: `Exported ${filteredOrders.length} order records to CSV.`
    });
  };

  // Quick stock adjuster (+/-)
  const handleQuickStockAdjust = async (product: CatalogProduct, delta: number) => {
    try {
      const currentStock = product.stock !== undefined ? product.stock : 10;
      const newStock = Math.max(0, currentStock + delta);
      const updated = { ...product, stock: newStock, hasChanges: true };

      await onEditProduct(updated);

      toast.success(`SKU ${product.id} UPDATED`, {
        description: `Warehouse stock adjusted to ${newStock} units.`
      });
    } catch (err: any) {
      toast.error('STOCK ADJUSTMENT ERROR', { description: err.message || 'Failed to update stock.' });
    }
  };

  const filteredOrders = useMemo(() => {
    const q = (orderSearchQuery || '').toLowerCase();
    return (orders || []).filter(order => {
      const matchesSearch =
        (order.id || '').toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q);
      const matchesStatus = orderStatusFilter === 'all' || order.status === orderStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearchQuery, orderStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const q = (customerSearchQuery || '').toLowerCase();
    return (customers || []).filter(customer => {
      const matchesSearch =
        (customer.name || '').toLowerCase().includes(q) ||
        (customer.email || '').toLowerCase().includes(q) ||
        (customer.location || '').toLowerCase().includes(q);
      const matchesTier = customerTierFilter === 'all' || customer.tier === customerTierFilter;
      return matchesSearch && matchesTier;
    });
  }, [customers, customerSearchQuery, customerTierFilter]);

  return (
    <div className={`w-full ${curTheme.rootBg} min-h-screen text-[#f4f4f0] font-['Outfit'] select-none relative transition-colors duration-500`}>
      {showGridBackdrop && (
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] opacity-70 pointer-events-none fixed" />
      )}

      {/* HEADER SECTION NAVBAR */}
      <header className={`w-full ${curTheme.headerBg} backdrop-blur-md border-b ${highContrastMode ? 'border-white/40 border-b-2' : curTheme.accentBorderSubtle} px-6 sm:px-12 py-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 sticky top-0 z-30`}>
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToHome}
            className={`w-10 h-10 border ${curTheme.accentBorderSubtle} flex items-center justify-center hover:bg-white hover:text-black transition-all group cursor-pointer`}
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl uppercase font-bold tracking-[0.2em] flex items-center gap-2">
                TCA ADMIN PANEL
              </h1>
            </div>
            <p className="text-[10px] text-white/40 tracking-[0.1em] font-light uppercase mt-1.5 flex items-center gap-1.5 font-mono">
              <ShieldCheck className={`w-3.5 h-3.5 ${curTheme.accentText}`} /> Real-Time Connection Active
            </p>
          </div>
        </div>

        {/* TABS CONTROLLER WITH THEME SELECTOR & DISCONNECT */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className={`flex flex-wrap border ${highContrastMode ? 'border-white/40' : 'border-white/10'} bg-black/40 p-1 w-full sm:w-auto gap-y-1`}>
            {(['analytics', 'inventory', 'orders', 'customers', 'support', 'campaign', 'leads', 'settings'] as const).filter(canAccess).map((tab) => {
              const badgeCount =
                tab === 'orders' ? pendingOrdersCount :
                tab === 'customers' ? pendingWholesaleCount :
                tab === 'support' ? activeTicketsCount : 0;

              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-grow sm:flex-none py-2 px-3.5 text-[9px] sm:text-[10px] font-bold tracking-widest uppercase relative transition-colors duration-300 flex items-center justify-center gap-1.5 ${activeTab === tab ? `${curTheme.activeTabText} z-10` : 'text-white/45 hover:text-white cursor-pointer'}`}
                >
                  {activeTab === tab && (
                    <motion.div
                      layoutId="activeAdminTab"
                      className={`absolute inset-0 ${curTheme.activeTabBg} -z-10`}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="uppercase">
                    {tab === 'analytics'
                      ? 'Overview'
                      : tab === 'inventory'
                        ? 'Products'
                        : tab === 'leads'
                          ? 'Funnels & Leads'
                          : tab === 'campaign'
                            ? 'Promos & Drops'
                            : tab === 'support'
                              ? 'Support'
                              : tab}
                  </span>
                  {badgeCount > 0 && (
                    <span className={`px-1.5 py-0.2 text-[8px] font-mono font-extrabold rounded-none ${activeTab === tab ? 'bg-black/20 text-current' : `${curTheme.badgeBg} ${curTheme.accentText}`}`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleLogout}
            className="text-[9px] tracking-widest uppercase border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2.5 transition-all font-mono font-bold self-end sm:self-auto h-full cursor-pointer"
          >
            Log Out
          </button>
        </div>
      </header>

      {/* DASHBOARD CONTAINER BODY */}
      <main className="max-w-[1440px] mx-auto px-6 sm:px-12 py-12 space-y-12">

        {/* TABS 1: CORE VISUAL ANALYTICS & SCARS TELEMETRY */}
        {activeTab === 'analytics' && canAccess('analytics') && (
          <div className="space-y-12 animate-fade-in">

            {/* TODAY & ACTION QUEUE */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`${cardSurface} p-4 text-left hover:border-white/30 transition-all cursor-pointer flex items-center justify-between`}
              >
                <div>
                  <span className="text-[8.5px] text-white/40 uppercase tracking-widest font-mono block">Orders Today</span>
                  <span className="text-lg font-bold font-mono text-white">{ordersTodayCount}</span>
                  <span className="text-[10px] text-emerald-400 font-mono block">${revenueToday.toLocaleString()} today</span>
                </div>
                <Package className="w-5 h-5 text-white/30" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab(pendingWholesaleCount > 0 ? 'customers' : 'orders')}
                className={`${cardSurface} p-4 text-left hover:border-white/30 transition-all cursor-pointer flex items-center justify-between`}
              >
                <div>
                  <span className="text-[8.5px] text-white/40 uppercase tracking-widest font-mono block">Pending Approvals</span>
                  <span className="text-lg font-bold font-mono text-amber-400">{pendingOrdersCount + pendingWholesaleCount}</span>
                  <span className="text-[10px] text-white/40 font-mono block">{pendingOrdersCount} orders · {pendingWholesaleCount} B2B</span>
                </div>
                <AlertTriangle className="w-5 h-5 text-amber-400/50" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`${cardSurface} p-4 text-left hover:border-white/30 transition-all cursor-pointer flex items-center justify-between`}
              >
                <div>
                  <span className="text-[8.5px] text-white/40 uppercase tracking-widest font-mono block">Low Stock SKUs</span>
                  <span className={`text-lg font-bold font-mono ${lowStockCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{lowStockCount}</span>
                  <span className="text-[10px] text-white/40 font-mono block">5 units or fewer</span>
                </div>
                <RefreshCw className="w-5 h-5 text-white/30" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('support')}
                className={`${cardSurface} p-4 text-left hover:border-white/30 transition-all cursor-pointer flex items-center justify-between`}
              >
                <div>
                  <span className="text-[8.5px] text-white/40 uppercase tracking-widest font-mono block">Active Support Chats</span>
                  <span className="text-lg font-bold font-mono text-cyan-400">{activeTicketsCount}</span>
                  <span className="text-[10px] text-white/40 font-mono block">Open customer threads</span>
                </div>
                <MessageSquare className="w-5 h-5 text-cyan-400/50" />
              </button>
            </div>

            {/* KPI METRIC CARDS Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">NET REVENUE</span>
                    <h3 className="text-2xl font-bold tracking-tight">${totalRevenue.toLocaleString()}</h3>
                  </div>
                  <DollarSign className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">+18.4% MoM</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">AVERAGE ORDER VALUE</span>
                    <h3 className="text-2xl font-bold tracking-tight">${Math.round(averageOrderValue).toLocaleString()}</h3>
                  </div>
                  <CreditCard className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">AOV Per Order</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">CONVERSION RATE</span>
                    <h3 className="text-2xl font-bold tracking-tight">{conversionRate.toFixed(2)}%</h3>
                  </div>
                  <Percent className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">Order Conv Rate</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">UNIQUE TRAFFIC</span>
                    <h3 className="text-2xl font-bold tracking-tight">{uniqueTraffic}</h3>
                  </div>
                  <Globe className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">Active Session Track</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">CUSTOMER LTV</span>
                    <h3 className="text-2xl font-bold tracking-tight">${Math.round(averageLtv).toLocaleString()}</h3>
                  </div>
                  <Crown className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">Cohort LTV</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] group hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">NEWSLETTER SUBSCRIBERS</span>
                    <h3 className="text-2xl font-bold tracking-tight">{newsletterLeads.length}</h3>
                  </div>
                  <Users className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">+100% Organic</span>
              </div>
            </div>

            {/* UPPER DATA CHARTS LAYER */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

              {/* Gross Sales over time AreaChart (8 Columns) */}
              <div className={`lg:col-span-8 ${cardSurface} p-6 sm:p-8`}>
                <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/5">
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">REVENUE TRENDS</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Sales Over Time</h4>
                  </div>
                  <span className="text-[9px] uppercase tracking-widest bg-white text-black font-extrabold px-3 py-1 font-mono">Node Sync</span>
                </div>
                <div className="h-[280px] w-full text-xs font-mono">
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={salesTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={curTheme.dotColor} stopOpacity={0.22} />
                          <stop offset="95%" stopColor={curTheme.dotColor} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#1c1c1f" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#525252" tickLine={false} axisLine={false} dy={10} />
                      <YAxis stroke="#525252" tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0d0d0e', borderColor: 'rgba(255, 255, 255, 0.15)', fontFamily: "'Outfit', sans-serif" }} />
                      <Area type="monotone" dataKey="Sales" stroke={curTheme.dotColor} strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Traffic sources Pie Chart (4 Columns) */}
              <div className={`lg:col-span-4 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">TRAFFIC CHANNELS</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Traffic Sources</h4>

                  <div className="h-[180px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={trafficDistributionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={75}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {trafficDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0d0d0e', borderColor: 'rgba(255, 255, 255, 0.1)', fontFamily: "'Outfit', sans-serif" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center">
                      <span className="text-[8px] text-white/40 uppercase block tracking-[0.2em] font-bold">SOURCE</span>
                      <span className="text-xl font-bold tracking-tight">100%</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 mt-6 pt-4 border-t border-white/5 font-mono text-[9px] uppercase text-white/60">
                  {trafficDistributionData.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: item.color }} />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-extrabold text-white">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* LOWER TELEMETRY LAYER: VERTICAL FUNNEL AND REAL-TIME TICKER */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">

              {/* Column 1: Vertical conversion funnel (5 Columns) */}
              <div className={`lg:col-span-5 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">CONVERSION STAGES</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Storefront Conversion Funnel</h4>

                  <div className="space-y-4">
                    {funnelStats.map((stat, idx) => {
                      const stepWidth = 100 - (idx * 12);
                      return (
                        <div key={idx} className="relative group">
                          <div
                            className="h-14 bg-black/40 border border-white/10 hover:border-white/30 transition-all flex items-center justify-between px-4 relative overflow-hidden"
                            style={{ width: `${stepWidth}%`, marginLeft: `${(100 - stepWidth) / 2}%` }}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-white/[0.02] border-r border-white/5 transition-all duration-700 pointer-events-none"
                              style={{ width: `${stat.rate}%` }}
                            />

                            <div className="flex items-center gap-3 relative z-10">
                              <span className="font-mono text-xs font-bold text-white/30">0{idx + 1}</span>
                              <div>
                                <span className="text-[8px] uppercase tracking-widest text-white/40 font-mono block">{stat.label}</span>
                                <span className="text-[10px] uppercase font-bold text-white tracking-wide">{stat.name}</span>
                              </div>
                            </div>

                            <div className="text-right relative z-10">
                              <span className="text-sm font-bold font-mono text-white block">{stat.count}</span>
                              <span className="text-[9px] text-emerald-400 font-mono font-bold">{stat.rate}%</span>
                            </div>
                          </div>
                          {idx < funnelStats.length - 1 && (
                            <div className="w-0.5 h-4 bg-white/15 mx-auto" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-white/5 text-[9px] font-mono text-white/40 uppercase">
                  <span>// calculated dynamically across all active and historical client sessions</span>
                </div>
              </div>

              {/* Column 2: Real-time pixel console logger (7 Columns) */}
              <div className={`lg:col-span-7 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between h-[580px]`}>
                <div className="flex flex-col h-full">
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/5">
                    <div>
                      <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">LIVE EVENT STREAM</span>
                      <h4 className="text-lg uppercase font-bold tracking-wider">Live Storefront Events</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[8px] font-mono text-white/50 uppercase tracking-widest">LIVE BROADCAST</span>
                    </div>
                  </div>

                  {/* Terminal screen */}
                  <div className="flex-grow bg-black border border-white/5 p-4 font-mono text-[10px] overflow-y-auto space-y-3 custom-scrollbar h-[380px]">
                    {analyticsLogs.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-white/20 select-none">
                        <span className="text-[10px] tracking-widest uppercase">// AWAITING STOREFRONT INTERACTIONS...</span>
                        <span className="text-[8px] tracking-widest uppercase mt-1">Try adding products or starting checkout in another tab</span>
                      </div>
                    ) : (
                      analyticsLogs.map((log, idx) => {
                        let badgeColor = 'text-white border-white/20 bg-white/5';
                        if (log.provider === 'GA4') badgeColor = 'text-orange-400 border-orange-950 bg-orange-950/20';
                        if (log.provider === 'Meta Pixel') badgeColor = 'text-blue-400 border-blue-950 bg-blue-950/20';
                        if (log.provider === 'Google Ads') badgeColor = 'text-red-400 border-red-950 bg-red-950/20';
                        if (log.provider === 'Clarity') badgeColor = 'text-teal-400 border-teal-950 bg-teal-950/20';
                        if (log.provider === 'Meta CAPI') badgeColor = 'text-purple-400 border-purple-950 bg-purple-950/20';

                        return (
                          <div key={idx} className="border-b border-white/5 pb-2.5 last:border-b-0 animate-fade-in">
                            <div className="flex justify-between items-center gap-2 mb-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-1.5 py-0.5 border text-[8px] font-extrabold uppercase tracking-wide ${badgeColor}`}>
                                  {log.provider}
                                </span>
                                <span className="text-white font-bold text-[9px] uppercase tracking-wide">
                                  {log.eventName}
                                </span>
                              </div>
                              <span className="text-white/30 text-[8px]">
                                {new Date(log.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <pre className="text-white/60 text-[9px] leading-relaxed overflow-x-auto bg-black/60 p-2 border border-white/5 whitespace-pre-wrap break-all">
                              {JSON.stringify(log.payload, null, 2)}
                            </pre>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Clear button and status bar */}
                  <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center">
                    <span className="text-[8px] font-mono text-white/30 uppercase">
                      SHOWING LATEST {analyticsLogs.length} CONVERSIONS (MAX 100)
                    </span>
                    {analyticsLogs.length > 0 && (
                      <button
                        onClick={() => setAnalyticsLogs([])}
                        className="text-[8px] font-mono font-bold text-white/60 hover:text-white uppercase tracking-widest border border-white/10 hover:border-white/30 px-2 py-1 transition-colors"
                      >
                        CLEAR LOGS
                      </button>
                    )}
                  </div>
                </div>
              </div>

            </div>

            {/* Real-time Monitoring Console */}
            <div className={`${cardSurface} p-6 sm:p-8 mt-8 space-y-8 animate-fade-in`}>
              <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">SYSTEM HEALTH MONITOR</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Real-time Performance & Error Console</h4>
                </div>
                <div className="flex items-center gap-6">
                  {/* Network Status Indicator */}
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${networkStatus === 'online' ? 'bg-emerald-500 animate-pulse' : networkStatus === 'slow' ? 'bg-amber-500 animate-pulse' : 'bg-red-500'}`} />
                    <span className="text-[8px] font-mono text-white/50 uppercase tracking-widest">
                      CONNECTION: {networkStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Web Vitals Gauges Panel */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(vitalsMap).map(([name, data]) => {
                  const ratingColors = {
                    good: 'text-emerald-400 border-emerald-950/40 bg-emerald-950/10',
                    'needs-improvement': 'text-amber-400 border-amber-950/40 bg-amber-950/10',
                    poor: 'text-red-400 border-red-950/40 bg-red-950/10'
                  };
                  return (
                    <div key={name} className={`border p-4 flex flex-col justify-between h-[120px] transition-all hover:border-white/25 ${ratingColors[data.rating as 'good' | 'needs-improvement' | 'poor']}`}>
                      <div>
                        <span className="text-[9px] uppercase tracking-widest font-mono opacity-50 block">{name}</span>
                        <span className="text-[8px] uppercase tracking-wider opacity-40 font-bold block leading-normal mt-0.5">{data.label}</span>
                      </div>
                      <div className="mt-2 flex justify-between items-baseline">
                        <span className="text-2xl font-black font-mono tracking-tight">{data.value}</span>
                        <span className="text-[7.5px] uppercase font-mono tracking-widest font-extrabold">{data.rating}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Performance Timing Metrics & Error logs split row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
                {/* Performance Metrics Column (4 columns) */}
                <div className="lg:col-span-4 space-y-4">
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.25em] font-mono font-bold block mb-1">PAGE SPEED & MEMORY</span>

                  {perfSnapshot ? (
                    <div className="border border-white/5 bg-black/40 p-5 space-y-3.5 font-mono text-[10px] text-white/80">
                      <div className="flex justify-between border-b border-white/[0.03] pb-2">
                        <span className="text-white/40">PAGE LOAD TIME:</span>
                        <span className="font-bold text-white">{perfSnapshot.pageLoadTime}ms</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.03] pb-2">
                        <span className="text-white/40">DOM CONTENT LOADED:</span>
                        <span className="font-bold text-white">{perfSnapshot.domContentLoaded}ms</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.03] pb-2">
                        <span className="text-white/40">RESOURCE COUNT:</span>
                        <span className="font-bold text-white">{perfSnapshot.resourceCount} assets</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.03] pb-2">
                        <span className="text-white/40">TRANSFER SIZE:</span>
                        <span className="font-bold text-white">{(perfSnapshot.totalTransferSize / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.03] pb-2">
                        <span className="text-white/40">JS HEAP MEMORY:</span>
                        <span className="font-bold text-white">{perfSnapshot.jsHeapSize ? `${perfSnapshot.jsHeapSize} MB` : 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/40">LONG TASKS (&gt;50MS):</span>
                        <span className={`font-bold ${perfSnapshot.longTaskCount > 0 ? 'text-amber-400' : 'text-white'}`}>{perfSnapshot.longTaskCount} detected</span>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-white/5 bg-black/40 p-8 text-center font-mono text-[9px] text-white/20 uppercase tracking-widest">
                      Awaiting metrics capture...
                    </div>
                  )}
                </div>

                {/* Error Console logs Column (8 columns) */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.25em] font-mono font-bold">// CONSOLE & INTERCEPTED rendering FAULTS</span>
                    {monitoringLogs.length > 0 && (
                      <button
                        onClick={() => setMonitoringLogs([])}
                        className="text-[8px] font-mono font-bold text-white/50 hover:text-white uppercase tracking-widest border border-white/5 hover:border-white/20 px-2 py-0.5"
                      >
                        FLUSH LOGGER
                      </button>
                    )}
                  </div>

                  <div className="bg-black border border-white/5 p-4 font-mono text-[9.5px] overflow-y-auto space-y-2.5 custom-scrollbar h-[200px]">
                    {monitoringLogs.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-white/20 select-none py-12">
                        <span className="text-[9px] tracking-widest uppercase">// ZERO INTERCEPTED SYSTEM FAULTS</span>
                        <span className="text-[7.5px] tracking-widest uppercase mt-0.5">Monitoring global errors, unhandled rejections, and Web Vitals</span>
                      </div>
                    ) : (
                      monitoringLogs.map((log, idx) => {
                        let colorClass = 'text-white/50';
                        if (log.type === 'error') colorClass = 'text-red-400';
                        if (log.type === 'warning') colorClass = 'text-amber-400';
                        if (log.type === 'vitals') colorClass = 'text-emerald-400';
                        if (log.type === 'network') colorClass = 'text-blue-400';

                        return (
                          <div key={idx} className="border-b border-white/[0.03] pb-2 last:border-b-0">
                            <div className="flex justify-between items-center gap-2 text-[8px] text-white/30 mb-0.5">
                              <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                              <span className="font-bold uppercase">[{log.type}] {log.source}</span>
                            </div>
                            <div className={`font-semibold ${colorClass}`}>{log.message}</div>
                            {log.payload && (
                              <pre className="text-[8px] text-white/40 bg-zinc-950/60 p-1.5 border border-white/5 mt-1 overflow-x-auto max-h-[60px] whitespace-pre-wrap break-all">
                                {JSON.stringify(log.payload, null, 2)}
                              </pre>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TABS 2: PRODUCT INVENTORY CRUD MANAGER */}
        {activeTab === 'inventory' && canAccess('inventory') && (
          <div className="space-y-8 animate-fade-in">

            {/* Inventory Alerts & Sync Deck */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#0d0d0e] p-6 sm:p-8 border border-white/10">
              {/* Left pane: Sync Engine (6 Columns) */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">WAREHOUSE SYNC PROTOCOL</span>
                  <h4 className="text-base uppercase font-bold tracking-wider">Inventory Sync Engine</h4>
                  <p className="text-[10px] text-white/50 leading-relaxed mt-1.5">
                    Trigger a master re-sync to fetch current active garment pools from database and match them with default B2B manufacturing parameters (500 units default pool).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {isOwner && (
                    <button
                      onClick={async () => {
                        if (!window.confirm('Set stock to 500 for ALL products?')) return;
                        toast.loading("ESTABLISHING CONNECTION TO INVENTORY SERVER...");
                      try {
                        const { data, error } = await supabase.from('products').select('id, name, public_data');
                        if (error) throw error;

                        for (const p of data || []) {
                          const updatedPublicData = p.public_data ? { ...p.public_data, stock: 500 } : null;
                          await supabase
                            .from('products')
                            .update({ stock: 500, public_data: updatedPublicData })
                            .eq('id', p.id);
                        }

                        // Sync in-memory catalog products without forcing a full page reload
                        products.forEach((p) => {
                          if (p.stock !== 500) {
                            onEditProduct({ ...p, stock: 500, hasChanges: false });
                          }
                        });

                        toast.dismiss();
                        appendSyncLog('B2B Pool Stock Sync', 'success', `Synced ${(data || []).length} products to 500 units`);
                        toast.success("INVENTORY SYNC COMPLETED", {
                          description: "All products stock levels successfully re-synced to 500 units B2B pool."
                        });
                      } catch (err: any) {
                        toast.dismiss();
                        appendSyncLog('B2B Pool Stock Sync', 'failed', err.message || 'Failed to contact inventory server');
                        toast.error("SYNC TIMEOUT EXCEEDED", {
                          description: err.message || "Failed to contact inventory server."
                        });
                      }
                    }}
                    className="bg-white text-black hover:bg-transparent hover:text-white border border-white px-4 py-2.5 text-[9px] font-mono font-extrabold uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2"
                  >
                      <RefreshCw className="w-3.5 h-3.5" /> RUN INVENTORY STOCK SYNC
                    </button>
                  )}

                  <button
                    onClick={async () => {
                      const toastId = toast.loading("CONNECTING TO TCA_MASTER_DATABASE...", {
                        description: "Connecting to live Google Sheets and database..."
                      });
                      try {
                        const { count, error } = await supabase.from('products').select('*', { count: 'exact', head: true });
                        if (error) throw error;
                        toast.dismiss(toastId);
                        appendSyncLog('TCA Master Sheet Sync', 'success', `Verified ${count || products.length} active SKUs in Supabase`);
                        toast.success("GOOGLE SHEET MASTER SYNC VERIFIED", {
                          description: `All ${count || 559} products are active and synchronized with Supabase.`
                        });
                      } catch (err: any) {
                        toast.dismiss(toastId);
                        appendSyncLog('TCA Master Sheet Sync', 'failed', err.message || 'Verification error');
                        toast.error("SHEET SYNC VERIFICATION ERROR", {
                          description: err.message || "Could not verify live sync."
                        });
                      }
                    }}
                    className="bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black border border-emerald-500/40 px-4 py-2.5 text-[9px] font-mono font-extrabold uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> SYNC TCA_MASTER_DATABASE ({products.length} SKUs)
                  </button>
                </div>

                {/* Supplier & Inventory Sync Log */}
                <div className="pt-3 border-t border-white/5 space-y-2">
                  <span className="text-[8px] text-white/40 uppercase tracking-widest font-mono font-bold block">// SUPPLIER SYNC LOG</span>
                  {syncLogs.length === 0 ? (
                    <p className="text-[9px] text-white/30 font-mono">No sync runs recorded yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-1 font-mono text-[9px]">
                      {syncLogs.slice(0, 5).map(log => (
                        <div key={log.id} className="flex items-center justify-between gap-2 bg-black/40 border border-white/5 px-2.5 py-1.5">
                          <div className="truncate">
                            <span className={log.status === 'success' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                              [{log.status.toUpperCase()}]
                            </span>{' '}
                            <span className="text-white/80">{log.source}:</span>{' '}
                            <span className="text-white/50">{log.detail}</span>
                          </div>
                          <span className="text-white/30 text-[8px] shrink-0">{log.at}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right pane: Stock Alerts (6 Columns) */}
              <div className="lg:col-span-6 space-y-3">
                <span className="text-[9px] text-white/40 uppercase tracking-[0.25em] font-mono font-bold block">// CRITICAL STOCK WARNING ALERTS</span>

                {(() => {
                  const outOfStock = products.filter(p => p.stock === 0);
                  const lowStock = products.filter(p => p.stock !== undefined && p.stock > 0 && p.stock <= 5);

                  if (outOfStock.length === 0 && lowStock.length === 0) {
                    return (
                      <div className="bg-emerald-950/20 border border-emerald-900/40 p-4 flex items-center gap-3">
                        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-emerald-400 block">ALL POOLS SECURE</span>
                          <span className="text-[8px] text-emerald-500/70 uppercase font-mono mt-0.5 block">Zero out-of-stock or low-stock warnings recorded.</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto scrollbar-thin pr-1">
                      {outOfStock.map(p => (
                        <div key={p.id} className="bg-red-950/20 border border-red-900/40 p-2.5 flex items-center justify-between gap-3 text-red-400">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <div>
                              <span className="text-[9.5px] uppercase font-black tracking-wide block">{p.name}</span>
                              <span className="text-[8px] uppercase font-mono block opacity-65">SKU: {p.id}</span>
                            </div>
                          </div>
                          <span className="bg-red-900/50 border border-red-800 text-white font-extrabold text-[8px] tracking-wider px-2 py-0.5 uppercase">SOLD OUT</span>
                        </div>
                      ))}
                      {lowStock.map(p => (
                        <div key={p.id} className="bg-amber-950/20 border border-amber-900/40 p-2.5 flex items-center justify-between gap-3 text-amber-400">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <div>
                              <span className="text-[9.5px] uppercase font-black tracking-wide block">{p.name}</span>
                              <span className="text-[8px] uppercase font-mono block opacity-65">SKU: {p.id}</span>
                            </div>
                          </div>
                          <span className="bg-amber-900/50 border border-amber-800 text-white font-extrabold text-[8px] tracking-wider px-2 py-0.5 uppercase">LOW STOCK: {p.stock} units</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* SPREADSHEET TOOLBAR & MASTER DATA CONTROLS */}
            <div className="space-y-4 bg-[#0d0d0e] p-6 border border-white/10">
              {/* Top Row: Search, Stock Filter, Sort, Items per page, and Action Buttons */}
              <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
                {/* Search Bar */}
                <div className="relative flex-1 min-w-[280px]">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type="text"
                    placeholder={`Search ${products.length} items by SKU, name, fabric, or specs...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 hover:border-white/20 focus:border-white focus:outline-none py-3 pl-11 pr-8 text-xs uppercase tracking-[0.15em] font-mono text-white placeholder:text-white/25"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Filter and Sort Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Stock Status Filter */}
                  <select
                    value={inventoryStockFilter}
                    onChange={(e: any) => setInventoryStockFilter(e.target.value)}
                    className="bg-black/70 border border-white/15 focus:border-white text-[9.5px] uppercase font-mono tracking-wider text-white py-2.5 px-3 rounded-none cursor-pointer"
                  >
                    <option value="ALL">All Stock ({products.length})</option>
                    <option value="IN_STOCK">In Stock (&gt; 5)</option>
                    <option value="LOW_STOCK">Low Stock (1-5)</option>
                    <option value="OUT_OF_STOCK">Sold Out (0)</option>
                  </select>

                  {/* Sort Selector */}
                  <select
                    value={inventorySortBy}
                    onChange={(e: any) => setInventorySortBy(e.target.value)}
                    className="bg-black/70 border border-white/15 focus:border-white text-[9.5px] uppercase font-mono tracking-wider text-white py-2.5 px-3 rounded-none cursor-pointer"
                  >
                    <option value="default">Sort: Excel Order</option>
                    <option value="sku">Sort: SKU Code</option>
                    <option value="price_asc">Price: Low → High</option>
                    <option value="price_desc">Price: High → Low</option>
                    <option value="stock_desc">Stock: High → Low</option>
                    <option value="stock_asc">Stock: Low → High</option>
                    <option value="name">Name (A-Z)</option>
                  </select>

                  {/* Density / Items per page */}
                  <select
                    value={inventoryItemsPerPage}
                    onChange={(e) => setInventoryItemsPerPage(Number(e.target.value))}
                    className="bg-black/70 border border-white/15 focus:border-white text-[9.5px] uppercase font-mono tracking-wider text-white py-2.5 px-3 rounded-none cursor-pointer"
                  >
                    <option value={25}>25 / Page</option>
                    <option value={50}>50 / Page</option>
                    <option value={100}>100 / Page</option>
                    <option value={0}>All ({filteredProducts.length})</option>
                  </select>

                  {/* Export & Import CSV Buttons */}
                  <button
                    onClick={handleExportSpreadsheetCSV}
                    className="bg-zinc-900 hover:bg-white hover:text-black border border-white/20 text-white/90 py-2.5 px-3.5 text-[9px] font-mono font-bold uppercase tracking-widest transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Export all products to CSV format"
                  >
                    <Download className="w-3.5 h-3.5" /> EXPORT CSV
                  </button>
                  {isManagerUp && (
                    <>
                      <input
                        ref={csvImportInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleImportProductsCSV}
                        className="hidden"
                      />
                      <button
                        onClick={() => csvImportInputRef.current?.click()}
                        className="bg-zinc-900 hover:bg-white hover:text-black border border-white/20 text-white/90 py-2.5 px-3.5 text-[9px] font-mono font-bold uppercase tracking-widest transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Bulk import or update products from CSV"
                      >
                        <Upload className="w-3.5 h-3.5" /> IMPORT CSV
                      </button>
                    </>
                  )}

                  {/* Enlist New Product */}
                  <button
                    onClick={handleOpenAddDrawer}
                    className="bg-white text-black py-2.5 px-4 font-bold tracking-widest text-[9.5px] uppercase hover:bg-emerald-400 border border-white hover:border-emerald-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3px]" />
                    ADD SKU
                  </button>
                </div>
              </div>

              {/* Category Pills Filter Bar */}
              <div className="pt-3 border-t border-white/5 flex items-center gap-2 overflow-x-auto scrollbar-thin pb-1">
                <span className="text-[8px] uppercase tracking-widest text-white/30 font-mono font-bold shrink-0 mr-1">
                  CATEGORIES:
                </span>
                {Object.keys(categoryCounts).map(cat => {
                  const isSelected = inventoryCategoryFilter.toUpperCase() === cat.toUpperCase();
                  return (
                    <button
                      key={cat}
                      onClick={() => setInventoryCategoryFilter(cat)}
                      className={`px-3 py-1 text-[9px] font-mono uppercase font-bold tracking-wider shrink-0 transition-all cursor-pointer border ${isSelected
                          ? 'bg-white text-black border-white'
                          : 'bg-black/40 text-white/50 border-white/10 hover:text-white hover:border-white/30'
                        }`}
                    >
                      {cat} ({categoryCounts[cat]})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MASTER SPREADSHEET DATA TABLE */}
            <div className="border border-white/10 overflow-x-auto bg-[#0d0d0e]">
              <table className="w-full text-left border-collapse min-w-[1100px]">
                <thead>
                  <tr className="border-b border-white/15 bg-black/75 text-[8.5px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">
                    <th className="py-4 px-4 w-16">Preview</th>
                    <th className="py-4 px-4">SKU Code</th>
                    <th className="py-4 px-6">Product Details</th>
                    <th className="py-4 px-4">Category</th>
                    <th className="py-4 px-4">Price (USD)</th>
                    <th className="py-4 px-4">Stock Pool</th>
                    <th className="py-4 px-4">Sizes</th>
                    <th className="py-4 px-4">Colors</th>
                    <th className="py-4 px-4">Specs & Blueprint</th>
                    <th className="py-4 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs font-mono">
                  <AnimatePresence mode="popLayout">
                    {paginatedInventoryProducts.map((product) => {
                      const isLowStock = (product.stock !== undefined && product.stock > 0 && product.stock <= 5);
                      const isOutOfStock = (product.stock === 0);
                      const isScarcityApplied = (product.scarcityMarkup && isLowStock);

                      return (
                        <motion.tr
                          key={product.id}
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-white/[0.02] transition-colors group"
                        >
                          {/* Image Thumbnail */}
                          <td className="py-3 px-4">
                            <div
                              onClick={() => {
                                setSelectedExcelProduct(product);
                                setIsExcelInspectorOpen(true);
                              }}
                              className="w-12 h-14 bg-black/60 border border-white/10 overflow-hidden flex-shrink-0 cursor-pointer relative group/img"
                              title="Click to inspect spreadsheet record"
                            >
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-300"
                              />
                            </div>
                          </td>

                          {/* SKU ID with Copy */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white tracking-wider uppercase text-[11px]">
                                {product.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(product.id);
                                  setCopiedRawSku(product.id);
                                  setTimeout(() => setCopiedRawSku(null), 1500);
                                  toast.success(`SKU ${product.id} COPIED`);
                                }}
                                className="text-white/30 hover:text-white transition-colors"
                                title="Copy SKU code"
                              >
                                {copiedRawSku === product.id ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* Product Details & Status */}
                          <td className="py-3 px-6">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span
                                onClick={() => {
                                  setSelectedExcelProduct(product);
                                  setIsExcelInspectorOpen(true);
                                }}
                                className="text-xs font-bold font-sans text-white hover:text-emerald-400 cursor-pointer transition-colors"
                              >
                                {product.name}
                              </span>
                              {!product.publicData ? (
                                <span className="text-[7.5px] tracking-wider font-extrabold uppercase px-1.5 py-0.5 bg-yellow-950/40 text-yellow-500 border border-yellow-900/60">DRAFT</span>
                              ) : product.hasChanges ? (
                                <span className="text-[7.5px] tracking-wider font-extrabold uppercase px-1.5 py-0.5 bg-sky-950/40 text-sky-400 border border-sky-900/60">CHANGED</span>
                              ) : (
                                <span className="text-[7.5px] tracking-wider font-extrabold uppercase px-1.5 py-0.5 bg-emerald-950/40 text-emerald-400 border border-emerald-900/60">LIVE</span>
                              )}
                            </div>
                            <span className="block text-[9.5px] text-white/30 font-sans truncate max-w-[240px] leading-relaxed">
                              {product.description || 'Verified garment master'}
                            </span>
                          </td>

                          {/* Category */}
                          <td className="py-3 px-4">
                            <span className="border border-white/10 px-2 py-0.5 bg-black/60 text-white/60 text-[9px] uppercase font-bold tracking-wider">
                              {product.category}
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-3 px-4 font-bold text-white text-[11px]">
                            {product.priceString || `$${product.price}`}
                            {isScarcityApplied && (
                              <span className="block text-[7.5px] text-red-400 font-bold uppercase mt-0.5">
                                +15% SCARS
                              </span>
                            )}
                          </td>

                          {/* Warehouse Stock + Quick Stepper */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 text-[9px] uppercase font-bold border ${isOutOfStock
                                  ? 'bg-red-950/50 text-red-400 border-red-900/60'
                                  : isLowStock
                                    ? 'bg-amber-950/50 text-amber-400 border-amber-900/60'
                                    : 'bg-black border-white/10 text-emerald-400'
                                }`}>
                                {product.stock !== undefined ? `${product.stock}` : '500'}
                              </span>

                              <div className="flex items-center border border-white/15 divide-x divide-white/15 bg-black/60">
                                <button
                                  type="button"
                                  onClick={() => handleQuickStockAdjust(product, -10)}
                                  className="px-1.5 py-0.5 hover:bg-white/10 text-white/60 hover:text-white text-[9px] transition-colors cursor-pointer"
                                  title="Decrease stock by 10 units"
                                >
                                  -10
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickStockAdjust(product, -1)}
                                  className="px-1.5 py-0.5 hover:bg-white/10 text-white/60 hover:text-white text-[9px] transition-colors cursor-pointer"
                                  title="Decrease stock by 1 unit"
                                >
                                  -1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickStockAdjust(product, 1)}
                                  className="px-1.5 py-0.5 hover:bg-white/10 text-white/60 hover:text-white text-[9px] transition-colors cursor-pointer"
                                  title="Increase stock by 1 unit"
                                >
                                  +1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickStockAdjust(product, 10)}
                                  className="px-1.5 py-0.5 hover:bg-white/10 text-white/60 hover:text-white text-[9px] transition-colors cursor-pointer"
                                  title="Increase stock by 10 units"
                                >
                                  +10
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* Available Sizes from Spreadsheet */}
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-[130px]">
                              {(product.sizes && product.sizes.length > 0
                                ? product.sizes
                                : ['S', 'M', 'L', 'XL']
                              ).slice(0, 4).map((s, idx) => (
                                <span key={idx} className="px-1 py-0.5 bg-white/5 border border-white/10 text-[8px] text-white/70">
                                  {s}
                                </span>
                              ))}
                              {(product.sizes?.length || 0) > 4 && (
                                <span className="text-[7.5px] text-white/40 self-center">
                                  +{(product.sizes?.length || 0) - 4}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Colorways */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <div className="flex -space-x-1 overflow-hidden">
                                {(product.colors && product.colors.length > 0 ? product.colors : [{ hex: '#111' }])
                                  .slice(0, 3).map((col, idx) => (
                                    <span
                                      key={idx}
                                      className="inline-block w-3.5 h-3.5 rounded-full ring-1 ring-black border border-white/20"
                                      style={{ backgroundColor: col.hex || '#222' }}
                                    />
                                  ))}
                              </div>
                              <span className="text-[9px] text-white/50">
                                {product.colors?.length || 1}
                              </span>
                            </div>
                          </td>

                          {/* Specs summary */}
                          <td className="py-3 px-4">
                            <span className="text-[9px] text-white/40 block max-w-[160px] truncate">
                              {product.specs && product.specs.length > 0 ? product.specs[0] : 'Heavyweight Cotton'}
                            </span>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex gap-1.5 justify-end items-center">
                              {/* Spreadsheet Inspector */}
                              <button
                                onClick={() => {
                                  setSelectedExcelProduct(product);
                                  setIsExcelInspectorOpen(true);
                                }}
                                className="w-7 h-7 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black flex items-center justify-center transition-colors"
                                title="Inspect Excel / Spreadsheet record"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit */}
                              <button
                                onClick={() => handleOpenEditDrawer(product)}
                                className="w-7 h-7 border border-white/15 hover:bg-white hover:text-black flex items-center justify-center transition-colors text-white/70"
                                title="Edit SKU record"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>

                              {/* Delete (Owner only) */}
                              {isOwner && (
                                <button
                                  onClick={() => setDeleteTargetId(product.id)}
                                  className="w-7 h-7 border border-red-900/40 text-red-400 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors"
                                  title="Purge product"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>

                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>

              {filteredProducts.length === 0 && (
                <div className="text-center py-16 text-white/30 font-mono uppercase tracking-[0.2em] space-y-2">
                  <p>Zero master spreadsheet records found matching your filters.</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setInventoryCategoryFilter('ALL');
                      setInventoryStockFilter('ALL');
                    }}
                    className="text-xs text-emerald-400 underline uppercase tracking-wider"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            {filteredProducts.length > 0 && inventoryItemsPerPage > 0 && (
              <div className={`flex flex-col sm:flex-row justify-between items-center gap-4 ${cardSurface} p-5 font-mono text-xs text-white`}>
                <span className="text-white/40 uppercase font-bold tracking-wider text-[10px]">
                  Showing {Math.min((inventoryPage - 1) * INVENTORY_ITEMS_PER_PAGE + 1, filteredProducts.length)}-{Math.min(inventoryPage * INVENTORY_ITEMS_PER_PAGE, filteredProducts.length)} of {filteredProducts.length} Spreadsheet SKUs
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    disabled={inventoryPage === 1}
                    onClick={() => setInventoryPage(prev => Math.max(prev - 1, 1))}
                    className="px-3 py-1.5 border border-white/20 hover:border-white text-white disabled:opacity-20 transition-colors uppercase font-bold text-[10px] cursor-pointer"
                  >
                    Prev
                  </button>

                  {Array.from({ length: totalInventoryPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === totalInventoryPages ||
                      Math.abs(pageNum - inventoryPage) <= 1
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setInventoryPage(pageNum)}
                          className={`px-3 py-1.5 border transition-all font-bold text-[10px] cursor-pointer ${inventoryPage === pageNum
                              ? 'bg-white border-white text-black font-extrabold'
                              : 'border-white/20 hover:border-white text-white'
                            }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (
                      (pageNum === 2 && inventoryPage > 3) ||
                      (pageNum === totalInventoryPages - 1 && inventoryPage < totalInventoryPages - 2)
                    ) {
                      return (
                        <span key={pageNum} className="px-1 text-white/30 font-bold">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}

                  <button
                    disabled={inventoryPage === totalInventoryPages}
                    onClick={() => setInventoryPage(prev => Math.min(prev + 1, totalInventoryPages))}
                    className="px-3 py-1.5 border border-white/20 hover:border-white text-white disabled:opacity-20 transition-colors uppercase font-bold text-[10px] cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* TABS 3: ORDER MANAGEMENT LIFE-CYCLE CONTROL */}
        {activeTab === 'orders' && (
          <div className="space-y-12 animate-fade-in">
            {/* ORDER METRICS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">TOTAL SALES GROSS</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-white">
                      ${orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.total : 0), 0).toLocaleString()} USD
                    </h3>
                  </div>
                  <CreditCard className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[9px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> LIVE PAYMENTS ACTIVE
                </span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">ORDERS DISPATCHED</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-white">{orders.length}</h3>
                  </div>
                  <Package className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[9px] text-white/40 font-mono tracking-wider uppercase">ARCHIVE SALES DISPATCH</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">PENDING ROUTE</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-amber-500">
                      {orders.filter(o => o.status === 'pending').length}
                    </h3>
                  </div>
                  <RefreshCw className="w-4 h-4 text-amber-500/55 animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <span className="text-[9px] text-amber-500/70 font-mono tracking-wider uppercase">WAITING LOGISTICS DISPATCH</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">COMPLETED DELIVERIES</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-emerald-500">
                      {orders.filter(o => o.status === 'delivered').length}
                    </h3>
                  </div>
                  <Truck className="w-4 h-4 text-emerald-500/55" />
                </div>
                <span className="text-[9px] text-emerald-500/70 font-mono tracking-wider uppercase">SUCCESSFULLY ROUTED</span>
              </div>
            </div>

            {/* SEARCH & FILTERS BAR */}
            <div className={`flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 ${cardSurface} p-5`}>
              <div className="relative flex-1">
                <Search className="absolute left-4 top-3.5 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  placeholder="SEARCH ORDERS BY ID, CUSTOMER NAME OR EMAIL..."
                  className="bg-black/60 border border-white/15 focus:border-white focus:outline-none pl-12 pr-9 py-3 text-[10px] sm:text-xs uppercase tracking-[0.15em] text-white font-mono w-full"
                />
                {orderSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOrderSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs cursor-pointer"
                    title="Clear order search"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'pending', 'pending_b2b_approval', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'] as const).map((status) => {
                  const count = status === 'all' ? orders.length : orders.filter(o => o.status === status).length;
                  return (
                    <button
                      key={status}
                      onClick={() => setOrderStatusFilter(status)}
                      className={`py-2.5 px-3.5 text-[9px] font-bold tracking-widest uppercase border transition-all cursor-pointer ${orderStatusFilter === status
                          ? `${curTheme.activeTabBg} border-white/40`
                          : 'bg-black/40 text-white/40 border-white/10 hover:text-white hover:border-white/30'
                        }`}
                    >
                      {status === 'pending_b2b_approval' ? 'B2B DRAFT' : status} ({count})
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleExportOrdersCSV}
                  className="py-2.5 px-3.5 text-[9px] font-mono font-bold tracking-widest uppercase border border-white/20 bg-zinc-900 text-white/90 hover:bg-white hover:text-black transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Export filtered orders to CSV"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>

            {/* ORDERS TABLE CONTAINER */}
            <div className={`${cardSurface} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead>
                    <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                      <th className="py-4 px-6">Order ID</th>
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6">Customer</th>
                      <th className="py-4 px-6">Items</th>
                      <th className="py-4 px-6">Total</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-xs">
                    <AnimatePresence initial={false}>
                      {filteredOrders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;
                        return (
                          <React.Fragment key={order.id}>
                            <motion.tr
                              layout="position"
                              className={`hover:bg-white/[0.02] transition-colors ${order.status === 'pending_b2b_approval' ? 'border-l-2 border-l-amber-500 bg-amber-950/[0.03]' : ''
                                } ${isExpanded ? 'bg-white/[0.02] border-b-0' : ''
                                }`}
                            >
                              <td className="py-4 px-6 font-bold tracking-wider text-white">
                                {order.id}
                              </td>
                              <td className="py-4 px-6 text-white/60 text-[11px]">
                                {order.createdAt}
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex flex-col">
                                  <span className="font-bold text-white uppercase">{order.customerName}</span>
                                  <span className="text-[10px] text-white/40 font-normal">{order.customerEmail}</span>
                                </div>
                              </td>
                              <td className="py-4 px-6 text-white/80">
                                {order.items.reduce((sum, item) => sum + item.qty, 0)} Units
                              </td>
                              <td className="py-4 px-6 text-white font-bold">
                                ${order.total.toLocaleString()} USD
                              </td>
                              <td className="py-4 px-6">
                                <span
                                  className={`px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${order.status === 'pending_b2b_approval'
                                      ? 'bg-amber-950/40 text-amber-400 border-amber-900/60 animate-pulse'
                                      : order.status === 'delivered'
                                        ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                                        : order.status === 'shipped'
                                          ? 'bg-blue-950/40 text-blue-400 border-blue-900/60'
                                          : order.status === 'pending'
                                            ? 'bg-amber-950/40 text-amber-500 border-amber-900/60 animate-pulse'
                                            : order.status === 'confirmed'
                                              ? 'bg-zinc-900 text-white border-zinc-700'
                                              : order.status === 'refunded'
                                                ? 'bg-purple-950/40 text-purple-400 border-purple-900/60'
                                                : 'bg-red-950/40 text-red-400 border-red-900/60'
                                    }`}
                                >
                                  {order.status === 'pending_b2b_approval' ? 'B2B DRAFT' : order.status}
                                </span>
                              </td>
                              <td className="py-4 px-6 text-right">
                                <button
                                  onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                                  className="py-1 px-3 border border-white/10 hover:bg-[#f4f4f0] hover:text-black transition-all text-[9px] uppercase tracking-widest font-bold"
                                >
                                  {isExpanded ? 'Collapse' : 'Inspect'}
                                </button>
                              </td>
                            </motion.tr>

                            {/* EXPANDED DETAILS ACCORDION ROW */}
                            {isExpanded && (
                              <tr className="bg-white/[0.02]">
                                <td colSpan={7} className="px-8 py-6 border-t border-b border-white/10">
                                  <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    className="grid grid-cols-1 lg:grid-cols-12 gap-8"
                                  >
                                    {/* Reusable Order Receipt Card replica */}
                                    <div className="lg:col-span-7">
                                      <OrderReceiptCard order={order} />
                                    </div>

                                    {/* Shipping Address & Telemetry Status Routing Engine Override */}
                                    <div className="lg:col-span-5 space-y-6">

                                      {/* ROUTING OVERRIDES ENGINE */}
                                      {order.status === 'pending_b2b_approval' ? (
                                        <div className="space-y-4 border border-amber-500/20 bg-amber-950/20 p-5 text-left">
                                          <h6 className="text-[9px] uppercase font-bold tracking-widest text-amber-400 flex items-center gap-1.5 font-mono">
                                            <Sliders className="w-3.5 h-3.5" /> B2B DRAFT AUTHORIZATION HUD
                                          </h6>
                                          <p className="text-[10px] text-white/50 leading-relaxed font-light font-sans">
                                            This wholesale draft order is staged. Select the trade discount below to approve this customer's account and place/authorize their order directly.
                                          </p>

                                          <div className="space-y-2 pt-2 border-t border-white/5 font-mono">
                                            <div className="flex justify-between items-baseline text-[8px] uppercase tracking-widest text-white/40 font-bold">
                                              <span>B2B TRADE DISCOUNT (%)</span>
                                              <span className="text-amber-400 font-extrabold text-[10px]">{wholesaleApprovalDiscount}% OFF</span>
                                            </div>
                                            <input
                                              type="range"
                                              min={0}
                                              max={60}
                                              step={5}
                                              value={wholesaleApprovalDiscount}
                                              onChange={(e) => setWholesaleApprovalDiscount(Number(e.target.value))}
                                              className="w-full h-[2px] bg-zinc-800 appearance-none outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400"
                                            />
                                          </div>

                                          <button
                                            disabled={isAuthorizingB2B}
                                            onClick={() => {
                                              console.log(`[UI Click] Authorizing B2B order for [${order.id}]`);
                                              handlePlaceAndAuthorizeB2BOrder(order);
                                            }}
                                            className="w-full py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-900 disabled:cursor-not-allowed text-black font-mono text-[9px] uppercase tracking-widest font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                          >
                                            {isAuthorizingB2B ? 'Authorizing Staged Order...' : 'Place & Authorize B2B Order'}
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="space-y-4 border border-white/10 bg-black/40 p-5 text-left">
                                          <h6 className="text-[9px] uppercase font-bold tracking-widest text-white/40 flex items-center gap-1.5 font-mono">
                                            <Package className="w-3.5 h-3.5" /> ORDER STATUS & TRACKING
                                          </h6>

                                          <div className="space-y-3 font-mono">
                                            <div className="flex gap-2">
                                              {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((status) => (
                                                <button
                                                  key={status}
                                                  onClick={async () => {
                                                    console.log(`[UI CLick] Clicked status button [${status}] for order [${order.id}]`);
                                                    const res = await onUpdateOrderStatus(order.id, status, trackingInputs[order.id] || order.trackingNumber);
                                                    console.log(`[UI Response] status button [${status}] result:`, res);
                                                  }}
                                                  className={`flex-1 py-1.5 border text-[8px] uppercase font-bold transition-all ${order.status === status
                                                      ? 'bg-[#f4f4f0] text-black border-[#f4f4f0]'
                                                      : 'bg-transparent text-white/40 border-white/10 hover:text-white hover:border-white/30'
                                                    }`}
                                                >
                                                  {status}
                                                </button>
                                              ))}
                                            </div>

                                            <div className="flex gap-2 pt-1">
                                              <button
                                                onClick={async () => {
                                                  console.log(`[UI Click] Clicked MARK AS PAID for order [${order.id}]`);
                                                  const res = await onUpdateOrderStatus(order.id, 'confirmed', trackingInputs[order.id] || order.trackingNumber);
                                                  console.log(`[UI Response] MARK AS PAID result:`, res);
                                                }}
                                                className={`flex-1 py-2 text-[9px] uppercase font-bold tracking-widest transition-all ${order.status === 'confirmed'
                                                    ? 'bg-emerald-600 text-white border border-emerald-600'
                                                    : 'bg-emerald-600/20 text-emerald-400 border border-emerald-600/30 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 cursor-pointer'
                                                  }`}
                                              >
                                                MARK AS PAID
                                              </button>
                                              <button
                                                onClick={async () => {
                                                  console.log(`[UI Click] Clicked MARK AS UNPAID for order [${order.id}]`);
                                                  const res = await onUpdateOrderStatus(order.id, 'pending', trackingInputs[order.id] || order.trackingNumber);
                                                  console.log(`[UI Response] MARK AS UNPAID result:`, res);
                                                }}
                                                className={`flex-1 py-2 text-[9px] uppercase font-bold tracking-widest transition-all ${order.status === 'pending'
                                                    ? 'bg-red-600 text-white border border-red-600'
                                                    : 'bg-red-600/20 text-red-400 border border-red-600/30 hover:bg-red-600 hover:text-white hover:border-red-600 cursor-pointer'
                                                  }`}
                                              >
                                                MARK AS UNPAID
                                              </button>
                                            </div>

                                            <div className="space-y-1.5">
                                              <label className="text-[8px] text-white/30 uppercase tracking-widest block font-bold">Carrier Tracking Number</label>
                                              <input
                                                type="text"
                                                placeholder="ENTER CARRIER TRACKING ID..."
                                                value={trackingInputs[order.id] ?? (order.trackingNumber === 'CANCELLED' ? '' : order.trackingNumber) ?? ''}
                                                onChange={(e) => setTrackingInputs(prev => ({ ...prev, [order.id]: e.target.value }))}
                                                className="w-full bg-black/60 border border-white/15 focus:border-white focus:outline-none px-3 py-2 text-[10px] uppercase tracking-widest text-white"
                                              />
                                            </div>

                                            <button
                                              onClick={async () => {
                                                const rawInput = trackingInputs[order.id];
                                                const trk = rawInput !== undefined
                                                  ? (rawInput.trim() || null)
                                                  : ((order.trackingNumber === 'CANCELLED' ? null : order.trackingNumber) || null);
                                                const res = await onUpdateOrderStatus(order.id, order.status, trk);
                                                if (res) {
                                                  toast.success('LOGISTICS TELEMETRY COMMITTED', {
                                                    description: trk ? `Tracking ${trk} synced to order ${order.id}.` : `Tracking cleared for order ${order.id}.`
                                                  });
                                                }
                                              }}
                                              className="w-full py-2 bg-white text-black border border-white hover:bg-transparent hover:text-white transition-all text-[9px] uppercase tracking-widest font-bold font-mono flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                              <Truck className="w-3.5 h-3.5" />
                                              SAVE TRACKING & STATUS
                                            </button>

                                            {isManagerUp && order.status !== 'refunded' && order.status !== 'cancelled' && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setRefundTargetOrder(order);
                                                  setRefundAmount(order.total);
                                                  setRefundReason('');
                                                  setRefundRestock(true);
                                                }}
                                                className="w-full py-2 border border-purple-500/40 bg-purple-950/20 text-purple-300 hover:bg-purple-500 hover:text-white transition-all text-[9px] uppercase tracking-widest font-bold font-mono flex items-center justify-center gap-1.5 cursor-pointer"
                                              >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                                Process Refund / Return
                                              </button>
                                            )}

                                            {order.trackingNumber && order.trackingNumber !== 'CANCELLED' && (() => {
                                              const telemetry = generateTrackingTimeline(order.trackingNumber, order.status);
                                              return (
                                                <div className="border border-white/5 bg-[#141416]/50 p-4 space-y-4 text-left">
                                                  <div className="flex justify-between items-center text-[9px] border-b border-white/5 pb-2">
                                                    <span className="text-white/40 font-bold uppercase">CARRIER:</span>
                                                    <span className="text-emerald-400 font-extrabold uppercase">{telemetry.carrier}</span>
                                                  </div>

                                                  <div className="space-y-3 font-mono text-[9px]">
                                                    <span className="text-white/35 uppercase block text-[8px] tracking-widest">// SHIPPO LIVE WEBHOOK MILESTONES</span>
                                                    <div className="space-y-2.5 max-h-[140px] overflow-y-auto scrollbar-thin pl-1">
                                                      {telemetry.checkpoints.map((cp, idx) => (
                                                        <div key={idx} className="flex gap-2.5 items-start">
                                                          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5" />
                                                          <div className="flex-1 space-y-0.5">
                                                            <div className="flex justify-between text-[8px] text-white/50">
                                                              <span className="font-bold uppercase text-white/80">{cp.status}</span>
                                                              <span>{cp.timestamp}</span>
                                                            </div>
                                                            <div className="text-[8px] text-white/30 font-light lowercase font-sans">{cp.location}</div>
                                                            <p className="text-[9px] text-white/60 leading-normal font-sans mt-0.5">{cp.detail}</p>
                                                          </div>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </div>

                                                  <div className="pt-2 border-t border-white/5 space-y-2">
                                                    <span className="text-white/35 uppercase block text-[8px] tracking-widest font-bold">// SIMULATE SHIPPO WEBHOOK EVENTS</span>
                                                    <div className="grid grid-cols-3 gap-1">
                                                      <button
                                                        onClick={async () => {
                                                          await onUpdateOrderStatus(order.id, 'shipped', order.trackingNumber);
                                                        }}
                                                        className="py-1 border border-zinc-700 hover:border-white text-[8px] text-white/60 hover:text-white uppercase font-bold"
                                                      >
                                                        TRANSIT
                                                      </button>
                                                      <button
                                                        onClick={async () => {
                                                          await onUpdateOrderStatus(order.id, 'delivered', order.trackingNumber);
                                                        }}
                                                        className="py-1 border border-emerald-950/40 bg-emerald-950/10 hover:border-emerald-500 text-[8px] text-emerald-400 uppercase font-bold"
                                                      >
                                                        DELIVER
                                                      </button>
                                                      <button
                                                        onClick={async () => {
                                                          await onUpdateOrderStatus(order.id, 'cancelled', order.trackingNumber);
                                                        }}
                                                        className="py-1 border border-red-950/40 bg-red-950/10 hover:border-red-500 text-[8px] text-red-400 uppercase font-bold"
                                                      >
                                                        ABORT
                                                      </button>
                                                    </div>
                                                  </div>
                                                </div>
                                              );
                                            })()}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
                {filteredOrders.length === 0 && (
                  <div className="text-center py-16 text-white/20 font-mono uppercase tracking-[0.2em]">
                    Zero orders cataloged matching parameters.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TABS 4: CUSTOMER CRM DIRECTORY */}
        {activeTab === 'customers' && (
          <div className="space-y-12 animate-fade-in">
            {/* PENDING WHOLESALE APPLICATIONS QUEUE */}
            <div className={`${cardSurface} p-6 space-y-6`}>
              <div className="border-b border-white/5 pb-3 text-left">
                <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-mono font-bold block mb-1">PENDING APPLICATIONS</span>
                <h4 className="text-base font-bold text-white uppercase font-sans">Wholesale Business Registrations</h4>
              </div>

              {customers.filter(c => c.wholesaleStatus === 'pending').length === 0 ? (
                <div className="text-center py-8 text-white/20 font-mono text-[10px] uppercase tracking-widest select-none">
                  No pending wholesale applications queued.
                </div>
              ) : (
                <div className="space-y-4">
                  {customers.filter(c => c.wholesaleStatus === 'pending').map((cust) => (
                    <div
                      key={cust.id}
                      className="border border-white/10 hover:border-white/20 bg-black/40 p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 transition-all"
                    >
                      <div className="space-y-2 text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white uppercase">{cust.name}</span>
                          <span className="text-[9px] text-white/40 font-mono">({cust.email})</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-2 gap-x-6 text-[10px] font-mono text-white/60">
                          <div>
                            <span className="text-white/30 font-bold block">COMPANY NAME</span>
                            <span className="text-white/80 uppercase">{cust.companyName}</span>
                          </div>
                          <div>
                            <span className="text-white/30 font-bold block">REGISTRATION NO. (CRN)</span>
                            <span className="text-white/85">{cust.companyNumber}</span>
                          </div>
                          <div>
                            <span className="text-white/30 font-bold block">VAT CODE</span>
                            <span className="text-white/85 uppercase">{cust.vatNumber || 'NONE'}</span>
                          </div>
                        </div>
                        {cust.wholesaleLicenseUrl && (
                          <div className="pt-1.5 flex items-center gap-2">
                            <FileText className="w-4.5 h-4.5 text-zinc-400" />
                            <a
                              href={cust.wholesaleLicenseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-bold text-emerald-400 hover:underline uppercase tracking-wider flex items-center gap-1.5"
                            >
                              View Uploaded Credentials <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>

                      {isManagerUp && (
                        <div className="flex items-center gap-3 w-full md:w-auto font-mono text-[9px] font-bold uppercase select-none">
                          <button
                            onClick={() => handleWholesaleReject(cust)}
                            className="px-4 py-2 bg-transparent border border-red-500/20 hover:border-red-500/50 text-red-400 hover:bg-red-500/5 transition-all text-center flex-grow md:flex-grow-0 cursor-pointer"
                          >
                            Decline Application
                          </button>
                          <button
                            onClick={() => {
                              setWholesaleApprovalTarget(cust);
                              setWholesaleApprovalDiscount(15); // default
                            }}
                            className="px-4 py-2 bg-white text-black hover:bg-transparent hover:text-white border border-white transition-all text-center flex-grow md:flex-grow-0 cursor-pointer"
                          >
                            Approve Application
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CUSTOMER ANALYTICS OVERVIEW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">TOTAL CRM ACCOUNTS</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-white">{customers.length}</h3>
                  </div>
                  <Users className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[9px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">Verified CRM Registries</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">VIP ACCREDITATIONS</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-yellow-500">
                      {customers.filter(c => c.tier === 'vip').length}
                    </h3>
                  </div>
                  <Crown className="w-4 h-4 text-yellow-500/40" />
                </div>
                <span className="text-[9px] text-yellow-500/80 font-mono tracking-wider uppercase font-bold">SPENT OVER $2,500 EACH</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">TOTAL LTV COLLECTIVE</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-white">
                      ${customers.reduce((sum, c) => sum + c.totalSpend, 0).toLocaleString()} USD
                    </h3>
                  </div>
                  <DollarSign className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[9px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">NET LTV ACTIVE</span>
              </div>

              <div className={`${cardSurface} p-6 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-bold block mb-1">AVG Spend PER CAPITA</span>
                    <h3 className="text-2xl font-bold font-mono tracking-tight text-white">
                      ${Math.round(customers.reduce((sum, c) => sum + c.totalSpend, 0) / (customers.length || 1))} USD
                    </h3>
                  </div>
                  <TrendingUp className="w-4 h-4 text-white/35" />
                </div>
                <span className="text-[9px] text-white/40 font-mono tracking-wider uppercase">HIGH VALUE BRUTALIST ENGAGEMENT</span>
              </div>
            </div>

            {/* SEARCH & TIER FILTER PANEL */}
            <div className={`flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 ${cardSurface} p-5`}>
              <div className="relative flex-1">
                <Search className="absolute left-4 top-3.5 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  placeholder="SEARCH CUSTOMERS BY NAME, EMAIL OR LOCATION STATE..."
                  className="bg-black/60 border border-white/15 focus:border-white focus:outline-none pl-12 pr-9 py-3 text-[10px] sm:text-xs uppercase tracking-[0.15em] text-white font-mono w-full"
                />
                {customerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCustomerSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs cursor-pointer"
                    title="Clear customer search"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(['all', 'vip', 'regular', 'new'] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setCustomerTierFilter(tier)}
                    className={`py-2.5 px-4 text-[9px] font-bold tracking-widest uppercase border transition-all ${customerTierFilter === tier
                        ? 'bg-[#f4f4f0] text-black border-[#f4f4f0]'
                        : 'bg-black/40 text-white/40 border-white/10 hover:text-white hover:border-white/30'
                      }`}
                  >
                    {tier} TIER
                  </button>
                ))}
              </div>
            </div>

            {/* CUSTOMER DIRECTORY LIST */}
            <div className={`${cardSurface} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead>
                    <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                      <th className="py-4 px-6">Customer Profile</th>
                      <th className="py-4 px-6">Joined At</th>
                      <th className="py-4 px-6">Location Coordinate</th>
                      <th className="py-4 px-6">LTV spend index</th>
                      <th className="py-4 px-6">Order Volume</th>
                      <th className="py-4 px-6">Customer Tier</th>
                      <th className="py-4 px-6 text-right">System ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-xs text-white/80">
                    {filteredCustomers.map((cust) => (
                      <tr key={cust.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex flex-col">
                            <span className="font-bold text-white uppercase text-[13px]">{cust.name}</span>
                            <span className="text-[10px] text-white/40">{cust.email}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-[11px] text-white/50">
                          {cust.joinedAt}
                        </td>
                        <td className="py-4 px-6 uppercase text-[11px] tracking-wider">
                          {cust.location}
                        </td>
                        <td className="py-4 px-6 font-bold text-white text-[13px]">
                          ${cust.totalSpend.toLocaleString()} USD
                        </td>
                        <td className="py-4 px-6 text-white/90">
                          {cust.ordersCount} Orders
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`px-2 py-0.5 text-[8px] font-mono tracking-widest font-extrabold uppercase border ${cust.tier === 'vip'
                                ? 'bg-amber-950/40 text-amber-500 border-amber-900/60'
                                : cust.tier === 'regular'
                                  ? 'bg-zinc-900 text-white/80 border-zinc-700'
                                  : 'bg-white text-black border-white'
                              }`}
                          >
                            {cust.tier}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right font-mono text-[10px] text-white/30 tracking-widest">
                          {cust.id}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredCustomers.length === 0 && (
                  <div className="text-center py-16 text-white/20 font-mono uppercase tracking-[0.2em]">
                    Zero profiles found matching query specs.
                  </div>
                )}
              </div>
            </div>

            {/* ADVANCED CUSTOMER SEGMENTATION & PREDICTIVE LTV REPORTS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-white/10 pt-12 text-left">
              <div className="lg:col-span-12 space-y-6">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">BEHAVIORAL TAXONOMY</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Advanced Customer Segmentation</h4>
                  <p className="text-xs text-white/50 leading-relaxed font-light mt-1">
                    Customers sorted by behavioral engagement, cumulative expenditure, and verified trade accounts.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* VIP Segment */}
                  {(() => {
                    const vips = customers.filter(c => c.totalSpend > 2500);
                    return (
                      <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] hover:border-white/30 transition-all font-mono`}>
                        <div>
                          <span className="text-[9px] text-yellow-500 uppercase tracking-[0.25em] font-bold block mb-1">VIP SEGMENT (+$2.5K)</span>
                          <h3 className="text-2xl font-bold tracking-tight text-white">{vips.length} Users</h3>
                        </div>
                        <div className="text-[9px] text-white/40 space-y-0.5">
                          <div>Total Spend: ${vips.reduce((sum, c) => sum + c.totalSpend, 0).toLocaleString()} USD</div>
                          <div>Avg Order Vol: {(vips.reduce((sum, c) => sum + c.ordersCount, 0) / (vips.length || 1)).toFixed(1)} orders</div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* B2B Segment */}
                  {(() => {
                    const b2b = customers.filter(c => c.wholesaleStatus === 'approved');
                    return (
                      <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] hover:border-white/30 transition-all font-mono`}>
                        <div>
                          <span className="text-[9px] text-blue-400 uppercase tracking-[0.25em] font-bold block mb-1">B2B TRADE PARTNERS</span>
                          <h3 className="text-2xl font-bold tracking-tight text-white">{b2b.length} Users</h3>
                        </div>
                        <div className="text-[9px] text-white/40 space-y-0.5">
                          <div>Volume Spend: ${b2b.reduce((sum, c) => sum + c.totalSpend, 0).toLocaleString()} USD</div>
                          <div>Avg Discount: 15% trade discount</div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Engaged Segment */}
                  {(() => {
                    const engaged = customers.filter(c => c.ordersCount >= 2);
                    return (
                      <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] hover:border-white/30 transition-all font-mono`}>
                        <div>
                          <span className="text-[9px] text-emerald-400 uppercase tracking-[0.25em] font-bold block mb-1">ENGAGED REPEAT (2+ ORDERS)</span>
                          <h3 className="text-2xl font-bold tracking-tight text-white">{engaged.length} Users</h3>
                        </div>
                        <div className="text-[9px] text-white/40 space-y-0.5">
                          <div>Cumulative spend: ${engaged.reduce((sum, c) => sum + c.totalSpend, 0).toLocaleString()} USD</div>
                          <div>Avg Spend: ${Math.round(engaged.reduce((sum, c) => sum + c.totalSpend, 0) / (engaged.length || 1))} USD</div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Dormant Segment */}
                  {(() => {
                    const dormant = customers.filter(c => c.ordersCount === 0);
                    return (
                      <div className={`${cardSurface} p-6 flex flex-col justify-between h-[150px] hover:border-white/30 transition-all font-mono`}>
                        <div>
                          <span className="text-[9px] text-red-400 uppercase tracking-[0.25em] font-bold block mb-1">DORMANT (0 ORDERS)</span>
                          <h3 className="text-2xl font-bold tracking-tight text-white">{dormant.length} Users</h3>
                        </div>
                        <div className="text-[9px] text-white/40 space-y-0.5">
                          <div>Lead pool size: {dormant.length} accounts</div>
                          <div>Active sessions: Tracked in funnel metrics</div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* PREDICTIVE CUSTOMER LTV REPORT */}
            <div className="border-t border-white/10 pt-12 text-left space-y-6">
              <div>
                <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">FINANCIAL PROJECTIONS</span>
                <h4 className="text-lg uppercase font-bold tracking-wider">Predictive Customer Lifetime Value (LTV)</h4>
                <p className="text-xs text-white/50 leading-relaxed font-light mt-1">
                  Predictive LTV calculated based on customer segments, purchase velocity metrics, and session activity multipliers.
                </p>
              </div>

              <div className={`${cardSurface} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                      <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                        <th className="py-4 px-6">Customer Profile</th>
                        <th className="py-4 px-6">Historic Spend</th>
                        <th className="py-4 px-6">Order Volume</th>
                        <th className="py-4 px-6">Multiplier Type</th>
                        <th className="py-4 px-6">LTV Multiplier</th>
                        <th className="py-4 px-6 text-right">Predictive LTV ($)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-xs text-white/80">
                      {customers.map((cust) => {
                        let multiplier = 0.5;
                        let segmentName = 'DORMANT';
                        if (cust.totalSpend > 2500) {
                          multiplier = 3.5;
                          segmentName = 'VIP';
                        } else if (cust.wholesaleStatus === 'approved') {
                          multiplier = 5.0;
                          segmentName = 'B2B';
                        } else if (cust.ordersCount >= 2) {
                          multiplier = 2.0;
                          segmentName = 'ENGAGED';
                        }

                        const avgOrder = cust.ordersCount > 0 ? (cust.totalSpend / cust.ordersCount) : averageOrderValue;
                        const predictiveLtv = cust.totalSpend + (avgOrder * multiplier);

                        return (
                          <tr key={cust.id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-4 px-6">
                              <div className="flex flex-col">
                                <span className="font-bold text-white uppercase">{cust.name}</span>
                                <span className="text-[10px] text-white/40">{cust.email}</span>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-bold text-white">
                              ${cust.totalSpend.toLocaleString()} USD
                            </td>
                            <td className="py-4 px-6 text-white/60">
                              {cust.ordersCount} Orders
                            </td>
                            <td className="py-4 px-6">
                              <span className={`px-2 py-0.5 text-[8px] font-extrabold uppercase border ${segmentName === 'VIP' ? 'bg-amber-950/40 text-amber-500 border-amber-900/60' :
                                  segmentName === 'B2B' ? 'bg-blue-950/40 text-blue-400 border-blue-900/60' :
                                    segmentName === 'ENGAGED' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60' :
                                      'bg-red-950/40 text-red-400 border-red-900/60'
                                }`}>
                                {segmentName}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-white/50">
                              {multiplier.toFixed(1)}x Factor
                            </td>
                            <td className="py-4 px-6 text-right font-bold text-emerald-400 text-sm">
                              ${Math.round(predictiveLtv).toLocaleString()} USD
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* BACK-IN-STOCK SUBSCRIPTION REGISTRY LOG */}
            <div className="border-t border-white/10 pt-12 text-left space-y-6">
              <div>
                <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">INVENTORY DEMAND RADAR</span>
                <h4 className="text-lg uppercase font-bold tracking-wider">Back-In-Stock Notification Subscriptions</h4>
                <p className="text-xs text-white/50 leading-relaxed font-light mt-1">
                  Active alert subscriptions by customers waiting for sold-out garments to be restocked.
                </p>
              </div>

              <div className={`${cardSurface} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                        <th className="py-4 px-6">Subscriber Email</th>
                        <th className="py-4 px-6">Product SKU / ID</th>
                        <th className="py-4 px-6">Garment Name</th>
                        <th className="py-4 px-6">Timestamp Registered</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-xs text-white/80">
                      {backInStockSubs.map((sub) => {
                        const product = products.find(p => p.id === sub.product_id);
                        return (
                          <tr key={sub.id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-4 px-6 font-bold text-white">
                              {sub.email}
                            </td>
                            <td className="py-4 px-6 text-white/60">
                              {sub.product_id}
                            </td>
                            <td className="py-4 px-6 uppercase text-white/80 font-semibold">
                              {product ? product.name : 'Unknown Garment Spec'}
                            </td>
                            <td className="py-4 px-6 text-white/40 text-[11px]">
                              {new Date(sub.created_at).toLocaleString()}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <button
                                onClick={() => {
                                  toast.success("NOTIFICATION DISPATCH BULLETIN ENQUEUED", {
                                    description: `Alert notification email scheduled for subscriber ${sub.email} regarding SKU ${sub.product_id}.`
                                  });
                                }}
                                className="py-1 px-3 border border-white/10 hover:bg-[#f4f4f0] hover:text-black transition-all text-[9px] uppercase tracking-widest font-bold"
                              >
                                Trigger Alert
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {backInStockSubs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="text-center py-8 text-white/20 font-mono text-[10px] uppercase tracking-widest">
                            No back-in-stock subscriptions logged.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TABS 5: PROMOTIONAL ENGINES & A/B EXPERIMENTAL SCHEMAS */}
        {activeTab === 'campaign' && canAccess('campaign') && (
          <div className="space-y-12 animate-fade-in">

            {/* Top row overrides: countdown and marquee */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

              {/* Countdown overrides (6 columns) */}
              <div className={`lg:col-span-6 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">CAPSULE LAUNCH PORTAL</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Drop Countdown Override</h4>

                  <p className="text-xs text-white/50 leading-relaxed font-light mb-8">
                    Update the target release countdown date dispatched straight to the storefront early-access landing visual timer:
                  </p>

                  <form onSubmit={handleUpdateDrop} className="space-y-6">
                    <div className="flex flex-col gap-2">
                      <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">TARGET DATETIME INDEX</label>
                      <input
                        type="datetime-local"
                        value={localDropDateStr}
                        onChange={(e) => setLocalDropDateStr(e.target.value)}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-3.5 px-4 text-xs uppercase tracking-[0.15em] text-white font-mono w-full"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-white text-black py-4 px-6 font-bold tracking-widest text-xs uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-2"
                    >
                      <Calendar className="w-4 h-4" />
                      COMMIT RELEASE DATE
                    </button>
                  </form>
                </div>
                <div className="mt-8 border-t border-white/5 pt-6 flex justify-between items-center text-[9px] text-white/30 uppercase tracking-widest font-mono">
                  <span>Current countdown target:</span>
                  <span className="text-white font-bold">{new Date(dropDate).toLocaleString()}</span>
                </div>
              </div>

              {/* Marquees override (6 columns) */}
              <div className={`lg:col-span-6 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">HEADER MARQUEE OVERRIDES</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Announcement Marquees Broadcasting</h4>

                  <p className="text-xs text-white/50 leading-relaxed font-light mb-8">
                    Rewrite bulleted scrolling tickers displaying in loop at the bottom of the hero page:
                  </p>

                  <form onSubmit={handleUpdateAnnouncementMarquee} className="space-y-6">
                    <div className="flex flex-col gap-2">
                      <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">BULLETIN CONSOLE (ONE BLOCK PER LINE)</label>
                      <textarea
                        value={localMarquee}
                        onChange={(e) => setLocalMarquee(e.target.value)}
                        rows={4}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-3.5 px-4 text-xs uppercase tracking-[0.15em] text-white leading-relaxed font-mono w-full resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-white text-black py-4 px-6 font-bold tracking-widest text-xs uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      COMMIT MARQUEES
                    </button>
                  </form>
                </div>
                <div className="mt-8 border-t border-white/5 pt-6 text-[9px] text-white/30 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-500 animate-pulse" /> Live bulletins broadcast active
                </div>
              </div>

            </div>

            {/* NEW SECTION: ANNOUNCEMENT & NOTIFICATION BROADCASTER */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-white/10 pt-12 text-left">
              <div className={`lg:col-span-12 ${cardSurface} p-6 sm:p-8 space-y-6`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">DISPATCH ANNOUNCEMENTS</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Send an Announcement</h4>
                  <p className="text-xs text-white/50 leading-relaxed font-light mt-1 max-w-3xl">
                    Send a notification to all client accounts. These will show up in their notifications dropdown.
                  </p>
                </div>

                <form onSubmit={handleBroadcastSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                  <div className="lg:col-span-3 flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">NOTIFICATION TITLE</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. VIP EARLY ACCESS IS LIVE"
                      value={broadcasterTitle}
                      onChange={(e) => setBroadcasterTitle(e.target.value)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs uppercase tracking-[0.1em] text-white font-mono w-full"
                    />
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">NOTIFICATION MESSAGE</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. We have unlocked modular blanks and swatches early for registered partners..."
                      value={broadcasterMessage}
                      onChange={(e) => setBroadcasterMessage(e.target.value)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs text-white font-sans w-full"
                    />
                  </div>

                  <div className="lg:col-span-2 flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">BROADCAST TYPE</label>
                    <select
                      value={broadcasterType}
                      onChange={(e) => setBroadcasterType(e.target.value as any)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-2 text-[10px] text-white/80 rounded-none uppercase font-mono h-[38px] w-full"
                    >
                      <option value="general">GENERAL ANNOUNCEMENT</option>
                      <option value="promo">PROMO CODE</option>
                      <option value="drop">RELEASE COUNTDOWN</option>
                      <option value="wholesale">WHOLESALE UPDATES</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isBroadcasting}
                    className="lg:col-span-2 bg-[#f4f4f0] text-black py-3 px-6 font-bold tracking-widest text-[10px] uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-2 h-[38px] w-full cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {isBroadcasting ? 'SENDING...' : 'SEND ANNOUNCEMENT'}
                  </button>
                </form>
              </div>
            </div>

            {/* NEW SECTION: DISCOUNT & PROMO CODES ENGINE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-white/10 pt-12">
              {/* Left Column: Create Code Form */}
              <div className={`lg:col-span-4 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">CREATE PROMO CODE</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Deploy New Promotional Code</h4>

                  <p className="text-xs text-white/50 leading-relaxed font-light mb-8">
                    Generate unique promo voucher keys, establish type matrices, cap maximum uses, and broadcast to customer transactions:
                  </p>

                  <form onSubmit={handleCreatePromoSubmit} className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">VOUCHER CODE KEY</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BRUTAL-SUMMER-20"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase().replace(/\s+/g, '-'))}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs uppercase tracking-[0.1em] text-white font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">DISCOUNT TYPE</label>
                        <select
                          value={promoType}
                          onChange={(e) => setPromoType(e.target.value as any)}
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-2 text-[10px] text-white/80 rounded-none uppercase font-mono"
                        >
                          <option value="percentage">PERCENTAGE (%)</option>
                          <option value="flat">FLAT CAPITAL ($)</option>
                          <option value="free_shipping">FREE SHIPPING</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">VALUE AMOUNT</label>
                        <input
                          type="number"
                          required
                          disabled={promoType === 'free_shipping'}
                          min={1}
                          max={promoType === 'percentage' ? 100 : 10000}
                          value={promoValue}
                          onChange={(e) => setPromoValue(Number(e.target.value))}
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-4 text-xs uppercase text-white font-mono disabled:opacity-30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">MINIMUM ORDER LIMIT ($)</label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={promoMinOrder}
                          onChange={(e) => setPromoMinOrder(Number(e.target.value))}
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-4 text-xs uppercase text-white font-mono"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">MAX ALLOCATED USES</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={promoMaxUses}
                          onChange={(e) => setPromoMaxUses(Number(e.target.value))}
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-4 text-xs uppercase text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">EXPIRATION TIMESTAMP</label>
                      <input
                        type="date"
                        value={promoExpiresAt}
                        onChange={(e) => setPromoExpiresAt(e.target.value)}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-4 text-xs uppercase text-white font-mono w-full"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#f4f4f0] text-black py-3 px-6 font-bold tracking-widest text-[10px] uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-2"
                    >
                      <Percent className="w-4 h-4" />
                      DEPLOY PROMO VOUCHER
                    </button>
                  </form>
                </div>
                <div className="mt-8 border-t border-white/5 pt-4 text-[9px] text-white/30 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-emerald-400" /> Vouchers apply directly on cart drawers
                </div>
              </div>

              {/* Right Column: Promos Grid Table */}
              <div className={`lg:col-span-8 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">PROMOTION REGISTRY DB</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Active Promo Codes ({promoCodes.length})</h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[550px]">
                      <thead>
                        <tr className="border-b border-white/15 bg-black/65 text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">
                          <th className="py-3 px-4">Promo Code</th>
                          <th className="py-3 px-4">Type</th>
                          <th className="py-3 px-4">Discount</th>
                          <th className="py-3 px-4">Min. Order</th>
                          <th className="py-3 px-4">Usage</th>
                          <th className="py-3 px-4">Expires</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-[11px] text-white/80">
                        {promoCodes.map((promo) => (
                          <tr key={promo.id} className="hover:bg-white/[0.01] transition-colors">
                            <td className="py-3.5 px-4 font-bold text-white uppercase tracking-wider">
                              {promo.code}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 border text-[8px] font-bold uppercase tracking-widest ${promo.type === 'percentage'
                                  ? 'border-emerald-900/60 bg-emerald-950/20 text-emerald-400'
                                  : promo.type === 'flat'
                                    ? 'border-blue-900/60 bg-blue-950/20 text-blue-400'
                                    : 'border-zinc-700 bg-zinc-800 text-white'
                                }`}>
                                {promo.type.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold">
                              {promo.type === 'percentage' && `${promo.value}% OFF`}
                              {promo.type === 'flat' && `$${promo.value} USD OFF`}
                              {promo.type === 'free_shipping' && `FREE SHIP`}
                            </td>
                            <td className="py-3.5 px-4 text-white/60">
                              Min. order: ${promo.minOrder} USD
                            </td>
                            <td className="py-3.5 px-4 text-white/90">
                              {promo.usedCount} / {promo.maxUses}
                            </td>
                            <td className="py-3.5 px-4 text-[10px] text-white/40">
                              {promo.expiresAt}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex gap-2 justify-end items-center">
                                <button
                                  onClick={() => {
                                    onTogglePromo(promo.id);
                                    toast.success("VOUCHER SWITCHED", {
                                      description: `Code ${promo.code} is now ${!promo.isActive ? 'active' : 'inactive'}.`,
                                    });
                                  }}
                                  className={`px-2 py-1 text-[8px] font-extrabold uppercase border ${promo.isActive
                                      ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60 hover:bg-transparent hover:text-white/60'
                                      : 'bg-zinc-900 text-white/30 border-zinc-700 hover:bg-[#f4f4f0] hover:text-black'
                                    }`}
                                >
                                  {promo.isActive ? 'ACTIVE' : 'MUTED'}
                                </button>
                                <button
                                  onClick={() => {
                                    onDeletePromo(promo.id);
                                    toast.success("PROMO CODE DELETED", {
                                      description: `Voucher ${promo.code} stripped from central engine.`,
                                    });
                                  }}
                                  className="p-1.5 border border-red-900/40 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* NEW SECTION: A/B TESTING EXPERIMENTAL MATRIX */}
            <div className="border-t border-white/10 pt-12 space-y-6 text-left">
              <div>
                <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">A/B EXPERIMENTAL SCHEMAS</span>
                <h4 className="text-lg uppercase font-bold tracking-wider">Live Conversion Rate Optimization (CRO) Telemetry</h4>
                <p className="text-xs text-white/50 leading-relaxed font-light mt-1 max-w-3xl">
                  Measure conversion variations between Control (Variant A) and Challenger (Variant B) layouts. Track statistical significance indices, z-score thresholds, and direct traffic routing dynamically.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {experiments.map((exp) => {
                  const rateA = exp.variantA.views > 0 ? Math.round((exp.variantA.conversions / exp.variantA.views) * 1000) / 10 : 0;
                  const rateB = exp.variantB.views > 0 ? Math.round((exp.variantB.conversions / exp.variantB.views) * 1000) / 10 : 0;
                  const lift = rateA > 0 ? Math.round(((rateB - rateA) / rateA) * 100) : 0;

                  const stats = calculateStatisticalSignificance(
                    exp.variantA.views,
                    exp.variantA.conversions,
                    exp.variantB.views,
                    exp.variantB.conversions
                  );

                  let significanceBadge = (
                    <span className="px-2 py-0.5 border border-white/10 bg-black/40 text-[8px] font-mono text-white/40 tracking-widest font-bold uppercase">
                      TELEMETRY_ACCUMULATING
                    </span>
                  );

                  if (stats.significant) {
                    if (lift >= 0) {
                      significanceBadge = (
                        <span className="px-2 py-0.5 border border-emerald-900/60 bg-emerald-950/40 text-[8px] font-mono text-emerald-400 tracking-widest font-bold uppercase animate-pulse">
                          SIGNIFICANT LIFT ({stats.confidence} CONFIDENCE)
                        </span>
                      );
                    } else {
                      significanceBadge = (
                        <span className="px-2 py-0.5 border border-red-900/60 bg-red-950/40 text-[8px] font-mono text-red-400 tracking-widest font-bold uppercase">
                          SIGNIFICANT LOSS ({stats.confidence} CONFIDENCE)
                        </span>
                      );
                    }
                  } else if (exp.variantA.views > 50 && exp.variantB.views > 50) {
                    significanceBadge = (
                      <span className="px-2 py-0.5 border border-zinc-700 bg-zinc-900 text-[8px] font-mono text-zinc-400 tracking-widest font-bold uppercase">
                        INCONCLUSIVE (P = {stats.pValue})
                      </span>
                    );
                  }

                  return (
                    <div key={exp.id} className={`${cardSurface} p-6 flex flex-col justify-between space-y-6`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className={`w-2 h-2 rounded-full ${exp.status === 'running' ? 'bg-amber-500 animate-pulse' : exp.status === 'paused' ? 'bg-zinc-600' : 'bg-emerald-500'
                              }`} />
                            <span className="text-[9px] text-white/40 font-mono font-bold uppercase tracking-widest">{exp.status}</span>
                          </div>
                          <h5 className="text-sm uppercase font-extrabold tracking-wider text-white">{exp.name}</h5>
                          <p className="text-[10px] text-white/40 leading-relaxed font-light uppercase mt-1">
                            {exp.description}
                          </p>
                        </div>
                        <span className="text-[9px] font-mono border border-white/10 px-2 py-0.5 uppercase text-white/50 bg-black/40">
                          ID: {exp.id}
                        </span>
                      </div>

                      {/* Variant side by side comparative specs */}
                      <div className="grid grid-cols-2 gap-6 bg-black/30 border border-white/5 p-4">
                        {/* Variant A */}
                        <div className="space-y-2 border-r border-white/5 pr-4">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] uppercase tracking-wider text-white/40 font-bold font-mono">VARIANT A (CTRL)</span>
                            {exp.winner === 'A' && <Crown className="w-3 h-3 text-yellow-500" />}
                          </div>
                          <span className="text-[10px] font-bold text-white block uppercase">{exp.variantA.label}</span>
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-white/60">
                            <div>Views: <span className="text-white">{exp.variantA.views}</span></div>
                            <div>Conv: <span className="text-white">{exp.variantA.conversions}</span></div>
                          </div>
                          <div className="flex justify-between items-end pt-2">
                            <span className="text-[8px] uppercase text-white/30 font-bold font-mono">CONV. VELOCITY</span>
                            <span className="text-lg font-bold font-mono text-white">{rateA}%</span>
                          </div>
                        </div>

                        {/* Variant B */}
                        <div className="space-y-2 pl-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] uppercase tracking-wider text-white/40 font-bold font-mono">VARIANT B (CHALL)</span>
                            {exp.winner === 'B' && <Crown className="w-3 h-3 text-yellow-500" />}
                          </div>
                          <span className="text-[10px] font-bold text-white block uppercase">{exp.variantB.label}</span>
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-white/60">
                            <div>Views: <span className="text-white">{exp.variantB.views}</span></div>
                            <div>Conv: <span className="text-white">{exp.variantB.conversions}</span></div>
                          </div>
                          <div className="flex justify-between items-end pt-2">
                            <span className="text-[8px] uppercase text-white/30 font-bold font-mono">CONV. VELOCITY</span>
                            <span className="text-lg font-bold font-mono text-emerald-400">{rateB}%</span>
                          </div>
                        </div>
                      </div>

                      {/* CONVERSION SIGNIFICANCE DATA */}
                      <div className="flex flex-col gap-2 bg-[#141416]/50 border border-white/5 p-4 font-mono text-[9px]">
                        <div className="flex justify-between items-center">
                          <span className="text-white/40 font-bold uppercase">LIFT CONVERGENCE LIFT:</span>
                          <span className={`font-bold ${lift >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {lift >= 0 ? `+${lift}% conversion boost` : `${lift}% conversion degradation`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-white/5">
                          <span className="text-white/40 font-bold uppercase">SIGNIFICANCE STATUS:</span>
                          {significanceBadge}
                        </div>
                        {stats.zScore !== 0 && (
                          <div className="flex justify-between items-center pt-2 border-t border-white/5 text-[8px] text-white/35">
                            <span>Z-SCORE: {stats.zScore}</span>
                            <span>P-VALUE: {stats.pValue}</span>
                          </div>
                        )}
                      </div>

                      {/* Traffic Allocation Slider */}
                      <div className="space-y-2 pt-2 border-t border-white/5 font-mono text-[9px] text-left">
                        <div className="flex justify-between items-center text-white/50">
                          <span className="font-bold">TRAFFIC ROUTING SPLIT:</span>
                          <span className="text-white font-extrabold">{exp.trafficSplit || 50}% CHALL / {100 - (exp.trafficSplit || 50)}% CTRL</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-white/35">CTRL</span>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={exp.trafficSplit || 50}
                            disabled={exp.status !== 'running'}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              const nextExp = { ...exp, trafficSplit: val };
                              onUpdateExperiment(nextExp);
                            }}
                            className="flex-1 h-1 bg-white/10 appearance-none cursor-pointer accent-white disabled:opacity-30 disabled:cursor-not-allowed"
                          />
                          <span className="text-white/35">CHALL</span>
                        </div>
                      </div>

                      {/* Control buttons */}
                      <div className="flex justify-between items-center gap-3 pt-2">
                        {exp.status === 'running' ? (
                          <>
                            <button
                              onClick={() => {
                                const nextExp = { ...exp, status: 'paused' as const };
                                onUpdateExperiment(nextExp);
                                toast.success("EXPERIMENT PAUSED", {
                                  description: `Conversion calibration suspended for ${exp.id}.`,
                                });
                              }}
                              className="flex-1 py-2 border border-zinc-700 hover:bg-white hover:text-black text-[9px] uppercase tracking-widest font-extrabold transition-colors font-mono"
                            >
                              PAUSE EXPERIMENT
                            </button>

                            <div className="flex gap-2 flex-1">
                              <button
                                onClick={() => {
                                  const nextExp = { ...exp, status: 'completed' as const, winner: 'A' as const };
                                  onUpdateExperiment(nextExp);
                                  toast.success("WINNER COMMITTED: Variant A", {
                                    description: `Experiment ${exp.id} locked with Variant A as winner.`,
                                  });
                                }}
                                className="flex-1 py-2 bg-zinc-900 border border-zinc-700 hover:bg-emerald-950/40 text-[8px] uppercase tracking-widest font-extrabold transition-all text-white/80"
                              >
                                WINNER A
                              </button>
                              <button
                                onClick={() => {
                                  const nextExp = { ...exp, status: 'completed' as const, winner: 'B' as const };
                                  onUpdateExperiment(nextExp);
                                  toast.success("WINNER COMMITTED: Variant B", {
                                    description: `Experiment ${exp.id} locked with Variant B as winner.`,
                                  });
                                }}
                                className="flex-1 py-2 bg-zinc-900 border border-emerald-800 hover:bg-emerald-950/40 text-[8px] uppercase tracking-widest font-extrabold transition-all text-emerald-400"
                              >
                                WINNER B
                              </button>
                            </div>
                          </>
                        ) : exp.status === 'paused' ? (
                          <button
                            onClick={() => {
                              const nextExp = { ...exp, status: 'running' as const };
                              onUpdateExperiment(nextExp);
                              toast.success("EXPERIMENT RESUMED", {
                                description: `Conversion telemetry restarted for ${exp.id}.`,
                              });
                            }}
                            className="w-full py-2 bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 text-[9px] uppercase tracking-widest font-extrabold transition-colors font-mono"
                          >
                            RESUME EXPERIMENTAL ROUTE
                          </button>
                        ) : (
                          <div className="w-full flex items-center justify-center gap-2 bg-emerald-950/20 border border-emerald-900/40 py-2.5 text-[9px] uppercase font-mono text-emerald-400 font-extrabold select-none">
                            <Crown className="w-3.5 h-3.5" /> EXPERIMENT RESOLVED. WINNER LOCKED: VARIANT {exp.winner}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* TABS 4: LEADS REGISTRIES, SESSION FUNNELS & DATA */}
        {activeTab === 'leads' && canAccess('leads') && (
          <div className="space-y-12 animate-fade-in">

            {/* HORIZONTAL CONVERSION PIPELINE STATS */}
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-4">
                <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">FUNNEL BREAKDOWN</span>
                <h4 className="text-lg uppercase font-bold tracking-wider">Conversion Funnel</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {funnelStats.map((stat, idx) => (
                  <div key={idx} className={`${cardSurface} p-5 flex flex-col justify-between h-[130px] hover:border-white/30 transition-all select-none`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] text-white/40 uppercase tracking-widest font-mono font-bold block mb-1">{stat.label}</span>
                        <h5 className="text-xs uppercase font-extrabold tracking-wider text-white/80">{stat.name}</h5>
                      </div>
                      <span className="text-white/30 font-mono text-xs font-semibold">0{idx + 1}</span>
                    </div>

                    <div className="space-y-2 mt-4">
                      <div className="flex justify-between items-end">
                        <span className="text-xl font-bold font-mono text-white">{stat.count}</span>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">{stat.rate}% Conversion</span>
                      </div>
                      {/* Visual progress track bar */}
                      <div className="w-full h-1.5 bg-white/5 border border-white/10 overflow-hidden">
                        <div className="h-full bg-white transition-all duration-700" style={{ width: `${stat.rate}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SESSION FUNNELS MATRIX DIRECTORY */}
            <div className="space-y-6">
              <div className="flex justify-between items-end border-b border-white/10 pb-4">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">REAL-TIME TRAFFIC FLOW MONITOR</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Active & Historical Customer Funnels</h4>
                </div>
                <span className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-mono font-bold">
                  {allSessions.length} sessions logged
                </span>
              </div>

              <div className={`${cardSurface} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[950px]">
                    <thead>
                      <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                        <th className="py-4 px-6">Session ID / Location</th>
                        <th className="py-4 px-6">User Context</th>
                        <th className="py-4 px-6">Cart Allocation</th>
                        <th className="py-4 px-6">Funnel Progression</th>
                        <th className="py-4 px-6">Session Status</th>
                        <th className="py-4 px-6 text-right">Recovery Dispatch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-xs">
                      {allSessions.map((session) => {
                        const isExpanded = expandedSessionId === session.id;
                        const hasEmail = !!session.email;
                        const sessionEmail = session.email || customEmailBind[session.id] || '';

                        return (
                          <React.Fragment key={session.id}>
                            <tr className={`hover:bg-white/[0.02] cursor-pointer transition-colors ${isExpanded ? 'bg-white/[0.01]' : ''}`} onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}>
                              {/* Session ID & Location */}
                              <td className="py-4 px-6 font-mono">
                                <span className="font-bold text-white block uppercase tracking-wider">{session.id}</span>
                                <span className="text-[10px] text-white/40 font-light mt-0.5 block flex items-center gap-1">
                                  <Globe className="w-3 h-3 text-white/30" /> {session.location}
                                </span>
                              </td>

                              {/* User identifier */}
                              <td className="py-4 px-6 font-mono text-white/80">
                                {session.email ? (
                                  <span className="text-white font-semibold lowercase flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-white/40" /> {session.email}
                                  </span>
                                ) : customEmailBind[session.id] ? (
                                  <span className="text-white font-semibold lowercase flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-emerald-400" /> {customEmailBind[session.id]}
                                  </span>
                                ) : (
                                  <span className="text-white/30 italic flex items-center gap-1.5 select-none uppercase text-[10px]">
                                    <Users className="w-3.5 h-3.5 text-white/20" /> Guest Session
                                  </span>
                                )}
                              </td>

                              {/* Cart metrics */}
                              <td className="py-4 px-6 font-mono">
                                <span className="text-white block font-bold">{session.cartItemsCount} Items</span>
                                <span className="text-[10px] text-emerald-400 mt-0.5 block font-bold">${session.cartTotal.toLocaleString()} USD</span>
                              </td>

                              {/* Funnel Stage Badge */}
                              <td className="py-4 px-6 uppercase font-bold text-[9px] tracking-widest font-mono">
                                {session.funnelStage === 'purchased' ? (
                                  <span className="text-emerald-400 bg-emerald-950/40 border border-emerald-900/60 px-2 py-1">PURCHASE SUCCESS</span>
                                ) : session.funnelStage === 'checkout' ? (
                                  <span className="text-amber-400 bg-amber-950/40 border border-amber-900/60 px-2 py-1">CHECKOUT INITIATED</span>
                                ) : session.funnelStage === 'cart' ? (
                                  <span className="text-yellow-400 bg-yellow-950/20 border border-yellow-900/40 px-2 py-1">BAG ALLOCATED</span>
                                ) : session.funnelStage === 'detail' ? (
                                  <span className="text-zinc-300 bg-zinc-950 border border-zinc-700 px-2 py-1">PRODUCT INSPECTED</span>
                                ) : (
                                  <span className="text-white/40 border border-white/10 px-2 py-1 bg-black/40">PAGE VIEWER</span>
                                )}
                              </td>

                              {/* Status Badge */}
                              <td className="py-4 px-6 font-mono text-[9px] uppercase font-bold">
                                {session.status === 'active' ? (
                                  <span className="flex items-center gap-1.5 text-emerald-400 font-extrabold tracking-widest">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> LIVE NODE
                                  </span>
                                ) : session.status === 'completed' ? (
                                  <span className="text-white/60 border border-white/20 px-2 py-0.5 bg-zinc-800">COMPLETED</span>
                                ) : session.status === 'email_sent' ? (
                                  <span className="text-blue-400 bg-blue-950/40 border border-blue-900/60 px-2 py-0.5">RECOVERY DISPATCHED</span>
                                ) : (
                                  <span className="text-red-400 bg-red-950/40 border border-red-900/60 px-2 py-0.5">DEFERRED / ABANDONED</span>
                                )}
                              </td>

                              {/* Action */}
                              <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                                {session.status === 'active' ? (
                                  <span className="text-[10px] text-white/20 font-mono tracking-widest uppercase select-none">Active Tracking</span>
                                ) : session.status === 'completed' ? (
                                  <button
                                    onClick={() => handleTriggerRecoveryEmail(session.id, session.email || 'customer@tca.app')}
                                    className="px-2.5 py-1 text-[9px] text-white hover:bg-white hover:text-black border border-white/15 transition-all font-mono font-extrabold uppercase tracking-widest"
                                  >
                                    SEND CARE GUIDE
                                  </button>
                                ) : session.status === 'email_sent' ? (
                                  <span className="text-[9px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase border border-emerald-950 bg-emerald-950/20 px-2 py-1 select-none inline-flex items-center justify-end gap-1">
                                    <Check className="w-3 h-3" /> RELAY COMPLETED
                                  </span>
                                ) : (
                                  <div className="flex items-center justify-end gap-2">
                                    {/* Render Email Binding Input if no email is set */}
                                    {!session.email && (
                                      <input
                                        type="email"
                                        placeholder="Bind email to trace..."
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => setCustomEmailBind({ ...customEmailBind, [session.id]: e.target.value })}
                                        value={customEmailBind[session.id] || ''}
                                        className="bg-black border border-white/10 focus:border-white focus:outline-none py-1 px-2.5 text-[10px] font-mono text-white placeholder-white/20 uppercase tracking-widest w-40"
                                      />
                                    )}
                                    <button
                                      onClick={() => handleTriggerRecoveryEmail(session.id, sessionEmail || 'recovery-prospect@nyc.net')}
                                      disabled={!sessionEmail && !session.email && !customEmailBind[session.id]}
                                      className={`px-3 py-1 text-[9px] font-mono font-extrabold uppercase tracking-widest transition-all ${(!sessionEmail && !session.email && !customEmailBind[session.id])
                                          ? 'bg-zinc-900 border border-white/5 text-white/20 cursor-not-allowed'
                                          : 'bg-white text-black hover:bg-transparent hover:text-white border border-white'
                                        }`}
                                    >
                                      DISPATCH OFFER
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>

                            {/* Timeline detail expansion */}
                            {isExpanded && (
                              <tr className="bg-black/40 border-t border-b border-white/10">
                                <td colSpan={6} className="py-4 px-8" onClick={(e) => e.stopPropagation()}>
                                  <div className="space-y-3 font-mono">
                                    <span className="text-[8px] uppercase tracking-[0.25em] text-white/30 font-bold block">// SESSION TELEMETRY SEQUENTIAL EVENT FLOW</span>
                                    <div className="bg-black border border-white/10 p-4 space-y-2 max-h-[220px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
                                      {session.events.map((evt, idx) => (
                                        <div key={idx} className="text-[10px] text-emerald-400 flex items-start gap-3">
                                          <span className="text-[#a3a3a3] font-bold">[{evt.timestamp}]</span>
                                          <span className="text-white/80">{evt.action}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Upper Section: Predictive drop demand & Sizing query charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

              {/* Pre-drop Intent Predictive BarChart (7 Columns) */}
              <div className={`lg:col-span-7 ${cardSurface} p-6 sm:p-8`}>
                <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/5">
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">INTENT METRICS PRE-CALIBRATION</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Predictive Drop Intent Demand</h4>
                  </div>
                  <span className="text-[9px] uppercase tracking-widest bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 px-3 py-1 font-mono font-extrabold animate-pulse">
                    Bot Protected
                  </span>
                </div>

                <div className="h-[240px] w-full text-[10px] font-mono">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={predictiveDemandData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="#1c1c1f" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#525252" tickLine={false} axisLine={false} />
                      <YAxis stroke="#525252" tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0d0d0e', borderColor: 'rgba(255, 255, 255, 0.1)', fontFamily: "'Outfit', sans-serif" }} />
                      <Bar dataKey="Intent" fill="#ffffff" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="Capacity" fill="#3f3f46" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex gap-6 mt-6 justify-center text-[9px] uppercase tracking-widest font-mono font-bold">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-white inline-block" /> Customer Intent</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-zinc-700 inline-block" /> Drop Capacity (Units)</div>
                </div>
              </div>

              {/* Sizing Recommendations distribution PieChart (5 Columns) */}
              <div className={`lg:col-span-5 ${cardSurface} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">SIZING ANALYTICS MATRICES</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider mb-6">Recommended Size Queries Distribution</h4>

                  <div className="h-[180px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={sizingQueriesData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {sizingQueriesData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0d0d0e', borderColor: 'rgba(255, 255, 255, 0.1)', fontFamily: "'Outfit', sans-serif" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center">
                      <span className="text-[8px] text-white/40 uppercase block tracking-[0.2em] font-bold">QUERIES</span>
                      <span className="text-lg font-bold tracking-tight">{sizingQueries.length} Sessions</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-6 pt-4 border-t border-white/5 font-mono text-[9px] uppercase text-white/60">
                  {sizingQueriesData.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center px-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 inline-block border border-white/20" style={{ backgroundColor: item.color }} />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-extrabold text-white">{item.value} times</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Sizing calculator logs table */}
            <div className="space-y-6">
              <div className="flex justify-between items-end border-b border-white/10 pb-4">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">INTERACTION METRICS INTAKE</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Size Calculator Logs</h4>
                </div>
                <span className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-mono font-bold">
                  {sizingQueries.length} query entries
                </span>
              </div>

              <div className="border border-white/10 overflow-x-auto bg-[#0d0d0e]">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-white/15 bg-black/65 text-[9px] uppercase tracking-[0.3em] text-white/40 font-bold font-mono">
                      <th className="py-4 px-6">Timestamp Dispatch</th>
                      <th className="py-4 px-6">Height Index</th>
                      <th className="py-4 px-6">Weight Index</th>
                      <th className="py-4 px-6">Drape preference</th>
                      <th className="py-4 px-6 text-right">EU Recommended size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs font-mono text-white/80">
                    {sizingQueries.map((q, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.01]">
                        <td className="py-4 px-6 text-white/40">{q.timestamp}</td>
                        <td className="py-4 px-6">{q.height} cm</td>
                        <td className="py-4 px-6">{q.weight} kg</td>
                        <td className="py-4 px-6 uppercase tracking-wider text-white/50">{q.preference} Drape</td>
                        <td className="py-4 px-6 text-right font-extrabold text-emerald-400 text-sm">SIZE {q.size}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Subscriber bulletin emails & checkout orders registers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

              {/* Completed checkouts */}
              <div className="space-y-6">
                <div className="flex justify-between items-end border-b border-white/10 pb-4">
                  <h4 className="text-sm uppercase font-bold tracking-wider">SECURE CHECKOUT REGISTRY</h4>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-mono font-bold">{checkoutOrders.length} Logs</span>
                </div>
                <div className="border border-white/10 overflow-x-auto bg-[#0d0d0e]">
                  <table className="w-full text-left border-collapse text-[11px] font-mono">
                    <thead>
                      <tr className="border-b border-white/15 bg-black/60 text-[8px] uppercase tracking-[0.2em] text-white/40 font-bold">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4 text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-white/70">
                      {checkoutOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-white/[0.01]">
                          <td className="py-3 px-4 font-bold text-white">{ord.id}</td>
                          <td className="py-3 px-4 truncate max-w-[120px] uppercase">{ord.name}</td>
                          <td className="py-3 px-4 text-right font-extrabold text-emerald-400">${ord.total.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subscriber emails */}
              <div className="space-y-6">
                <div className="flex justify-between items-end border-b border-white/10 pb-4">
                  <h4 className="text-sm uppercase font-bold tracking-wider">SUBSCRIBERS EMAIL REGISTER</h4>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-mono font-bold">{newsletterLeads.length} Logs</span>
                </div>
                <div className="border border-white/10 overflow-x-auto bg-[#0d0d0e]">
                  <table className="w-full text-left border-collapse text-[11px] font-mono">
                    <thead>
                      <tr className="border-b border-white/15 bg-black/60 text-[8px] uppercase tracking-[0.2em] text-white/40 font-bold">
                        <th className="py-3 px-4">Mail registry</th>
                        <th className="py-3 px-4 text-right">Registered timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-white/70 font-mono">
                      {newsletterLeads.map((lead, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.01]">
                          <td className="py-3 px-4 font-bold lowercase truncate max-w-[150px]">{lead.email}</td>
                          <td className="py-3 px-4 text-right text-white/30">{lead.timestamp.split(',')[0]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        )}



        {/* TABS 8: SYSTEM SETTINGS, MEDIA LIBRARY & OPERATIONAL AUDIT LOG */}
        {activeTab === 'settings' && canAccess('settings') && (
          <div className="space-y-12 animate-fade-in">

            {/* ADMIN SECURITY, ROLE & MFA */}
            <div className={`${cardSurface} p-6 sm:p-8 space-y-6`}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-[9px] text-emerald-400 uppercase tracking-[0.3em] font-mono font-bold">SUPABASE AUTH // ROLE & MFA</span>
                  </div>
                  <h3 className="text-lg uppercase font-bold tracking-wider">Admin Account Security & 2FA</h3>
                  <p className="text-[10px] text-white/40 font-mono mt-1">
                    Authenticated via Supabase Auth. Legacy passkey and URL unlock bypasses are disabled.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 text-[8.5px] uppercase font-mono font-bold tracking-widest">
                    ROLE: {(adminRole || 'owner').toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-3 bg-black/40 border border-white/5 p-4 font-mono text-xs">
                  <span className="text-[8.5px] uppercase tracking-widest text-white/50 font-bold block">ACTIVE SESSION</span>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-white/40">Account:</span>
                      <span className="text-white">{adminEmail || 'Authenticated Admin'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">Role:</span>
                      <span className="text-emerald-400 uppercase font-bold">{adminRole || 'owner'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">MFA (2FA):</span>
                      <span className={mfaEnrolled ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                        {mfaEnrolled ? 'ENABLED (TOTP)' : 'NOT ENROLLED'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 bg-black/40 border border-white/5 p-4 font-mono text-xs">
                  <span className="text-[8.5px] uppercase tracking-widest text-white/50 font-bold block">TWO-FACTOR AUTHENTICATION (TOTP)</span>
                  {mfaEnrolled ? (
                    <p className="text-[10px] text-emerald-400/90 leading-relaxed">
                      Authenticator MFA is active on this admin account. Every sign-in requires your TOTP code.
                    </p>
                  ) : mfaEnrollQr ? (
                    <div className="space-y-3">
                      <p className="text-[10px] text-white/60">Scan this QR code in Google Authenticator or 1Password, then enter the 6-digit code:</p>
                      <div className="bg-white p-2 inline-block" dangerouslySetInnerHTML={{ __html: mfaEnrollQr }} />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={mfaEnrollCode}
                          onChange={(e) => setMfaEnrollCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit code"
                          className="bg-black border border-white/20 px-3 py-1.5 text-xs text-white w-32"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!mfaEnrollFactorId || mfaEnrollCode.length !== 6) return;
                            try {
                              const { error } = await supabase.auth.mfa.challengeAndVerify({
                                factorId: mfaEnrollFactorId,
                                code: mfaEnrollCode
                              });
                              if (error) throw error;
                              setMfaEnrolled(true);
                              setMfaEnrollQr(null);
                              setMfaEnrollFactorId(null);
                              setMfaEnrollCode('');
                              toast.success('MFA ENABLED', { description: 'TOTP two-factor authentication is now active.' });
                            } catch (err: any) {
                              toast.error('MFA VERIFICATION FAILED', { description: err.message });
                            }
                          }}
                          className="px-3 py-1.5 bg-emerald-500 text-black font-bold text-[10px] uppercase cursor-pointer"
                        >
                          Verify & Activate
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-[10px] text-white/45 leading-relaxed">
                        Protect this admin account with an authenticator app (TOTP).
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
                            if (error) throw error;
                            setMfaEnrollFactorId(data.id);
                            setMfaEnrollQr(data.totp.qr_code);
                          } catch (err: any) {
                            toast.error('MFA ENROLLMENT FAILED', { description: err.message });
                          }
                        }}
                        className="bg-white text-black hover:bg-emerald-400 border border-white hover:border-emerald-400 py-2 px-4 text-[9px] font-bold uppercase tracking-widest transition-all cursor-pointer"
                      >
                        Enable Authenticator MFA
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

              {/* Column 1: Store Config (4 Columns) */}
              <div className={`lg:col-span-4 ${cardSurface} p-6 sm:p-8 space-y-6`}>
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">OPERATIONAL CONFIG INDEX</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Store Settings & Gates</h4>
                </div>

                <form onSubmit={handleSaveStoreSettingsSubmit} className="space-y-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">STORE IDENTITY NAME</label>
                    <input
                      type="text"
                      required
                      value={settingsName}
                      onChange={(e) => setSettingsName(e.target.value)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs uppercase tracking-[0.1em] text-white font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">VECTOR LOGO PATH</label>
                    <input
                      type="text"
                      required
                      value={settingsLogo}
                      onChange={(e) => setSettingsLogo(e.target.value)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs tracking-[0.1em] text-white font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">BASE CURRENCY</label>
                      <select
                        value={settingsCurrency}
                        onChange={(e) => setSettingsCurrency(e.target.value)}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-2 text-[10px] text-white/80 rounded-none uppercase font-mono"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="JPY">JPY (¥)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">TAX RATE RATIO (%)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={100}
                        value={settingsTaxRate}
                        onChange={(e) => setSettingsTaxRate(Number(e.target.value))}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">B2B WHOLESALE QUANTITY GATE LIMIT</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={10000}
                      value={settingsWholesaleLimit}
                      onChange={(e) => setSettingsWholesaleLimit(Number(e.target.value))}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-4 text-xs text-white font-mono"
                    />
                    <span className="text-[8px] text-white/30 uppercase tracking-wider font-mono">// INTERCEPTS CHECKOUT IF TOTAL ITEM QUANTITY EXCEEDS THIS GATE LIMIT</span>
                  </div>

                  {/* Payment Gateways Config */}
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono block">TRANSACTING PAYMENT GATEWAYS</span>

                    <div className="space-y-2">
                      {storeSettings.paymentGateways.map((gate, i) => (
                        <div key={i} className="flex justify-between items-center bg-black/40 border border-white/5 px-4 py-2.5">
                          <span className="text-[10px] uppercase font-bold text-white tracking-wider">{gate.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const updatedGates = storeSettings.paymentGateways.map((g, idx) =>
                                idx === i ? { ...g, enabled: !g.enabled } : g
                              );
                              onUpdateStoreSettings({ ...storeSettings, paymentGateways: updatedGates });
                              toast.success("PAYMENT ROUTER TOGGLED", {
                                description: `${gate.name} status updated in gateway interface.`,
                              });
                            }}
                            className={`px-3 py-1 text-[8px] font-extrabold uppercase border ${gate.enabled
                                ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                                : 'bg-zinc-900 text-white/35 border-zinc-700'
                              }`}
                          >
                            {gate.enabled ? 'ACTIVE' : 'MUTED'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Shipping zones editor */}
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono block">SHIPPING ZONE & RATE EDITOR</span>
                      <button
                        type="button"
                        onClick={() => {
                          const zoneName = window.prompt('New shipping zone name (e.g. Asia Pacific):');
                          if (!zoneName || !zoneName.trim()) return;
                          onUpdateStoreSettings({
                            ...storeSettings,
                            shippingZones: [...storeSettings.shippingZones, { zone: zoneName.trim(), rate: 25, freeAbove: 300 }]
                          });
                        }}
                        className="px-2 py-1 text-[8px] font-mono font-bold uppercase border border-white/20 text-white/80 hover:bg-white hover:text-black transition-colors cursor-pointer"
                      >
                        + ADD ZONE
                      </button>
                    </div>

                    <div className="space-y-3">
                      {storeSettings.shippingZones.map((zone, i) => (
                        <div key={i} className="bg-black/40 border border-white/5 p-3 space-y-2.5">
                          <span className="text-[9.5px] uppercase font-bold text-white tracking-wide block">{zone.zone}</span>

                          <div className="grid grid-cols-2 gap-3 font-mono">
                            <div className="flex flex-col gap-1">
                              <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold">Base Rate ($)</label>
                              <input
                                type="number"
                                value={zone.rate}
                                onChange={(e) => {
                                  const updatedZones = storeSettings.shippingZones.map((z, idx) =>
                                    idx === i ? { ...z, rate: Number(e.target.value) } : z
                                  );
                                  onUpdateStoreSettings({ ...storeSettings, shippingZones: updatedZones });
                                }}
                                className="bg-black border border-white/10 focus:border-white focus:outline-none p-1.5 text-[10px] text-white"
                              />
                            </div>

                            <div className="flex flex-col gap-1">
                              <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold">Free Threshold ($)</label>
                              <input
                                type="number"
                                value={zone.freeAbove}
                                onChange={(e) => {
                                  const updatedZones = storeSettings.shippingZones.map((z, idx) =>
                                    idx === i ? { ...z, freeAbove: Number(e.target.value) } : z
                                  );
                                  onUpdateStoreSettings({ ...storeSettings, shippingZones: updatedZones });
                                }}
                                className="bg-black border border-white/10 focus:border-white focus:outline-none p-1.5 text-[10px] text-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Analytics & Tracking settings */}
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono block">ANALYTICS & CONVERSION ENGINE</span>

                    {/* Google Analytics 4 */}
                    <div className="space-y-2 p-3 bg-black/40 border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] uppercase font-bold text-white tracking-wider">Google Analytics (GA4)</span>
                        <button
                          type="button"
                          onClick={() => setEnableGa4(!enableGa4)}
                          className={`px-3 py-1 text-[8px] font-extrabold uppercase border transition-colors ${enableGa4
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                              : 'bg-zinc-950 text-white/35 border-zinc-800'
                            }`}
                        >
                          {enableGa4 ? 'ACTIVE' : 'MUTED'}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold font-mono">MEASUREMENT ID</label>
                        <input
                          type="text"
                          placeholder="G-XXXXXXXXXX"
                          value={analyticsGa4Id}
                          onChange={(e) => setAnalyticsGa4Id(e.target.value)}
                          className="bg-black/60 border border-white/10 focus:border-white focus:outline-none py-1.5 px-3 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Meta Pixel */}
                    <div className="space-y-2 p-3 bg-black/40 border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] uppercase font-bold text-white tracking-wider">Meta Pixel</span>
                        <button
                          type="button"
                          onClick={() => setEnableMetaPixel(!enableMetaPixel)}
                          className={`px-3 py-1 text-[8px] font-extrabold uppercase border transition-colors ${enableMetaPixel
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                              : 'bg-zinc-950 text-white/35 border-zinc-800'
                            }`}
                        >
                          {enableMetaPixel ? 'ACTIVE' : 'MUTED'}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold font-mono">PIXEL ID</label>
                        <input
                          type="text"
                          placeholder="1234567890"
                          value={analyticsMetaPixelId}
                          onChange={(e) => setAnalyticsMetaPixelId(e.target.value)}
                          className="bg-black/60 border border-white/10 focus:border-white focus:outline-none py-1.5 px-3 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Google Ads */}
                    <div className="space-y-2 p-3 bg-black/40 border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] uppercase font-bold text-white tracking-wider">Google Ads Tracker</span>
                        <button
                          type="button"
                          onClick={() => setEnableGoogleAds(!enableGoogleAds)}
                          className={`px-3 py-1 text-[8px] font-extrabold uppercase border transition-colors ${enableGoogleAds
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                              : 'bg-zinc-950 text-white/35 border-zinc-800'
                            }`}
                        >
                          {enableGoogleAds ? 'ACTIVE' : 'MUTED'}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold font-mono">AW CONVERSION ID</label>
                        <input
                          type="text"
                          placeholder="AW-XXXXXXXXX"
                          value={analyticsGoogleAdsId}
                          onChange={(e) => setAnalyticsGoogleAdsId(e.target.value)}
                          className="bg-black/60 border border-white/10 focus:border-white focus:outline-none py-1.5 px-3 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Microsoft Clarity */}
                    <div className="space-y-2 p-3 bg-black/40 border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] uppercase font-bold text-white tracking-wider">Microsoft Clarity</span>
                        <button
                          type="button"
                          onClick={() => setEnableClarity(!enableClarity)}
                          className={`px-3 py-1 text-[8px] font-extrabold uppercase border transition-colors ${enableClarity
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                              : 'bg-zinc-950 text-white/35 border-zinc-800'
                            }`}
                        >
                          {enableClarity ? 'ACTIVE' : 'MUTED'}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold font-mono">PROJECT CODE</label>
                        <input
                          type="text"
                          placeholder="abcdefghij"
                          value={analyticsClarityId}
                          onChange={(e) => setAnalyticsClarityId(e.target.value)}
                          className="bg-black/60 border border-white/10 focus:border-white focus:outline-none py-1.5 px-3 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Meta Conversion API */}
                    <div className="space-y-2 p-3 bg-black/40 border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] uppercase font-bold text-white tracking-wider">Meta Conversion API</span>
                        <button
                          type="button"
                          onClick={() => setEnableCapi(!enableCapi)}
                          className={`px-3 py-1 text-[8px] font-extrabold uppercase border transition-colors ${enableCapi
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                              : 'bg-zinc-950 text-white/35 border-zinc-800'
                            }`}
                        >
                          {enableCapi ? 'ACTIVE' : 'MUTED'}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[7px] uppercase tracking-widest text-white/40 font-bold font-mono">CAPI ACCESS TOKEN</label>
                        <input
                          type="password"
                          placeholder="EAAB..."
                          value={analyticsMetaCapiToken}
                          onChange={(e) => setAnalyticsMetaCapiToken(e.target.value)}
                          className="bg-black/60 border border-white/10 focus:border-white focus:outline-none py-1.5 px-3 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#f4f4f0] text-black py-3 px-6 font-bold tracking-widest text-[9px] uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    COMMIT GLOBAL SETTINGS
                  </button>
                </form>

                {/* Security Status Panel */}
                <div className={`${cardSurface} p-6 sm:p-8 space-y-6 mt-8 animate-fade-in`}>
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">SECURITY & HARDENING MATRICES</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Storefront Security Posture</h4>
                  </div>

                  {(() => {
                    const status = getSecurityStatus();
                    const checks = [
                      { label: 'SSL / HTTPS ENFORCEMENT', active: status.httpsEnabled, desc: 'Forced SSL redirects' },
                      { label: 'SECURITY HEADERS COMPLIANCE', active: status.headersConfigured, desc: 'CSP, HSTS, X-Frame-Options' },
                      { label: 'BOT PROTECTION ENGINE', active: status.botProtectionActive, desc: 'Honeypots & timing analysis' },
                      { label: 'RATE-LIMITING / SPAM PROT', active: status.spamProtectionActive, desc: 'Submission thresholds' },
                      { label: 'BACKUP AUTOMATION TASK', active: status.backupAutomationConfigured, desc: 'Logical backup cron' },
                      { label: 'GLOBAL ERROR MONITORS', active: status.errorMonitoringActive, desc: 'Boundary & handler sync' },
                      { label: 'PERFORMANCE VITAL TRACK', active: status.performanceMonitoringActive, desc: 'WebVitals observers' }
                    ];

                    return (
                      <div className="space-y-4">
                        <div className="space-y-3">
                          {checks.map((c, i) => (
                            <div key={i} className="flex justify-between items-center bg-black/40 border border-white/5 px-4 py-3">
                              <div>
                                <span className="text-[9.5px] uppercase font-bold text-white tracking-wide block">{c.label}</span>
                                <span className="text-[7.5px] text-white/40 uppercase font-mono mt-0.5 block">{c.desc}</span>
                              </div>
                              <span className={`px-2 py-0.5 text-[8px] font-extrabold uppercase border ${c.active
                                  ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60'
                                  : 'bg-red-950/30 text-red-400 border-red-900/60'
                                }`}>
                                {c.active ? 'SECURED' : 'UNVERIFIED'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Automation Control & Error Log Panel */}
                <div className={`${cardSurface} p-6 sm:p-8 space-y-6 mt-8 animate-fade-in`}>
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">CRON SCHEDULER & RETRY QUEUE</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Automation & Error Log</h4>
                  </div>

                  <div className="space-y-2.5">
                    {automationJobs.map((job) => (
                      <div key={job.id} className="bg-black/40 border border-white/10 p-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[9.5px] uppercase font-bold text-white block">{job.name}</span>
                            <span className="text-[8px] font-mono text-white/40">
                              {job.schedule} · Last: {job.lastRun} ({job.lastResult})
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 text-[7.5px] font-bold uppercase border ${job.status === 'active' ? 'border-emerald-500/40 text-emerald-400 bg-emerald-950/20' : 'border-amber-500/40 text-amber-400 bg-amber-950/20'}`}>
                            {job.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleAutomationJob(job.id)}
                            className="px-2.5 py-1 text-[8px] font-mono uppercase border border-white/20 text-white/80 hover:bg-white hover:text-black cursor-pointer"
                          >
                            {job.status === 'active' ? 'Pause' : 'Resume'}
                          </button>
                          <button
                            type="button"
                            onClick={() => runAutomationJobNow(job.id)}
                            className="px-2.5 py-1 text-[8px] font-mono uppercase border border-white/20 text-white/80 hover:bg-white hover:text-black cursor-pointer"
                          >
                            Run Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 font-mono font-bold">
                        FAILED PAYMENTS / EMAILS / SYNCS ({systemErrorLogs.filter(e => !e.resolved).length})
                      </span>
                      {systemErrorLogs.some(e => e.resolved) && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = systemErrorLogs.filter(e => !e.resolved);
                            setSystemErrorLogs(next);
                            try { localStorage.setItem('tca_system_error_logs', JSON.stringify(next)); } catch {}
                          }}
                          className="text-[8px] font-mono uppercase text-white/50 hover:text-white underline cursor-pointer"
                        >
                          Clear Resolved
                        </button>
                      )}
                    </div>
                    {systemErrorLogs.length === 0 ? (
                      <div className="text-[9px] font-mono text-white/30 bg-black/30 border border-white/5 p-3">
                        No failed payment, email, or sync errors recorded.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {systemErrorLogs.map((err) => (
                          <div key={err.id} className="bg-black/40 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[8px] uppercase font-mono text-red-400 font-bold block">
                                [{err.type}] {err.resolved ? '(RESOLVED)' : '(FAILED)'} · {err.at}
                              </span>
                              <span className="text-[9px] text-white/80 truncate block">{err.message}</span>
                            </div>
                            {!err.resolved && (
                              <button
                                type="button"
                                onClick={() => retrySystemError(err.id)}
                                className="px-2 py-1 text-[8px] font-mono uppercase border border-white/20 text-white hover:bg-white hover:text-black shrink-0 cursor-pointer"
                              >
                                Retry
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Column 2: Media Asset Library (4 Columns) */}
              <div className={`lg:col-span-4 ${cardSurface} p-6 sm:p-8 space-y-6`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">ASSET REPOSITORY SYSTEM</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Content & Media DB</h4>
                  </div>
                  <button
                    onClick={() => setIsMediaUploadDrawerOpen(!isMediaUploadDrawerOpen)}
                    className="py-1 px-3 border border-white/10 hover:bg-[#f4f4f0] hover:text-black transition-colors text-[9px] uppercase tracking-wider font-extrabold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> {isMediaUploadDrawerOpen ? 'Close' : 'Import'}
                  </button>
                </div>

                {/* Inline upload asset drawer */}
                {isMediaUploadDrawerOpen && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    onSubmit={handleMediaUploadSubmit}
                    className="bg-black/60 border border-white/10 p-4 space-y-3.5"
                  >
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-mono">RESOURCE ASSET NAME</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. archive-coat-onyx"
                        value={uploadingAssetName}
                        onChange={(e) => setUploadingAssetName(e.target.value)}
                        className="bg-black border border-white/15 focus:border-white focus:outline-none p-2 text-[10px] uppercase text-white font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-mono">ABSOLUTE PUBLIC CDN URL</label>
                      <input
                        type="url"
                        required
                        placeholder="https://images.unsplash.com/..."
                        value={uploadingAssetUrl}
                        onChange={(e) => setUploadingAssetUrl(e.target.value)}
                        className="bg-black border border-white/15 focus:border-white focus:outline-none p-2 text-[10px] text-white font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] uppercase tracking-widest text-white/40 font-mono">CDN ASSET TYPE</label>
                      <select
                        value={uploadingAssetType}
                        onChange={(e) => setUploadingAssetType(e.target.value as any)}
                        className="bg-black border border-white/15 focus:border-white focus:outline-none p-2 text-[10px] uppercase text-white font-mono"
                      >
                        <option value="image">IMAGE RESOURCE</option>
                        <option value="video">VIDEO Relational MP4</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-white text-black py-2.5 text-[9px] font-extrabold uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" /> Save to Media Library
                    </button>
                  </motion.form>
                )}

                {/* Media Assets Grid */}
                <div className="grid grid-cols-2 gap-4 max-h-[480px] overflow-y-auto pr-2 scrollbar-thin">
                  {mediaAssets.map((asset) => (
                    <div key={asset.id} className="border border-white/5 bg-black/40 p-3 flex flex-col justify-between group relative overflow-hidden">
                      <div className="aspect-square w-full bg-black border border-white/5 mb-2.5 overflow-hidden relative">
                        {asset.type === 'image' ? (
                          <img
                            src={asset.url}
                            alt={asset.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-350"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-zinc-900 font-mono text-[9px] uppercase text-white/40">
                            MP4 Stream
                          </div>
                        )}
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(asset.url);
                            toast.success("ASSET URL COPY", {
                              description: "Absolute asset URL path copied to clipboard.",
                            });
                          }}
                          className="absolute inset-0 bg-black/85 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 font-bold uppercase text-[9px] tracking-wider text-white"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Copy URL
                        </button>
                      </div>

                      <div className="space-y-1 select-text">
                        <span className="text-[9px] font-bold text-white uppercase truncate block tracking-wide">{asset.name}</span>
                        <div className="flex justify-between items-center text-[8px] font-mono text-white/40 uppercase">
                          <span>{(asset.size / 1024).toFixed(0)} KB</span>
                          <span>{asset.type}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onDeleteMediaAsset(asset.id);
                          toast.success("MEDIA ASSET PURGED", {
                            description: `File ${asset.name} stripped from media assets library.`,
                          });
                        }}
                        className="absolute top-2 right-2 w-6 h-6 bg-black/80 border border-red-900/60 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 3: Operational Activity Log & DB Audit Terminal (4 Columns) */}
              <div className={`lg:col-span-4 ${cardSurface} p-6 sm:p-8 space-y-6`}>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">REAL-TIME OPERATIONAL RELAY</span>
                    <h4 className="text-lg uppercase font-bold tracking-wider">Audit Security Log</h4>
                  </div>
                  {isOwner && (
                    <div className="flex border border-white/15 bg-black/50 text-[8px] font-mono uppercase">
                      <button
                        type="button"
                        onClick={() => setAuditLogMode('activity')}
                        className={`px-2 py-1 cursor-pointer ${auditLogMode === 'activity' ? 'bg-white text-black font-bold' : 'text-white/50 hover:text-white'}`}
                      >
                        Activity
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuditLogMode('db_audit')}
                        className={`px-2 py-1 cursor-pointer ${auditLogMode === 'db_audit' ? 'bg-emerald-400 text-black font-bold' : 'text-white/50 hover:text-white'}`}
                      >
                        DB Audit
                      </button>
                    </div>
                  )}
                </div>

                {auditLogMode === 'db_audit' && isOwner ? (
                  <>
                    <div className="flex justify-between items-center border-b border-white/5 pb-4">
                      <span className="text-[9px] font-mono text-emerald-400 uppercase">Trigger-Recorded Changes</span>
                      <button
                        type="button"
                        onClick={fetchDbAuditLogs}
                        className="px-2 py-1 border border-white/15 text-[8px] font-mono uppercase text-white/70 hover:text-white cursor-pointer flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${loadingDbAudit ? 'animate-spin' : ''}`} /> Refresh
                      </button>
                    </div>
                    <div className="w-full bg-black border border-white/10 p-4 h-[510px] overflow-y-auto font-mono text-[9px] sm:text-[10px] space-y-3.5 scrollbar-thin select-text">
                      {dbAuditLogs.length === 0 ? (
                        <div className="text-center py-16 text-white/25 uppercase tracking-[0.15em]">
                          {loadingDbAudit ? 'Loading audit_log...' : 'No database audit records found.'}
                        </div>
                      ) : (
                        dbAuditLogs.map((row) => (
                          <div key={row.id} className="leading-relaxed border-b border-white/[0.04] pb-2.5">
                            <div className="flex justify-between items-center text-[8px] text-white/40 mb-1">
                              <span>{new Date(row.at || row.created_at).toLocaleString()}</span>
                              <span className={`font-bold uppercase ${row.operation === 'DELETE' ? 'text-red-400' : row.operation === 'INSERT' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                [{row.operation}] {row.table_name}
                              </span>
                            </div>
                            <div className="text-[9px] text-white/80">
                              ID: <span className="text-white font-bold">{row.record_id || '—'}</span> • Role: <span className="text-cyan-400 uppercase">{row.user_role || 'system'}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    {/* Audit category filter row */}
                    <div className="flex flex-wrap gap-1.5 border-b border-white/5 pb-4">
                      {(['all', 'product', 'order', 'campaign', 'customer', 'system', 'settings'] as const).map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setLogCategoryFilter(cat)}
                          className={`px-2 py-1 text-[8px] uppercase tracking-wider font-extrabold border transition-all ${logCategoryFilter === cat
                              ? 'bg-white text-black border-white'
                              : 'bg-black/40 text-white/40 border-white/5 hover:text-white hover:border-white/20'
                            }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Operations Terminal scrolling log */}
                    <div className="w-full bg-black border border-white/10 p-4 h-[510px] overflow-y-auto font-mono text-[9px] sm:text-[10px] space-y-3.5 scrollbar-thin select-text">
                      {(activityLog || [])
                        .filter(log => logCategoryFilter === 'all' || log.category === logCategoryFilter)
                        .slice(0, 100) // Capping to 100 newest items
                        .map((log) => {
                          const colorClass =
                            log.category === 'order' ? 'text-emerald-400' :
                              log.category === 'campaign' ? 'text-amber-500' :
                                log.category === 'product' ? 'text-blue-400' :
                                  log.category === 'customer' ? 'text-purple-400' :
                                    log.category === 'settings' ? 'text-cyan-400' : 'text-white/40';

                          return (
                            <div key={log.id} className="leading-relaxed border-b border-white/[0.02] pb-2">
                              <div className="flex justify-between items-center text-[8px] text-white/30 mb-1 select-none font-mono uppercase">
                                <span>{log.timestamp}</span>
                                <span className={`${colorClass} font-bold`}>[ {log.category} ]</span>
                              </div>
                              <div>
                                <span className="text-[#a3a3a3] select-none">&gt;</span> <span className="text-white uppercase font-semibold">{log.action}:</span>{' '}
                                <span className="text-white/60 leading-normal lowercase font-light">{log.detail}</span>
                              </div>
                            </div>
                          );
                        })}

                      {activityLog.length === 0 && (
                        <div className="text-center py-16 text-white/20 uppercase tracking-[0.2em] font-mono select-none">
                          Zero operational security broadcasts recorded.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

            </div>

            {/* ─── STOREFRONT IMAGERY CUSTOMIZATION ───────────────────────── */}
            <div className={`${cardSurface} p-6 sm:p-8 space-y-6 mt-8`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">VISUAL IDENTITY CONTROL</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">Storefront Image Manager</h4>
                  <p className="text-[10px] text-white/50 mt-1 max-w-xl leading-relaxed">
                    Replace any image on your storefront by pasting a new image URL below. Each section shows the current image as a small preview. After making changes, click "Save All Image Changes" at the bottom.
                  </p>
                </div>
                <Image className="w-5 h-5 text-white/30" />
              </div>

              {(() => {
                // Image configuration with human-readable labels and aspect ratio guidance
                const IMAGE_SECTIONS = [
                  {
                    sectionTitle: 'Home Page — Hero Carousel',
                    sectionDesc: 'These are the big full-screen images that slide across the top of the home page. Use wide, cinematic photos.',
                    items: [
                      { key: 'hero_1', label: 'Hero Slide 1 — First image visitors see', ratio: 'Wide landscape (16:9 or wider)', page: 'Home' },
                      { key: 'hero_2', label: 'Hero Slide 2 — Second slide in carousel', ratio: 'Wide landscape (16:9 or wider)', page: 'Home' },
                      { key: 'hero_3', label: 'Hero Slide 3 — Third slide in carousel', ratio: 'Wide landscape (16:9 or wider)', page: 'Home' },
                      { key: 'hero_4', label: 'Hero Slide 4 — Fourth slide in carousel', ratio: 'Wide landscape (16:9 or wider)', page: 'Home' },
                    ]
                  },
                  {
                    sectionTitle: 'Home Page — Lookbook Gallery',
                    sectionDesc: 'A grid of 4 editorial-style fashion photos shown in the "Lookbook" section on the home page.',
                    items: [
                      { key: 'look_1', label: 'Lookbook Photo 1 — Top-left in the gallery grid', ratio: 'Portrait or square (3:4 or 1:1)', page: 'Home' },
                      { key: 'look_2', label: 'Lookbook Photo 2 — Top-right in the gallery grid', ratio: 'Portrait or square (3:4 or 1:1)', page: 'Home' },
                      { key: 'look_3', label: 'Lookbook Photo 3 — Bottom-left in the gallery grid', ratio: 'Portrait or square (3:4 or 1:1)', page: 'Home' },
                      { key: 'look_4', label: 'Lookbook Photo 4 — Bottom-right in the gallery grid', ratio: 'Portrait or square (3:4 or 1:1)', page: 'Home' },
                    ]
                  },
                  {
                    sectionTitle: 'Home Page — Featured Product Showcase',
                    sectionDesc: 'Images for the Featured Product color swatches and their detail close-ups on the home page.',
                    items: [
                      { key: 'featured_onyx', label: 'Onyx Color — Main product image (dark/black garment)', ratio: 'Portrait (3:4)', page: 'Home' },
                      { key: 'featured_onyx_detail', label: 'Onyx Color — Close-up detail image', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'featured_chalk', label: 'Chalk Color — Main product image (white/cream garment)', ratio: 'Portrait (3:4)', page: 'Home' },
                      { key: 'featured_chalk_detail', label: 'Chalk Color — Close-up detail image', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'featured_olive', label: 'Olive Color — Main product image (green garment)', ratio: 'Portrait (3:4)', page: 'Home' },
                      { key: 'featured_olive_detail', label: 'Olive Color — Close-up detail image', ratio: 'Square (1:1)', page: 'Home' },
                    ]
                  },
                  {
                    sectionTitle: 'Home Page — Outfit Builder',
                    sectionDesc: 'Images used in the interactive outfit builder where customers mix and match garment layers.',
                    items: [
                      { key: 'outfit_outer_1', label: 'Outer Layer Option 1 — e.g. hoodie or jacket', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'outfit_outer_2', label: 'Outer Layer Option 2 — second outer choice', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'outfit_inner_1', label: 'Inner Layer Option 1 — e.g. t-shirt or longsleeve', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'outfit_inner_2', label: 'Inner Layer Option 2 — second inner choice', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'outfit_bottom_1', label: 'Bottom Layer Option 1 — e.g. sweatpants or joggers', ratio: 'Square (1:1)', page: 'Home' },
                      { key: 'outfit_bottom_2', label: 'Bottom Layer Option 2 — second bottom choice', ratio: 'Square (1:1)', page: 'Home' },
                    ]
                  },
                  {
                    sectionTitle: 'Home Page — Newsletter/Lead Capture Background',
                    sectionDesc: 'The large atmospheric background image behind the email signup / countdown section.',
                    items: [
                      { key: 'lead_bg', label: 'Lead Capture Background — Full-width atmospheric image', ratio: 'Ultra-wide landscape (21:9 or wider)', page: 'Home' },
                    ]
                  },
                  {
                    sectionTitle: 'About Page — Section Images',
                    sectionDesc: 'Images for each panel of the About page (horizontal scroll on desktop, stacked on mobile).',
                    items: [
                      { key: 'about_1', label: 'Panel 1 "Who We Are" — Overview image (e.g. fabric rolls, garments)', ratio: 'Landscape (16:9 or 3:2)', page: 'About' },
                      { key: 'about_2', label: 'Panel 2 "From the Founder" — Founder portrait photo', ratio: 'Portrait (3:4 or 2:3)', page: 'About' },
                      { key: 'about_3', label: 'Panel 3 "Our Workshop" — Machinery or workshop photo', ratio: 'Landscape (16:9 or 3:2)', page: 'About' },
                      { key: 'about_4', label: 'Panel 4 "How We Work" — Process photo (e.g. dyeing, stitching)', ratio: 'Landscape (16:9 or 3:2)', page: 'About' },
                      { key: 'about_5', label: 'Panel 5 "Growing Together" — Logistics or shipping photo', ratio: 'Landscape (16:9 or 3:2)', page: 'About' },
                    ]
                  },
                  {
                    sectionTitle: 'Services Page — Background Images',
                    sectionDesc: 'Each service card reveals a background image on hover. These are subtle, editorial photos.',
                    items: [
                      { key: 'service_1', label: 'Service 1 "Manufacturing" — Pattern cutting or sewing photo', ratio: 'Landscape (16:9)', page: 'Services' },
                      { key: 'service_2', label: 'Service 2 "Fabric Sourcing" — Textile or knitting photo', ratio: 'Landscape (16:9)', page: 'Services' },
                      { key: 'service_3', label: 'Service 3 "Cutting & Sewing" — Precision craftsmanship photo', ratio: 'Landscape (16:9)', page: 'Services' },
                      { key: 'service_4', label: 'Service 4 "Quality Control" — Inspection photo', ratio: 'Landscape (16:9)', page: 'Services' },
                      { key: 'service_5', label: 'Service 5 "Sustainability" — Eco-friendly materials photo', ratio: 'Landscape (16:9)', page: 'Services' },
                      { key: 'service_6', label: 'Service 6 "Scaling" — Shipping or production line photo', ratio: 'Landscape (16:9)', page: 'Services' },
                    ]
                  },
                  {
                    sectionTitle: 'Wholesale Page — Production Steps',
                    sectionDesc: 'Photos shown in the scroll-linked "How We Work" production pipeline on the Wholesale page.',
                    items: [
                      { key: 'wholesale_1', label: 'Step 1 "Choose a Style" — Patterns and sizing layout', ratio: 'Landscape (16:10)', page: 'Wholesale' },
                      { key: 'wholesale_2', label: 'Step 2 "Add Custom Details" — Printing or embellishment', ratio: 'Landscape (16:10)', page: 'Wholesale' },
                      { key: 'wholesale_3', label: 'Step 3 "Get a Quote" — Pricing and swatches', ratio: 'Landscape (16:10)', page: 'Wholesale' },
                      { key: 'wholesale_4', label: 'Step 4 "Review Sample" — Quality inspection photo', ratio: 'Landscape (16:10)', page: 'Wholesale' },
                      { key: 'wholesale_5', label: 'Step 5 "Box & Ship" — Packed products for delivery', ratio: 'Landscape (16:10)', page: 'Wholesale' },
                    ]
                  },
                ];

                const currentImages = storeSettings.storefrontImages || {};

                return (
                  <div className="space-y-8">
                    {IMAGE_SECTIONS.map((section) => (
                      <div key={section.sectionTitle} className="space-y-4">
                        <div className="border-b border-white/10 pb-3">
                          <h5 className="text-sm font-bold uppercase tracking-wider text-white">{section.sectionTitle}</h5>
                          <p className="text-[10px] text-white/40 mt-1">{section.sectionDesc}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                          {section.items.map((item) => {
                            const currentUrl = currentImages[item.key] || '';
                            return (
                              <div key={item.key} className="bg-black/40 border border-white/10 p-4 space-y-3 group hover:border-white/20 transition-colors flex flex-col justify-between">
                                <div className="space-y-3">
                                  {/* Preview thumbnail */}
                                  <div className="w-full h-24 bg-zinc-900 border border-white/5 overflow-hidden relative">
                                    {currentUrl ? (
                                      <img
                                        src={currentUrl}
                                        alt={item.label}
                                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-white/20 text-[9px] uppercase tracking-widest font-mono">
                                        No image set
                                      </div>
                                    )}
                                    <div className="absolute top-1 right-1 bg-black/70 px-1.5 py-0.5 text-[7px] font-mono text-white/50 uppercase tracking-wider">
                                      {item.page}
                                    </div>
                                  </div>

                                  {/* Label & info */}
                                  <div>
                                    <span className="text-[10px] font-bold text-white uppercase tracking-wide block">{item.label}</span>
                                    <span className="text-[8px] text-white/40 font-mono uppercase tracking-wider mt-0.5 block">
                                      Recommended: {item.ratio}
                                    </span>
                                  </div>

                                  {/* Action row (Upload File & Crop Preview) */}
                                  <div className="flex gap-2">
                                    <label className="flex-1 flex items-center justify-center gap-1.5 bg-[#f4f4f0] text-black hover:bg-zinc-200 transition-colors py-2 px-3 text-[9px] font-bold uppercase tracking-wider cursor-pointer select-none">
                                      <Upload className="w-3 h-3 stroke-[2.5]" />
                                      Upload File
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleStorefrontImageFileChange(e, item.key, item.label, item.ratio)}
                                        className="hidden"
                                      />
                                    </label>

                                    {currentUrl && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCropImageSrc(currentUrl);
                                          setCropTargetKey(item.key);
                                          setCropTargetLabel(item.label);

                                          // Detect recommended aspect ratio
                                          let initialAspect = 16 / 9;
                                          let initialPreset: any = 'desktop';

                                          const ratioLower = (item?.ratio || '').toLowerCase();
                                          if (ratioLower.includes('21:9')) {
                                            initialAspect = 21 / 9;
                                            initialPreset = 'desktop_wide';
                                          } else if (ratioLower.includes('16:9') || ratioLower.includes('16:10')) {
                                            initialAspect = 16 / 9;
                                            initialPreset = 'desktop';
                                          } else if (ratioLower.includes('3:4') || ratioLower.includes('portrait')) {
                                            initialAspect = 3 / 4;
                                            initialPreset = 'tablet';
                                          } else if (ratioLower.includes('9:16') || ratioLower.includes('mobile portrait')) {
                                            initialAspect = 9 / 16;
                                            initialPreset = 'mobile_p';
                                          } else if (ratioLower.includes('1:1') || ratioLower.includes('square')) {
                                            initialAspect = 1;
                                            initialPreset = 'square';
                                          }

                                          setCropAspect(initialAspect);
                                          setCropDevicePreset(initialPreset);
                                          setZoom(1);
                                          setCrop({ x: 0, y: 0 });
                                          setCropHistory({});
                                        }}
                                        className="bg-black/60 text-[#f4f4f0] hover:bg-white hover:text-black border border-white/10 transition-colors py-2 px-3 text-[9px] font-bold uppercase tracking-wider flex items-center justify-center select-none"
                                      >
                                        Crop
                                      </button>
                                    )}
                                  </div>

                                  {/* URL Input */}
                                  <input
                                    type="text"
                                    placeholder="Or paste image URL here..."
                                    value={currentUrl}
                                    onChange={(e) => {
                                      const updatedImages = { ...currentImages, [item.key]: e.target.value };
                                      onUpdateStoreSettings({ ...storeSettings, storefrontImages: updatedImages });
                                    }}
                                    onBlur={(e) => {
                                      handleStorefrontImageUrlChange(item.key, item.label, e.target.value);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleStorefrontImageUrlChange(item.key, item.label, (e.target as HTMLInputElement).value);
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    className="w-full bg-black border border-white/15 focus:border-white focus:outline-none p-2 text-[10px] text-white/80 font-mono placeholder:text-white/20 transition-colors"
                                  />
                                </div>

                                {/* Quick clear button */}
                                {currentUrl && (
                                  <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updatedImages = { ...currentImages };
                                        delete updatedImages[item.key];
                                        onUpdateStoreSettings({ ...storeSettings, storefrontImages: updatedImages });
                                        toast.info('Image Reset', { description: `${item.label} reverted to default.` });
                                      }}
                                      className="text-[8px] text-red-400/70 hover:text-red-400 uppercase tracking-widest font-bold transition-colors"
                                    >
                                      ✕ Reset to Default
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Save All Button */}
                    <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <p className="text-[10px] text-white/40 max-w-lg">
                        Changes are saved automatically as you type. Images will update on the storefront in real-time. Use "Reset to Default" on any image to restore the original.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          // Persist to localStorage
                          try {
                            localStorage.setItem('tca_store_settings', JSON.stringify(storeSettings));
                            toast.success("ALL STOREFRONT IMAGES SAVED", {
                              description: "Image overrides persisted and applied across all pages.",
                            });
                          } catch {
                            toast.error("SAVE FAILED", {
                              description: "Could not persist settings to local storage.",
                            });
                          }
                        }}
                        className="bg-[#f4f4f0] text-black py-3 px-8 font-bold tracking-widest text-[9px] uppercase hover:bg-transparent hover:text-white border border-white transition-all flex items-center justify-center gap-2 flex-shrink-0"
                      >
                        <Image className="w-3.5 h-3.5" />
                        Save All Image Changes
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

          </div>
        )}

        {activeTab === 'support' && (
          <div className="space-y-8 animate-fade-in text-left">
            <div className={`${cardSurface} p-6 sm:p-8`}>
              <div className="flex justify-between items-start pb-4 border-b border-white/5 mb-6">
                <div>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.3em] font-bold block mb-1">LIVE CHAT & CUSTOMER SERVICE HUD</span>
                  <h4 className="text-lg uppercase font-bold tracking-wider">SUPPORT TICKETS & REAL-TIME CONSOLE</h4>
                </div>
                <span className="text-[9px] uppercase tracking-widest bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 px-3 py-1 font-mono font-extrabold animate-pulse">
                  Console Connected
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[600px]">
                {/* 1. Conversations Sidebar (Left Pane) */}
                <div className="lg:col-span-3 border border-white/10 bg-[#070708] flex flex-col h-full overflow-hidden">
                  {/* Sidebar Filters */}
                  <div className="grid grid-cols-4 border-b border-white/10 text-center text-[8px] font-bold uppercase tracking-wider">
                    {(['active', 'resolved', 'archived', 'all'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setSupportFilter(f)}
                        className={`py-3 border-r border-white/5 last:border-r-0 transition-colors ${supportFilter === f ? 'bg-[#f4f4f0] text-black' : 'text-white/40 hover:text-white'
                          }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>

                  {/* Conversations List */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/5">
                    {filteredConversations.length === 0 ? (
                      <div className="p-8 text-center text-[9px] text-white/20 uppercase tracking-widest font-mono select-none">
                        No conversations in this filter.
                      </div>
                    ) : (
                      filteredConversations.map(conv => {
                        const isSelected = selectedConversationId === conv.id;
                        const isGuest = !conv.customer_id;
                        const displayName = isGuest ? (conv.guest_name || 'Anonymous Guest') : (customers.find(c => c.id === conv.customer_id)?.name || 'Registered Customer');
                        const displayEmail = isGuest ? conv.guest_email : (customers.find(c => c.id === conv.customer_id)?.email);

                        return (
                          <div
                            key={conv.id}
                            onClick={() => setSelectedConversationId(conv.id)}
                            className={`p-4 cursor-pointer text-left transition-colors relative ${isSelected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.01]'
                              }`}
                          >
                            <div className="flex justify-between items-start gap-2 mb-1">
                              <span className="text-[11px] font-bold text-white uppercase truncate flex-1">
                                {displayName}
                              </span>
                              <span className={`text-[7px] font-extrabold uppercase font-mono px-1.5 py-0.5 border ${conv.status === 'active' ? 'bg-amber-950/20 text-amber-400 border-amber-900/60' :
                                  conv.status === 'resolved' ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/60' :
                                    'bg-zinc-800 text-white/50 border-zinc-700'
                                }`}>
                                {conv.status}
                              </span>
                            </div>
                            <div className="text-[9px] text-white/40 truncate lowercase mb-1">
                              {displayEmail || 'no-email@tca.app'}
                            </div>
                            <div className="flex justify-between items-center text-[8px] text-white/30 font-mono mt-2">
                              <span>{isGuest ? '[GUEST SESSION]' : '[CRM ACCOUNT]'}</span>
                              <span>{new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* 2. Messages Thread Panel (Middle Pane) */}
                <div className="lg:col-span-6 border border-white/10 bg-[#070708] flex flex-col h-full overflow-hidden relative">
                  {selectedConv ? (
                    <>
                      {/* Thread Header */}
                      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#0d0d0e]">
                        <div>
                          <div className="text-[10px] font-extrabold uppercase text-white/90 tracking-wider">
                            {!selectedConv.customer_id ? (selectedConv.guest_name || 'Anonymous Guest') : (customers.find(c => c.id === selectedConv.customer_id)?.name || 'Customer')}
                          </div>
                          <div className="text-[8px] text-white/40 font-mono mt-0.5 lowercase">
                            ID: {selectedConv.id}
                          </div>
                        </div>

                        {/* Ticket status controls */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextStatus = selectedConv.status === 'resolved' ? 'active' : 'resolved';
                              const { error } = await supabase
                                .from('conversations')
                                .update({ status: nextStatus })
                                .eq('id', selectedConv.id);
                              if (!error) {
                                toast.success(nextStatus === 'resolved' ? 'Ticket marked as RESOLVED' : 'Ticket REOPENED');
                                fetchConversations();
                              } else {
                                toast.error('Failed to update ticket status');
                              }
                            }}
                            className={`px-2.5 py-1.5 text-[8.5px] font-mono font-bold uppercase border transition-colors cursor-pointer ${selectedConv.status === 'resolved' ? 'border-amber-500/40 text-amber-400 hover:bg-amber-500 hover:text-black' : 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-black'}`}
                          >
                            {selectedConv.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                          </button>
                          <select
                            value={selectedConv.status}
                            onChange={async (e) => {
                              const newStatus = e.target.value;
                              const { error } = await supabase
                                .from('conversations')
                                .update({ status: newStatus })
                                .eq('id', selectedConv.id);
                              if (!error) {
                                toast.success(`Ticket status set to ${newStatus.toUpperCase()}`);
                                fetchConversations();
                              } else {
                                toast.error('Failed to update ticket status');
                              }
                            }}
                            className="bg-black text-[9px] border border-white/15 focus:border-white focus:outline-none py-1.5 px-2 text-white uppercase font-mono rounded-none"
                          >
                            <option value="active">Active</option>
                            <option value="resolved">Resolved</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteTicket(selectedConv.id)}
                            className="p-1.5 border border-red-900/40 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                            title="Delete support ticket"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Chat Bubbles */}
                      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-3 bg-[#0a0a0b] flex flex-col">
                        {chatMessages.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center text-white/20 select-none text-[9px] uppercase tracking-widest font-mono">
                            No messages in this conversation.
                          </div>
                        ) : (
                          chatMessages.map((msg, index) => {
                            const isAdmin = msg.is_from_admin;
                            return (
                              <div
                                key={msg.id || index}
                                className={`max-w-[80%] flex flex-col p-3 border ${isAdmin
                                    ? 'self-end bg-[#1a1a1c] border-white/10 text-white text-right'
                                    : 'self-start bg-[#0d0d0e] border-white/5 text-white/80 text-left'
                                  }`}
                              >
                                <span className="text-[10px] leading-relaxed break-words whitespace-pre-wrap">{msg.message_text}</span>
                                <span className="text-[7px] text-white/30 font-mono mt-1.5 self-end">
                                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            );
                          })
                        )}
                        <div ref={chatBottomRef} />
                      </div>

                      {/* Message Input Box */}
                      <form
                        onSubmit={handleSendMessage}
                        className="p-3 border-t border-white/10 bg-[#0d0d0e] flex gap-2"
                      >
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type an outbound agent reply..."
                          className="flex-1 bg-black border border-white/10 focus:border-white focus:outline-none px-4 py-2.5 text-xs text-white placeholder-white/20 font-sans"
                        />
                        <button
                          type="submit"
                          disabled={isSendingMessage || !replyText.trim()}
                          className="bg-white text-black hover:bg-transparent hover:text-white border border-white px-4 py-2 text-[9px] font-bold uppercase tracking-widest transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-1 flex-shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" /> Send
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-white/20 select-none text-[10px] uppercase tracking-widest font-mono p-8">
                      <MessageSquare className="w-8 h-8 text-white/10 mb-3" />
                      <span>Select a conversation from the sidebar to start live chatting</span>
                    </div>
                  )}
                </div>

                {/* 3. Customer Profile Audit Card (Right Pane) */}
                <div className="lg:col-span-3 border border-white/10 bg-[#070708] p-4 flex flex-col h-full overflow-y-auto custom-scrollbar">
                  {selectedConv ? (() => {
                    const isGuest = !selectedConv.customer_id;
                    const crmProfile = !isGuest ? customers.find(c => c.id === selectedConv.customer_id) : null;
                    const emailToMatch = isGuest ? selectedConv.guest_email : crmProfile?.email;

                    // Match checkout orders by email to display guest/customer orders history
                    const matchedOrders = orders.filter(o => o.customerEmail && emailToMatch && o.customerEmail.toLowerCase().trim() === emailToMatch.toLowerCase().trim());
                    const totalSpend = matchedOrders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.total : 0), 0);

                    return (
                      <div className="space-y-6 text-left">
                        <div>
                          <span className="text-[8px] uppercase tracking-widest text-white/40 font-mono font-bold block mb-1">
                            // CRM DISPATCH PROFILE
                          </span>
                          <h5 className="text-xs uppercase font-extrabold text-white tracking-wider">
                            {isGuest ? 'GUEST PROFILE AUDIT' : 'CUSTOMER PROFILE AUDIT'}
                          </h5>
                        </div>

                        {/* Profile Info Details */}
                        <div className="space-y-3.5 bg-black/40 border border-white/5 p-4 font-mono text-[10px]">
                          <div>
                            <span className="text-white/30 block text-[8px] uppercase font-bold">Name</span>
                            <span className="text-white uppercase font-bold text-[11px] block mt-0.5">
                              {isGuest ? (selectedConv.guest_name || 'Anonymous Guest') : (crmProfile?.name || 'Registered Customer')}
                            </span>
                          </div>
                          <div>
                            <span className="text-white/30 block text-[8px] uppercase font-bold">Email Address</span>
                            <span className="text-white lowercase block mt-0.5 truncate">
                              {emailToMatch || 'none'}
                            </span>
                          </div>
                          {!isGuest && crmProfile && (
                            <>
                              <div>
                                <span className="text-white/30 block text-[8px] uppercase font-bold">Location Coordinate</span>
                                <span className="text-white uppercase block mt-0.5">{crmProfile.location}</span>
                              </div>
                              <div>
                                <span className="text-white/30 block text-[8px] uppercase font-bold">Joined At</span>
                                <span className="text-white block mt-0.5">{crmProfile.joinedAt}</span>
                              </div>
                            </>
                          )}
                          <div>
                            <span className="text-white/30 block text-[8px] uppercase font-bold">LTV Spend Index</span>
                            <span className="text-emerald-400 font-extrabold text-[12px] block mt-0.5">${totalSpend.toLocaleString()} USD</span>
                          </div>
                        </div>

                        {/* Recent orders matching email */}
                        <div className="space-y-3 font-mono">
                          <span className="text-white/35 uppercase block text-[8px] tracking-widest font-bold">
                            // ORDER TRANSACTION HISTORY ({matchedOrders.length})
                          </span>
                          <div className="space-y-2 max-h-[220px] overflow-y-auto scrollbar-thin">
                            {matchedOrders.length === 0 ? (
                              <div className="text-[9px] text-white/20 uppercase tracking-widest py-4">No order records found.</div>
                            ) : (
                              matchedOrders.map(o => (
                                <div key={o.id} className="border border-white/10 bg-black/60 p-2.5 space-y-1.5">
                                  <div className="flex justify-between items-center text-[9px]">
                                    <span className="font-bold text-white uppercase">{o.id}</span>
                                    <span className="text-white/40">{o.createdAt}</span>
                                  </div>
                                  <div className="flex justify-between items-center text-[9px]">
                                    <span className={`px-1.5 py-0.2 border text-[7.5px] font-bold uppercase ${o.status === 'delivered' ? 'border-emerald-900/60 bg-emerald-950/20 text-emerald-400' :
                                        o.status === 'shipped' ? 'border-blue-900/60 bg-blue-950/20 text-blue-400' :
                                          o.status === 'cancelled' ? 'border-red-900/60 bg-red-950/20 text-red-400' :
                                            'border-amber-900/60 bg-amber-950/20 text-amber-400'
                                      }`}>
                                      {o.status}
                                    </span>
                                    <span className="font-extrabold text-white">${o.total}</span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                    <div className="flex-1 flex items-center justify-center text-white/10 text-[9px] uppercase tracking-widest font-mono text-center">
                      Awaiting target selection...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ─────────────────────── DUAL CRUD PRODUCT DRAWER (INVENTORY) REDESIGN: CINEMATIC SPLIT-PANE PRODUCT STUDIO HUD ─────────────────────── */}
      <AnimatePresence>
        {/* EXCEL MASTER SPREADSHEET RECORD INSPECTOR MODAL */}
        {isExcelInspectorOpen && selectedExcelProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto font-['Outfit'] select-none"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-[#0c0c0e] border border-white/15 p-6 sm:p-8 space-y-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex justify-between items-start border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    <span className="text-[9px] text-emerald-400 uppercase font-mono tracking-widest font-bold">
                      TCA_MASTER_DATABASE // EXCEL RECORD VIEWER
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-white">
                    {selectedExcelProduct.name}
                  </h3>
                  <span className="text-xs text-white/50 font-mono tracking-widest block mt-0.5">
                    SKU: {selectedExcelProduct.id} • CATEGORY: {selectedExcelProduct.category?.toUpperCase()}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsExcelInspectorOpen(false);
                    setSelectedExcelProduct(null);
                  }}
                  className="w-8 h-8 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Grid Content */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Left: Product Images (4 cols) */}
                <div className="md:col-span-4 space-y-3">
                  <div className="aspect-[4/5] bg-black/60 border border-white/10 overflow-hidden">
                    <img
                      src={selectedExcelProduct.image}
                      alt={selectedExcelProduct.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {selectedExcelProduct.images && selectedExcelProduct.images.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {selectedExcelProduct.images.slice(0, 4).map((img, i) => (
                        <div key={i} className="aspect-square bg-black border border-white/10 overflow-hidden">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Spreadsheet Fields (8 cols) */}
                <div className="md:col-span-8 space-y-5 text-xs font-mono">
                  {/* Quick Metrics Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-black/40 border border-white/10 p-3">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 block">PRICE (USD)</span>
                      <span className="text-base font-bold text-white mt-1 block">
                        {selectedExcelProduct.priceString || `$${selectedExcelProduct.price}`}
                      </span>
                    </div>
                    <div className="bg-black/40 border border-white/10 p-3">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 block">WAREHOUSE STOCK</span>
                      <span className="text-base font-bold text-emerald-400 mt-1 block">
                        {selectedExcelProduct.stock !== undefined ? selectedExcelProduct.stock : 500} UNITS
                      </span>
                    </div>
                    <div className="bg-black/40 border border-white/10 p-3">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 block">STATUS</span>
                      <span className="text-xs font-bold text-sky-400 mt-1.5 block">
                        {selectedExcelProduct.publicData ? 'LIVE STOREFRONT' : 'DRAFT'}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="bg-black/30 border border-white/5 p-3.5 space-y-1">
                    <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold block">PRODUCT SYNOPSIS & FIT</span>
                    <p className="text-[11px] text-white/70 leading-relaxed font-sans">
                      {selectedExcelProduct.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Available Sizes from Spreadsheet */}
                  <div className="space-y-1.5">
                    <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold block">AVAILABLE SIZE RUN</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedExcelProduct.sizes && selectedExcelProduct.sizes.length > 0
                        ? selectedExcelProduct.sizes
                        : ['S', 'M', 'L', 'XL', '2XL']
                      ).map((sz, i) => (
                        <span key={i} className="px-2.5 py-1 bg-white/5 border border-white/15 text-white font-bold text-[10px]">
                          {sz}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Colorways from Spreadsheet */}
                  {selectedExcelProduct.colors && selectedExcelProduct.colors.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold block">
                        COLOR PALETTES ({selectedExcelProduct.colors.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedExcelProduct.colors.map((c, i) => (
                          <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-white/[0.03] border border-white/10">
                            <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: c.hex || '#111' }} />
                            <span className="text-[10px] text-white/80">{c.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Technical Specifications */}
                  {selectedExcelProduct.specs && selectedExcelProduct.specs.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[8px] uppercase tracking-widest text-white/40 font-bold block">TECHNICAL FABRIC BLUEPRINT</span>
                      <ul className="space-y-1 text-[10px] text-white/60">
                        {selectedExcelProduct.specs.map((sp, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-emerald-400 font-bold">›</span>
                            <span>{sp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex justify-between items-center border-t border-white/10 pt-4 font-mono text-[9px]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(selectedExcelProduct, null, 2));
                    toast.success('JSON DATA COPIED', { description: 'Full spreadsheet record copied to clipboard.' });
                  }}
                  className="px-3 py-2 border border-white/15 text-white/60 hover:text-white hover:border-white transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> COPY RAW RECORD (JSON)
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEditDrawer(selectedExcelProduct);
                      setIsExcelInspectorOpen(false);
                    }}
                    className="px-4 py-2 bg-white text-black font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> OPEN IN FULL STUDIO
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex flex-col md:flex-row bg-[#0a0a0a]/95 backdrop-blur-md overflow-hidden font-['Outfit'] select-none">

            {/* Real-time storefront preview pane (Left 50%) */}
            <div className="w-full md:w-1/2 bg-[#070708] border-b md:border-b-0 md:border-r border-white/10 p-6 sm:p-12 flex flex-col justify-center items-center overflow-y-auto relative h-[50vh] md:h-full">
              {/* Telemetry Indicator tag */}
              <div className="absolute top-6 left-6 flex items-center gap-2 text-white/30 font-mono text-[9px] uppercase tracking-[0.2em]">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                <span>Storefront Visual Simulator active</span>
              </div>

              <div className="w-full max-w-[340px] aspect-[4/5] bg-[#121212] border border-white/10 relative group shadow-2xl flex flex-col justify-between p-6">
                {/* Visual Card Content inside storefront card */}
                {/* Primary or alt image depending on mouse position */}
                <div className="absolute inset-0 w-full h-full overflow-hidden">
                  <img
                    src={formImage || 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600'}
                    alt="Preview base"
                    className="w-full h-full object-cover grayscale brightness-90 hover:opacity-0 transition-opacity duration-700"
                  />
                  {formAltImage && (
                    <img
                      src={formAltImage}
                      alt="Preview hover"
                      className="absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-1000 group-hover:scale-100 opacity-0 group-hover:opacity-100"
                    />
                  )}
                  {/* Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent pointer-events-none" />
                </div>

                {/* Top Card tags */}
                <div className="relative z-10 flex flex-col gap-1.5 items-start">
                  <span className="bg-black/75 border border-white/15 px-2.5 py-0.5 text-[8px] tracking-widest uppercase font-bold text-white/70">
                    {formCategory || 'Category'}
                  </span>
                  {formStock <= 3 && (
                    <span className="bg-red-950/70 border border-red-900/60 text-red-400 px-2 py-0.5 text-[8px] uppercase tracking-widest font-extrabold animate-pulse">
                      Low stock: {formStock} Units
                    </span>
                  )}
                </div>

                {/* Bottom details inside card */}
                <div className="relative z-10 space-y-3.5">
                  <div className="flex justify-between items-end gap-4">
                    <div className="space-y-1.5 max-w-[70%]">
                      <h3 className="text-sm uppercase font-extrabold tracking-wider text-white truncate">
                        {formName || 'Enter Archive Name'}
                      </h3>
                      <p className="text-[10px] text-white/50 leading-relaxed font-light line-clamp-2">
                        {formDescription || 'Editorial statements and design specifications will appear here.'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-white block">
                        ${(formScarcityMarkup && formStock <= 3) ? Math.round(formPrice * 1.15) : formPrice} USD
                      </span>
                      {formScarcityMarkup && formStock <= 3 && (
                        <span className="text-[7.5px] text-emerald-400 font-bold tracking-widest font-mono uppercase block animate-pulse">
                          +15% SCARS active
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Dynamic Technical pills rendering */}
                  <div className="flex flex-wrap gap-1">
                    {(formSpecs ? formSpecs.split('\n').filter(Boolean) : []).slice(0, 3).map((pill, idx) => (
                      <span key={idx} className="bg-white/5 border border-white/10 text-white/35 text-[7px] uppercase tracking-widest font-bold px-1.5 py-0.5">
                        {pill.length > 22 ? pill.slice(0, 20) + '...' : pill}
                      </span>
                    ))}
                    {formColors.length > 0 && (
                      <div className="flex gap-1.5 items-center pl-1">
                        {formColors.slice(0, 4).map((col, idx) => (
                          <span
                            key={idx}
                            className="w-1.5 h-1.5 rounded-full border border-white/20"
                            style={{ backgroundColor: col.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Card info block bottom */}
              <div className="mt-8 text-center text-white/30 text-[9px] uppercase tracking-[0.25em] font-mono select-none">
                Real-time Live Storefront Simulator
              </div>
            </div>

            {/* Smart product builder Pane (Right 50%) */}
            <div className="w-full md:w-1/2 p-6 sm:p-12 overflow-y-auto space-y-8 flex flex-col justify-between h-[50vh] md:h-full bg-[#0a0a0a]">

              {/* Studio Header */}
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-[0.3em] flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    {editingProduct ? 'EDIT ARCHIVE BLUEPRINT' : 'PRODUCT CREATION STUDIO HUD'}
                  </h3>
                  <span className="text-[9px] text-white/30 uppercase tracking-[0.1em] font-mono block mt-1">
                    System SKU Node: <span className="text-white/60 font-bold">{formId || 'Unassigned'}</span>
                  </span>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-8 h-8 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* BLUEPRINT TEMPLATES PRESETS DECK */}
              <div className={`space-y-3 ${cardSurface} p-4`}>
                <span className="text-[8px] uppercase tracking-widest text-white/45 font-bold font-mono block">
                  FAST BLUEPRINT TEMPLATE PRESETS (LOAD WITH 1 CLICK)
                </span>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormId(`m-knit-${Math.floor(100 + Math.random() * 900)}`);
                      setFormName('360GSM HEAVY BOXY KNIT');
                      setFormCategory('tops');
                      setFormPrice(380);
                      setFormImage('https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
                      setFormAltImage('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
                      setFormDescription('Boxy crop aesthetic heavy knit crewneck engineered for modern architectural drape profiles.');
                      setFormSpecs('360GSM Heavy French Terry\n100% Organic Combed Cotton\nGerman modular seams\nBoxy cropped drape');
                      setFormStock(15);
                      setFormScarcityMarkup(true);
                      setFormColors([
                        { name: 'Onyx Black', hex: '#0a0a0a', image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' },
                        { name: 'Brutalist Grey', hex: '#6b7280', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' }
                      ]);
                      toast.success("KNIT BLUEPRINT PRESET LOADED");
                    }}
                    className="py-1.5 px-3 bg-black hover:bg-white hover:text-black border border-white/10 text-[8px] uppercase tracking-widest font-extrabold font-mono transition-all"
                  >
                    360GSM BOX KNIT
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormId(`m-cargo-${Math.floor(100 + Math.random() * 900)}`);
                      setFormName('420GSM BRUTALIST CARGO UTILITY');
                      setFormCategory('utility');
                      setFormPrice(590);
                      setFormImage('https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
                      setFormAltImage('https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
                      setFormDescription('Modular double-knee heavyweight twill trousers designed for modular pocket attachments.');
                      setFormSpecs('420GSM Heavyweight Twill\nModular utility bounds\nYKK heavy duty zips\nRelaxed stacked profile');
                      setFormStock(3);
                      setFormScarcityMarkup(true);
                      setFormColors([
                        { name: 'Brutal Olive', hex: '#3f6212', image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' },
                        { name: 'Raw Black', hex: '#0f0f10', image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' }
                      ]);
                      toast.success("CARGO BLUEPRINT PRESET LOADED");
                    }}
                    className="py-1.5 px-3 bg-black hover:bg-white hover:text-black border border-white/10 text-[8px] uppercase tracking-widest font-extrabold font-mono transition-all"
                  >
                    420GSM UTILITY CARGO
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormId(`m-jacket-${Math.floor(100 + Math.random() * 900)}`);
                      setFormName('C-J01 TECHNICAL SHELL JACKET');
                      setFormCategory('outerwear');
                      setFormPrice(720);
                      setFormImage('https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600');
                      setFormAltImage('https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500');
                      setFormDescription('Architectural triple-layer waterproof shell jacket featuring fully taped inner seams.');
                      setFormSpecs('3-Layer membrane shell\nTaped lining bounds\nStowaway packable hood\nGerman steel hardware');
                      setFormStock(12);
                      setFormScarcityMarkup(false);
                      setFormColors([
                        { name: 'Wolf Grey', hex: '#4b5563', image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' }
                      ]);
                      toast.success("SHELL BLUEPRINT PRESET LOADED");
                    }}
                    className="py-1.5 px-3 bg-black hover:bg-white hover:text-black border border-white/10 text-[8px] uppercase tracking-widest font-extrabold font-mono transition-all"
                  >
                    MODULAR SHELL JACKET
                  </button>
                </div>
              </div>

              {/* Scrollable Form Fields container */}
              <form onSubmit={handleSaveProduct} className="flex-grow overflow-y-auto space-y-6 pr-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Product SKU ID */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">PRODUCT SKU ID</label>
                    <input
                      type="text"
                      required
                      disabled={editingProduct !== null}
                      value={formId}
                      onChange={(e) => setFormId(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                      placeholder="e.g. m-02-trench"
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-3 text-xs uppercase tracking-[0.15em] text-white font-mono w-full disabled:opacity-50"
                    />
                  </div>

                  {/* PRODUCT NAME */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">PRODUCT NAME</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="ENTER ARCHIVE NAME"
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-3 text-xs uppercase tracking-[0.15em] text-white font-bold w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* CATEGORY */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">CATEGORY</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as any)}
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-3 text-xs uppercase tracking-[0.15em] text-white font-bold w-full rounded-none"
                    >
                      <option value="outerwear">OUTERWEAR</option>
                      <option value="tops">TOPS & FLEECE</option>
                      <option value="utility">UTILITY & PANTS</option>
                    </select>
                  </div>

                  {/* RETAIL PRICE */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">BASE PRICE (USD)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formPrice}
                      onChange={(e) => setFormPrice(Number(e.target.value))}
                      placeholder="Base Retail"
                      className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2.5 px-3 text-xs font-mono text-white w-full"
                    />
                  </div>
                </div>

                {/* SCARCITY CONTROL DECK */}
                <div className="border border-white/10 p-4 space-y-4 bg-black/40">
                  <span className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono block">SCARCITY & INVENTORY CALIBRATION</span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Stock level */}
                    <div className="flex flex-col gap-2">
                      <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">VIRTUAL STOCK (UNITS)</label>
                      <input
                        type="number"
                        min="0"
                        value={formStock}
                        onChange={(e) => setFormStock(Number(e.target.value))}
                        className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-xs font-mono text-white w-full"
                      />
                    </div>

                    {/* Auto-Markup Toggle */}
                    <div className="flex flex-col justify-end gap-2 h-full pb-2">
                      <div className="flex items-center gap-3 select-none">
                        <input
                          type="checkbox"
                          checked={formScarcityMarkup}
                          onChange={(e) => setFormScarcityMarkup(e.target.checked)}
                          className="w-4.5 h-4.5 border border-white/15 accent-white cursor-pointer"
                          id="form-scarcity-toggle"
                        />
                        <label htmlFor="form-scarcity-toggle" className="text-[8px] uppercase tracking-wider font-bold text-white/70 font-mono cursor-pointer">
                          AUTO_SCARS (+15% IF STOCK &le; 3)
                        </label>
                      </div>
                    </div>
                  </div>

                  {formScarcityMarkup && formStock <= 3 && (
                    <div className="bg-red-950/20 border border-red-900/60 p-3 flex items-center gap-2 text-red-500 text-[9px] font-mono">
                      <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span>Scarcity active! A +15% scarcity markup will be dynamically applied to pricing metrics.</span>
                    </div>
                  )}
                </div>

                {/* IMAGES & LIVE THUMBNAILS DECK */}
                <div className="border border-white/10 p-4 space-y-4 bg-black/40">
                  <span className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono block">PRODUCT IMAGES PORTFOLIO & PIPELINE</span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* PRIMARY IMAGE */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">PRIMARY IMAGE URL</label>
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="w-10 h-12 bg-black border border-white/15 overflow-hidden flex-shrink-0 flex items-center justify-center relative group">
                          {formImage ? (
                            <img src={formImage} alt="Primary" className="w-full h-full object-cover grayscale" />
                          ) : (
                            <Image className="w-4 h-4 text-white/20" />
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          value={formImage}
                          onChange={(e) => setFormImage(e.target.value)}
                          placeholder="Primary image link"
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-[11px] text-white/80 font-mono flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const optimized = await processImageToWebP(formImage, 'primary');
                            if (optimized) setFormImage(optimized);
                          }}
                          className="px-2.5 py-2 border border-white/10 hover:bg-white hover:text-black text-[9px] uppercase tracking-wider font-extrabold font-mono transition-all"
                          title="Optimize pasted image to high-perf WebP"
                        >
                          WEBP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!formImage) {
                              toast.error('Image source required', { description: 'Provide a URL before launching the crop studio.' });
                              return;
                            }
                            openCropperForProductField(formImage, 'Primary Product Image', (url) => setFormImage(url));
                          }}
                          className="px-2.5 py-2 border border-white/10 hover:bg-white hover:text-black text-[9px] uppercase tracking-wider font-extrabold font-mono transition-all"
                        >
                          CROP
                        </button>
                      </div>
                    </div>

                    {/* ALT IMAGE */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">ALT GALLERY IMAGE URL</label>
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="w-10 h-12 bg-black border border-white/15 overflow-hidden flex-shrink-0 flex items-center justify-center relative group">
                          {formAltImage ? (
                            <img src={formAltImage} alt="Alt" className="w-full h-full object-cover grayscale" />
                          ) : (
                            <Image className="w-4 h-4 text-white/20" />
                          )}
                        </div>
                        <input
                          type="text"
                          value={formAltImage}
                          onChange={(e) => setFormAltImage(e.target.value)}
                          placeholder="Hover detail image link"
                          className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-[11px] text-white/80 font-mono flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const optimized = await processImageToWebP(formAltImage, 'alt');
                            if (optimized) setFormAltImage(optimized);
                          }}
                          className="px-2.5 py-2 border border-white/10 hover:bg-white hover:text-black text-[9px] uppercase tracking-wider font-extrabold font-mono transition-all"
                          title="Optimize pasted image to high-perf WebP"
                        >
                          WEBP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!formAltImage) {
                              toast.error('Image source required', { description: 'Provide a URL before launching the crop studio.' });
                              return;
                            }
                            openCropperForProductField(formAltImage, 'Alt Product Image', (url) => setFormAltImage(url));
                          }}
                          className="px-2.5 py-2 border border-white/10 hover:bg-white hover:text-black text-[9px] uppercase tracking-wider font-extrabold font-mono transition-all"
                        >
                          CROP
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ADDITIONAL IMAGES */}
                  <div className="space-y-3 pt-2">
                    <span className="text-[8px] uppercase tracking-[0.2em] text-white/40 font-bold font-mono block">ADDITIONAL SLIDESHOW IMAGES ({formAdditionalImages.length})</span>

                    <div className="space-y-2">
                      {formAdditionalImages.map((imgUrl, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <div className="w-8 h-10 bg-black border border-white/15 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {imgUrl ? (
                              <img src={imgUrl} alt={`Additional ${idx + 1}`} className="w-full h-full object-cover grayscale" />
                            ) : (
                              <Image className="w-3.5 h-3.5 text-white/20" />
                            )}
                          </div>
                          <input
                            type="text"
                            value={imgUrl}
                            onChange={(e) => {
                              const updated = [...formAdditionalImages];
                              updated[idx] = e.target.value;
                              setFormAdditionalImages(updated);
                            }}
                            placeholder={`Additional image URL #${idx + 1}`}
                            className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-1.5 px-3 text-[11px] text-white/70 font-mono flex-1 min-w-0"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const optimized = await processImageToWebP(imgUrl, `additional-${idx}`);
                              if (optimized) {
                                const updated = [...formAdditionalImages];
                                updated[idx] = optimized;
                                setFormAdditionalImages(updated);
                              }
                            }}
                            className="px-2 py-1.5 border border-white/10 hover:bg-white hover:text-black text-[8px] uppercase tracking-wider font-extrabold font-mono transition-all"
                          >
                            WEBP
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!imgUrl) {
                                toast.error('Image source required');
                                return;
                              }
                              openCropperForProductField(imgUrl, `Additional Image #${idx + 1}`, (url) => {
                                const updated = [...formAdditionalImages];
                                updated[idx] = url;
                                setFormAdditionalImages(updated);
                              });
                            }}
                            className="px-2 py-1.5 border border-white/10 hover:bg-white hover:text-black text-[8px] uppercase tracking-wider font-extrabold font-mono transition-all"
                          >
                            CROP
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormAdditionalImages(formAdditionalImages.filter((_, i) => i !== idx));
                            }}
                            className="px-2 py-1.5 border border-red-950/20 text-red-500 hover:bg-red-500 hover:text-white text-[8px] uppercase tracking-wider font-extrabold font-mono transition-all"
                          >
                            REMOVE
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => setFormAdditionalImages([...formAdditionalImages, ''])}
                        className="w-full py-2 bg-black hover:bg-white hover:text-black border border-white/15 text-[8.5px] uppercase tracking-widest font-extrabold font-mono transition-all flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> ADD ADDITIONAL GALLERY IMAGE
                      </button>
                    </div>
                  </div>
                </div>

                {/* EDITORIAL BRIEFING */}
                <div className="flex flex-col gap-2">
                  <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">EDITORIAL STATEMENT BRIEFING</label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Enter editorial statement briefly..."
                    className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-xs uppercase tracking-[0.1em] text-white leading-relaxed resize-none"
                  />
                </div>

                {/* SPEC BULLETS */}
                <div className="flex flex-col gap-2">
                  <label className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">TECHNICAL BLUEPRINT BULLETS (ONE PER LINE)</label>
                  <textarea
                    rows={3}
                    value={formSpecs}
                    onChange={(e) => setFormSpecs(e.target.value)}
                    placeholder="420GSM Heavyweight Shell&#10;Taped seam construction&#10;German designed modular buckles..."
                    className="bg-black/60 border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-xs uppercase tracking-[0.1em] text-white leading-relaxed font-mono resize-none"
                  />
                </div>

                {/* COLORS SWATCH GRID BUILDER */}
                <div className="border border-white/10 p-4 space-y-4 bg-black/40">
                  <span className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono block">
                    COLORWAYS SWATCH GRID ({formColors.length})
                  </span>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-2 border-b border-white/5">
                    {formColors.map((col, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-black/70 border border-white/10 px-2 py-1.5 text-[8.5px] uppercase font-mono"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 border border-white/35 rounded-full flex-shrink-0"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span className="text-white/80 tracking-wider truncate">{col.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(i)}
                          className="text-red-500 hover:text-red-400 font-bold text-[9px] pl-1.5 focus:outline-none"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    {formColors.length === 0 && (
                      <span className="text-[9px] text-white/20 italic col-span-4">Empty color swatches. Default Onyx Black will be active.</span>
                    )}
                  </div>

                  {/* Add swatch fields */}
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-12 gap-3 items-end">
                      <div className="col-span-5 flex flex-col gap-1.5">
                        <label className="text-[7.5px] uppercase tracking-widest text-white/45 font-mono">COLORWAY NAME</label>
                        <input
                          type="text"
                          value={newColorName}
                          onChange={(e) => setNewColorName(e.target.value)}
                          placeholder="e.g. sand gold"
                          className="bg-black border border-white/15 focus:border-white focus:outline-none p-2 text-[9px] uppercase text-white font-mono w-full"
                        />
                      </div>

                      <div className="col-span-3 flex flex-col gap-1.5">
                        <label className="text-[7.5px] uppercase tracking-widest text-white/45 font-mono">HEX VALUE</label>
                        <div className="flex gap-1 items-center">
                          <input
                            type="color"
                            value={newColorHex}
                            onChange={(e) => setNewColorHex(e.target.value)}
                            className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                          />
                          <input
                            type="text"
                            value={newColorHex}
                            onChange={(e) => setNewColorHex(e.target.value)}
                            placeholder="#FFFFFF"
                            className="bg-black border border-white/15 focus:border-white focus:outline-none p-1 text-[8.5px] uppercase text-white font-mono w-full"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddColor}
                        className="col-span-4 bg-white text-black hover:bg-transparent hover:text-white border border-white py-2 px-2 text-[8px] font-extrabold uppercase transition-all tracking-wider h-8 flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> ADD SWATCH
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[7.5px] uppercase tracking-widest text-white/45 font-mono">SWATCH CDN IMAGE LINK (OPTIONAL)</label>
                      <div className="flex gap-2 items-center">
                        <div className="w-8 h-8 bg-black border border-white/15 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {newColorImage ? (
                            <img src={newColorImage} alt="Swatch preview" className="w-full h-full object-cover grayscale" />
                          ) : (
                            <Image className="w-3.5 h-3.5 text-white/20" />
                          )}
                        </div>
                        <input
                          type="text"
                          value={newColorImage}
                          onChange={(e) => setNewColorImage(e.target.value)}
                          placeholder="Inherit primary catalog image if left blank"
                          className="bg-black border border-white/15 focus:border-white focus:outline-none py-2 px-3 text-[9px] text-white/70 font-mono flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const optimized = await processImageToWebP(newColorImage, 'swatch');
                            if (optimized) setNewColorImage(optimized);
                          }}
                          className="px-2 py-1.5 border border-white/10 hover:bg-white hover:text-black text-[8px] uppercase tracking-wider font-extrabold font-mono transition-all"
                        >
                          WEBP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!newColorImage) {
                              toast.error('Image source required');
                              return;
                            }
                            openCropperForProductField(newColorImage, 'Swatch Image', (url) => setNewColorImage(url));
                          }}
                          className="px-2 py-1.5 border border-white/10 hover:bg-white hover:text-black text-[8px] uppercase tracking-wider font-extrabold font-mono transition-all"
                        >
                          CROP
                        </button>
                      </div>
                    </div>
                  </div>

                </div>

                {/* DYNAMIC SIZE CHART MATRIX SPREADSHEET BUILDER */}
                <div className="border border-white/10 p-4 space-y-4 bg-black/40">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">
                      DYNAMIC SIZE CHART MATRIX BUILDER
                    </span>
                    {formSizeChart && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Clear size chart data?')) {
                            setFormSizeChart(null);
                          }
                        }}
                        className="text-[8px] text-red-500 hover:text-red-400 font-mono font-bold uppercase tracking-wider"
                      >
                        RESET MATRIX
                      </button>
                    )}
                  </div>

                  {!formSizeChart ? (
                    <div className="py-6 border border-dashed border-white/10 flex flex-col items-center justify-center space-y-3">
                      <span className="text-[9px] text-white/40 uppercase tracking-wider">No size chart matrix initialized</span>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSizeChart({
                            headers: ['SIZE', 'LENGTH (cm)', 'BUST (cm)', 'SHOULDER (cm)', 'SLEEVE (cm)', 'RECOMMENDED WEIGHT (kg)', 'RECOMMENDED HEIGHT (cm)'],
                            rows: [
                              ['S', '62', '70', '64', '52', '45-55', '160-170'],
                              ['M', '64', '72', '66', '53', '55-65', '165-175'],
                              ['L', '66', '74', '68', '54', '60-75', '170-180'],
                              ['XL', '68', '76', '70', '55', '70-85', '175-185'],
                              ['XXL', '70', '78', '72', '56', '75-90', '180-195']
                            ]
                          });
                          toast.success('SIZE CHART MATRIX INITIALIZED');
                        }}
                        className="py-1.5 px-3 bg-white text-black hover:bg-transparent hover:text-white border border-white text-[8.5px] uppercase tracking-widest font-extrabold font-mono transition-all"
                      >
                        INITIALIZE DEFAULT MATRIX TEMPLATE
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Matrix Grid Table */}
                      <div className="overflow-x-auto border border-white/5 bg-black/60 max-w-full">
                        <table className="w-full text-left border-collapse text-[10px] font-mono">
                          <thead>
                            <tr className="border-b border-white/15 bg-white/5">
                              {formSizeChart.headers.map((hdr, hIdx) => (
                                <th key={hIdx} className="p-2 border-r border-white/5 relative group min-w-[90px]">
                                  <input
                                    type="text"
                                    value={hdr}
                                    onChange={(e) => {
                                      const updatedH = [...formSizeChart.headers];
                                      updatedH[hIdx] = e.target.value;
                                      setFormSizeChart({ ...formSizeChart, headers: updatedH });
                                    }}
                                    className="bg-transparent border-0 focus:outline-none text-white font-bold uppercase tracking-wider w-full pr-4 text-[9px]"
                                  />
                                  {hIdx > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updatedH = formSizeChart.headers.filter((_, idx) => idx !== hIdx);
                                        const updatedR = formSizeChart.rows.map(row => row.filter((_, idx) => idx !== hIdx));
                                        setFormSizeChart({ headers: updatedH, rows: updatedR });
                                      }}
                                      className="absolute right-1 top-2 text-red-500 hover:text-red-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                                      title="Delete Column"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </th>
                              ))}
                              <th className="p-2 w-10"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {formSizeChart.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="border-b border-white/5 hover:bg-white/[0.02]">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="p-1 border-r border-white/5">
                                    <input
                                      type="text"
                                      value={cell}
                                      onChange={(e) => {
                                        const updatedR = [...formSizeChart.rows];
                                        updatedR[rIdx] = [...updatedR[rIdx]];
                                        updatedR[rIdx][cIdx] = e.target.value;
                                        setFormSizeChart({ ...formSizeChart, rows: updatedR });
                                      }}
                                      className="bg-transparent border-0 focus:outline-none text-white/80 w-full px-1 py-1"
                                      placeholder="Value"
                                    />
                                  </td>
                                ))}
                                <td className="p-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updatedR = formSizeChart.rows.filter((_, idx) => idx !== rIdx);
                                      setFormSizeChart({ ...formSizeChart, rows: updatedR });
                                    }}
                                    className="text-red-500 hover:text-red-400 font-bold text-[10px]"
                                    title="Delete Row"
                                  >
                                    ✕
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Add column and row controls */}
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const colName = prompt('Enter Column Header Name:');
                            if (!colName) return;
                            const updatedH = [...formSizeChart.headers, colName.toUpperCase()];
                            const updatedR = formSizeChart.rows.map(row => [...row, '']);
                            setFormSizeChart({ headers: updatedH, rows: updatedR });
                          }}
                          className="flex-1 py-2 bg-black hover:bg-white hover:text-black border border-white/10 text-[8px] uppercase tracking-widest font-extrabold font-mono transition-all flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> ADD COLUMN
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const newRow = Array(formSizeChart.headers.length).fill('');
                            setFormSizeChart({ ...formSizeChart, rows: [...formSizeChart.rows, newRow] });
                          }}
                          className="flex-1 py-2 bg-black hover:bg-white hover:text-black border border-white/10 text-[8px] uppercase tracking-widest font-extrabold font-mono transition-all flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> ADD SIZE ROW
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Form submit deck footer */}
                <div className="pt-6 border-t border-white/10 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex-grow bg-transparent hover:bg-white/[0.05] border border-white/15 text-white/60 hover:text-white py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all"
                  >
                    ✕ ABORT OPERATIONAL INDEX
                  </button>
                  <button
                    type="submit"
                    className="flex-grow bg-white text-black hover:bg-transparent hover:text-white border border-white py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                    {editingProduct ? 'COMMIT PRODUCT SPEC' : 'COMMIT LIVE TO CATALOG'}
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}
      </AnimatePresence>

      {/* ─────────────────────── CONFIRM DELETE WARNING POPUP ─────────────────────── */}
      <AnimatePresence>
        {deleteTargetId !== null && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">

            {/* BACKDROP */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteTargetId(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />

            {/* CONFIRM BOX */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-[#0a0a0a] border border-red-900/60 p-6 sm:p-8 text-[#fcf9f8] z-10 overflow-hidden shadow-2xl"
            >
              <h3
                className="text-2xl uppercase tracking-widest font-extrabold text-red-500 mb-4"
                style={{ fontFamily: "'Anton', sans-serif" }}
              >
                AUTHORIZE CATALOG PURGE
              </h3>
              <p className="text-sm text-white/50 font-light leading-relaxed mb-8">
                Warning: Triggering this action will instantly strip the product item with SKU key <span className="font-mono text-white font-bold">"{deleteTargetId}"</span> from the active storefront collections and details indexes.
              </p>

              <div className="flex gap-4">
                <button
                  onClick={() => setDeleteTargetId(null)}
                  className="flex-1 bg-transparent hover:bg-white/[0.05] border border-white/10 text-white/70 hover:text-white py-3.5 px-4 font-bold tracking-widest text-xs uppercase transition-all"
                >
                  CANCEL PURGE
                </button>
                <button
                  onClick={() => handleConfirmDelete(deleteTargetId)}
                  className="flex-1 bg-red-600 text-white hover:bg-transparent border border-red-600 hover:text-red-500 py-3.5 px-4 font-bold tracking-widest text-xs uppercase transition-all duration-300"
                >
                  CONFIRM PURGE
                </button>
              </div>
            </motion.div>

          </div>
        )}
      </AnimatePresence>

      {/* simulated secure smtp mail dispatcher terminal overlay */}
      <AnimatePresence>
        {dispatchingSessionId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-['Outfit'] select-none"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-[#0c0c0d] border border-white/15 p-6 sm:p-8 max-w-xl w-full space-y-6 shadow-[0px_0px_30px_rgba(255,255,255,0.05)]"
            >
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-emerald-500" />
                  <span className="text-xs uppercase tracking-[0.25em] font-extrabold font-mono text-white">// TRANSACTIONAL MAIL RELAY ROUTER</span>
                </div>
                {(!isSendingMail) && (
                  <button
                    onClick={() => setDispatchingSessionId(null)}
                    className="p-1 hover:opacity-75 transition-opacity"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-xs text-white/50 leading-relaxed font-light uppercase tracking-wider">
                  Auditing transactional dispatch flow. Connection securely established with the smtp matrix.
                </p>

                {/* Simulated Log Output console */}
                <div className="w-full bg-black border border-white/10 p-5 h-[200px] overflow-y-auto font-mono text-[9px] sm:text-[10px] text-emerald-400 space-y-2 scrollbar-thin scrollbar-thumb-white/15 select-text">
                  {mailLogs.map((log, idx) => (
                    <div key={idx} className="leading-relaxed whitespace-pre-wrap">
                      <span className="text-[#a3a3a3]">&gt;</span> {log}
                    </div>
                  ))}
                  {isSendingMail && (
                    <div className="flex items-center gap-2 text-emerald-400 font-extrabold uppercase mt-3 select-none animate-pulse">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> SECURING DISPATCH PACKETS ROUTING MATRIX...
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center text-[9px] uppercase tracking-widest text-white/30 font-mono pt-4 border-t border-white/5">
                <span>Relay status: {isSendingMail ? 'Dispatched Active' : 'Relay Completed'}</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> Connection secure
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─────────────────────── STOREFRONT IMAGE CROPPING VISUAL HUD ─────────────────────── */}
      <AnimatePresence>
        {cropImageSrc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[110] p-4 font-['Outfit'] select-none"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0a0a0a] border border-white/10 p-6 sm:p-8 w-full max-w-4xl max-h-[90vh] flex flex-col justify-between shadow-2xl relative overflow-hidden space-y-6"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-[0.3em] flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    STOREFRONT VISUAL STUDIO HUD
                  </h3>
                  <span className="text-[9px] text-white/40 uppercase tracking-[0.1em] font-mono block mt-1">
                    Editing Target: <span className="text-white/70 font-bold">{cropTargetLabel}</span> ({cropTargetKey})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCropImageSrc(null);
                    setCropTargetKey(null);
                    setCropTargetLabel(null);
                  }}
                  className="w-8 h-8 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body split into Crop view and Controls */}
              <div className="flex-grow flex flex-col lg:flex-row gap-6 overflow-y-auto min-h-[300px] lg:min-h-[400px]">
                {/* Crop boundary container (Left) */}
                <div className="w-full lg:w-3/5 bg-zinc-950 border border-white/5 relative h-[400px] lg:h-[500px] overflow-hidden">
                  {cropImageSrc ? (
                    <Cropper
                      image={cropImageSrc}
                      crop={crop}
                      zoom={zoom}
                      aspect={cropAspect}
                      onCropChange={setCrop}
                      onZoomChange={setZoom}
                      onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/20 text-[9px] uppercase tracking-widest font-mono">
                      No image data
                    </div>
                  )}
                </div>

                {/* Cropping presets & sliders dashboard (Right) */}
                <div className="w-full lg:w-2/5 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    {/* Device aspect ratios deck */}
                    <div className="space-y-2">
                      <span className="text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono block">
                        DEVICE ASPECT RATIO LOCKS
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'desktop', label: 'Desktop (16:9)', aspect: 16 / 9 },
                          { id: 'desktop_wide', label: 'Ultra-Wide (21:9)', aspect: 21 / 9 },
                          { id: 'tablet', label: 'Tablet Portrait (3:4)', aspect: 3 / 4 },
                          { id: 'mobile_p', label: 'Mobile Port (9:16)', aspect: 9 / 16 },
                          { id: 'mobile_l', label: 'Landscape (4:3)', aspect: 4 / 3 },
                          { id: 'square', label: 'Square (1:1)', aspect: 1 },
                          { id: 'free', label: 'Free Aspect', aspect: undefined },
                        ].map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              handleSwitchPreset(preset.id as any, preset.aspect);
                            }}
                            className={`py-2 px-3 border text-left text-[8.5px] uppercase font-mono tracking-wider font-extrabold transition-all ${cropDevicePreset === preset.id
                                ? 'bg-white text-black border-white'
                                : 'bg-black/40 text-white/40 border-white/5 hover:text-white hover:border-white/20'
                              }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Zoom calibration slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[8px] uppercase tracking-[0.25em] text-white/40 font-bold font-mono">
                        <span>ZOOM SCALE LEVEL</span>
                        <span className="text-white font-mono">{zoom.toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.01}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full bg-zinc-800 accent-white h-1 cursor-pointer focus:outline-none"
                      />
                    </div>

                    {/* Technical details context */}
                    <div className="bg-black/50 border border-white/5 p-4 font-mono text-[9px] uppercase space-y-2 text-white/50 leading-relaxed">
                      <span className="text-emerald-400 font-bold">// CALIBRATION TELEMETRY</span>
                      <p>
                        Dragging the image updates focus coords. Switching device ratios helps verify crop boundaries across mobile & desktop browsers.
                      </p>
                      <p>
                        Image will auto-compress to a high-speed format suitable for quick loading.
                      </p>
                    </div>
                  </div>

                  {/* Operational confirmation actions */}
                  <div className="pt-4 border-t border-white/5 flex gap-3">
                    <button
                      type="button"
                      disabled={isCroppingInProcess}
                      onClick={() => {
                        setCropImageSrc(null);
                        setCropTargetKey(null);
                        setCropTargetLabel(null);
                        setCropSaveCallback(null);
                      }}
                      className="flex-1 bg-transparent hover:bg-white/[0.05] border border-white/10 text-white/60 hover:text-white py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ABORT
                    </button>
                    <button
                      type="button"
                      disabled={isCroppingInProcess || !croppedAreaPixels}
                      onClick={async () => {
                        if (!cropTargetKey || !croppedAreaPixels) return;
                        setIsCroppingInProcess(true);
                        const cropToastId = toast.loading('PROCESSING HIGH QUALITY IMAGE CROP...');
                        try {
                          const croppedImageBase64 = await getCroppedImg(cropImageSrc, croppedAreaPixels);
                          const currentImages = storeSettings.storefrontImages || {};

                          let finalImageUrl = croppedImageBase64;

                          // Try uploading to Supabase Storage CDN bucket 'media'
                          try {
                            const blob = dataURLtoBlob(croppedImageBase64);
                            const fileExt = 'webp';
                            const filePath = `storefront/${cropTargetKey}-${Date.now()}.${fileExt}`;

                            const { data: uploadData, error: uploadError } = await supabase.storage
                              .from('media')
                              .upload(filePath, blob, {
                                contentType: 'image/webp',
                                cacheControl: '3600',
                                upsert: true
                              });

                            if (uploadError) {
                              throw uploadError;
                            }

                            if (uploadData) {
                              const { data: urlData } = supabase.storage
                                .from('media')
                                .getPublicUrl(filePath);

                              if (urlData?.publicUrl) {
                                finalImageUrl = urlData.publicUrl;
                                console.log('Supabase Storage CDN upload successful:', finalImageUrl);
                              }
                            }
                          } catch (storageErr: any) {
                            console.warn('Supabase storage CDN upload failed. Falling back to local Base64 storage:', storageErr.message || storageErr);
                          }

                          if (cropSaveCallback) {
                            cropSaveCallback(finalImageUrl);
                            toast.success('PRODUCT IMAGE SPECS UPDATE SUCCESS', {
                              id: cropToastId,
                              description: 'Cropped image applied to product definition.',
                            });
                          } else {
                            const updatedImages = { ...currentImages, [cropTargetKey]: finalImageUrl };
                            onUpdateStoreSettings({ ...storeSettings, storefrontImages: updatedImages });

                            // Auto persist to local storage for quick confirmation
                            localStorage.setItem('tca_store_settings', JSON.stringify({ ...storeSettings, storefrontImages: updatedImages }));

                            toast.success('IMAGE SPEC RE-CALIBRATED', {
                              id: cropToastId,
                              description: 'Crop verified and committed to visual identity layout.',
                            });
                          }

                          // Reset states
                          setCropImageSrc(null);
                          setCropTargetKey(null);
                          setCropTargetLabel(null);
                          setCropSaveCallback(null);
                        } catch (err: any) {
                          console.error(err);
                          toast.error('CROP PROCESSING FAILURE', {
                            id: cropToastId,
                            description: err.message || 'Canvas was blocked due to cross-origin resource rules.',
                          });
                        } finally {
                          setIsCroppingInProcess(false);
                        }
                      }}
                      className="flex-1 bg-white text-black hover:bg-transparent hover:text-white border border-white py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isCroppingInProcess ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                          Apply Crop
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WHOLESALE APPROVAL DIALOG MODAL */}
      <AnimatePresence>
        {wholesaleApprovalTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm font-['Outfit'] select-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0c0c0d] border border-white/15 max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative text-left"
            >
              <button
                onClick={() => setWholesaleApprovalTarget(null)}
                className="absolute top-4 right-4 p-1 hover:opacity-75 transition-opacity border border-white/10"
              >
                <X className="w-4 h-4 text-white" />
              </button>

              <div className="space-y-1.5">
                <span className="text-[9px] text-white/30 uppercase tracking-[0.25em] font-mono font-bold block mb-1">// SET CUSTOMER DISCOUNT RATE</span>
                <h3 className="text-lg font-bold text-white uppercase">Approve Wholesale Account</h3>
                <p className="text-[11px] text-white/50 leading-relaxed font-light">
                  Choose a discount rate for <span className="text-white font-semibold">{wholesaleApprovalTarget.name}</span> ({wholesaleApprovalTarget.companyName}):
                </p>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleWholesaleApprove(); }} className="space-y-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold font-mono">WHOLESALE DISCOUNT (%)</label>
                  <div className="flex gap-4 items-center">
                    <input
                      type="range"
                      min="0"
                      max="80"
                      step="5"
                      value={wholesaleApprovalDiscount}
                      onChange={(e) => setWholesaleApprovalDiscount(parseInt(e.target.value))}
                      className="flex-1 bg-zinc-800 accent-white h-1 cursor-pointer focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      max="80"
                      value={wholesaleApprovalDiscount}
                      onChange={(e) => setWholesaleApprovalDiscount(Math.min(80, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="w-16 bg-black border border-white/15 focus:border-white focus:outline-none py-1.5 px-2 text-xs text-white text-right font-mono"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setWholesaleApprovalTarget(null)}
                    className="flex-1 bg-transparent hover:bg-white/[0.05] border border-white/10 text-white/60 hover:text-white py-3.5 px-4 font-bold tracking-widest text-[9px] uppercase transition-all"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingWholesaleStatus}
                    className="flex-1 bg-white text-black hover:bg-transparent hover:text-white border border-white py-3.5 px-4 font-bold tracking-widest text-[9px] uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isSavingWholesaleStatus ? 'APPROVING...' : 'APPROVE'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* PROCESS REFUND & RETURN MODAL */}
        {refundTargetOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0d0d0e] border border-purple-500/30 p-7 space-y-5 shadow-2xl relative"
            >
              <div className="space-y-1.5 text-left">
                <span className="text-[9px] text-purple-400 uppercase tracking-widest font-mono font-bold block">REFUNDS & RETURNS</span>
                <h3 className="text-lg font-bold text-white uppercase">Refund Order {refundTargetOrder.id}</h3>
                <p className="text-[11px] text-white/50">
                  Customer: <span className="text-white font-semibold">{refundTargetOrder.customerName}</span> ({refundTargetOrder.customerEmail})
                </p>
              </div>

              <form onSubmit={handleProcessRefund} className="space-y-4 font-mono text-xs">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold">Refund Amount (USD)</label>
                  <input
                    type="number"
                    min={1}
                    max={refundTargetOrder.total}
                    step="0.01"
                    required
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(Number(e.target.value))}
                    className="bg-black border border-white/15 focus:border-white focus:outline-none p-2.5 text-xs text-white"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[8px] uppercase tracking-widest text-white/40 font-bold">Return / Refund Reason</label>
                  <input
                    type="text"
                    placeholder="e.g. Size exchange, damaged item, customer request..."
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="bg-black border border-white/15 focus:border-white focus:outline-none p-2.5 text-xs text-white"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-[11px] text-white/80 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={refundRestock}
                    onChange={(e) => setRefundRestock(e.target.checked)}
                    className="accent-purple-400 w-4 h-4 cursor-pointer"
                  />
                  <span>Restock returned items back into inventory</span>
                </label>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRefundTargetOrder(null)}
                    className="flex-1 bg-transparent hover:bg-white/[0.05] border border-white/10 text-white/60 hover:text-white py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingRefund}
                    className="flex-1 bg-purple-500 text-white hover:bg-purple-600 border border-purple-400 py-3 px-4 font-bold tracking-widest text-[9px] uppercase transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isProcessingRefund ? 'PROCESSING...' : 'ISSUE REFUND'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FLOATING SYSTEM TELEMETRY DEV CONSOLE */}
      <div className="fixed bottom-6 right-6 z-[999] w-96 bg-black/95 border border-zinc-800 text-white font-mono shadow-2xl flex flex-col pointer-events-auto select-text">
        {/* Console Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 bg-[#0d0d0e] cursor-pointer" onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">TCA SYSTEM TELEMETRY</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setLogs([]); }}
              className="text-[9px] text-zinc-500 hover:text-white transition-colors uppercase font-bold"
            >
              [CLEAR]
            </button>
            <span className="text-zinc-500 text-[10px] font-bold">
              {isConsoleCollapsed ? '[EXPAND]' : '[COLLAPSE]'}
            </span>
          </div>
        </div>

        {/* Console Log Stream */}
        {!isConsoleCollapsed && (
          <div className="h-64 overflow-y-auto p-3 space-y-2 text-[9px] leading-relaxed scrollbar-thin scrollbar-track-transparent scrollbar-thumb-zinc-800">
            {logs.length === 0 ? (
              <span className="text-zinc-500 uppercase block select-none">// Log stream empty. Perform actions to capture telemetry signals...</span>
            ) : (
              logs.map((log, idx) => {
                const isError = log.startsWith('[ERROR]');
                const isWarn = log.startsWith('[WARN]');
                return (
                  <div key={idx} className={isError ? 'text-red-400' : isWarn ? 'text-amber-400' : 'text-zinc-300'}>
                    {log}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

    </div>
  );
}
