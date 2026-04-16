import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBn9D60pYFfrhxAqoueZ9CedxyWSv4erT0",
  authDomain: "la-temporada.firebaseapp.com",
  projectId: "la-temporada",
  storageBucket: "la-temporada.firebasestorage.app",
  messagingSenderId: "217153418096",
  appId: "1:217153418096:web:4cbed7cfc313ef1bf4d5b5",
  measurementId: "G-ERWVQZNNSC"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
