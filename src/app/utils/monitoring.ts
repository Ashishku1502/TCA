/**
 * TCA Monitoring Utility Module
 * Real-time error tracking, Web Vitals performance metrics,
 * network status monitoring, and downtime detection.
 */

// ─────────────────────── TYPES ───────────────────────

export interface WebVitalsMetric {
  name: 'LCP' | 'FID' | 'CLS' | 'TTFB' | 'INP';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: string;
}

export interface MonitoringEvent {
  type: 'error' | 'warning' | 'performance' | 'network' | 'vitals' | 'info';
  source: string;
  message: string;
  payload?: any;
  timestamp: string;
}

// ─────────────────────── EVENT DISPATCHER ───────────────────────

function dispatchMonitoringEvent(event: MonitoringEvent): void {
  if (typeof window === 'undefined') return;
  const customEvent = new CustomEvent('tca_monitoring_event', { detail: event });
  window.dispatchEvent(customEvent);
}

// ─────────────────────── WEB VITALS THRESHOLDS ───────────────────────

const VITALS_THRESHOLDS: Record<string, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  FID: { good: 100, poor: 300 },
  CLS: { good: 0.1, poor: 0.25 },
  TTFB: { good: 800, poor: 1800 },
  INP: { good: 200, poor: 500 }
};

function rateMetric(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const threshold = VITALS_THRESHOLDS[name];
  if (!threshold) return 'good';
  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
}

// ─────────────────────── WEB VITALS TRACKING ───────────────────────

const collectedVitals: WebVitalsMetric[] = [];

/**
 * Start observing Web Vitals using PerformanceObserver (no external deps).
 */
export function initWebVitals(): void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

  // LCP - Largest Contentful Paint
  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as any;
      if (lastEntry) {
        const metric: WebVitalsMetric = {
          name: 'LCP',
          value: Math.round(lastEntry.startTime),
          rating: rateMetric('LCP', lastEntry.startTime),
          timestamp: new Date().toISOString()
        };
        updateVital(metric);
      }
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch { /* unsupported browser */ }

  // FID - First Input Delay
  try {
    const fidObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const firstEntry = entries[0] as any;
      if (firstEntry) {
        const delay = firstEntry.processingStart - firstEntry.startTime;
        const metric: WebVitalsMetric = {
          name: 'FID',
          value: Math.round(delay),
          rating: rateMetric('FID', delay),
          timestamp: new Date().toISOString()
        };
        updateVital(metric);
      }
    });
    fidObserver.observe({ type: 'first-input', buffered: true });
  } catch { /* unsupported browser */ }

  // CLS - Cumulative Layout Shift
  try {
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as any[]) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      const metric: WebVitalsMetric = {
        name: 'CLS',
        value: parseFloat(clsValue.toFixed(4)),
        rating: rateMetric('CLS', clsValue),
        timestamp: new Date().toISOString()
      };
      updateVital(metric);
    });
    clsObserver.observe({ type: 'layout-shift', buffered: true });
  } catch { /* unsupported browser */ }

  // TTFB - Time to First Byte (from Navigation Timing)
  try {
    const navObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries() as PerformanceNavigationTiming[];
      const navEntry = entries[0];
      if (navEntry) {
        const ttfb = navEntry.responseStart - navEntry.requestStart;
        const metric: WebVitalsMetric = {
          name: 'TTFB',
          value: Math.round(ttfb),
          rating: rateMetric('TTFB', ttfb),
          timestamp: new Date().toISOString()
        };
        updateVital(metric);
      }
    });
    navObserver.observe({ type: 'navigation', buffered: true });
  } catch { /* unsupported browser */ }

  // INP - Interaction to Next Paint
  try {
    let maxInp = 0;
    const inpObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as any[]) {
        const duration = entry.duration;
        if (duration > maxInp) {
          maxInp = duration;
          const metric: WebVitalsMetric = {
            name: 'INP',
            value: Math.round(duration),
            rating: rateMetric('INP', duration),
            timestamp: new Date().toISOString()
          };
          updateVital(metric);
        }
      }
    });
    inpObserver.observe({ type: 'event', buffered: true });
  } catch { /* unsupported browser */ }

  (window as any).__tca_perf_monitoring = true;
}

