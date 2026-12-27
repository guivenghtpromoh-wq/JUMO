import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export const AdSenseFooter: React.FC = () => {
  const adRef = useRef<HTMLElement>(null);
  const clientId = import.meta.env.VITE_ADSENSE_CLIENT_ID?.trim();
  const slotId = import.meta.env.VITE_ADSENSE_FOOTER_SLOT?.trim();

  useEffect(() => {
    const adElement = adRef.current;
    if (!clientId || !slotId || !adElement || adElement.dataset.jumoInitialized === 'true') return;

    const initializeAd = () => {
      const activeScript = document.querySelector<HTMLScriptElement>('script[data-jumo-adsense="true"]');
      if (activeScript) activeScript.dataset.jumoLoaded = 'true';
      if (adElement.dataset.jumoInitialized === 'true') return;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        adElement.dataset.jumoInitialized = 'true';
      } catch {
        // AdSense may decline to fill an ad while the site or unit is under review.
      }
    };

    let script = document.querySelector<HTMLScriptElement>('script[data-jumo-adsense="true"]');
    if (!script) {
      script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.jumoAdsense = 'true';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      script.addEventListener('load', initializeAd, { once: true });
      document.head.appendChild(script);
    } else if (script.dataset.jumoLoaded === 'true') {
      initializeAd();
    } else {
      script.addEventListener('load', initializeAd, { once: true });
    }

    return () => script?.removeEventListener('load', initializeAd);
  }, [clientId, slotId]);

  if (!clientId || !slotId) return null;

  return (
    <section className="mx-auto my-10 w-full max-w-[1320px] px-4 sm:px-6 lg:px-8" aria-label="Espace publicitaire">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D0F] p-3 sm:p-4">
        <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6F777E]">Publicité</p>
        <ins
          ref={adRef}
          className="adsbygoogle block min-h-[100px] w-full"
          style={{ display: 'block' }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </section>
  );
};
