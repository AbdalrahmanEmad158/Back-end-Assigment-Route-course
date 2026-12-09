const firebaseConfig =  {
  apiKey: "AIzaSyAacrX3D8YCAVQuCb2-USoUdzwn1w-ythU",
  authDomain: "soacila-app-48.firebaseapp.com",
  projectId: "soacila-app-48",
  storageBucket: "soacila-app-48.firebasestorage.app",
  messagingSenderId: "873133675025",
  appId: "1:873133675025:web:398a22f073c67d32bdd7b0",
  measurementId: "G-2969ZVWCHZ"
};


const app = firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

export { messaging };


