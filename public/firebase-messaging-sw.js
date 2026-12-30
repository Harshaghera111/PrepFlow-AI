importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-messaging-compat.js');

// Firebase web config is public by design (same values as VITE_FIREBASE_* in the app).
firebase.initializeApp({
  apiKey: "AIzaSyDJ7vlo_Bw4QTtd2UTrhdmNDkblgHaPvTY",
  projectId: "prepflow-ai-harsh",
  messagingSenderId: "969008089984",
  appId: "1:969008089984:web:bc4ef788d900a6e07b0f65"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const notificationTitle = notification.title || "PrepFlow AI";
  const notificationOptions = {
    body: notification.body || "You have a new reminder.",
    icon: "/favicon.svg"
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
