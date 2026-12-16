/**
 * DOCK 71 CANTÙ - CENTRALIZED MULTI-PLATFORM CONVERSION TRACKING
 *
 * Piattaforme supportate:
 * - Google Tag Manager / Google Analytics 4 (GTM-TTW2F6RB via window.gtag & window.dataLayer)
 * - Meta Pixel Standard (ID: 1091351930345742 via window.fbq)
 * - Meta Conversions API Server-Side (CAPI con deduplicazione 1:1 tramite event_id)
 * - TikTok Pixel (se presente su window.ttq)
 */

export const META_PIXEL_ID = '1091351930345742';
export const GTM_ID = 'GTM-TTW2F6RB';
export const GOOGLE_ADS_GTM_ID = 'GTM-5W3M35DB';
export const GOOGLE_ADS_CALL_CONVERSION = 'AW-18584689338/6omXCJ6e180dELq1751F';
const CONSENT_STORAGE_KEY = 'dock71_cookie_consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
    gtag_report_conversion?: (url?: string) => boolean;
    clarity?: (...args: any[]) => void;
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    ttq?: {
      track: (event: string, params?: Record<string, any>) => void;
    };
    __INITIAL_PV_EVENT_ID__?: string;
    __INITIAL_PV_CAPI_SENT__?: boolean;
  }
}

export interface LeadTrackingContext {
  eventId: string;
  sourceUrl: string;
  fbp: string;
  fbc: string;
}

const getCookie = (name: string): string => {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
};

const getConsentState = (): { analytics: boolean; marketing: boolean } => {
  if (typeof window === 'undefined') return { analytics: true, marketing: true };
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return { analytics: true, marketing: true };
    const parsed = JSON.parse(raw) as { analytics?: boolean; marketing?: boolean };
    return {
      analytics: parsed.analytics !== false,
      marketing: parsed.marketing !== false,
    };
  } catch {
    return { analytics: true, marketing: true };
  }
};

export const createTrackingEventId = (prefix: string): string => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // fallback
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
};

export const getMetaBrowserIds = (): { fbp: string; fbc: string } => ({
  fbp: getCookie('_fbp'),
  fbc: getCookie('_fbc'),
});

export const createLeadTrackingContext = (): LeadTrackingContext => ({
  eventId: createTrackingEventId('lead'),
  sourceUrl: typeof window !== 'undefined' ? window.location.href : 'https://www.dock71birreria.it/',
  ...getMetaBrowserIds(),
});

const sendMetaCapiRelay = (
  eventName: 'PageView' | 'Contact' | 'FindLocation' | 'ViewContent',
  eventId: string,
  customData: Record<string, string> = {}
) => {
  if (typeof window === 'undefined') return;
  if (!getConsentState().marketing) return;

  const { fbp, fbc } = getMetaBrowserIds();
  const payload = JSON.stringify({
    eventName,
    eventId,
    eventSourceUrl: window.location.href,
    fbp,
    fbc,
    customData,
  });

  // Prova prima il path standard cPanel (/backend/meta-capi.php), poi fallback
  const endpoints = ['/backend/meta-capi.php', '/produzione_cpanel/backend/meta-capi.php', '/api/meta-capi'];

  try {
    const trySend = async () => {
      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            keepalive: true,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: payload,
          });
          if (res.ok) return;
        } catch {
          // try next endpoint
        }
      }
    };
    void trySend();
  } catch {
    // Non bloccare mai la navigazione o i click utente
  }
};

const emitGoogleEvent = (
  eventName: string,
  params: Record<string, string | number | boolean | undefined>
) => {
  if (typeof window === 'undefined') return;
  if (!getConsentState().analytics) return;

  const cleanParams: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      cleanParams[k] = v;
    }
  }

  try {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, cleanParams);
    } else {
      window.dataLayer.push({ event: eventName, ...cleanParams });
    }
  } catch {
    // ignore
  }
};