function updateVital(metric: WebVitalsMetric): void {
  const existingIdx = collectedVitals.findIndex(v => v.name === metric.name);
  if (existingIdx >= 0) {
    collectedVitals[existingIdx] = metric;
  } else {
    collectedVitals.push(metric);
  }

  dispatchMonitoringEvent({
    type: 'vitals',
    source: `Web Vitals (${metric.name})`,
    message: `${metric.name}: ${metric.value}${metric.name === 'CLS' ? '' : 'ms'} — ${metric.rating.toUpperCase()}`,
    payload: metric,
    timestamp: metric.timestamp
  });
}

/**
 * Get the latest collected Web Vitals snapshot.
 */
export function getWebVitals(): WebVitalsMetric[] {
  return [...collectedVitals];
}

// ─────────────────────── GLOBAL ERROR MONITORING ───────────────────────

let errorCount = 0;
const maxErrorLog = 100;
const errorLog: MonitoringEvent[] = [];

/**
 * Initialize global error and unhandled rejection handlers.
 * Call once at app bootstrap (main.tsx).
 */
export function initErrorMonitoring(): void {
  if (typeof window === 'undefined') return;

  // Global JS errors
  const originalOnError = window.onerror;
  window.onerror = (message, source, lineno, colno, error) => {
    errorCount++;
    const event: MonitoringEvent = {
      type: 'error',
      source: `${source || 'unknown'}:${lineno}:${colno}`,
      message: String(message),
      payload: {
        stack: error?.stack?.substring(0, 500),
        count: errorCount
      },
      timestamp: new Date().toISOString()
    };
    errorLog.push(event);
    if (errorLog.length > maxErrorLog) errorLog.shift();
    dispatchMonitoringEvent(event);

    // Call original handler if exists
    if (originalOnError) {
      return (originalOnError as any)(message, source, lineno, colno, error);
    }
    return false;
  };

  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', (e) => {
    errorCount++;
    const event: MonitoringEvent = {
      type: 'error',
      source: 'Unhandled Promise Rejection',
      message: e.reason?.message || String(e.reason),
      payload: {
        stack: e.reason?.stack?.substring(0, 500),
        count: errorCount
      },
      timestamp: new Date().toISOString()
    };
    errorLog.push(event);
    if (errorLog.length > maxErrorLog) errorLog.shift();
    dispatchMonitoringEvent(event);
  });

  (window as any).__tca_error_monitoring = true;

  dispatchMonitoringEvent({
    type: 'info',
    source: 'Error Monitor',
    message: 'Global error monitoring initialized',
    timestamp: new Date().toISOString()
  });
}

/**
 * Get collected error log entries.
 */
export function getErrorLog(): MonitoringEvent[] {
  return [...errorLog];
}

/**
 * Get total error count since page load.
 */
export function getErrorCount(): number {
  return errorCount;
}

// ─────────────────────── NETWORK MONITOR ───────────────────────

export type NetworkStatus = 'online' | 'offline' | 'slow';

let currentNetworkStatus: NetworkStatus = 'online';
let networkChangeCallbacks: ((status: NetworkStatus) => void)[] = [];

/**
 * Initialize network status monitoring.
 * Detects online/offline transitions and dispatches events.
 */
