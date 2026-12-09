importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js");

firebase.initializeApp( {
  apiKey: "AIzaSyAacrX3D8YCAVQuCb2-USoUdzwn1w-ythU",
  authDomain: "soacila-app-48.firebaseapp.com",
  projectId: "soacila-app-48",
  storageBucket: "soacila-app-48.firebasestorage.app",
  messagingSenderId: "873133675025",
  appId: "1:873133675025:web:398a22f073c67d32bdd7b0",
  measurementId: "G-2969ZVWCHZ"
});

const messaging = firebase.messaging();

// ✅ Background Notifications
messaging.onBackgroundMessage((payload) => {
  console.log("[SW] Background message:", payload);

  const { data } = payload;
  self.registration.showNotification(
      data?.title || "New Notification",
    {
      body: data?.body || "You have a message",
      icon: "/firebase-logo.png"
    }
  );
});