const emitMetaPixel = (
  eventName: 'PageView' | 'Lead' | 'Contact' | 'FindLocation' | 'ViewContent',
  params: Record<string, string | number>,
  eventId: string
) => {
  if (typeof window === 'undefined') return;
  if (!getConsentState().marketing) return;

  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', eventName, params, { eventID: eventId });
    }
  } catch {
    // ignore
  }
};

const emitTikTokEvent = (eventName: string, params: Record<string, string>) => {
  if (typeof window === 'undefined') return;
  if (!getConsentState().marketing) return;
  try {
    if (window.ttq && typeof window.ttq.track === 'function') {
      window.ttq.track(eventName, params);
    }
  } catch {
    // ignore
  }
};

/**
 * Sincronizza lato server (Meta CAPI) il PageView iniziale già emesso in <head>,
 * riutilizzando lo stesso eventID per la deduplicazione 1:1.
 */
export const syncInitialPageViewCapi = () => {
  if (typeof window === 'undefined') return;
  if (window.__INITIAL_PV_CAPI_SENT__) return;
  window.__INITIAL_PV_CAPI_SENT__ = true;

  const eventId = window.__INITIAL_PV_EVENT_ID__ || createTrackingEventId('pv');
  sendMetaCapiRelay('PageView', eventId);
};

/**
 * Traccia cambio vista SPA su Google Analytics / GTM, Meta Pixel e Meta CAPI.
 */
export const trackSpaPageView = (pagePath: string, pageTitle: string) => {
  if (typeof window === 'undefined') return;
  const eventId = createTrackingEventId('pv');

  emitMetaPixel('PageView', {}, eventId);
  sendMetaCapiRelay('PageView', eventId);
  emitGoogleEvent('page_view', {
    page_path: pagePath,
    page_title: pageTitle,
    page_location: window.location.href,
  });
};

/**
 * Traccia compilazione form completata come Lead su Google Analytics / GTM,
 * Meta Pixel (browser) e TikTok Pixel.
 * L'evento server-side Meta CAPI corrispondente viene inviato da process-form.php
 * (e server.ts) usando lo stesso identico `eventId` per la deduplicazione 1:1.
 */
export const trackFormLead = (params: {
  eventId: string;
  formType: 'booking' | 'contact' | 'private_event';
  formName: string;
  source?: string;
  bookingCode?: string;
  guests?: number;
}) => {
  const pixelParams: Record<string, string | number> = {
    content_name: params.formName || 'Richiesta Dock 71',
    content_category: params.formType,
    status: 'submitted',
  };
  if (params.guests && params.guests > 0) {
    pixelParams.num_guests = params.guests;
  }

  emitMetaPixel('Lead', pixelParams, params.eventId);

  emitGoogleEvent('generate_lead', {
    form_type: params.formType,
    form_name: params.formName,
    form_source: params.source,
    booking_code: params.bookingCode,
    guests: params.guests,
    event_category: 'lead',
    event_label: params.formName,
  });

  emitTikTokEvent('SubmitForm', {
    description: `${params.formType}_lead`,
  });
};

/**
 * Traccia i clic sul telefono su Google Analytics / GTM, Meta Pixel, Meta CAPI e TikTok.
 */
export const trackPhoneClick = (location: string, phoneHref: string = 'tel:0314487120') => {
  const eventId = createTrackingEventId('phone');
  const phoneNumber = phoneHref.replace(/^tel:/i, '').trim() || '0314487120';

  emitMetaPixel(
    'Contact',
    {
      content_name: 'Click Telefono',
      content_category: location,
    },
    eventId
  );

  sendMetaCapiRelay('Contact', eventId, {
    content_name: 'Click Telefono',
    content_category: location,
    phone_number: phoneNumber,
  });

  emitGoogleEvent('phone_click', {
    event_category: 'engagement',
    event_label: location,
    location,
    phone_number: phoneNumber,
    link_url: phoneHref,
  });

  if (getConsentState().marketing) {
    try {
      if (typeof window !== 'undefined' && typeof window.gtag_report_conversion === 'function') {
        window.gtag_report_conversion();
      } else if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', 'conversion', {
          send_to: GOOGLE_ADS_CALL_CONVERSION,
          value: 1.0,
          currency: 'EUR',
        });
      }
    } catch {
      // ignore
    }
  }

  emitTikTokEvent('Contact', {
    description: 'phone_call',
  });
};

