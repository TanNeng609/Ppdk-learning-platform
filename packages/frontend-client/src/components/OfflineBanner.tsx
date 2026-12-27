import React, { useEffect, useState } from 'react';

export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  if (online) return null;
  return (
    <div
      role="status"
      style={{
        background: '#fef3c7',
        color: '#78350f',
        padding: '12px 20px',
        textAlign: 'center',
        fontWeight: 700,
      }}
    >
      <span aria-hidden="true">☁️</span> You are offline. Previously saved activities may still be
      available.
    </div>
  );
}
