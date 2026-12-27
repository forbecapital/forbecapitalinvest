import { useEffect, useRef } from 'react';

export function TawkSupport({ propertyId, widgetId, user, onReady }) {
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!propertyId || !widgetId) return;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    const syncVisitor = () => {
      if (!user || !window.Tawk_API?.setAttributes) return;
      window.Tawk_API.setAttributes(
        {
          name: user.full_name || 'Investor',
          email: user.email || '',
        },
        () => {}
      );
    };

    window.Tawk_API.onLoad = () => {
      loadedRef.current = true;
      syncVisitor();
      onReady?.(window.Tawk_API);
    };

    if (!document.getElementById('tawk-embed-script')) {
      const s1 = document.createElement('script');
      s1.id = 'tawk-embed-script';
      s1.async = true;
      s1.src = `https://embed.tawk.to/${propertyId}/${widgetId}`;
      s1.charset = 'UTF-8';
      s1.setAttribute('crossorigin', '*');
      const s0 = document.getElementsByTagName('script')[0];
      if (s0?.parentNode) {
        s0.parentNode.insertBefore(s1, s0);
      } else {
        document.body.appendChild(s1);
      }
    } else if (loadedRef.current) {
      syncVisitor();
    }
  }, [propertyId, widgetId, user, onReady]);

  return null;
}
