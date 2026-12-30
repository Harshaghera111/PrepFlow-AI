// src/Frontend/features/pulse/hooks/useFCM.js
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  requestNotificationPermission,
  saveFCMToken,
  onForegroundMessage,
  isNotificationsConfigured,
} from '../../../../Backend/services/messagingService';

export function useFCM(userId) {
  const [fcmEnabled, setFcmEnabled] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const unsub = onForegroundMessage((payload) => {
      if (!active) return;
      const n = payload?.notification;
      if (n) {
        setToastMessage({ title: n.title || 'PrepFlow AI', body: n.body || '' });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => {
          if (active) setToastMessage(null);
        }, 5000);
      }
    });

    return () => {
      active = false;
      clearTimeout(toastTimer.current);
      unsub();
    };
  }, [userId]);

  const enableNotifications = useCallback(async () => {
    if (!userId || requesting) return;
    setRequesting(true);
    try {
      const token = await requestNotificationPermission();
      if (token) {
        await saveFCMToken(userId, token);
        setFcmEnabled(true);
      }
    } finally {
      setRequesting(false);
    }
  }, [userId, requesting]);

  return {
    fcmEnabled,
    toastMessage,
    enableNotifications,
    requesting,
    configured: isNotificationsConfigured(),
  };
}
