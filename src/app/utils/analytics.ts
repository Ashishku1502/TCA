export interface AnalyticsConfig {
  ga4Id?: string;
  metaPixelId?: string;
  googleAdsId?: string;
  clarityId?: string;
  metaCapiToken?: string;
  enabled?: {
    ga4: boolean;
    metaPixel: boolean;
    googleAds: boolean;
    clarity: boolean;
    capi: boolean;
  };
}

let activeConfig: AnalyticsConfig = {
  enabled: {
    ga4: false,
    metaPixel: false,
    googleAds: false,
    clarity: false,
    capi: false
  }
};

// Dispatch local event for the admin console scrolling ticker
function dispatchLocalSimulation(provider: 'GA4' | 'Meta Pixel' | 'Google Ads' | 'Meta CAPI' | 'Clarity', eventName: string, payload: any) {
  const customEvent = new CustomEvent('tca_analytics_event', {
    detail: {
      provider,
      eventName,
      payload,
      timestamp: new Date().toISOString()
    }
  });
  window.dispatchEvent(customEvent);
}

export function initAnalytics(config: AnalyticsConfig) {
  if (!config) return;
  activeConfig = config;

  // 1. Google Analytics (GA4) Load
  if (config.enabled?.ga4 && config.ga4Id && !document.getElementById('tca-ga4-script')) {
    const script = document.createElement('script');
    script.id = 'tca-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${config.ga4Id}`;
    document.head.appendChild(script);

    const initScript = document.createElement('script');
    initScript.id = 'tca-ga4-init';
    initScript.text = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      window.gtag = gtag;
      gtag('js', new Date());
      gtag('config', '${config.ga4Id}');
    `;
    document.head.appendChild(initScript);
    dispatchLocalSimulation('GA4', 'Initialize', { measurementId: config.ga4Id });
  }

  // 2. Meta Pixel Load
  if (config.enabled?.metaPixel && config.metaPixelId && !document.getElementById('tca-fb-pixel')) {
    const fbs = document.createElement('script');
    fbs.id = 'tca-fb-pixel';
    fbs.text = `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${config.metaPixelId}');
      fbq('track', 'PageView');
    `;
    document.head.appendChild(fbs);
    dispatchLocalSimulation('Meta Pixel', 'Initialize & PageView', { pixelId: config.metaPixelId });
  }

  // 3. Microsoft Clarity Load
  if (config.enabled?.clarity && config.clarityId && !document.getElementById('tca-clarity')) {
    const clScript = document.createElement('script');
    clScript.id = 'tca-clarity';
    clScript.text = `
      (function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "${config.clarityId}");
    `;
    document.head.appendChild(clScript);
    dispatchLocalSimulation('Clarity', 'Initialize', { projectId: config.clarityId });
  }
}

export function trackPageview(path: string, title?: string) {
  const currentTitle = title || document.title;
  
  // GA4 Track
  if (activeConfig.enabled?.ga4 && activeConfig.ga4Id && (window as any).gtag) {
    (window as any).gtag('event', 'page_view', {
      page_path: path,
      page_title: currentTitle
    });
    dispatchLocalSimulation('GA4', 'page_view', { page_path: path, page_title: currentTitle });
  } else {
    dispatchLocalSimulation('GA4', 'page_view [SIMULATED]', { page_path: path, page_title: currentTitle });
  }

  // Meta Pixel Track
  if (activeConfig.enabled?.metaPixel && (window as any).fbq) {
    (window as any).fbq('track', 'PageView');
    dispatchLocalSimulation('Meta Pixel', 'PageView', { path });
  } else {
    dispatchLocalSimulation('Meta Pixel', 'PageView [SIMULATED]', { path });
  }

  // Microsoft Clarity Track
  if (activeConfig.enabled?.clarity && (window as any).clarity) {
    (window as any).clarity('set', 'page_path', path);
    dispatchLocalSimulation('Clarity', 'PageView', { path });
  } else {
    dispatchLocalSimulation('Clarity', 'PageView [SIMULATED]', { path });
  }
}

export function trackAddToCart(productId: string, name: string, price: number, qty: number) {
  const value = price * qty;
  const items = [{
    item_id: productId,
    item_name: name,
    price,
    quantity: qty
  }];

  // GA4
  if (activeConfig.enabled?.ga4 && (window as any).gtag) {
    (window as any).gtag('event', 'add_to_cart', {
      currency: 'USD',
      value,
      items
    });
    dispatchLocalSimulation('GA4', 'add_to_cart', { value, items });
  } else {
    dispatchLocalSimulation('GA4', 'add_to_cart [SIMULATED]', { value, items });
  }

  // Meta Pixel
  if (activeConfig.enabled?.metaPixel && (window as any).fbq) {
    (window as any).fbq('track', 'AddToCart', {
      content_ids: [productId],
      content_name: name,
      content_type: 'product',
      value,
      currency: 'USD'
    });
    dispatchLocalSimulation('Meta Pixel', 'AddToCart', { content_ids: [productId], content_name: name, value });
  } else {
    dispatchLocalSimulation('Meta Pixel', 'AddToCart [SIMULATED]', { content_ids: [productId], content_name: name, value });
  }
}

export function trackInitiateCheckout(items: any[], total: number) {
  const gaItems = items.map(item => ({
    item_id: item.id || item.productId,
    item_name: item.name,
    price: item.price,
    quantity: item.quantity
  }));

  // GA4
  if (activeConfig.enabled?.ga4 && (window as any).gtag) {
    (window as any).gtag('event', 'begin_checkout', {
      currency: 'USD',
      value: total,
      items: gaItems
    });
    dispatchLocalSimulation('GA4', 'begin_checkout', { value: total, items: gaItems });
  } else {
    dispatchLocalSimulation('GA4', 'begin_checkout [SIMULATED]', { value: total, items: gaItems });
  }

  // Meta Pixel
  if (activeConfig.enabled?.metaPixel && (window as any).fbq) {
    (window as any).fbq('track', 'InitiateCheckout', {
      content_ids: items.map(item => item.id || item.productId),
      content_type: 'product',
      value: total,
      currency: 'USD'
    });
    dispatchLocalSimulation('Meta Pixel', 'InitiateCheckout', { value: total, count: items.length });
  } else {
    dispatchLocalSimulation('Meta Pixel', 'InitiateCheckout [SIMULATED]', { value: total, count: items.length });
  }
}

export function trackPurchase(orderId: string, items: any[], subtotal: number, shipping: number, tax: number) {
  const total = subtotal + shipping + tax;
  const gaItems = items.map(item => ({
    item_id: item.id || item.productId,
    item_name: item.name,
    price: item.price,
    quantity: item.quantity
  }));

  // GA4
  if (activeConfig.enabled?.ga4 && (window as any).gtag) {
    (window as any).gtag('event', 'purchase', {
      transaction_id: orderId,
      value: total,
      tax,
      shipping,
      currency: 'USD',
      items: gaItems
    });
    dispatchLocalSimulation('GA4', 'purchase', { transaction_id: orderId, value: total, tax, shipping, items: gaItems });
  } else {
    dispatchLocalSimulation('GA4', 'purchase [SIMULATED]', { transaction_id: orderId, value: total, tax, shipping, items: gaItems });
  }

  // Meta Pixel
  if (activeConfig.enabled?.metaPixel && (window as any).fbq) {
    (window as any).fbq('track', 'Purchase', {
      content_ids: items.map(item => item.id || item.productId),
      content_type: 'product',
      value: total,
      currency: 'USD'
    });
    dispatchLocalSimulation('Meta Pixel', 'Purchase', { transaction_id: orderId, value: total });
  } else {
    dispatchLocalSimulation('Meta Pixel', 'Purchase [SIMULATED]', { transaction_id: orderId, value: total });
  }

  // Google Ads conversion tracking
  if (activeConfig.enabled?.googleAds && activeConfig.googleAdsId && (window as any).gtag) {
    (window as any).gtag('event', 'conversion', {
      send_to: `${activeConfig.googleAdsId}`,
      value: total,
      currency: 'USD',
      transaction_id: orderId
    });
    dispatchLocalSimulation('Google Ads', 'conversion', { value: total, transaction_id: orderId });
  } else {
    dispatchLocalSimulation('Google Ads', 'conversion [SIMULATED]', { value: total, transaction_id: orderId });
  }

  // Meta Conversion API (CAPI) Simulation
  if (activeConfig.enabled?.capi || activeConfig.metaCapiToken) {
    dispatchLocalSimulation('Meta CAPI', 'Purchase (Server-Side)', {
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      user_data: {
        client_user_agent: navigator.userAgent
      },
      custom_data: {
        currency: 'USD',
        value: total,
        order_id: orderId
      },
      action_source: 'website'
    });
  } else {
    dispatchLocalSimulation('Meta CAPI', 'Purchase (Server-Side) [SIMULATED]', {
      event_name: 'Purchase',
      value: total,
      order_id: orderId
    });
  }
}
