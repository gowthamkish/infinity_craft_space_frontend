import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import { FiWifiOff, FiWifi } from 'react-icons/fi';

const OfflineIndicator = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOfflineMessage, setShowOfflineMessage] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineMessage(false);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineMessage(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Inside the Capacitor app the Network plugin is more reliable than
    // WebView online/offline events. Dynamic import: web never loads it.
    let networkHandle;
    try {
      if (window.Capacitor?.isNativePlatform?.()) {
        import('@capacitor/network').then(async ({ Network }) => {
          const status = await Network.getStatus().catch(() => null);
          if (status && !status.connected) handleOffline();
          networkHandle = await Network.addListener('networkStatusChange', (st) => {
            if (st.connected) handleOnline(); else handleOffline();
          });
        }).catch(() => {});
      }
    } catch { /* web */ }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      networkHandle?.remove?.();
    };
  }, []);

  if (isOnline && !showOfflineMessage) return null;

  return (
    <div className="offline-indicator">
      {isOnline ? (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FiWifi style={{ marginRight: 8 }} />
          <span>Connection restored!</span>
        </Box>
      ) : (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FiWifiOff style={{ marginRight: 8 }} />
          <span>You're offline. Some features may not be available.</span>
        </Box>
      )}
    </div>
  );
};

export default OfflineIndicator;