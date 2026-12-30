// src/Backend/services/messagingService.js
/* SETUP: before push notifications work in production —
   1. Go to Firebase Console → Project Settings → Cloud Messaging → Web Push certificates
   2. Generate a key pair, copy the public key
   3. Add to Vercel (and local .env): VITE_FCM_VAPID_KEY=<your key>
   4. FCM only works on HTTPS — Vercel handles this automatically
*/

import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import { doc, setDoc, arrayUnion } from 'firebase/firestore';
import app, { db } from './firebase';

let messagingPromise = null;

// Lazily and safely resolve the messaging instance once (avoids init race conditions).
function getMessagingInstance() {
  if (!messagingPromise) {
    messagingPromise = isSupported()
      .then((supported) => (supported ? getMessaging(app) : null))
      .catch(() => null);
  }
  return messagingPromise;
}

export function isNotificationsConfigured() {
  return Boolean(import.meta.env.VITE_FCM_VAPID_KEY);
}

/**
 * Requests notification permission and returns an FCM token.
 * Should be called from a user gesture (button click), never on page load.
 * @returns {Promise<string|null>}
 */
export async function requestNotificationPermission() {
  const vapidKey = import.meta.env.VITE_FCM_VAPID_KEY;
  if (!vapidKey || typeof Notification === 'undefined') return null;

  const messaging = await getMessagingInstance();
  if (!messaging) return null;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;
    return await getToken(messaging, { vapidKey });
  } catch (error) {
    console.warn('Notification permission request failed (soft catch):', error);
    return null;
  }
}

/** Saves an FCM token on the user document (creates the doc if missing). */
export async function saveFCMToken(userId, token) {
  if (!userId || !token) return;
  try {
    await setDoc(
      doc(db, 'users', userId),
      { fcmTokens: arrayUnion(token) },
      { merge: true }
    );
  } catch (err) {
    console.error('Failed to save FCM token to user doc:', err);
  }
}

/** Registers a foreground message handler. Returns an unsubscribe function. */
export function onForegroundMessage(callback) {
  let active = true;
  let unsub = () => {};

  getMessagingInstance()
    .then((messaging) => {
      if (!active || !messaging) return;
      try {
        unsub = onMessage(messaging, (payload) => {
          if (active) callback(payload);
        });
      } catch (err) {
        console.warn('Failed to set onMessage listener:', err);
      }
    })
    .catch(() => {});

  return () => {
    active = false;
    try {
      unsub();
    } catch {
      // ignore
    }
  };
}