export function initNetworkMonitor(): void {
  if (typeof window === 'undefined') return;

  currentNetworkStatus = navigator.onLine ? 'online' : 'offline';

  window.addEventListener('online', () => {
    currentNetworkStatus = 'online';
    const event: MonitoringEvent = {
      type: 'network',
      source: 'Network Monitor',
      message: 'Connection restored — back online',
      payload: { status: 'online' },
      timestamp: new Date().toISOString()
    };
    dispatchMonitoringEvent(event);
    networkChangeCallbacks.forEach(cb => cb('online'));
  });

  window.addEventListener('offline', () => {
    currentNetworkStatus = 'offline';
    const event: MonitoringEvent = {
      type: 'network',
      source: 'Network Monitor',
      message: 'Connection lost — offline detected',
      payload: { status: 'offline' },
      timestamp: new Date().toISOString()
    };
    dispatchMonitoringEvent(event);
    networkChangeCallbacks.forEach(cb => cb('offline'));
  });

  // Check for slow connection via Navigator.connection API
  if ('connection' in navigator) {
    const conn = (navigator as any).connection;
    if (conn) {
      const checkSpeed = () => {
        if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') {
          currentNetworkStatus = 'slow';
          dispatchMonitoringEvent({
            type: 'warning',
            source: 'Network Monitor',
            message: `Slow network detected: ${conn.effectiveType} (${conn.downlink}Mbps)`,
            payload: { effectiveType: conn.effectiveType, downlink: conn.downlink },
            timestamp: new Date().toISOString()
          });
        }
      };
      conn.addEventListener('change', checkSpeed);
      checkSpeed();
    }
  }

  dispatchMonitoringEvent({
    type: 'info',
    source: 'Network Monitor',
    message: `Network monitoring initialized — Status: ${currentNetworkStatus}`,
    payload: { status: currentNetworkStatus },
    timestamp: new Date().toISOString()
  });
}

/**
 * Register a callback for network status changes.
 */
export function onNetworkChange(callback: (status: NetworkStatus) => void): () => void {
  networkChangeCallbacks.push(callback);
  return () => {
    networkChangeCallbacks = networkChangeCallbacks.filter(cb => cb !== callback);
  };
}

/**
 * Get current network status.
 */
export function getNetworkStatus(): NetworkStatus {
  return currentNetworkStatus;
}

// ─────────────────────── PERFORMANCE METRICS ───────────────────────

export interface PerformanceSnapshot {
  pageLoadTime: number;
  domContentLoaded: number;
  resourceCount: number;
  totalTransferSize: number;
  jsHeapSize: number | null;
  longTaskCount: number;
}

let longTaskCount = 0;

/**
 * Start tracking long tasks (>50ms) that could cause jank.
 */
export function initLongTaskMonitor(): void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        longTaskCount++;
        if (entry.duration > 150) {
          dispatchMonitoringEvent({
            type: 'warning',
            source: 'Performance',
            message: `Long task detected: ${Math.round(entry.duration)}ms`,
            payload: { duration: entry.duration, startTime: entry.startTime },
            timestamp: new Date().toISOString()
          });
        }
      }
    });
    observer.observe({ type: 'longtask', buffered: true });
  } catch { /* Long Task API not supported */ }
}

/**
 * Get a snapshot of current performance metrics.
 */
export function getPerformanceSnapshot(): PerformanceSnapshot {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;

  let jsHeapSize: number | null = null;
  if ((performance as any).memory) {
    jsHeapSize = Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024);
  }

  return {
    pageLoadTime: nav ? Math.round(nav.loadEventEnd - nav.fetchStart) : 0,
    domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd - nav.fetchStart) : 0,
    resourceCount: performance.getEntriesByType('resource').length,
    totalTransferSize: performance.getEntriesByType('resource').reduce((sum, r) => sum + ((r as any).transferSize || 0), 0),
    jsHeapSize,
    longTaskCount
  };
}

// ─────────────────────── INIT ALL MONITORING ───────────────────────

/**
 * Initialize all monitoring systems. Call once at app bootstrap.
 */
export function initAllMonitoring(): void {
  initErrorMonitoring();
  initNetworkMonitor();
  initWebVitals();
  initLongTaskMonitor();

  dispatchMonitoringEvent({
    type: 'info',
    source: 'System',
    message: 'All monitoring systems initialized successfully',
    timestamp: new Date().toISOString()
  });
}