/**
 * Traccia i clic su WhatsApp su Google Analytics / GTM, Meta Pixel, Meta CAPI e TikTok.
 */
export const trackWhatsAppClick = (location: string, href: string = 'https://wa.me/390314487120') => {
  const eventId = createTrackingEventId('wa');

  emitMetaPixel(
    'Contact',
    {
      content_name: 'Click WhatsApp',
      content_category: location,
    },
    eventId
  );

  sendMetaCapiRelay('Contact', eventId, {
    content_name: 'Click WhatsApp',
    content_category: location,
  });

  emitGoogleEvent('whatsapp_click', {
    event_category: 'engagement',
    event_label: location,
    location,
    link_url: href,
  });

  emitTikTokEvent('Contact', {
    description: 'whatsapp',
  });
};

/**
 * Traccia i clic sulle indicazioni stradali (Google Maps / Apple Maps / Waze)
 * su Google Analytics / GTM, Meta Pixel (FindLocation), Meta CAPI (FindLocation) e TikTok.
 */
export const trackDirectionsClick = (params: {
  location: string;
  destination?: string;
  href: string;
}) => {
  const eventId = createTrackingEventId('dir');
  const destination = params.destination || 'Dock 71 Cantù - Via Milano 71';

  emitGoogleEvent('directions_click', {
    event_category: 'engagement',
    event_label: destination,
    location: params.location,
    destination,
    link_url: params.href,
  });

  emitMetaPixel(
    'FindLocation',
    {
      content_name: destination,
      content_category: params.location,
    },
    eventId
  );

  sendMetaCapiRelay('FindLocation', eventId, {
    content_name: destination,
    content_category: params.location,
  });

  emitTikTokEvent('ClickButton', {
    description: 'directions_click',
  });
};

const isDirectionsUrl = (href: string): boolean =>
  /maps\.google\.|google\.[^/]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\.com|waze\.com/i.test(
    href
  );

const isWhatsAppUrl = (href: string): boolean =>
  /wa\.me\/|api\.whatsapp\.com|whatsapp\.com\/send/i.test(href);

/**
 * Listener globale in fase di cattura per intercettare automaticamente tutti i link:
 * - `tel:` (clic telefono)
 * - Google Maps / Apple Maps / Waze (clic indicazioni stradali)
 * - WhatsApp (`wa.me`)
 */
export const initGlobalLinkTracking = (): (() => void) => {
  if (typeof document === 'undefined') {
    return () => {};
  }

  const handleClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target || typeof target.closest !== 'function') return;
    const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.dataset.trackManual === 'true') return;

    const href = anchor.getAttribute('href') || '';
    if (!href) return;

    if (/^tel:/i.test(href)) {
      const location = anchor.dataset.trackLocation || 'site_tel_link';
      trackPhoneClick(location, href);
      return;
    }

    if (isDirectionsUrl(href)) {
      const location = anchor.dataset.trackLocation || 'site_maps_link';
      const destination = anchor.dataset.trackDestination || 'Dock 71 Cantù - Via Milano 71';
      trackDirectionsClick({
        location,
        destination,
        href,
      });
      return;
    }

    if (isWhatsAppUrl(href)) {
      const location = anchor.dataset.trackLocation || 'site_whatsapp_link';
      trackWhatsAppClick(location, href);
    }
  };

  document.addEventListener('click', handleClick, true);
  return () => document.removeEventListener('click', handleClick, true);
};
